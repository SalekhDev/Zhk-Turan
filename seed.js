const { sequelize, User, Apartment, Application } = require('../models');

async function seedDatabase() {
  try {
    await sequelize.sync({ force: true });
    console.log('✅ Таблицы созданы');

    await User.create({
      username: 'admin',
      email: 'admin@turan.ru',
      password: 'admin123',
      fullName: 'Администратор',
      role: 'admin',
      phone: '+996700123456'
    });
    await User.create({
      username: 'manager',
      email: 'manager@turan.ru',
      password: 'manager123',
      fullName: 'Менеджер',
      role: 'manager',
      phone: '+77001234567'
    });

    const apartments = [
      { rooms: 1, area: 35.5, floor: 5, price: 4500000, status: 'available', building: 'A', description: 'Студия с евроремонтом' },
      { rooms: 2, area: 55.3, floor: 3, price: 7500000, status: 'available', building: 'B', description: 'Двухкомнатная, панорамные окна' },
      { rooms: 3, area: 78.2, floor: 7, price: 10500000, status: 'reserved', building: 'A', description: 'Трехкомнатная, вид на парк' },
      { rooms: 2, area: 48.7, floor: 2, price: 6800000, status: 'sold', building: 'C', description: 'Двухкомнатная, первый этаж' }
    ];
    for (const apt of apartments) {
      await Apartment.create(apt);
    }

    const applications = [
      { name: 'Иван Петров', phone: '+996700123456', email: 'ivan@example.com', type: 'callback', status: 'new', message: 'Интересует двухкомнатная квартира', apartmentId: 2 },
      { name: 'Мария Сидорова', phone: '+77001234567', email: 'maria@example.com', type: 'viewing', status: 'processed', message: 'Хотела бы посмотреть студию', apartmentId: 1 }
    ];
    for (const app of applications) {
      await Application.create(app);
    }

    console.log('✅ База данных успешно инициализирована!');
    console.log('\n👤 Тестовые пользователи:');
    console.log('   Администратор: admin@turan.ru / admin123');
    console.log('   Менеджер: manager@turan.ru / manager123');
    console.log('\n🏢 Тестовые данные: квартиры, заявки');
    process.exit(0);
  } catch (error) {
    console.error('❌ Ошибка:', error);
    process.exit(1);
  }
}

seedDatabase();