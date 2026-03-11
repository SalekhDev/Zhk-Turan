const { sequelize, Apartment, Application, User } = require('../models');

class AnalyticsController {
  async getDashboardStats(req, res) {
    try {
      // Статистика за последние 7 дней
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const [
        apartmentsStats,
        applicationsStats,
        recentApplications,
        popularApartments
      ] = await Promise.all([
        // Статистика квартир
        Apartment.findAll({
          attributes: [
            'status',
            [sequelize.fn('COUNT', sequelize.col('id')), 'count']
          ],
          group: ['status']
        }),

        // Статистика заявок по дням
        Application.findAll({
          attributes: [
            [sequelize.fn('DATE', sequelize.col('createdAt')), 'date'],
            [sequelize.fn('COUNT', sequelize.col('id')), 'count']
          ],
          where: {
            createdAt: { [sequelize.Op.gte]: sevenDaysAgo }
          },
          group: [sequelize.fn('DATE', sequelize.col('createdAt'))],
          order: [[sequelize.fn('DATE', sequelize.col('createdAt')), 'DESC']],
          limit: 7
        }),

        // Последние заявки
        Application.findAll({
          include: [{
            model: Apartment,
            attributes: ['rooms', 'area', 'price']
          }],
          order: [['createdAt', 'DESC']],
          limit: 5
        }),

        // Популярные квартиры
        Application.findAll({
          attributes: [
            'apartmentId',
            [sequelize.fn('COUNT', sequelize.col('apartmentId')), 'applicationsCount']
          ],
          where: { apartmentId: { [sequelize.Op.not]: null } },
          group: ['apartmentId'],
          order: [[sequelize.literal('applicationsCount'), 'DESC']],
          limit: 5,
          include: [{
            model: Apartment,
            attributes: ['rooms', 'area', 'price', 'status']
          }]
        })
      ]);

      // Конверсия (заявки к просмотрам - демо данные)
      const conversionRate = Math.floor(Math.random() * 15) + 5;

      res.json({
        success: true,
        data: {
          apartmentsByStatus: apartmentsStats,
          applicationsByDay: applicationsStats,
          recentApplications,
          popularApartments,
          metrics: {
            conversionRate,
            avgResponseTime: '2 часа',
            totalRevenue: apartmentsStats
              .filter(stat => stat.status === 'sold')
              .reduce((sum, stat) => sum + (stat.count * 8500000), 0)
          }
        }
      });
    } catch (error) {
      res.status(500).json({ error: 'Ошибка получения аналитики' });
    }
  }

  async getApplicationsReport(req, res) {
    try {
      const { startDate, endDate } = req.query;
      
      const where = {};
      if (startDate && endDate) {
        where.createdAt = {
          [sequelize.Op.between]: [new Date(startDate), new Date(endDate)]
        };
      }

      const applications = await Application.findAll({
        where,
        include: [{
          model: Apartment,
          attributes: ['rooms', 'area', 'price', 'building']
        }],
        order: [['createdAt', 'DESC']]
      });

      // Формируем отчет
      const report = {
        total: applications.length,
        byStatus: applications.reduce((acc, app) => {
          acc[app.status] = (acc[app.status] || 0) + 1;
          return acc;
        }, {}),
        byType: applications.reduce((acc, app) => {
          acc[app.type] = (acc[app.type] || 0) + 1;
          return acc;
        }, {}),
        applications: applications.map(app => ({
          id: app.id,
          name: app.name,
          phone: app.phone,
          status: app.status,
          type: app.type,
          date: app.createdAt,
          apartment: app.Apartment ? `${app.Apartment.rooms}-комн., ${app.Apartment.area}м²` : null
        }))
      };

      res.json({ success: true, report });
    } catch (error) {
      res.status(500).json({ error: 'Ошибка формирования отчета' });
    }
  }
}

module.exports = new AnalyticsController();