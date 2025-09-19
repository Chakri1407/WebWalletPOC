import { useState, useEffect, useCallback, useRef } from 'react';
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
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [provider, setProvider] = useState<ethers.JsonRpcProvider | null>(null);
  
  // Use refs to prevent unnecessary re-renders
  const loadingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const balanceUpdateIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize provider with error handling
  useEffect(() => {
    const initProvider = async () => {
      try {
        const rpcProvider = new ethers.JsonRpcProvider(HOLESKY_CONFIG.rpcUrls[0]);
        // Test the connection
        await rpcProvider.getNetwork();
        setProvider(rpcProvider);
      } catch (error) {
        console.error('Failed to connect to RPC provider:', error);
        // Fallback to backup RPC if available
        try {
          const fallbackProvider = new ethers.JsonRpcProvider('https://holesky.infura.io/v3/YOUR_INFURA_KEY');
          setProvider(fallbackProvider);
        } catch (fallbackError) {
          console.error('Fallback provider also failed:', fallbackError);
          setProvider(new ethers.JsonRpcProvider(HOLESKY_CONFIG.rpcUrls[0])); // Use original anyway
        }
      }
    };

    initProvider();
  }, []);

  // Load accounts when provider becomes available
  useEffect(() => {
    if (provider) {
      loadAccounts();
    }
  }, [provider]);

  // Optimized balance fetching with batching
  const fetchBalances = useCallback(async (accountsToUpdate: WalletAccount[]) => {
    if (!provider || accountsToUpdate.length === 0) return [];

    try {
      // Batch balance requests for better performance
      const balancePromises = accountsToUpdate.map(async (wallet) => {
        try {
          const balanceWei = await provider.getBalance(wallet.address);
          const balance = ethers.formatEther(balanceWei);
          return { ...wallet, balance };
        } catch (error) {
          console.warn(`Failed to fetch balance for ${wallet.address}:`, error);
          return { ...wallet, balance: '0.0' };
        }
      });

      const results = await Promise.allSettled(balancePromises);
      return results.map((result, index) => 
        result.status === 'fulfilled' 
          ? result.value 
          : { ...accountsToUpdate[index], balance: '0.0' }
      );
    } catch (error) {
      console.error('Error in batch balance fetch:', error);
      return accountsToUpdate.map(wallet => ({ ...wallet, balance: '0.0' }));
    }
  }, [provider]);

  const loadAccounts = useCallback(async () => {
    try {
      setIsLoading(true);
      
      // Clear any existing timeout
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
      }

      const walletsData = await ApiService.getWallets();
      
      if (walletsData.length === 0) {
        setAccounts([]);
        setActiveAccount(null);
        setIsInitialLoading(false);
        return;
      }

      // First, set accounts without balances for immediate UI update
      const accountsWithoutBalance: Account[] = walletsData.map(wallet => ({
        id: wallet.id,
        name: wallet.accountName,
        address: wallet.address,
        balance: '0.0', // Will be updated
        isActive: wallet.isActive
      }));

      setAccounts(accountsWithoutBalance);
      const active = accountsWithoutBalance.find(acc => acc.isActive) || accountsWithoutBalance[0];
      setActiveAccount(active);

      // Then fetch balances in the background
      const accountsWithBalance = await fetchBalances(walletsData);
      const formattedAccounts: Account[] = accountsWithBalance.map(wallet => ({
        id: wallet.id,
        name: wallet.accountName,
        address: wallet.address,
        balance: wallet.balance || '0.0',
        isActive: wallet.isActive
      }));

      setAccounts(formattedAccounts);
      const updatedActive = formattedAccounts.find(acc => acc.isActive) || formattedAccounts[0];
      setActiveAccount(updatedActive);

    } catch (error) {
      console.error('Error loading accounts:', error);
    } finally {
      setIsLoading(false);
      setIsInitialLoading(false);
    }
  }, [fetchBalances]);

  const switchAccount = useCallback(async (account: Account) => {
    try {
      setIsLoading(true);
      await ApiService.setActiveWallet(account.id);
      
      setActiveAccount(account);
      setAccounts(prev => prev.map(acc => ({ 
        ...acc, 
        isActive: acc.id === account.id 
      })));
      
      // Refresh balance for the new active account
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
    } finally {
      setIsLoading(false);
    }
  }, [provider]);

  const refreshBalance = useCallback(async () => {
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
  }, [activeAccount, provider]);

  // Enhanced auto-refresh that also checks for new received transactions
  useEffect(() => {
    if (!activeAccount || !provider) return;

    const startAutoRefresh = () => {
      if (balanceUpdateIntervalRef.current) {
        clearInterval(balanceUpdateIntervalRef.current);
      }

      balanceUpdateIntervalRef.current = setInterval(async () => {
        // Refresh ETH balance
        refreshBalance();
        
        // Check for new received transactions
        try {
          const currentBlock = await provider.getBlockNumber();
          const fromBlock = Math.max(0, currentBlock - 10); // Check last 10 blocks
          
          for (let blockNum = currentBlock; blockNum > fromBlock; blockNum--) {
            try {
              const block = await provider.getBlock(blockNum, true);
              if (!block?.transactions) continue;
              
              for (const txData of block.transactions) {
                if (typeof txData === 'string') continue;
                
                const tx = txData as ethers.TransactionResponse;
                
                // Check if this is a transaction TO our address (received)
                if (tx.to?.toLowerCase() === activeAccount.address.toLowerCase() &&
                    tx.from?.toLowerCase() !== activeAccount.address.toLowerCase()) {
                  
                  // Check if we already have this transaction
                  try {
                    const existingTxs = await ApiService.getTransactions(activeAccount.address);
                    const txExists = existingTxs.some(existingTx => existingTx.hash === tx.hash);
                    
                    if (!txExists) {
                      // Save the received transaction
                      await ApiService.saveTransaction(
                        activeAccount.address,
                        tx.hash,
                        activeAccount.address, // to (us)
                        tx.from, // from (sender)
                        ethers.formatEther(tx.value),
                        Math.floor(Date.now() / 1000),
                        'received'
                      );
                      
                      console.log('New received transaction detected and saved:', tx.hash);
                      
                      // Update status to confirmed since it's already in a block
                      await ApiService.updateTransactionStatus(tx.hash, 'confirmed');
                    }
                  } catch (saveError) {
                    console.warn('Error saving received transaction:', saveError);
                  }
                }
              }
            } catch (blockError) {
              continue;
            }
          }
        } catch (scanError) {
          console.warn('Error scanning for received transactions:', scanError);
        }
      }, 30000); // 30 seconds
    };

    startAutoRefresh();

    return () => {
      if (balanceUpdateIntervalRef.current) {
        clearInterval(balanceUpdateIntervalRef.current);
      }
    };
  }, [activeAccount, provider, refreshBalance]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
      }
      if (balanceUpdateIntervalRef.current) {
        clearInterval(balanceUpdateIntervalRef.current);
      }
    };
  }, []);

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