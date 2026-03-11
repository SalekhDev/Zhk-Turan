const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Apartment = sequelize.define('Apartment', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    rooms: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1, max: 5 } },
    area: { type: DataTypes.FLOAT, allowNull: false, validate: { min: 20, max: 200 } },
    floor: { type: DataTypes.INTEGER, allowNull: false },
    price: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1000000 } },
    status: { type: DataTypes.ENUM('available', 'reserved', 'sold'), defaultValue: 'available' },
    building: { type: DataTypes.STRING(10), defaultValue: 'A' },
    description: DataTypes.TEXT,
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
  });

  return Apartment;
};