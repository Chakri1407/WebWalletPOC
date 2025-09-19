import { useState, useEffect } from 'react';
import { X, Copy, Check } from 'lucide-react';
import { QRGenerator } from '../../lib/qr-generator';

interface Account {
  id: string;
  name: string;
  address: string;
  balance: string;
  isActive: boolean;
}

interface ReceiveModalProps {
  show: boolean;
  onClose: () => void;
  activeAccount: Account | null;
}

export default function ReceiveModal({ show, onClose, activeAccount }: ReceiveModalProps) {
  const [copied, setCopied] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (show && activeAccount) {
      generateQRCode();
    }
  }, [show, activeAccount]);

  const generateQRCode = async () => {
    if (!activeAccount) return;
    
    try {
      setIsLoading(true);
      const qrUrl = await QRGenerator.generateAddressQR(activeAccount.address);
      setQrCodeUrl(qrUrl);
    } catch (error) {
      console.error('Error generating QR code:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const copyAddress = async () => {
    if (!activeAccount?.address) return;
    
    try {
      await navigator.clipboard.writeText(activeAccount.address);
      setCopied(true);
      
      // Reset copied state after 2 seconds
      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (error) {
      console.error('Failed to copy address:', error);
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = activeAccount.address;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
      }, 2000);
    }
  };

  if (!show) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 200
    }}>
      <div style={{
        background: 'white',
        borderRadius: '16px',
        padding: '24px',
        width: '90%',
        maxWidth: '400px',
        textAlign: 'center'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3 style={{ fontSize: '20px', fontWeight: 'bold', margin: 0 }}>
            Receive ETH
          </h3>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '4px'
            }}
          >
            <X size={24} color="#666" />
          </button>
        </div>
        
        <p style={{ color: '#666', marginBottom: '20px', fontSize: '14px' }}>
          Share this address or QR code to receive ETH on Holesky Testnet
        </p>

        {activeAccount && (
          <>
            <div style={{
              background: '#f9fafb',
              border: '2px solid #e5e7eb',
              borderRadius: '12px',
              padding: '16px',
              marginBottom: '20px'
            }}>
              <p style={{ fontSize: '14px', color: '#666', marginBottom: '8px' }}>Your Address:</p>
              <p style={{ 
                fontSize: '12px', 
                fontFamily: 'monospace', 
                wordBreak: 'break-all',
                margin: '0 0 12px 0',
                color: '#333',
                lineHeight: '1.4'
              }}>
                {activeAccount.address}
              </p>
              <button
                onClick={copyAddress}
                style={{
                  background: copied ? '#dcfce7' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '8px 16px',
                  color: copied ? '#166534' : 'white',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  margin: '0 auto',
                  transition: 'all 0.2s ease'
                }}
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? 'Copied!' : 'Copy Address'}
              </button>
            </div>

            {qrCodeUrl && !isLoading && (
              <div style={{ marginBottom: '20px' }}>
                <p style={{ fontSize: '14px', color: '#666', marginBottom: '12px' }}>
                  Scan QR Code to Send ETH:
                </p>
                <img 
                  src={qrCodeUrl} 
                  alt="QR Code for Address" 
                  style={{ 
                    width: '200px', 
                    height: '200px', 
                    border: '2px solid #e5e7eb',
                    borderRadius: '12px'
                  }} 
                />
              </div>
            )}

            {isLoading && (
              <div style={{ marginBottom: '20px', padding: '40px', color: '#666' }}>
                <p>Generating QR Code...</p>
              </div>
            )}

            <div style={{
              background: '#f0f9ff',
              border: '1px solid #0ea5e9',
              borderRadius: '8px',
              padding: '12px',
              marginBottom: '20px'
            }}>
              <p style={{ fontSize: '12px', color: '#0369a1', margin: 0 }}>
                Only send ETH and ETH-compatible tokens to this address on Holesky testnet.
              </p>
            </div>
          </>
        )}

        <button
          onClick={onClose}
          style={{
            background: '#f3f4f6',
            border: 'none',
            borderRadius: '8px',
            padding: '12px 24px',
            color: '#374151',
            fontSize: '16px',
            fontWeight: '600',
            cursor: 'pointer'
          }}
        >
          Close
        </button>
      </div>
    </div>
  );
} 