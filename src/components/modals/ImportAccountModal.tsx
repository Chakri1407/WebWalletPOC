import { useState } from 'react';
import { ethers } from 'ethers';
import ApiService from '../../lib/api'; 

interface ImportAccountModalProps {
  show: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ImportAccountModal({ show, onClose, onSuccess }: ImportAccountModalProps) {
  const [accountName, setAccountName] = useState('');
  const [privateKey, setPrivateKey] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleImport = async () => {
    if (!accountName.trim() || !privateKey.trim() || !password.trim()) {
      alert('Please fill in all fields');
      return;
    }

    try {
      setIsLoading(true);
      
      // Validate private key
      new ethers.Wallet(privateKey.trim());
      
      await ApiService.createWallet(accountName.trim(), password.trim(), privateKey.trim());
      
      setAccountName('');
      setPrivateKey('');
      setPassword('');
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error importing account:', error);
      alert('Error importing account: ' + (error instanceof Error ? error.message : 'Invalid private key'));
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
          Import Account
        </h3>
        <input
          type="text"
          placeholder="Account name"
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
        <textarea
          placeholder="Enter your private key"
          value={privateKey}
          onChange={(e) => setPrivateKey(e.target.value)}
          style={{
            width: '100%',
            padding: '12px 16px',
            border: '2px solid #e5e7eb',
            borderRadius: '8px',
            fontSize: '14px',
            fontFamily: 'monospace',
            height: '80px',
            marginBottom: '16px',
            boxSizing: 'border-box',
            resize: 'vertical'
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
        <div style={{
          background: '#fef3c7',
          border: '1px solid #f59e0b',
          borderRadius: '8px',
          padding: '12px',
          marginBottom: '20px'
        }}>
          <p style={{ fontSize: '12px', color: '#92400e', margin: 0 }}>
            ⚠️ Never share your private key. It gives full access to your account.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            onClick={handleImport}
            disabled={isLoading}
            style={{
              flex: 1,
              padding: '12px',
              background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
              border: 'none',
              borderRadius: '8px',
              color: 'white',
              fontSize: '16px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            {isLoading ? 'Importing...' : 'Import'}
          </button>
          <button
            onClick={() => {
              onClose();
              setAccountName('');
              setPrivateKey('');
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