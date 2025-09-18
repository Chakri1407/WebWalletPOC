import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { Wallet as LucideWallet, Send, Download, Copy, Key } from 'lucide-react';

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
        const balance = await walletWithProvider.provider.getBalance(newWallet.address);
        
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
        const balance = await walletWithProvider.provider.getBalance(importedWallet.address);
        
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

      alert(`Transaction sent! Hash: ${tx.hash}`);
      
      // Wait for confirmation and refresh balance
      await tx.wait();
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
    <div className="max-w-md mx-auto card p-8 m-4">
      <div className="flex items-center gap-3 mb-8 justify-center">
        <div className="floating">
          <LucideWallet className="w-8 h-8 text-purple-600" />
        </div>
        <h1 className="text-3xl font-bold gradient-text">Web Wallet</h1>
      </div>

      <div className="mb-6 glass p-4 rounded-2xl">
        <p className="text-sm text-white font-semibold text-center">
          <strong>🌐 Network:</strong> {HOLESKY_CONFIG.chainName} Testnet
        </p>
      </div>

      {!wallet.isConnected ? (
        <div className="space-y-4">
          <button
            onClick={createWallet}
            disabled={isLoading}
            className="w-full btn-primary flex items-center justify-center gap-2 text-lg py-4 disabled:opacity-50"
          >
            <LucideWallet className="w-5 h-5" />
            {isLoading ? 'Creating...' : '✨ Create New Wallet'}
          </button>

          <div className="mt-6 pt-6 border-t border-gray-200">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-3 text-gray-800">
              <div className="p-2 bg-gradient-to-r from-green-400 to-blue-500 rounded-full">
                <Key className="w-5 h-5 text-white" />
              </div>
              Import Existing Wallet
            </h3>
            <input
              type="password"
              placeholder="🔑 Enter your private key"
              value={importPrivateKey}
              onChange={(e) => setImportPrivateKey(e.target.value)}
              className="form-input mb-4"
            />
            <button
              onClick={importWallet}
              disabled={isLoading}
              className="w-full btn-success text-lg py-4 disabled:opacity-50"
            >
              {isLoading ? '⏳ Importing...' : '📥 Import Wallet'}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Wallet Info */}
          <div className="glass p-6 rounded-2xl">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold text-white">💳 Wallet Address:</span>
              <button
                onClick={copyAddress}
                className="btn-secondary px-3 py-2 text-sm flex items-center gap-2"
              >
                <Copy className="w-3 h-3" />
                Copy
              </button>
            </div>
            <p className="text-sm font-mono bg-white/20 backdrop-blur-sm p-3 rounded-xl border border-white/30 break-all text-white">
              {wallet.address}
            </p>
            
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold text-white">💰 Balance:</span>
                <button
                  onClick={refreshBalance}
                  disabled={isLoading}
                  className="text-white/80 hover:text-white text-sm underline"
                >
                  🔄 Refresh
                </button>
              </div>
              <p className="text-3xl font-black text-white bg-gradient-to-r from-yellow-400 via-pink-500 to-red-500 bg-clip-text text-transparent">
                {wallet.balance} ETH
              </p>
            </div>
          </div>

          {/* Send ETH */}
          <div className="pt-4">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-3 text-gray-800">
              <div className="p-2 bg-gradient-to-r from-orange-400 to-pink-500 rounded-full">
                <Send className="w-5 h-5 text-white" />
              </div>
              Send ETH
            </h3>
            <input
              type="text"
              placeholder="🎯 Recipient address"
              value={sendToAddress}
              onChange={(e) => setSendToAddress(e.target.value)}
              className="form-input mb-4"
            />
            <input
              type="number"
              step="0.001"
              placeholder="💎 Amount (ETH)"
              value={sendAmount}
              onChange={(e) => setSendAmount(e.target.value)}
              className="form-input mb-4"
            />
            <button
              onClick={sendETH}
              disabled={isLoading}
              className="w-full btn-secondary text-lg py-4 disabled:opacity-50"
            >
              {isLoading ? '🚀 Sending...' : '💸 Send ETH'}
            </button>
          </div>

          {/* Receive */}
          <div className="pt-6 mt-6 border-t border-gray-200">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-3 text-gray-800">
              <div className="p-2 bg-gradient-to-r from-green-400 to-cyan-500 rounded-full">
                <Download className="w-5 h-5 text-white" />
              </div>
              Receive ETH
            </h3>
            <p className="text-sm text-gray-600 mb-4 text-center">
              💡 Share your address to receive ETH on Holesky testnet
            </p>
            <div className="glass p-4 rounded-2xl">
              <p className="text-sm font-mono break-all text-white text-center">{wallet.address}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}