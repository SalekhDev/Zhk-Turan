const axios = require('axios');

class TelegramBot {
  constructor() {
    this.token = process.env.TELEGRAM_BOT_TOKEN;
    this.chatId = process.env.TELEGRAM_CHAT_ID;
  }

  async sendMessage(text) {
    if (!this.token || !this.chatId) return;
    
    try {
      await axios.post(`https://api.telegram.org/bot${this.token}/sendMessage`, {
        chat_id: this.chatId,
        text,
        parse_mode: 'HTML'
      });
    } catch (error) {
      console.error('Telegram send error:', error.message);
    }
  }

  async sendNewApplication(application) {
    const message = `
<b>🚨 НОВАЯ ЗАЯВКА</b>
<b>Имя:</b> ${application.name}
<b>Телефон:</b> ${application.phone}
<b>Email:</b> ${application.email || '—'}
<b>Дата:</b> ${new Date(application.createdAt).toLocaleString()}

${application.message ? `<b>Сообщение:</b>\n${application.message}` : ''}
    `;
    
    await this.sendMessage(message);
  }

  async sendNewApartment(apartment) {
    const message = `
<b>🏢 НОВАЯ КВАРТИРА</b>
<b>Квартира:</b> ${apartment.rooms}-комн.
<b>Площадь:</b> ${apartment.area} м²
<b>Этаж:</b> ${apartment.floor}
<b>Цена:</b> ${apartment.price.toLocaleString()} ₽
<b>Статус:</b> ${apartment.status}
    `;
    
    await this.sendMessage(message);
  }
}

module.exports = new TelegramBot();