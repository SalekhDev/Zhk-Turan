const { Sequelize } = require('sequelize');
const path = require('path');

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, '..', 'turan.db'),
  logging: false
});

const User = require('./User')(sequelize);
const Apartment = require('./Apartment')(sequelize);
const Application = require('./Application')(sequelize);

Apartment.hasMany(Application, { foreignKey: 'apartmentId' });
Application.belongsTo(Apartment, { foreignKey: 'apartmentId' });

module.exports = {
  sequelize,
  User,
  Apartment,
  Application
};