import { useState } from 'react';
import ApiService from '../../lib/api'; 

interface CreateAccountModalProps {
  show: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function CreateAccountModal({ show, onClose, onSuccess }: CreateAccountModalProps) {
  const [accountName, setAccountName] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleCreate = async () => {
    if (!accountName.trim() || !password.trim()) {
      alert('Please enter account name and password');
      return;
    }

    try {
      setIsLoading(true);
      await ApiService.createWallet(accountName.trim(), password);
      
      setAccountName('');
      setPassword('');
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error creating account:', error);
      alert('Error creating account: ' + (error instanceof Error ? error.message : 'Please try again'));
    } finally {
      setIsLoading(false);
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
        maxWidth: '400px'
      }}>
        <h3 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '20px' }}>
          Create New Account
        </h3>
        <input
          type="text"
          placeholder="Account name (e.g., Trading Account)"
          value={accountName}
          onChange={(e) => setAccountName(e.target.value)}
          style={{
            width: '100%',
            padding: '12px 16px',
            border: '2px solid #e5e7eb',
            borderRadius: '8px',
            fontSize: '16px',
            marginBottom: '16px',
            boxSizing: 'border-box'
          }}
        />
        <input
          type="password"
          placeholder="Password (to encrypt account)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{
            width: '100%',
            padding: '12px 16px',
            border: '2px solid #e5e7eb',
            borderRadius: '8px',
            fontSize: '16px',
            marginBottom: '20px',
            boxSizing: 'border-box'
          }}
        />
        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            onClick={handleCreate}
            disabled={isLoading}
            style={{
              flex: 1,
              padding: '12px',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              border: 'none',
              borderRadius: '8px',
              color: 'white',
              fontSize: '16px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            {isLoading ? 'Creating...' : 'Create'}
          </button>
          <button
            onClick={() => {
              onClose();
              setAccountName('');
              setPassword('');
            }}
            style={{
              flex: 1,
              padding: '12px',
              background: '#f3f4f6',
              border: 'none',
              borderRadius: '8px',
              color: '#374151',
              fontSize: '16px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
} 