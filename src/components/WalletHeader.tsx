import { LogOut, Wallet } from 'lucide-react';
import { useAuth } from '../hooks/use-auth';

interface WalletHeaderProps {
  chainName: string;
}

export default function WalletHeader({ chainName }: WalletHeaderProps) {
  const { logoutMutation } = useAuth();

  return (
    <div style={{
      padding: '20px',
      borderBottom: '1px solid #e5e7eb',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{
          width: '40px',
          height: '40px',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          borderRadius: '10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <Wallet size={24} color="white" />
        </div>
        <div>
          <h1 style={{ fontSize: '20px', fontWeight: 'bold', margin: 0 }}>Web Wallet</h1>
          <p style={{ fontSize: '12px', color: '#666', margin: 0 }}>{chainName}</p>
        </div>
      </div>
      <button
        onClick={() => logoutMutation.mutate()}
        style={{
          background: '#f3f4f6',
          border: 'none',
          borderRadius: '8px',
          padding: '8px',
          cursor: 'pointer',
          color: '#666'
        }}
      >
        <LogOut size={20} />
      </button>
    </div>
  );
} 