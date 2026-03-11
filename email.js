const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: process.env.SMTP_PORT || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

class EmailService {
  async sendNewApplicationNotification(application) {
    try {
      const html = `
        <h2>🔥 Новая заявка ЖК "Туран"</h2>
        <p><strong>Имя:</strong> ${application.name}</p>
        <p><strong>Телефон:</strong> ${application.phone}</p>
        <p><strong>Email:</strong> ${application.email || 'не указан'}</p>
        <p><strong>ID заявки:</strong> ${application.id}</p>
      `;
      await transporter.sendMail({
        from: '"ЖК Туран" <noreply@turan.ru>',
        to: process.env.ADMIN_EMAIL,
        subject: '🔥 Новая заявка на сайте',
        html
      });
      console.log('✅ Email уведомление администратору отправлено');
    } catch (error) {
      console.error('❌ Ошибка отправки email:', error.message);
    }
  }

  async sendApplicationConfirmation(application) {
    if (!application.email) return;
    try {
      const html = `
        <h2>✅ Ваша заявка принята!</h2>
        <p>Уважаемый(ая) ${application.name}, мы получили вашу заявку.</p>
        <p>Номер заявки: #${application.id}</p>
        <p>Наш менеджер свяжется с вами в ближайшее время.</p>
      `;
      await transporter.sendMail({
        from: '"ЖК Туран" <noreply@turan.ru>',
        to: application.email,
        subject: '✅ Ваша заявка принята',
        html
      });
      console.log('✅ Подтверждение отправлено клиенту');
    } catch (error) {
      console.error('❌ Ошибка отправки подтверждения:', error.message);
    }
  }
}

module.exports = new EmailService();