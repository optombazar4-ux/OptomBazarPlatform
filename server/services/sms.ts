interface SMSService {
  sendVerificationCode(phoneNumber: string, code: string): Promise<boolean>;
}

class MockSMSService implements SMSService {
  async sendVerificationCode(phoneNumber: string, code: string): Promise<boolean> {
    // Mock SMS service for development
    console.log(`📱 SMS yuborildi ${phoneNumber} ga: Kod ${code}`);
    console.log(`📱 Tasdiqlash kodi: ${code}`);
    
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return true;
  }
}

class TwilioSMSService implements SMSService {
  private accountSid: string;
  private authToken: string;
  private fromNumber: string;

  constructor(accountSid: string, authToken: string, fromNumber: string) {
    this.accountSid = accountSid;
    this.authToken = authToken;
    this.fromNumber = fromNumber;
  }

  async sendVerificationCode(phoneNumber: string, code: string): Promise<boolean> {
    try {
      // Note: This would require Twilio SDK in production
      // For now, we'll use a simple HTTP request approach
      const message = `Optom Bazar tasdiqlash kodi: ${code}. Bu kodni hech kimga bermang.`;
      
      console.log(`📱 Twilio orqali yuborilmoqda ${phoneNumber}: ${message}`);
      
      // In production, you would use Twilio SDK here
      // const client = twilio(this.accountSid, this.authToken);
      // await client.messages.create({
      //   body: message,
      //   from: this.fromNumber,
      //   to: phoneNumber
      // });
      
      return true;
    } catch (error) {
      console.error('Twilio SMS xatolik:', error);
      return false;
    }
  }
}

// Generate a 6-digit verification code
export function generateVerificationCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Create SMS service instance based on environment
export function createSMSService(): SMSService {
  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioPhone = process.env.TWILIO_PHONE_NUMBER;

  if (twilioSid && twilioToken && twilioPhone) {
    console.log('🔧 Twilio SMS xizmati ishga tushirildi');
    return new TwilioSMSService(twilioSid, twilioToken, twilioPhone);
  } else {
    console.log('🔧 Mock SMS xizmati ishga tushirildi (rivojlantirish uchun)');
    return new MockSMSService();
  }
}

export const smsService = createSMSService();