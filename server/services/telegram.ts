import TelegramBot from 'node-telegram-bot-api';

interface OrderNotification {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  totalAmount: string;
  deliveryAddress: string;
  paymentMethod: string;
  orderItems: Array<{
    productName: string;
    quantity: number;
    price: string;
  }>;
}

class TelegramService {
  private bot: TelegramBot | null = null;
  private chatId: string | null = null;

  constructor() {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    if (token && chatId) {
      this.bot = new TelegramBot(token, { polling: false });
      this.chatId = chatId;
      console.log('✅ Telegram bot initialized');
    } else {
      console.log('⚠️ Telegram bot not configured (missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID)');
    }
  }

  async sendOrderNotification(orderData: OrderNotification): Promise<void> {
    if (!this.bot || !this.chatId) {
      console.log('⚠️ Telegram bot not configured, skipping notification');
      return;
    }

    try {
      const message = this.formatOrderMessage(orderData);
      await this.bot.sendMessage(this.chatId, message, { 
        parse_mode: 'HTML',
        disable_web_page_preview: true 
      });
      console.log(`✅ Telegram notification sent for order ${orderData.orderNumber}`);
    } catch (error) {
      console.error('❌ Error sending Telegram notification:', error);
    }
  }

  private formatOrderMessage(order: OrderNotification): string {
    const itemsList = order.orderItems
      .map(item => `  • ${item.productName} - ${item.quantity} dona - ${item.price}`)
      .join('\n');

    return `
🆕 <b>Yangi buyurtma!</b>

📋 <b>Buyurtma raqami:</b> ${order.orderNumber}
👤 <b>Mijoz:</b> ${order.customerName}
📞 <b>Telefon:</b> ${order.customerPhone}
📍 <b>Manzil:</b> ${order.deliveryAddress}
💰 <b>To'lov usuli:</b> ${order.paymentMethod}

🛒 <b>Buyurtma tarkibi:</b>
${itemsList}

💵 <b>Jami summa:</b> ${order.totalAmount}

⏰ <b>Vaqt:</b> ${new Date().toLocaleDateString('uz-UZ', {
      year: 'numeric',
      month: 'long', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })}
    `.trim();
  }

  async sendTestMessage(): Promise<boolean> {
    if (!this.bot || !this.chatId) {
      return false;
    }

    try {
      await this.bot.sendMessage(this.chatId, '🤖 Test xabar - Telegram bot ishlayapti!');
      return true;
    } catch (error) {
      console.error('Error sending test message:', error);
      return false;
    }
  }
}

export const telegramService = new TelegramService();