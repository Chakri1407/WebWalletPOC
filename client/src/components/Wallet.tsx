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
    <div className="max-w-md mx-auto bg-white shadow-lg rounded-lg p-6">
      <div className="flex items-center gap-2 mb-6">
        <LucideWallet className="w-6 h-6 text-blue-600" />
        <h1 className="text-2xl font-bold text-gray-800">Web Wallet</h1>
      </div>

      <div className="mb-4 p-3 bg-blue-50 rounded-lg">
        <p className="text-sm text-blue-700">
          <strong>Network:</strong> {HOLESKY_CONFIG.chainName} Testnet
        </p>
      </div>

      {!wallet.isConnected ? (
        <div className="space-y-4">
          <button
            onClick={createWallet}
            disabled={isLoading}
            className="w-full bg-blue-600 text-white p-3 rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <LucideWallet className="w-4 h-4" />
            {isLoading ? 'Creating...' : 'Create New Wallet'}
          </button>

          <div className="border-t pt-4">
            <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
              <Key className="w-4 h-4" />
              Import Wallet
            </h3>
            <input
              type="password"
              placeholder="Enter private key"
              value={importPrivateKey}
              onChange={(e) => setImportPrivateKey(e.target.value)}
              className="w-full p-2 border rounded-lg mb-2"
            />
            <button
              onClick={importWallet}
              disabled={isLoading}
              className="w-full bg-green-600 text-white p-2 rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              {isLoading ? 'Importing...' : 'Import Wallet'}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Wallet Info */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-600">Address:</span>
              <button
                onClick={copyAddress}
                className="text-blue-600 hover:text-blue-800 flex items-center gap-1"
              >
                <Copy className="w-3 h-3" />
                Copy
              </button>
            </div>
            <p className="text-sm font-mono bg-white p-2 rounded border break-all">
              {wallet.address}
            </p>
            
            <div className="mt-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-600">Balance:</span>
                <button
                  onClick={refreshBalance}
                  disabled={isLoading}
                  className="text-blue-600 hover:text-blue-800 text-sm"
                >
                  Refresh
                </button>
              </div>
              <p className="text-xl font-bold text-gray-800">
                {wallet.balance} ETH
              </p>
            </div>
          </div>

          {/* Send ETH */}
          <div className="border-t pt-4">
            <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
              <Send className="w-4 h-4" />
              Send ETH
            </h3>
            <input
              type="text"
              placeholder="Recipient address"
              value={sendToAddress}
              onChange={(e) => setSendToAddress(e.target.value)}
              className="w-full p-2 border rounded-lg mb-2"
            />
            <input
              type="number"
              step="0.001"
              placeholder="Amount (ETH)"
              value={sendAmount}
              onChange={(e) => setSendAmount(e.target.value)}
              className="w-full p-2 border rounded-lg mb-2"
            />
            <button
              onClick={sendETH}
              disabled={isLoading}
              className="w-full bg-orange-600 text-white p-2 rounded-lg hover:bg-orange-700 disabled:opacity-50"
            >
              {isLoading ? 'Sending...' : 'Send ETH'}
            </button>
          </div>

          {/* Receive */}
          <div className="border-t pt-4">
            <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
              <Download className="w-4 h-4" />
              Receive ETH
            </h3>
            <p className="text-sm text-gray-600 mb-2">
              Share your address to receive ETH on Holesky testnet:
            </p>
            <div className="bg-white border p-2 rounded-lg">
              <p className="text-sm font-mono break-all">{wallet.address}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}