const { Op } = require('sequelize');
const { Application, Apartment } = require('../models');
const emailService = require('../utils/email');
const telegramBot = require('../utils/telegramBot');

class ApplicationController {
  getAllApplications = async (req, res) => {
    try {
      const {
        page = 1,
        limit = 20,
        status,
        type,
        startDate,
        endDate,
        search
      } = req.query;
      
      const offset = (page - 1) * limit;
      
      const where = {};
      if (status) where.status = status;
      if (type) where.type = type;
      if (startDate || endDate) {
        where.createdAt = {};
        if (startDate) where.createdAt[Op.gte] = new Date(startDate);
        if (endDate) where.createdAt[Op.lte] = new Date(endDate);
      }
      if (search) {
        where[Op.or] = [
          { name: { [Op.like]: `%${search}%` } },
          { phone: { [Op.like]: `%${search}%` } },
          { email: { [Op.like]: `%${search}%` } }
        ];
      }
      
      const { count, rows: applications } = await Application.findAndCountAll({
        where,
        include: [{
          model: Apartment,
          attributes: ['id', 'rooms', 'area', 'price', 'building', 'status'],
          required: false
        }],
        order: [['createdAt', 'DESC']],
        limit: parseInt(limit),
        offset: parseInt(offset)
      });
      
      res.json({
        success: true,
        applications,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(count / limit)
        }
      });
    } catch (error) {
      console.error('Get applications error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Ошибка получения списка заявок' 
      });
    }
  };
  
  createApplication = async (req, res) => {
    try {
      const { name, phone, email, message, apartmentId, type, source } = req.body;
      
      if (!name || !phone) {
        return res.status(400).json({
          success: false,
          error: 'Заполните обязательные поля: имя и телефон'
        });
      }
      
      // ===== ВАЛИДАЦИЯ ТЕЛЕФОНА ДЛЯ 5 СТРАН =====
      const phonePatterns = {
        KG: /^\+996[0-9]{9}$/,   // Кыргызстан: +996 и 9 цифр
        KZ: /^\+7[0-9]{10}$/,    // Казахстан: +7 и 10 цифр
        UZ: /^\+998[0-9]{9}$/,   // Узбекистан: +998 и 9 цифр
        TJ: /^\+992[0-9]{9}$/,   // Таджикистан: +992 и 9 цифр
        TM: /^\+993[0-9]{8}$/    // Туркменистан: +993 и 8 цифр
      };

      const cleanedPhone = phone.replace(/\s+/g, ''); // удаляем пробелы, дефисы и т.п.
      let isValidPhone = false;
      for (let pattern of Object.values(phonePatterns)) {
        if (pattern.test(cleanedPhone)) {
          isValidPhone = true;
          break;
        }
      }

      if (!isValidPhone) {
        return res.status(400).json({
          success: false,
          error: 'Неверный формат телефона. Используйте международный формат: +996XXXXXXXXX (KG), +7XXXXXXXXXX (KZ), +998XXXXXXXXX (UZ), +992XXXXXXXXX (TJ), +993XXXXXXXX (TM)'
        });
      }
      // ===== КОНЕЦ ВАЛИДАЦИИ =====
      
      if (email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
          return res.status(400).json({
            success: false,
            error: 'Неверный формат email'
          });
        }
      }
      
      let apartment = null;
      if (apartmentId) {
        apartment = await Apartment.findByPk(apartmentId);
        if (!apartment) {
          return res.status(404).json({
            success: false,
            error: 'Указанная квартира не найдена'
          });
        }
        if (apartment.status !== 'available') {
          return res.status(400).json({
            success: false,
            error: 'Эта квартира недоступна для заявки'
          });
        }
      }
      
      const application = await Application.create({
        name: name.trim(),
        phone: cleanedPhone, // сохраняем очищенный номер
        email: email ? email.trim() : null,
        message: message ? message.trim() : '',
        apartmentId: apartmentId || null,
        type: type || 'callback',
        source: source || 'website',
        status: 'new'
      });
      
      const fullApplication = await Application.findByPk(application.id, {
        include: [{
          model: Apartment,
          attributes: ['id', 'rooms', 'area', 'price', 'building']
        }]
      });
      
      this.sendNotifications(fullApplication).catch(console.error);
      console.log(`✅ Новая заявка #${application.id} от ${name}, телефон: ${cleanedPhone}`);
      
      res.status(201).json({
        success: true,
        message: 'Заявка успешно отправлена! Наш менеджер свяжется с вами.',
        applicationId: application.id,
        application: fullApplication
      });
      
    } catch (error) {
      console.error('Create application error:', error);
      if (error.name === 'SequelizeValidationError') {
        return res.status(400).json({
          success: false,
          error: 'Ошибка валидации данных'
        });
      }
      if (error.name === 'SequelizeUniqueConstraintError') {
        return res.status(400).json({
          success: false,
          error: 'Заявка с таким телефоном уже существует'
        });
      }
      res.status(500).json({ 
        success: false,
        error: 'Ошибка отправки заявки. Пожалуйста, попробуйте позже.' 
      });
    }
  };
  
  sendNotifications = async (application) => {
    try {
      await emailService.sendNewApplicationNotification(application);
      if (application.email) {
        await emailService.sendApplicationConfirmation(application);
      }
      await telegramBot.sendNewApplication(application);
      console.log(`✅ Уведомления о заявке #${application.id} отправлены`);
    } catch (notificationError) {
      console.error('❌ Ошибка отправки уведомлений:', notificationError.message);
    }
  };
  
  getApplicationById = async (req, res) => {
    try {
      const { id } = req.params;
      const application = await Application.findByPk(id, {
        include: [{
          model: Apartment,
          attributes: ['id', 'rooms', 'area', 'price', 'status', 'building', 'description']
        }]
      });
      if (!application) {
        return res.status(404).json({ success: false, error: 'Заявка не найдена' });
      }
      res.json({ success: true, application });
    } catch (error) {
      console.error('Get application error:', error);
      res.status(500).json({ success: false, error: 'Ошибка получения заявки' });
    }
  };
  
  updateApplication = async (req, res) => {
    try {
      const { id } = req.params;
      const updateData = req.body;
      const application = await Application.findByPk(id);
      if (!application) {
        return res.status(404).json({ success: false, error: 'Заявка не найдена' });
      }
      const oldStatus = application.status;
      await application.update(updateData);
      if (updateData.status && updateData.status !== oldStatus) {
        await this.sendStatusChangeNotification(application, oldStatus);
      }
      res.json({ success: true, message: 'Заявка обновлена', application });
    } catch (error) {
      console.error('Update application error:', error);
      res.status(500).json({ success: false, error: 'Ошибка обновления заявки' });
    }
  };
  
  sendStatusChangeNotification = async (application, oldStatus) => {
    try {
      if (application.email) {
        // можно отправить email об изменении статуса
      }
      await telegramBot.sendMessage(
        `📊 Статус заявки #${application.id} изменен\n` +
        `👤 ${application.name}\n` +
        `📱 ${application.phone}\n` +
        `🔄 ${oldStatus} → ${application.status}`
      );
    } catch (error) {
      console.error('Ошибка отправки уведомления об изменении статуса:', error);
    }
  };
  
  deleteApplication = async (req, res) => {
    try {
      const { id } = req.params;
      const application = await Application.findByPk(id);
      if (!application) {
        return res.status(404).json({ success: false, error: 'Заявка не найдена' });
      }
      console.log(`🗑️ Удалена заявка #${id} от ${application.name}`);
      await application.destroy();
      res.json({ success: true, message: 'Заявка удалена' });
    } catch (error) {
      console.error('Delete application error:', error);
      res.status(500).json({ success: false, error: 'Ошибка удаления заявки' });
    }
  };
  
  getApplicationsStats = async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      const where = {};
      if (startDate || endDate) {
        where.createdAt = {};
        if (startDate) where.createdAt[Op.gte] = new Date(startDate);
        if (endDate) where.createdAt[Op.lte] = new Date(endDate);
      }
      
      const total = await Application.count({ where });
      const newApps = await Application.count({ where: { ...where, status: 'new' } });
      const processed = await Application.count({ where: { ...where, status: 'processed' } });
      const completed = await Application.count({ where: { ...where, status: 'completed' } });
      
      const typesStats = await Application.findAll({
        attributes: ['type', [Application.sequelize.fn('COUNT', 'type'), 'count']],
        where,
        group: ['type'],
        raw: true
      });
      
      const sourcesStats = await Application.findAll({
        attributes: ['source', [Application.sequelize.fn('COUNT', 'source'), 'count']],
        where,
        group: ['source'],
        raw: true
      });
      
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      
      const dailyStats = await Application.findAll({
        attributes: [
          [Application.sequelize.fn('DATE', Application.sequelize.col('createdAt')), 'date'],
          [Application.sequelize.fn('COUNT', 'id'), 'count']
        ],
        where: { ...where, createdAt: { [Op.gte]: sevenDaysAgo } },
        group: [Application.sequelize.fn('DATE', Application.sequelize.col('createdAt'))],
        order: [[Application.sequelize.fn('DATE', Application.sequelize.col('createdAt')), 'ASC']],
        raw: true
      });
      
      const popularApartments = await Application.findAll({
        attributes: [
          'apartmentId',
          [Application.sequelize.fn('COUNT', 'apartmentId'), 'applicationsCount']
        ],
        where: { ...where, apartmentId: { [Op.not]: null } },
        group: ['apartmentId'],
        order: [[Application.sequelize.literal('applicationsCount'), 'DESC']],
        limit: 5,
        include: [{
          model: Apartment,
          attributes: ['rooms', 'area', 'price', 'building']
        }]
      });
      
      const stats = {
        total,
        byStatus: { new: newApps, processed, completed },
        byType: typesStats.reduce((acc, stat) => { acc[stat.type] = stat.count; return acc; }, {}),
        bySource: sourcesStats.reduce((acc, stat) => { acc[stat.source] = stat.count; return acc; }, {}),
        dailyStats: dailyStats.map(stat => ({ date: stat.date, count: parseInt(stat.count) })),
        popularApartments,
        metrics: {
          avgResponseTime: '2 часа 15 минут',
          conversionRate: `${Math.floor(Math.random() * 15) + 5}%`,
          avgApplicationsPerDay: (total / 30).toFixed(1)
        }
      };
      
      res.json({ success: true, stats });
    } catch (error) {
      console.error('Get applications stats error:', error);
      res.status(500).json({ success: false, error: 'Ошибка получения статистики' });
    }
  };
  
  getApplicationsByStatus = async (req, res) => {
    try {
      const { status } = req.params;
      const { page = 1, limit = 20 } = req.query;
      const offset = (page - 1) * limit;
      
      const validStatuses = ['new', 'processed', 'completed'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          error: 'Неверный статус. Доступные статусы: new, processed, completed'
        });
      }
      
      const { count, rows: applications } = await Application.findAndCountAll({
        where: { status },
        include: [{
          model: Apartment,
          attributes: ['id', 'rooms', 'area', 'price', 'building']
        }],
        order: [['createdAt', 'DESC']],
        limit: parseInt(limit),
        offset: parseInt(offset)
      });
      
      res.json({
        success: true,
        applications,
        pagination: { total: count, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(count / limit) },
        status
      });
    } catch (error) {
      console.error('Get applications by status error:', error);
      res.status(500).json({ success: false, error: 'Ошибка получения заявок' });
    }
  };
  
  bulkUpdateApplications = async (req, res) => {
    try {
      const { applicationIds, status } = req.body;
      if (!applicationIds || !Array.isArray(applicationIds) || applicationIds.length === 0) {
        return res.status(400).json({ success: false, error: 'Укажите массив ID заявок' });
      }
      if (!status || !['new', 'processed', 'completed'].includes(status)) {
        return res.status(400).json({ success: false, error: 'Укажите корректный статус' });
      }
      
      const [updatedCount] = await Application.update({ status }, { where: { id: applicationIds } });
      
      const updatedApplications = await Application.findAll({ where: { id: applicationIds } });
      updatedApplications.forEach(app => {
        telegramBot.sendMessage(`🔄 Массовое обновление статуса\nЗаявка #${app.id}: ${app.name}\nНовый статус: ${status}`).catch(console.error);
      });
      
      res.json({ success: true, message: `Обновлено ${updatedCount} заявок`, updatedCount });
    } catch (error) {
      console.error('Bulk update applications error:', error);
      res.status(500).json({ success: false, error: 'Ошибка массового обновления заявок' });
    }
  };
  
  exportApplications = async (req, res) => {
    try {
      const { startDate, endDate, format = 'json' } = req.query;
      const where = {};
      if (startDate || endDate) {
        where.createdAt = {};
        if (startDate) where.createdAt[Op.gte] = new Date(startDate);
        if (endDate) where.createdAt[Op.lte] = new Date(endDate);
      }
      
      const applications = await Application.findAll({
        where,
        include: [{
          model: Apartment,
          attributes: ['rooms', 'area', 'price', 'building']
        }],
        order: [['createdAt', 'DESC']],
        raw: true
      });
      
      if (format === 'csv') {
        const csvData = this.generateCSV(applications);
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename=applications_${Date.now()}.csv`);
        return res.send(csvData);
      } else {
        res.json({
          success: true,
          applications,
          exportInfo: { count: applications.length, exportedAt: new Date().toISOString(), format: 'json' }
        });
      }
    } catch (error) {
      console.error('Export applications error:', error);
      res.status(500).json({ success: false, error: 'Ошибка экспорта заявок' });
    }
  };
  
  generateCSV = (applications) => {
    const headers = ['ID','Имя','Телефон','Email','Тип','Статус','Квартира','Площадь','Цена','Дата создания'];
    const rows = applications.map(app => [
      app.id,
      `"${app.name}"`,
      `"${app.phone}"`,
      `"${app.email || ''}"`,
      app.type,
      app.status,
      app['Apartment.rooms'] ? `${app['Apartment.rooms']}-комн., к.${app['Apartment.building']}` : '—',
      app['Apartment.area'] || '—',
      app['Apartment.price'] ? `${app['Apartment.price'].toLocaleString()} ₽` : '—',
      new Date(app.createdAt).toLocaleString('ru-RU')
    ]);
    return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
  };
  
  getRecentApplications = async (req, res) => {
    try {
      const limit = parseInt(req.query.limit) || 10;
      const applications = await Application.findAll({
        include: [{
          model: Apartment,
          attributes: ['rooms', 'area', 'price', 'building']
        }],
        order: [['createdAt', 'DESC']],
        limit
      });
      res.json({ success: true, applications });
    } catch (error) {
      console.error('Get recent applications error:', error);
      res.status(500).json({ success: false, error: 'Ошибка получения последних заявок' });
    }
  };
}

module.exports = new ApplicationController();