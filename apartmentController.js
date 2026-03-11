const { Op } = require('sequelize');
const { Apartment, Application, sequelize } = require('../models');

class ApartmentController {
  getAllApartments = async (req, res) => {
    try {
      const apartments = await Apartment.findAll({ order: [['price', 'ASC']] });
      res.json({ success: true, apartments });
    } catch (error) {
      res.status(500).json({ error: 'Ошибка получения списка квартир' });
    }
  };
  
  getAvailableApartments = async (req, res) => {
    try {
      const { rooms, maxPrice, minFloor, maxFloor, building } = req.query;
      const where = { status: 'available' };
      if (rooms) where.rooms = rooms;
      if (maxPrice) where.price = { [Op.lte]: parseInt(maxPrice) };
      if (minFloor || maxFloor) {
        where.floor = {};
        if (minFloor) where.floor[Op.gte] = parseInt(minFloor);
        if (maxFloor) where.floor[Op.lte] = parseInt(maxFloor);
      }
      if (building) where.building = building;
      const apartments = await Apartment.findAll({ where, order: [['price', 'ASC']] });
      res.json({ success: true, apartments });
    } catch (error) {
      res.status(500).json({ error: 'Ошибка получения доступных квартир' });
    }
  };
  
  getApartmentById = async (req, res) => {
    try {
      const apartment = await Apartment.findByPk(req.params.id);
      if (!apartment) return res.status(404).json({ error: 'Квартира не найдена' });
      res.json({ success: true, apartment });
    } catch (error) {
      res.status(500).json({ error: 'Ошибка получения информации о квартире' });
    }
  };
  
  createApartment = async (req, res) => {
    try {
      const { rooms, area, floor, price, status, building, description } = req.body;
      const apartment = await Apartment.create({
        rooms: parseInt(rooms),
        area: parseFloat(area),
        floor: parseInt(floor),
        price: parseInt(price),
        status: status || 'available',
        building: building || 'A',
        description: description || ''
      });
      res.status(201).json({ success: true, message: 'Квартира успешно добавлена', apartment });
    } catch (error) {
      res.status(500).json({ error: 'Ошибка создания квартиры' });
    }
  };
  
  updateApartment = async (req, res) => {
    try {
      const apartment = await Apartment.findByPk(req.params.id);
      if (!apartment) return res.status(404).json({ error: 'Квартира не найдена' });
      await apartment.update(req.body);
      res.json({ success: true, message: 'Квартира обновлена', apartment });
    } catch (error) {
      res.status(500).json({ error: 'Ошибка обновления квартиры' });
    }
  };
  
  deleteApartment = async (req, res) => {
    try {
      const apartment = await Apartment.findByPk(req.params.id);
      if (!apartment) return res.status(404).json({ error: 'Квартира не найдена' });
      const applicationsCount = await Application.count({ where: { apartmentId: req.params.id } });
      if (applicationsCount > 0) {
        return res.status(400).json({ error: 'Нельзя удалить квартиру, на которую есть заявки' });
      }
      await apartment.destroy();
      res.json({ success: true, message: 'Квартира удалена' });
    } catch (error) {
      res.status(500).json({ error: 'Ошибка удаления квартиры' });
    }
  };
  
  getApartmentsStats = async (req, res) => {
    try {
      const total = await Apartment.count();
      const available = await Apartment.count({ where: { status: 'available' } });
      const reserved = await Apartment.count({ where: { status: 'reserved' } });
      const sold = await Apartment.count({ where: { status: 'sold' } });
      res.json({ success: true, stats: { total, available, reserved, sold } });
    } catch (error) {
      res.status(500).json({ error: 'Ошибка получения статистики' });
    }
  };
}

module.exports = new ApartmentController();