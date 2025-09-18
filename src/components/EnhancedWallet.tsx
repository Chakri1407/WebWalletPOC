import { useState } from 'react';
import { ethers } from 'ethers';
import { LogOut, Wallet, Key } from 'lucide-react';
import { useAuth } from '../hooks/use-auth';
import ApiService from '../lib/api';

export default function EnhancedWallet() {
  const { user, logoutMutation } = useAuth();
  const [importPrivateKey, setImportPrivateKey] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const handleCreateWallet = async () => {
    if (!user) return;
    
    try {
      setIsCreating(true);
      const accountName = `Account ${Date.now()}`;
      await ApiService.createWallet(accountName);
      alert('✅ New wallet created successfully!');
    } catch (error) {
      console.error('Error creating wallet:', error);
      alert('❌ Error creating wallet. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleImportWallet = async () => {
    if (!user || !importPrivateKey.trim()) {
      alert('Please enter a private key');
      return;
    }
    
    try {
      setIsImporting(true);
      
      // Validate private key format
      new ethers.Wallet(importPrivateKey.trim());
      
      const accountName = `Imported ${Date.now()}`;
      await ApiService.createWallet(accountName, importPrivateKey.trim());
      
      setImportPrivateKey('');
      alert('✅ Wallet imported successfully!');
    } catch (error) {
      console.error('Error importing wallet:', error);
      alert('❌ Invalid private key or import failed. Please try again.');
    } finally {
      setIsImporting(false);
    }
  };

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
      padding: '20px',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      {/* Logout Button */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'flex-end', 
        marginBottom: '30px' 
      }}>
        <button
          onClick={handleLogout}
          disabled={logoutMutation.isPending}
          style={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            border: 'none',
            borderRadius: '25px',
            padding: '12px 24px',
            color: 'white',
            fontSize: '16px',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 4px 15px rgba(0,0,0,0.2)',
            transition: 'all 0.3s ease'
          }}
          onMouseOver={(e) => (e.target as HTMLElement).style.transform = 'translateY(-2px)'}
          onMouseOut={(e) => (e.target as HTMLElement).style.transform = 'translateY(0)'}
        >
          <LogOut size={20} />
          Logout
        </button>
      </div>

      <div style={{
        maxWidth: '500px',
        margin: '0 auto',
        textAlign: 'center'
      }}>
        {/* Wallet Icon */}
        <div style={{
          backgroundColor: '#1a1a1a',
          borderRadius: '15px',
          padding: '15px',
          width: '60px',
          height: '60px',
          margin: '0 auto 30px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <Wallet size={30} color="white" />
        </div>

        {/* Web Wallet Title */}
        <h1 style={{
          background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          fontSize: '48px',
          fontWeight: 'bold',
          margin: '0 0 20px 0',
          letterSpacing: '-1px'
        }}>
          Web Wallet
        </h1>

        {/* Network Info */}
        <p style={{
          fontSize: '18px',
          color: '#1a1a1a',
          fontWeight: '600',
          marginBottom: '40px'
        }}>
          <strong>Network:</strong> Holesky Testnet
        </p>

        {/* Create New Wallet Button */}
        <button
          onClick={handleCreateWallet}
          disabled={isCreating}
          style={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            border: 'none',
            borderRadius: '25px',
            padding: '18px 36px',
            color: 'white',
            fontSize: '18px',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
            width: '100%',
            marginBottom: '40px',
            boxShadow: '0 6px 20px rgba(0,0,0,0.15)',
            transition: 'all 0.3s ease'
          }}
          onMouseOver={(e) => (e.target as HTMLElement).style.transform = 'translateY(-3px)'}
          onMouseOut={(e) => (e.target as HTMLElement).style.transform = 'translateY(0)'}
        >
          <Wallet size={24} />
          {isCreating ? 'Creating...' : 'Create New Wallet'}
        </button>

        {/* Import Section */}
        <div style={{
          textAlign: 'left',
          marginBottom: '30px'
        }}>
          {/* Key Icon */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '20px'
          }}>
            <Key size={24} color="#1a1a1a" />
            <h2 style={{
              fontSize: '24px',
              fontWeight: 'bold',
              color: '#1a1a1a',
              margin: 0
            }}>
              Import Existing Wallet
            </h2>
          </div>

          {/* Private Key Input */}
          <input
            type="password"
            placeholder="Enter your private key"
            value={importPrivateKey}
            onChange={(e) => setImportPrivateKey(e.target.value)}
            style={{
              width: '100%',
              padding: '16px 20px',
              borderRadius: '15px',
              border: '2px solid #e1e5e9',
              fontSize: '16px',
              marginBottom: '20px',
              outline: 'none',
              backgroundColor: 'white',
              boxSizing: 'border-box',
              transition: 'border-color 0.3s ease'
            }}
            onFocus={(e) => e.target.style.borderColor = '#667eea'}
            onBlur={(e) => e.target.style.borderColor = '#e1e5e9'}
          />
        </div>

        {/* Import Wallet Button */}
        <button
          onClick={handleImportWallet}
          disabled={isImporting || !importPrivateKey.trim()}
          style={{
            background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
            border: 'none',
            borderRadius: '25px',
            padding: '16px 36px',
            color: 'white',
            fontSize: '18px',
            fontWeight: '600',
            cursor: importPrivateKey.trim() ? 'pointer' : 'not-allowed',
            width: '100%',
            boxShadow: '0 6px 20px rgba(0,0,0,0.15)',
            transition: 'all 0.3s ease',
            opacity: importPrivateKey.trim() ? 1 : 0.6
          }}
          onMouseOver={(e) => {
            if (importPrivateKey.trim()) {
              (e.target as HTMLElement).style.transform = 'translateY(-2px)'
            }
          }}
          onMouseOut={(e) => (e.target as HTMLElement).style.transform = 'translateY(0)'}
        >
          {isImporting ? 'Importing...' : 'Import Wallet'}
        </button>
      </div>
    </div>
  );
}