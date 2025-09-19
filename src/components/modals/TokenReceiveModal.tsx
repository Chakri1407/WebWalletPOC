import { useState } from 'react';
import { X, Copy, Check, History } from 'lucide-react';

interface Token {
  id: string;
  contractAddress: string;
  symbol: string;
  name: string;
  decimals: number;
  balance: string;
  isVisible: boolean;
}

interface Account {
  id: string;
  name: string;
  address: string;
  balance: string;
  isActive: boolean;
}

interface TokenReceiveModalProps {
  show: boolean;
  onClose: () => void;
  activeAccount: Account | null;
  token: Token | null;
  onShowHistory?: (token: Token) => void;
}

export default function TokenReceiveModal({ show, onClose, activeAccount, token, onShowHistory }: TokenReceiveModalProps) {
  const [contractCopied, setContractCopied] = useState(false);

  const copyContractAddress = async () => {
    if (!token?.contractAddress) return;
    
    try {
      await navigator.clipboard.writeText(token.contractAddress);
      setContractCopied(true);
      setTimeout(() => setContractCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy contract address:', error);
      // Fallback
      const textArea = document.createElement('textarea');
      textArea.value = token.contractAddress;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setContractCopied(true);
      setTimeout(() => setContractCopied(false), 2000);
    }
  };

  if (!show || !token || !activeAccount) return null;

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
            {token.symbol} Token Info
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

        {/* Token Information */}
        <div style={{
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          padding: '20px',
          marginBottom: '20px'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            marginBottom: '16px'
          }}>
            <div style={{
              width: '48px',
              height: '48px',
              background: `linear-gradient(135deg, #${token.contractAddress.slice(2, 8)} 0%, #${token.contractAddress.slice(-6)} 100%)`,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
              fontWeight: 'bold',
              color: 'white'
            }}>
              {token.symbol.charAt(0)}
            </div>
            <div style={{ textAlign: 'left', flex: 1 }}>
              <h4 style={{ margin: 0, fontSize: '20px', fontWeight: '600' }}>
                {token.name}
              </h4>
              <p style={{ margin: '4px 0', fontSize: '16px', color: '#6b7280' }}>
                {token.symbol}
              </p>
              <p style={{ margin: 0, fontSize: '14px', color: '#6b7280' }}>
                Decimals: {token.decimals}
              </p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <p style={{ margin: 0, fontSize: '16px', color: '#10b981', fontWeight: '600' }}>
                {parseFloat(token.balance || '0').toFixed(6)}
              </p>
              <p style={{ margin: 0, fontSize: '12px', color: '#6b7280' }}>
                Balance
              </p>
            </div>
          </div>

          {/* Contract Address */}
          <div style={{
            background: '#f1f5f9',
            border: '1px solid #cbd5e1',
            borderRadius: '8px',
            padding: '16px'
          }}>
            <p style={{ fontSize: '14px', color: '#475569', margin: '0 0 8px 0', fontWeight: '600' }}>
              Contract Address:
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <p style={{ 
                fontSize: '12px', 
                fontFamily: 'monospace', 
                margin: 0,
                color: '#1e293b',
                wordBreak: 'break-all',
                flex: 1,
                textAlign: 'left',
                lineHeight: '1.4'
              }}>
                {token.contractAddress}
              </p>
              <button
                onClick={copyContractAddress}
                style={{
                  background: contractCopied ? '#dcfce7' : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '8px 12px',
                  cursor: 'pointer',
                  color: contractCopied ? '#166534' : 'white',
                  fontSize: '12px',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'all 0.2s ease',
                  minWidth: '100px'
                }}
              >
                {contractCopied ? <Check size={14} /> : <Copy size={14} />}
                {contractCopied ? 'Copied!' : 'Copy'}
              </button>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            onClick={onClose}
            style={{
              flex: 1,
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
          
          {onShowHistory && (
            <button
              onClick={() => {
                if (token) {
                  onShowHistory(token);
                }
              }}
              style={{
                flex: 1,
                background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                border: 'none',
                borderRadius: '8px',
                padding: '12px 24px',
                color: 'white',
                fontSize: '16px',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              <History size={16} />
              History
            </button>
          )}
        </div>
      </div>
    </div>
  );
} 