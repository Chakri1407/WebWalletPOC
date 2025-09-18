import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { Copy, QrCode } from 'lucide-react';
import { useAuth } from '../hooks/use-auth';
import ApiService, { WalletAccount, TransactionRecord } from '../lib/api';
import { QRGenerator } from '../lib/qr-generator';
import AccountManager from './AccountManager';

// Holesky testnet configuration
const HOLESKY_CONFIG = {
  chainId: '0x4268', // 17000 in hex
  chainName: 'Holesky',
  nativeCurrency: {
    name: 'Ethereum',
    symbol: 'ETH',
    decimals: 18,
  },
  rpcUrls: ['https://ethereum-holesky-rpc.publicnode.com'],
  blockExplorerUrls: ['https://holesky.etherscan.io'],
};

interface WalletState {
  balance: string;
  isConnected: boolean;
}

export default function EnhancedWallet() {
  const { user } = useAuth();
  const [wallet, setWallet] = useState<WalletState>({
    balance: '0.0',
    isConnected: false,
  });
  
  const [provider, setProvider] = useState<ethers.JsonRpcProvider | null>(null);
  const [accounts, setAccounts] = useState<WalletAccount[]>([]);
  const [activeAccount, setActiveAccount] = useState<WalletAccount | null>(null);
  const [sendToAddress, setSendToAddress] = useState('');
  const [sendAmount, setSendAmount] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [qrCodeData, setQrCodeData] = useState<string | null>(null);
  const [showQrCode, setShowQrCode] = useState(false);

  // Initialize provider
  useEffect(() => {
    const rpcProvider = new ethers.JsonRpcProvider(HOLESKY_CONFIG.rpcUrls[0]);
    setProvider(rpcProvider);
  }, []);

  // Load user accounts when user logs in
  useEffect(() => {
    if (user) {
      loadUserAccounts();
    }
  }, [user]);

  // Update wallet state when active account changes
  useEffect(() => {
    if (activeAccount && provider) {
      refreshBalance();
      loadTransactionHistory();
    }
  }, [activeAccount, provider]);

  const loadUserAccounts = async () => {
    if (!user) return;
    
    try {
      setIsLoading(true);
      const userAccounts = await ApiService.getWallets();
      setAccounts(userAccounts);
      
      // Set the first account as active if no active account is set
      if (userAccounts.length > 0 && !activeAccount) {
        const firstActiveAccount = userAccounts.find(acc => acc.isActive) || userAccounts[0];
        setActiveAccount(firstActiveAccount);
        setWallet(prev => ({ ...prev, isConnected: true }));
      }
    } catch (error) {
      console.error('Error loading accounts:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const createNewAccount = async (accountName: string) => {
    if (!user) return;
    
    try {
      setIsLoading(true);
      const newAccount = await ApiService.createWallet(accountName);
      
      setAccounts(prev => prev.map(acc => ({ ...acc, isActive: false })).concat([newAccount]));
      setActiveAccount(newAccount);
      setWallet(prev => ({ ...prev, isConnected: true }));
      
    } catch (error) {
      console.error('Error creating account:', error);
      alert('Error creating account. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const importAccount = async (accountName: string, privateKey: string) => {
    if (!user) return;
    
    try {
      setIsLoading(true);
      
      // Check if this address already exists for this user
      const importedWallet = new ethers.Wallet(privateKey.trim());
      const existingAccount = accounts.find(acc => 
        acc.address.toLowerCase() === importedWallet.address.toLowerCase()
      );
      
      if (existingAccount) {
        alert('This wallet address already exists in your accounts.');
        return;
      }
      
      const newAccount = await ApiService.createWallet(accountName, privateKey);
      
      setAccounts(prev => prev.map(acc => ({ ...acc, isActive: false })).concat([newAccount]));
      setActiveAccount(newAccount);
      setWallet(prev => ({ ...prev, isConnected: true }));
      
    } catch (error) {
      console.error('Error importing account:', error);
      alert('Invalid private key. Please check and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const selectAccount = async (account: WalletAccount) => {
    try {
      // Update database to set this account as active
      await ApiService.setActiveWallet(account.id);
      
      // Update local state
      setAccounts(prev => prev.map(acc => ({ ...acc, isActive: acc.id === account.id })));
      setActiveAccount({ ...account, isActive: true });
    } catch (error) {
      console.error('Error switching account:', error);
    }
  };

  const deleteAccount = async (accountId: number) => {
    try {
      await ApiService.deleteWallet(accountId);
      setAccounts(prev => prev.filter(acc => acc.id !== accountId));
      
      // If we deleted the active account, switch to another one
      if (activeAccount?.id === accountId) {
        const remainingAccounts = accounts.filter(acc => acc.id !== accountId);
        if (remainingAccounts.length > 0) {
          setActiveAccount(remainingAccounts[0]);
        } else {
          setActiveAccount(null);
          setWallet(prev => ({ ...prev, isConnected: false }));
        }
      }
    } catch (error) {
      console.error('Error deleting account:', error);
    }
  };

  // Rest of the wallet functions (refreshBalance, sendETH, etc.)
  const refreshBalance = async () => {
    if (!activeAccount?.address || !provider) return;

    try {
      setIsLoading(true);
      const balance = await provider.getBalance(activeAccount.address);
      setWallet(prev => ({ ...prev, balance: ethers.formatEther(balance) }));
    } catch (error) {
      console.error('Error refreshing balance:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const generateQRCode = async () => {
    if (!activeAccount?.address) return;
    
    try {
      setIsLoading(true);
      const qrData = await QRGenerator.generateAddressQR(activeAccount.address);
      setQrCodeData(qrData);
      setShowQrCode(true);
    } catch (error) {
      console.error('Error generating QR code:', error);
      alert('Error generating QR code');
    } finally {
      setIsLoading(false);
    }
  };

  const copyAddress = () => {
    if (activeAccount?.address) {
      navigator.clipboard.writeText(activeAccount.address);
      alert('Address copied to clipboard!');
    }
  };

  const sendETH = async () => {
    if (!activeAccount?.privateKey || !provider || !sendToAddress || !sendAmount || !user) {
      alert('Please fill in all fields');
      return;
    }

    if (!ethers.isAddress(sendToAddress)) {
      alert('Please enter a valid Ethereum address');
      return;
    }

    const amount = parseFloat(sendAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('Please enter a valid amount greater than 0');
      return;
    }

    try {
      setIsLoading(true);
      const senderWallet = new ethers.Wallet(activeAccount.privateKey, provider);
      
      const tx = await senderWallet.sendTransaction({
        to: sendToAddress,
        value: ethers.parseEther(sendAmount),
      });

      // Save transaction to database
      const newTransaction: Omit<TransactionRecord, '_id'> = {
        userId: user.id,
        walletAddress: activeAccount.address,
        hash: tx.hash,
        to: sendToAddress,
        from: activeAccount.address,
        value: sendAmount,
        timestamp: Date.now(),
        status: 'pending',
        type: 'sent'
      };
      
      await DatabaseService.saveTransaction(newTransaction);
      await loadTransactionHistory();

      alert(`Transaction sent! Hash: ${tx.hash}`);
      
      // Wait for confirmation and update status
      await tx.wait();
      await DatabaseService.updateTransactionStatus(tx.hash, 'confirmed');
      await loadTransactionHistory();
      await refreshBalance();
      
      setSendToAddress('');
      setSendAmount('');
    } catch (error) {
      console.error('Error sending ETH:', error);
      alert('Error sending transaction. Please check your balance and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const loadTransactionHistory = async () => {
    if (!user || !activeAccount) return;

    try {
      setIsLoadingHistory(true);
      const history = await DatabaseService.getUserTransactions(user.id, activeAccount.address);
      setTransactions(history);
    } catch (error) {
      console.error('Error loading transaction history:', error);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto card p-4 m-4">
        <p className="text-center text-gray-600">Please log in to access your wallet.</p>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto card p-4 m-4">
      <div className="text-center mb-4">
        <h1 className="text-2xl font-bold gradient-text">Web Wallet</h1>
        <p className="text-sm text-gray-600">Welcome, {user.username}!</p>
      </div>

      <div className="mb-4 glass p-2 rounded-lg">
        <p className="text-xs text-white font-semibold text-center">
          <strong>Network:</strong> {HOLESKY_CONFIG.chainName} Testnet
        </p>
      </div>

      {/* Account Manager */}
      <AccountManager
        accounts={accounts}
        activeAccount={activeAccount}
        onSelectAccount={selectAccount}
        onCreateAccount={createNewAccount}
        onImportAccount={importAccount}
        onDeleteAccount={deleteAccount}
        isLoading={isLoading}
      />

      {activeAccount && wallet.isConnected && (
        <div className="space-y-4 mt-6">
          {/* Wallet Info */}
          <div className="glass p-4 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-white">Active Account:</span>
              <button
                onClick={copyAddress}
                className="btn-secondary px-2 py-1 text-xs flex items-center gap-1"
              >
                <Copy className="w-3 h-3" />
                Copy
              </button>
            </div>
            <p className="text-xs font-mono bg-white/20 backdrop-blur-sm p-2 rounded-lg border border-white/30 break-all text-white">
              {activeAccount.address}
            </p>
            
            <div className="mt-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-white">Balance:</span>
                <button
                  onClick={refreshBalance}
                  disabled={isLoading}
                  className="text-white/80 hover:text-white text-xs underline"
                >
                  Refresh
                </button>
              </div>
              <p className="text-2xl font-black text-white bg-gradient-to-r from-yellow-400 via-pink-500 to-red-500 bg-clip-text text-transparent">
                {wallet.balance} ETH
              </p>
            </div>
          </div>

          {/* Send ETH */}
          <div>
            <h3 className="text-lg font-bold mb-3 text-gray-800">Send ETH</h3>
            <input
              type="text"
              placeholder="Recipient address"
              value={sendToAddress}
              onChange={(e) => setSendToAddress(e.target.value)}
              className="form-input mb-3"
            />
            <input
              type="number"
              step="0.001"
              placeholder="Amount (ETH)"
              value={sendAmount}
              onChange={(e) => setSendAmount(e.target.value)}
              className="form-input mb-3"
            />
            <button
              onClick={sendETH}
              disabled={isLoading}
              className="w-full btn-secondary text-base py-3 disabled:opacity-50"
            >
              {isLoading ? 'Sending...' : 'Send ETH'}
            </button>
          </div>

          {/* Receive with QR Code */}
          <div className="pt-4 mt-4 border-t border-gray-200">
            <h3 className="text-lg font-bold mb-3 text-gray-800">Receive ETH</h3>
            <p className="text-xs text-gray-600 mb-3 text-center">
              Share your address or QR code to receive ETH on Holesky testnet
            </p>
            <div className="glass p-3 rounded-lg">
              <p className="text-xs font-mono break-all text-white text-center">{activeAccount.address}</p>
            </div>
            
            <div className="flex gap-2 mt-3">
              <button
                onClick={copyAddress}
                className="flex-1 btn-primary py-2 text-sm flex items-center justify-center gap-2"
              >
                <Copy className="w-4 h-4" />
                Copy Address
              </button>
              <button
                onClick={generateQRCode}
                disabled={isLoading}
                className="flex-1 btn-secondary py-2 text-sm flex items-center justify-center gap-2"
              >
                <QrCode className="w-4 h-4" />
                QR Code
              </button>
            </div>

            {/* QR Code Modal */}
            {showQrCode && qrCodeData && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                <div className="bg-white p-6 rounded-lg max-w-sm w-full mx-4">
                  <h3 className="text-lg font-bold mb-4 text-center">Receive ETH</h3>
                  <div className="text-center">
                    <img src={qrCodeData} alt="QR Code" className="mx-auto mb-4" />
                    <p className="text-xs text-gray-600 mb-4">
                      Scan this QR code to send ETH to this address
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setShowQrCode(false)}
                        className="flex-1 btn-secondary py-2 text-sm"
                      >
                        Close
                      </button>
                      <button
                        onClick={copyAddress}
                        className="flex-1 btn-primary py-2 text-sm"
                      >
                        Copy Address
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Transaction History */}
          <div className="pt-4 mt-4 border-t border-gray-200">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-bold text-gray-800">Transaction History</h3>
              <div className="flex gap-2">
                <button
                  onClick={loadTransactionHistory}
                  disabled={isLoadingHistory}
                  className="text-purple-600 text-xs underline"
                >
                  {isLoadingHistory ? 'Loading...' : 'Refresh'}
                </button>
                <button
                  onClick={() => setShowHistory(!showHistory)}
                  className="text-purple-600 text-sm underline"
                >
                  {showHistory ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            
            {showHistory && (
              <div className="space-y-2">
                {transactions.length === 0 ? (
                  <p className="text-xs text-gray-500 text-center py-4">
                    {isLoadingHistory ? 'Loading transactions...' : 'No transactions yet'}
                  </p>
                ) : (
                  transactions.slice(0, 10).map((tx) => (
                    <div key={tx.hash} className="glass p-3 rounded-lg">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-white">
                          {tx.status === 'confirmed' ? '✅' : tx.status === 'pending' ? '⏳' : '❌'}
                          {tx.type === 'received' ? '📨 Received from' : '📤 Sent to'} {' '}
                          {tx.type === 'received' 
                            ? `${tx.from.slice(0, 8)}...${tx.from.slice(-6)}`
                            : `${tx.to.slice(0, 8)}...${tx.to.slice(-6)}`
                          }
                        </span>
                        <span className="text-xs text-white/80">
                          {tx.type === 'received' ? '+' : '-'}{tx.value} ETH
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-white/60">
                          {new Date(tx.timestamp).toLocaleDateString()} {new Date(tx.timestamp).toLocaleTimeString()}
                        </span>
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(tx.hash);
                              alert('Transaction hash copied!');
                            }}
                            className="text-xs text-purple-300 underline"
                          >
                            Copy Hash
                          </button>
                          <a
                            href={`${HOLESKY_CONFIG.blockExplorerUrls[0]}/tx/${tx.hash}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-blue-300 underline"
                          >
                            View
                          </a>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}