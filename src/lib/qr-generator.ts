import QRCode from 'qrcode';

export class QRGenerator {
  static async generateAddressQR(address: string): Promise<string> {
    try {
      // Generate QR code as data URL for Ethereum address
      const qrCodeDataURL = await QRCode.toDataURL(address, {
        errorCorrectionLevel: 'M',
        margin: 1,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        },
        width: 256
      });
      
      return qrCodeDataURL;
    } catch (error) {
      console.error('Error generating QR code:', error);
      throw error;
    }
  }

  static async generatePaymentQR(address: string, amount?: string): Promise<string> {
    try {
      // Create ethereum payment URI
      let uri = `ethereum:${address}`;
      if (amount) {
        uri += `?value=${amount}`;
      }
      
      const qrCodeDataURL = await QRCode.toDataURL(uri, {
        errorCorrectionLevel: 'M',
        margin: 1,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        },
        width: 256
      });
      
      return qrCodeDataURL;
    } catch (error) {
      console.error('Error generating payment QR code:', error);
      throw error;
    }
  }
}