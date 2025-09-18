export class QRGenerator {
  static async generateAddressQR(address: string): Promise<string> {
    try {
      // Using QR Server API (simpler than installing QRCode library)
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=256x256&data=${encodeURIComponent(address)}`;
      return qrUrl;
    } catch (error) {
      console.error('Error generating QR code:', error);
      throw error;
    }
  }

  static async generatePaymentQR(address: string, amount?: string): Promise<string> {
    try {
      let uri = `ethereum:${address}`;
      if (amount) {
        uri += `?value=${amount}`;
      }
      
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=256x256&data=${encodeURIComponent(uri)}`;
      return qrUrl;
    } catch (error) {
      console.error('Error generating payment QR code:', error);
      throw error;
    }
  }
} 