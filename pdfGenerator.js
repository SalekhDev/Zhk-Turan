const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

class PDFGenerator {
  generateApplicationsReport(applications, filename = 'report.pdf') {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({ margin: 50 });
        const filePath = path.join(__dirname, '..', 'reports', filename);
        
        // Создаем папку если нет
        if (!fs.existsSync(path.dirname(filePath))) {
          fs.mkdirSync(path.dirname(filePath), { recursive: true });
        }

        const writeStream = fs.createWriteStream(filePath);
        doc.pipe(writeStream);

        // Заголовок
        doc.fontSize(20).text('Отчет по заявкам ЖК "Туран"', { align: 'center' });
        doc.moveDown();
        doc.fontSize(12).text(`Дата формирования: ${new Date().toLocaleString()}`, { align: 'center' });
        doc.moveDown(2);

        // Статистика
        const stats = applications.reduce((acc, app) => {
          acc.total = (acc.total || 0) + 1;
          acc[app.status] = (acc[app.status] || 0) + 1;
          return acc;
        }, {});

        doc.fontSize(14).text('Статистика:', { underline: true });
        doc.moveDown(0.5);
        doc.fontSize(12).text(`Всего заявок: ${stats.total || 0}`);
        doc.text(`Новых: ${stats.new || 0}`);
        doc.text(`В обработке: ${stats.processed || 0}`);
        doc.text(`Завершено: ${stats.completed || 0}`);
        doc.moveDown();

        // Таблица заявок
        doc.fontSize(14).text('Детали заявок:', { underline: true });
        doc.moveDown(0.5);

        let y = doc.y;
        const tableTop = y;
        const itemWidth = 120;
        const headers = ['ID', 'Имя', 'Телефон', 'Статус', 'Дата'];

        // Заголовки таблицы
        headers.forEach((header, i) => {
          doc.fontSize(10).font('Helvetica-Bold')
            .text(header, 50 + i * itemWidth, y, { width: itemWidth });
        });

        y += 20;
        doc.moveTo(50, y).lineTo(50 + headers.length * itemWidth, y).stroke();

        // Данные
        applications.forEach((app, index) => {
          if (y > 700) { // Новая страница
            doc.addPage();
            y = 50;
          }

          const row = [
            app.id.toString(),
            app.name,
            app.phone,
            app.status,
            new Date(app.createdAt).toLocaleDateString()
          ];

          row.forEach((cell, i) => {
            doc.fontSize(9).font('Helvetica')
              .text(cell, 50 + i * itemWidth, y, { width: itemWidth });
          });

          y += 20;
        });

        doc.end();

        writeStream.on('finish', () => resolve(filePath));
        writeStream.on('error', reject);
      } catch (error) {
        reject(error);
      }
    });
  }

  generateContract(client, apartment) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({ margin: 50 });
        const filename = `contract_${apartment.id}_${Date.now()}.pdf`;
        const filePath = path.join(__dirname, '..', 'contracts', filename);
        
        if (!fs.existsSync(path.dirname(filePath))) {
          fs.mkdirSync(path.dirname(filePath), { recursive: true });
        }

        const writeStream = fs.createWriteStream(filePath);
        doc.pipe(writeStream);

        // Шапка договора
        doc.fontSize(16).text('ДОГОВОР БРОНИРОВАНИЯ КВАРТИРЫ', { align: 'center' });
        doc.moveDown();
        doc.fontSize(12).text('Жилой комплекс "Туран"', { align: 'center' });
        doc.moveDown(2);

        // Основной текст
        doc.fontSize(11).text(`Настоящий договор заключен между:`);
        doc.moveDown();
        doc.text(`Застройщик: ООО "Туран-строй"`);
        doc.text(`Клиент: ${client.fullName || client.name}`);
        doc.text(`Паспорт: ${client.passport || 'не указан'}`);
        doc.moveDown();
        doc.text(`Стороны договорились о бронировании квартиры:`);
        doc.moveDown();
        doc.text(`Адрес: г. Москва, ЖК "Туран", корпус ${apartment.building}`);
        doc.text(`Квартира: ${apartment.rooms}-комнатная, ${apartment.area} м²`);
        doc.text(`Этаж: ${apartment.floor}`);
        doc.text(`Цена: ${apartment.price.toLocaleString()} рублей`);
        doc.moveDown(2);
        doc.text(`Срок бронирования: 30 календарных дней`);
        doc.moveDown();
        doc.text(`Дата составления: ${new Date().toLocaleDateString()}`);
        doc.moveDown(3);

        // Подписи
        const signatureY = doc.y;
        doc.text('_________________', 100, signatureY);
        doc.text('Застройщик', 110, signatureY + 20);
        
        doc.text('_________________', 350, signatureY);
        doc.text('Клиент', 360, signatureY + 20);

        doc.end();

        writeStream.on('finish', () => resolve(filePath));
        writeStream.on('error', reject);
      } catch (error) {
        reject(error);
      }
    });
  }
}

module.exports = new PDFGenerator();