import { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { useWalletData } from '../hooks/useWalletData';
import WalletHeader from './WalletHeader';
import AccountSelector from './AccountSelector';
import BalanceDisplay from './BalanceDisplay';
import ActionButtons from './ActionButtons';
import TokenList from './TokenList';
import CreateAccountModal from './modals/CreateAccountModal';
import ImportAccountModal from './modals/ImportAccountModal';
import SendModal from './modals/SendModal';
import ReceiveModal from './modals/ReceiveModal';
import TransactionHistoryModal from './modals/TransactionHistoryModal';
import TokenManagerModal from './modals/TokenManagerModal';
import SendTokenModal from './modals/SendTokenModal';
import TokenReceiveModal from './modals/TokenReceiveModal';

interface Token {
  id: string;
  contractAddress: string;
  symbol: string;
  name: string;
  decimals: number;
  balance: string;
  isVisible: boolean;
}

export default function EnhancedWallet() {
  const {
    accounts,
    activeAccount,
    isLoading,
    isInitialLoading,
    provider,
    loadAccounts,
    switchAccount,
    refreshBalance,
    HOLESKY_CONFIG
  } = useWalletData();

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showSendModal, setShowSendModal] = useState(false);
  const [showReceiveModal, setShowReceiveModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showTokenManagerModal, setShowTokenManagerModal] = useState(false);
  const [showSendTokenModal, setShowSendTokenModal] = useState(false);
  const [showTokenReceiveModal, setShowTokenReceiveModal] = useState(false);
  const [addressCopied, setAddressCopied] = useState(false);
  const [showTokenHistoryModal, setShowTokenHistoryModal] = useState(false);
  const [selectedToken, setSelectedToken] = useState<Token | null>(null);
  const [tokenRefreshTrigger, setTokenRefreshTrigger] = useState(0);

  const copyAddress = async () => {
    if (!activeAccount?.address) return;
    
    try {
      await navigator.clipboard.writeText(activeAccount.address);
      setAddressCopied(true);
      
      // Reset copied state after 2 seconds
      setTimeout(() => {
        setAddressCopied(false);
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
      
      setAddressCopied(true);
      setTimeout(() => {
        setAddressCopied(false);
      }, 2000);
    }
  };

  const handleSendToken = (token: Token) => {
    setSelectedToken(token);
    setShowSendTokenModal(true);
  };

  const handleReceiveToken = (token: Token) => {
    setSelectedToken(token);
    setShowTokenReceiveModal(true);
  };

  const handleTokenAdded = () => {
    // Refresh token list
    setTokenRefreshTrigger(prev => prev + 1);
  };

  const handleTokenTransactionSuccess = () => {
    // Refresh both ETH balance and token balances
    refreshBalance();
    setTokenRefreshTrigger(prev => prev + 1);
  };

  const handleShowTokenHistory = (token: Token) => {
    setSelectedToken(token);
    setShowTokenReceiveModal(false);
    setShowTokenHistoryModal(true);
  };

  // Show loading spinner while initially loading
  if (isInitialLoading) {
    return (
      <div style={{ 
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}>
        <div style={{
          background: 'white',
          borderRadius: '20px',
          padding: '40px',
          textAlign: 'center',
          maxWidth: '400px',
          width: '100%'
        }}>
          <div style={{
            width: '50px',
            height: '50px',
            border: '4px solid #f3f4f6',
            borderTop: '4px solid #667eea',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 20px'
          }}></div>
          <p style={{ color: '#666', fontSize: '16px' }}>Loading your wallet...</p>
        </div>
      </div>
    );
  } 

  if (!isInitialLoading && !activeAccount && accounts.length === 0) {
    return (
      <div style={{ 
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}>
        <div style={{
          background: 'white',
          borderRadius: '20px',
          padding: '40px',
          textAlign: 'center',
          maxWidth: '400px',
          width: '100%'
        }}>
          <h2 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '16px' }}>
            Create Your First Account
          </h2>
          <p style={{ color: '#666', marginBottom: '30px' }}>
            Get started by creating your first account to manage your crypto assets.
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            style={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              border: 'none',
              borderRadius: '12px',
              padding: '16px 32px',
              color: 'white',
              fontSize: '16px',
              fontWeight: '600',
              cursor: 'pointer',
              width: '100%',
              marginBottom: '12px'
            }}
          >
            Create Account
          </button>
          <button
            onClick={() => setShowImportModal(true)}
            style={{
              background: '#f3f4f6',
              border: '2px solid #e5e7eb',
              borderRadius: '12px',
              padding: '16px 32px',
              color: '#374151',
              fontSize: '16px',
              fontWeight: '600',
              cursor: 'pointer',
              width: '100%'
            }}
          >
            Import Account
          </button>
        </div>

        {/* Modals for first-time setup */}
        <CreateAccountModal 
          show={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onSuccess={loadAccounts}
        />
        <ImportAccountModal 
          show={showImportModal}
          onClose={() => setShowImportModal(false)}
          onSuccess={loadAccounts}
        />
      </div>
    );
  } 

  // Main wallet interface
  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      <div style={{
        maxWidth: '400px',
        margin: '0 auto',
        background: 'white',
        minHeight: '100vh',
        boxShadow: '0 0 50px rgba(0,0,0,0.1)',
        position: 'relative'
      }}>
        <WalletHeader chainName={HOLESKY_CONFIG.chainName} />
        
        <AccountSelector 
          accounts={accounts}
          activeAccount={activeAccount}
          onSwitchAccount={switchAccount}
          onShowCreateForm={() => setShowCreateModal(true)}
          onShowImportForm={() => setShowImportModal(true)}
        />

        <BalanceDisplay 
          balance={activeAccount?.balance || '0.0'}
          isLoading={isLoading}
          onRefresh={refreshBalance}
        />

        <ActionButtons 
          onSend={() => setShowSendModal(true)}
          onReceive={() => setShowReceiveModal(true)}
          onShowHistory={() => setShowHistoryModal(true)}
          isLoading={isLoading}
        />

        {/* Token List */}
        <TokenList 
          activeAccount={activeAccount}
          provider={provider}
          onSendToken={handleSendToken}
          onReceiveToken={handleReceiveToken}
          onManageTokens={() => setShowTokenManagerModal(true)}
          refreshTrigger={tokenRefreshTrigger}
        />

        {/* Account Address Display */}
        <div style={{ padding: '0 20px 20px' }}>
          <div style={{
            background: '#f9fafb',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            padding: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <div>
              <p style={{ fontSize: '12px', color: '#666', margin: '0 0 4px 0' }}>Your Address</p>
              <p style={{ 
                fontSize: '14px', 
                fontFamily: 'monospace', 
                margin: 0,
                wordBreak: 'break-all'
              }}>
                {activeAccount?.address}
              </p>
            </div>
            <button
              onClick={copyAddress}
              style={{
                background: addressCopied ? '#dcfce7' : 'none',
                border: 'none',
                cursor: 'pointer',
                color: addressCopied ? '#166534' : '#666',
                padding: '8px',
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                transition: 'all 0.2s ease'
              }}
              title={addressCopied ? 'Copied!' : 'Copy address'}
            >
              {addressCopied ? <Check size={16} /> : <Copy size={16} />}
            </button>
          </div>
        </div>

        {/* All Modals */}
        <CreateAccountModal 
          show={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            loadAccounts();
            setTimeout(refreshBalance, 500);
          }}
        />
        
        <ImportAccountModal 
          show={showImportModal}
          onClose={() => setShowImportModal(false)}
          onSuccess={() => {
            loadAccounts();
            setTimeout(refreshBalance, 500);
          }}
        />
        
        <SendModal 
          show={showSendModal}
          onClose={() => setShowSendModal(false)}
          onSuccess={() => {
            refreshBalance();
            loadAccounts();
          }}
          activeAccount={activeAccount}
          provider={provider}
        />
        
        <ReceiveModal 
          show={showReceiveModal}
          onClose={() => {
            setShowReceiveModal(false);
            setSelectedToken(null);
          }}
          activeAccount={activeAccount}
        />
        
        <TransactionHistoryModal 
          show={showHistoryModal}
          onClose={() => setShowHistoryModal(false)}
          activeAccount={activeAccount}
          provider={provider}
          blockExplorerUrl={HOLESKY_CONFIG.blockExplorerUrls[0]}
        />

        <TokenManagerModal 
          show={showTokenManagerModal}
          onClose={() => setShowTokenManagerModal(false)}
          onTokenAdded={handleTokenAdded}
          activeAccount={activeAccount}
          provider={provider}
        />

        <TokenReceiveModal 
          show={showTokenReceiveModal}
          onClose={() => {
            setShowTokenReceiveModal(false);
            setSelectedToken(null);
          }}
          activeAccount={activeAccount}
          token={selectedToken}
          onShowHistory={handleShowTokenHistory}
        />

        <TransactionHistoryModal 
          show={showTokenHistoryModal}
          onClose={() => {
            setShowTokenHistoryModal(false);
            setSelectedToken(null);
          }}
          activeAccount={activeAccount}
          provider={provider}
          blockExplorerUrl={HOLESKY_CONFIG.blockExplorerUrls[0]}
          token={selectedToken ? {
            contractAddress: selectedToken.contractAddress,
            symbol: selectedToken.symbol,
            name: selectedToken.name,
            decimals: selectedToken.decimals
          } : null}
        />

        <SendTokenModal 
          show={showSendTokenModal}
          onClose={() => {
            setShowSendTokenModal(false);
            setSelectedToken(null);
          }}
          onSuccess={handleTokenTransactionSuccess}
          activeAccount={activeAccount}
          provider={provider}
          token={selectedToken}
        />
      </div>
    </div>
  );
} 