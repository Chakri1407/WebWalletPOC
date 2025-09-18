import { useState } from 'react';
import { ChevronDown, Plus } from 'lucide-react';

interface Account {
  id: string;
  name: string;
  address: string;
  balance: string;
  isActive: boolean;
}

interface AccountSelectorProps {
  accounts: Account[];
  activeAccount: Account | null;
  onSwitchAccount: (account: Account) => void;
  onShowCreateForm: () => void;
  onShowImportForm: () => void;
}

export default function AccountSelector({ 
  accounts, 
  activeAccount, 
  onSwitchAccount, 
  onShowCreateForm, 
  onShowImportForm 
}: AccountSelectorProps) {
  const [showDropdown, setShowDropdown] = useState(false);

  return (
    <div style={{ padding: '20px', borderBottom: '1px solid #e5e7eb' }}>
      <div
        onClick={() => setShowDropdown(!showDropdown)}
        style={{
          background: '#f9fafb',
          border: '2px solid #e5e7eb',
          borderRadius: '12px',
          padding: '16px',
          cursor: 'pointer',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          position: 'relative'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '32px',
            height: '32px',
            background: `linear-gradient(135deg, #${activeAccount?.address.slice(2, 8)} 0%, #${activeAccount?.address.slice(-6)} 100%)`,
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '12px',
            fontWeight: 'bold',
            color: 'white'
          }}>
            {activeAccount?.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <p style={{ fontSize: '16px', fontWeight: '600', margin: 0 }}>
              {activeAccount?.name || 'Account 1'}
            </p>
            <p style={{ fontSize: '12px', color: '#666', margin: 0, fontFamily: 'monospace' }}>
              {activeAccount?.address.slice(0, 6)}...{activeAccount?.address.slice(-4)}
            </p>
          </div>
        </div>
        <ChevronDown size={20} color="#666" />
      </div>

      {/* Account Dropdown */}
      {showDropdown && (
        <div style={{
          position: 'absolute',
          top: '140px',
          left: '20px',
          right: '20px',
          background: 'white',
          border: '1px solid #e5e7eb',
          borderRadius: '12px',
          boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
          zIndex: 100,
          maxHeight: '300px',
          overflowY: 'auto'
        }}>
          {accounts.map((account) => (
            <div
              key={account.id}
              onClick={() => {
                onSwitchAccount(account);
                setShowDropdown(false);
              }}
              style={{
                padding: '12px 16px',
                cursor: 'pointer',
                borderBottom: '1px solid #f3f4f6',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                backgroundColor: account.isActive ? '#f0f9ff' : 'transparent'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '28px',
                  height: '28px',
                  background: `linear-gradient(135deg, #${account.address.slice(2, 8)} 0%, #${account.address.slice(-6)} 100%)`,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '10px',
                  fontWeight: 'bold',
                  color: 'white'
                }}>
                  {account.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p style={{ fontSize: '14px', fontWeight: '500', margin: 0 }}>
                    {account.name}
                  </p>
                  <p style={{ fontSize: '11px', color: '#666', margin: 0, fontFamily: 'monospace' }}>
                    {account.address.slice(0, 6)}...{account.address.slice(-4)}
                  </p>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <p style={{ fontSize: '12px', fontWeight: '500', margin: 0 }}>
                  {parseFloat(account.balance).toFixed(4)} ETH
                </p>
                {account.isActive && (
                  <div style={{
                    width: '8px',
                    height: '8px',
                    background: '#10b981',
                    borderRadius: '50%'
                  }} />
                )}
              </div>
            </div>
          ))}
          
          {/* Add Account Button */}
          <div style={{ padding: '12px 16px', borderTop: '1px solid #e5e7eb' }}>
            <button
              onClick={() => {
                setShowDropdown(false);
                onShowCreateForm();
              }}
              style={{
                width: '100%',
                padding: '10px',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                border: 'none',
                borderRadius: '8px',
                color: 'white',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
            >
              <Plus size={16} />
              Create Account
            </button>
            <button
              onClick={() => {
                setShowDropdown(false);
                onShowImportForm();
              }}
              style={{
                width: '100%',
                padding: '10px',
                background: '#f3f4f6',
                border: 'none',
                borderRadius: '8px',
                color: '#374151',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                marginTop: '8px'
              }}
            >
              Import Account
            </button>
          </div>
        </div>
      )}
    </div>
  );
} 