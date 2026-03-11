const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Application = sequelize.define('Application', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    phone: { type: DataTypes.STRING(20), allowNull: false },
    email: DataTypes.STRING(100),
    type: { type: DataTypes.ENUM('callback', 'viewing', 'consultation'), defaultValue: 'callback' },
    status: { type: DataTypes.ENUM('new', 'processed', 'completed'), defaultValue: 'new' },
    message: DataTypes.TEXT,
    apartmentId: DataTypes.INTEGER,
    source: { type: DataTypes.STRING(50), defaultValue: 'website' },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
  });

  return Application;
};