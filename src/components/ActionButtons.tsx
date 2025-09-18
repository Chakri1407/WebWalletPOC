import { Send, Download, History } from 'lucide-react';

interface ActionButtonsProps {
  onSend: () => void;
  onReceive: () => void;
  onShowHistory: () => void;
  isLoading: boolean;
}

export default function ActionButtons({ onSend, onReceive, onShowHistory, isLoading }: ActionButtonsProps) {
  return (
    <>
      {/* Main Action Buttons */}
      <div style={{ 
        padding: '0 20px 30px', 
        display: 'flex', 
        gap: '12px' 
      }}>
        <button
          onClick={onSend}
          style={{
            flex: 1,
            padding: '16px',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            border: 'none',
            borderRadius: '12px',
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
          <Send size={20} />
          Send
        </button>
        <button
          onClick={onReceive}
          disabled={isLoading}
          style={{
            flex: 1,
            padding: '16px',
            background: '#f3f4f6',
            border: 'none',
            borderRadius: '12px',
            color: '#374151',
            fontSize: '16px',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            opacity: isLoading ? 0.7 : 1
          }}
        >
          <Download size={20} />
          Receive
        </button>
      </div>

      {/* Transaction History Button */}
      <div style={{ padding: '0 20px 20px' }}>
        <button
          onClick={onShowHistory}
          style={{
            width: '100%',
            padding: '14px',
            background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
            border: 'none',
            borderRadius: '12px',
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
          <History size={20} />
          Transaction History
        </button>
      </div>
    </>
  );
} 