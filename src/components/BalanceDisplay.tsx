import { RefreshCw } from 'lucide-react';

interface BalanceDisplayProps {
  balance: string;
  isLoading: boolean;
  onRefresh: () => void;
}

export default function BalanceDisplay({ balance, isLoading, onRefresh }: BalanceDisplayProps) {
  return (
    <div style={{ padding: '30px 20px', textAlign: 'center' }}>
      <p style={{ fontSize: '14px', color: '#666', margin: '0 0 8px 0' }}>Total Balance</p>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
        <h2 style={{ 
          fontSize: '36px', 
          fontWeight: 'bold', 
          margin: 0,
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text'
        }}>
          {parseFloat(balance).toFixed(4)} ETH
        </h2>
        <button
          onClick={onRefresh}
          disabled={isLoading}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: '#666',
            padding: '4px'
          }}
        >
          <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
        </button>
      </div>
      <p style={{ fontSize: '14px', color: '#666', margin: '4px 0 0 0' }}>
        ≈ $0.00 USD
      </p>
    </div>
  );
} 