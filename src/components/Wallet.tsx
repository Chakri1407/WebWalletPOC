import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { Copy } from 'lucide-react';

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
  address: string | null;
  balance: string;
  privateKey: string | null;
  isConnected: boolean;
}

interface Transaction {
  hash: string;
  to: string;
  value: string;
  timestamp: number;
  status: 'pending' | 'confirmed' | 'failed';
}

export default function Wallet() {
  const [wallet, setWallet] = useState<WalletState>({
    address: null,
    balance: '0.0',
    privateKey: null,
    isConnected: false,
  });
  
  const [provider, setProvider] = useState<ethers.JsonRpcProvider | null>(null);
  const [sendToAddress, setSendToAddress] = useState('');
  const [sendAmount, setSendAmount] = useState('');
  const [importPrivateKey, setImportPrivateKey] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // Initialize provider on component mount
  useEffect(() => {
    const rpcProvider = new ethers.JsonRpcProvider(HOLESKY_CONFIG.rpcUrls[0]);
    setProvider(rpcProvider);
  }, []);

  // Create new wallet
  const createWallet = async () => {
    try {
      setIsLoading(true);
      const newWallet = ethers.Wallet.createRandom();
      
      if (provider) {
        const walletWithProvider = newWallet.connect(provider);
        const balance = await walletWithProvider.provider!.getBalance(newWallet.address);
        
        setWallet({
          address: newWallet.address,
          balance: ethers.formatEther(balance),
          privateKey: newWallet.privateKey,
          isConnected: true,
        });
      }
    } catch (error) {
      console.error('Error creating wallet:', error);
      alert('Error creating wallet. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Import wallet from private key
  const importWallet = async () => {
    if (!importPrivateKey.trim()) {
      alert('Please enter a private key');
      return;
    }

    try {
      setIsLoading(true);
      const importedWallet = new ethers.Wallet(importPrivateKey.trim());
      
      if (provider) {
        const walletWithProvider = importedWallet.connect(provider);
        const balance = await walletWithProvider.provider!.getBalance(importedWallet.address);
        
        setWallet({
          address: importedWallet.address,
          balance: ethers.formatEther(balance),
          privateKey: importedWallet.privateKey,
          isConnected: true,
        });
        setImportPrivateKey('');
      }
    } catch (error) {
      console.error('Error importing wallet:', error);
      alert('Invalid private key. Please check and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Refresh balance
  const refreshBalance = async () => {
    if (!wallet.address || !provider) return;

    try {
      setIsLoading(true);
      const balance = await provider.getBalance(wallet.address);
      setWallet(prev => ({ ...prev, balance: ethers.formatEther(balance) }));
    } catch (error) {
      console.error('Error refreshing balance:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Send ETH
  const sendETH = async () => {
    if (!wallet.privateKey || !provider || !sendToAddress || !sendAmount) {
      alert('Please fill in all fields');
      return;
    }

    // Validate recipient address
    if (!ethers.isAddress(sendToAddress)) {
      alert('Please enter a valid Ethereum address');
      return;
    }

    // Validate amount
    const amount = parseFloat(sendAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('Please enter a valid amount greater than 0');
      return;
    }

    try {
      setIsLoading(true);
      const senderWallet = new ethers.Wallet(wallet.privateKey, provider);
      
      const tx = await senderWallet.sendTransaction({
        to: sendToAddress,
        value: ethers.parseEther(sendAmount),
      });

      // Add transaction to history
      const newTransaction: Transaction = {
        hash: tx.hash,
        to: sendToAddress,
        value: sendAmount,
        timestamp: Date.now(),
        status: 'pending'
      };
      setTransactions(prev => [newTransaction, ...prev]);

      alert(`Transaction sent! Hash: ${tx.hash}`);
      
      // Wait for confirmation and refresh balance
      await tx.wait();
      
      // Update transaction status
      setTransactions(prev => 
        prev.map(t => 
          t.hash === tx.hash ? { ...t, status: 'confirmed' } : t
        )
      );
      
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

  // Copy address to clipboard
  const copyAddress = () => {
    if (wallet.address) {
      navigator.clipboard.writeText(wallet.address);
      alert('Address copied to clipboard!');
    }
  };

  return (
    <div className="max-w-md mx-auto card p-4 m-4">
      <div className="text-center mb-4">
        <h1 className="text-2xl font-bold gradient-text">Web Wallet</h1>
      </div>

      <div className="mb-4 glass p-2 rounded-lg">
        <p className="text-xs text-white font-semibold text-center">
          <strong>Network:</strong> {HOLESKY_CONFIG.chainName} Testnet
        </p>
      </div>

      {!wallet.isConnected ? (
        <div className="space-y-3">
          <button
            onClick={createWallet}
            disabled={isLoading}
            className="w-full btn-primary text-base py-3 disabled:opacity-50"
          >
            {isLoading ? 'Creating...' : 'Create New Wallet'}
          </button>

          <div className="mt-4 pt-4 border-t border-gray-200">
            <h3 className="text-lg font-bold mb-3 text-gray-800">
              Import Existing Wallet
            </h3>
            <input
              type="password"
              placeholder="Enter your private key"
              value={importPrivateKey}
              onChange={(e) => setImportPrivateKey(e.target.value)}
              className="form-input mb-3"
            />
            <button
              onClick={importWallet}
              disabled={isLoading}
              className="w-full btn-success text-base py-3 disabled:opacity-50"
            >
              {isLoading ? 'Importing...' : 'Import Wallet'}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Wallet Info */}
          <div className="glass p-4 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-white">Wallet Address:</span>
              <button
                onClick={copyAddress}
                className="btn-secondary px-2 py-1 text-xs flex items-center gap-1"
              >
                <Copy className="w-3 h-3" />
                Copy
              </button>
            </div>
            <p className="text-xs font-mono bg-white/20 backdrop-blur-sm p-2 rounded-lg border border-white/30 break-all text-white">
              {wallet.address}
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
            <h3 className="text-lg font-bold mb-3 text-gray-800">
              Send ETH
            </h3>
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

          {/* Receive */}
          <div className="pt-4 mt-4 border-t border-gray-200">
            <h3 className="text-lg font-bold mb-3 text-gray-800">
              Receive ETH
            </h3>
            <p className="text-xs text-gray-600 mb-3 text-center">
              Share your address to receive ETH on Holesky testnet
            </p>
            <div className="glass p-3 rounded-lg">
              <p className="text-xs font-mono break-all text-white text-center">{wallet.address}</p>
            </div>
            <button
              onClick={copyAddress}
              className="w-full btn-primary mt-3 py-2 text-sm flex items-center justify-center gap-2"
            >
              <Copy className="w-4 h-4" />
              Copy Address
            </button>
          </div>

          {/* Transaction History */}
          <div className="pt-4 mt-4 border-t border-gray-200">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-bold text-gray-800">
                Transaction History
              </h3>
              <button
                onClick={() => setShowHistory(!showHistory)}
                className="text-purple-600 text-sm underline"
              >
                {showHistory ? 'Hide' : 'Show'}
              </button>
            </div>
            
            {showHistory && (
              <div className="space-y-2">
                {transactions.length === 0 ? (
                  <p className="text-xs text-gray-500 text-center py-4">
                    No transactions yet
                  </p>
                ) : (
                  transactions.slice(0, 5).map((tx) => (
                    <div key={tx.hash} className="glass p-3 rounded-lg">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-white">
                          {tx.status === 'confirmed' ? '✅' : tx.status === 'pending' ? '⏳' : '❌'}
                          Send to {tx.to.slice(0, 8)}...{tx.to.slice(-6)}
                        </span>
                        <span className="text-xs text-white/80">
                          {tx.value} ETH
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-white/60">
                          {new Date(tx.timestamp).toLocaleDateString()}
                        </span>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(tx.hash);
                            alert('Transaction hash copied!');
                          }}
                          className="text-xs text-purple-300 underline"
                        >
                          Copy Hash
                        </button>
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