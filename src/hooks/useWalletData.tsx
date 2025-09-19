import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import ApiService, { WalletAccount } from '../lib/api';

interface Account {
  id: string;
  name: string;
  address: string;
  balance: string;
  isActive: boolean;
}

const HOLESKY_CONFIG = {
  chainId: '0x4268',
  chainName: 'Holesky Testnet',
  nativeCurrency: { name: 'Ethereum', symbol: 'ETH', decimals: 18 },
  rpcUrls: ['https://ethereum-holesky-rpc.publicnode.com'],
  blockExplorerUrls: ['https://holesky.etherscan.io'],
};

export const useWalletData = () => {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [activeAccount, setActiveAccount] = useState<Account | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true); // Add this
  const [provider, setProvider] = useState<ethers.JsonRpcProvider | null>(null);

  // Initialize provider
  useEffect(() => {
    const rpcProvider = new ethers.JsonRpcProvider(HOLESKY_CONFIG.rpcUrls[0]);
    setProvider(rpcProvider);
  }, []);

  // Load accounts when provider becomes available
  useEffect(() => {
    if (provider) {
      loadAccounts();
    }
  }, [provider]);

  const loadAccounts = async () => {
    try {
      setIsLoading(true);
      const walletsData = await ApiService.getWallets();
      
      const accountsData: Account[] = [];
      for (const wallet of walletsData) {
        let balance = '0.0';
        try {
          if (provider) {
            const balanceWei = await provider.getBalance(wallet.address);
            balance = ethers.formatEther(balanceWei);
          }
        } catch (error) {
          console.error('Error fetching balance for', wallet.address, error);
        }
        
        accountsData.push({
          id: wallet.id,
          name: wallet.accountName,
          address: wallet.address,
          balance,
          isActive: wallet.isActive
        });
      }
      
      setAccounts(accountsData);
      const active = accountsData.find(acc => acc.isActive);
      setActiveAccount(active || accountsData[0] || null);
    } catch (error) {
      console.error('Error loading accounts:', error);
      alert('Failed to load accounts: ' + (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setIsLoading(false);
      setIsInitialLoading(false); // Add this
    }
  };

  const switchAccount = async (account: Account) => {
    try {
      setIsLoading(true);
      await ApiService.setActiveWallet(account.id);
      
      setActiveAccount(account);
      setAccounts(prev => prev.map(acc => ({ 
        ...acc, 
        isActive: acc.id === account.id 
      })));
      
      // Refresh balance
      if (provider) {
        try {
          const balanceWei = await provider.getBalance(account.address);
          const balance = ethers.formatEther(balanceWei);
          
          setActiveAccount(prev => prev ? { ...prev, balance } : null);
          setAccounts(prev => prev.map(acc => 
            acc.id === account.id ? { ...acc, balance } : acc
          ));
        } catch (balanceError) {
          console.error('Error fetching balance:', balanceError);
        }
      }
    } catch (error) {
      console.error('Error switching account:', error);
      alert('Failed to switch account. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const refreshBalance = async () => {
    if (!activeAccount || !provider) return;
    
    try {
      setIsLoading(true);
      const balanceWei = await provider.getBalance(activeAccount.address);
      const balance = ethers.formatEther(balanceWei);
      
      setActiveAccount(prev => prev ? { ...prev, balance } : null);
      setAccounts(prev => prev.map(acc => 
        acc.id === activeAccount.id ? { ...acc, balance } : acc
      ));
    } catch (error) {
      console.error('Error refreshing balance:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return {
    accounts,
    activeAccount,
    isLoading,
    isInitialLoading, 
    provider,
    loadAccounts,
    switchAccount,
    refreshBalance,
    HOLESKY_CONFIG
  };
}; 