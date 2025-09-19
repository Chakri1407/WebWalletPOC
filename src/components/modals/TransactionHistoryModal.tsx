import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { RefreshCw, History, ArrowDownLeft, ArrowUpRight, X } from 'lucide-react';
import ApiService from '../../lib/api';

interface Transaction {
  id: string;
  hash: string;
  to: string;
  from: string;
  value: string;
  timestamp: number;
  status: 'pending' | 'confirmed' | 'failed';
  type: 'sent' | 'received';
  block_number?: number;
  token_address?: string;
  token_symbol?: string;
  token_decimals?: number;
}

interface Account {
  id: string;
  name: string;
  address: string;
  balance: string;
  isActive: boolean;
}

interface TransactionHistoryModalProps {
  show: boolean;
  onClose: () => void;
  activeAccount: Account | null;
  provider: ethers.JsonRpcProvider | null;
  blockExplorerUrl: string;
  token?: {
    contractAddress: string;
    symbol: string;
    name: string;
    decimals: number;
  } | null;
}

export default function TransactionHistoryModal({ 
  show, 
  onClose, 
  activeAccount, 
  provider, 
  blockExplorerUrl,
  token = null
}: TransactionHistoryModalProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (show && activeAccount) {
      fetchTransactions();
    }
  }, [show, activeAccount, token]);

  const fetchTransactions = async () => {
    if (!activeAccount || !provider) return;

    try {
      setIsLoading(true);
      
      // First, try to get transactions from database
      let dbTransactions: Transaction[] = [];
      try {
        const dbTxs = await ApiService.getTransactions(
          activeAccount.address, 
          token?.contractAddress
        );
        
        dbTransactions = dbTxs.map(tx => ({
          id: tx.id,
          hash: tx.hash,
          to: tx.to,
          from: tx.from,
          value: tx.value,
          timestamp: typeof tx.timestamp === 'number' ? tx.timestamp * 1000 : Date.now(),
          status: tx.status,
          type: tx.type,
          block_number: tx.block_number,
          token_address: token?.contractAddress,
          token_symbol: token?.symbol,
          token_decimals: token?.decimals
        }));
      } catch (dbError) {
        console.warn('Database transactions not available:', dbError);
      }

      // If no database transactions, try blockchain scanning (simplified)
      let blockchainTxs: Transaction[] = [];
      if (dbTransactions.length === 0) {
        try {
          blockchainTxs = await scanRecentBlocks();
        } catch (scanError) {
          console.warn('Blockchain scanning failed:', scanError);
        }
      }

      const allTxs = [...dbTransactions, ...blockchainTxs];
      
      // Remove duplicates based on hash
      const uniqueTxs = allTxs.filter((tx, index, self) => 
        index === self.findIndex(t => t.hash === tx.hash)
      );
      
      // Sort by timestamp (newest first)
      uniqueTxs.sort((a, b) => b.timestamp - a.timestamp);
      
      setTransactions(uniqueTxs.slice(0, 50)); // Limit to 50 transactions
      
    } catch (error) {
      console.error('Error fetching transaction history:', error);
      setTransactions([]);
    } finally {
      setIsLoading(false);
    }
  };

  const scanRecentBlocks = async (): Promise<Transaction[]> => {
    if (!provider || !activeAccount) return [];

    try {
      const currentBlock = await provider.getBlockNumber();
      const startBlock = Math.max(0, currentBlock - 100); // Scan last 100 blocks only
      
      console.log(`Scanning blocks ${startBlock} to ${currentBlock}`);
      
      const transactions: Transaction[] = [];
      
      // Scan blocks in smaller batches to avoid rate limits
      for (let blockNum = currentBlock; blockNum > startBlock && transactions.length < 20; blockNum -= 5) {
        try {
          // Get multiple blocks in parallel (but limited to avoid rate limits)
          const blockPromises = [];
          for (let i = 0; i < 5 && (blockNum - i) > startBlock; i++) {
            blockPromises.push(provider.getBlock(blockNum - i, true));
          }
          
          const blocks = await Promise.allSettled(blockPromises);
          
          for (const blockResult of blocks) {
            if (blockResult.status !== 'fulfilled' || !blockResult.value) continue;
            
            const block = blockResult.value;
            if (!block.transactions) continue;
            
            for (const txData of block.transactions) {
              if (typeof txData === 'string') continue;
              
              const tx = txData as ethers.TransactionResponse;
              
              if (!token) {
                // ETH transactions
                if (tx.to?.toLowerCase() === activeAccount.address.toLowerCase() ||
                    tx.from?.toLowerCase() === activeAccount.address.toLowerCase()) {
                  
                  const isReceived = tx.to?.toLowerCase() === activeAccount.address.toLowerCase();
                  
                  transactions.push({
                    id: `blockchain-eth-${tx.hash}`,
                    hash: tx.hash,
                    to: tx.to || '',
                    from: tx.from,
                    value: ethers.formatEther(tx.value),
                    timestamp: block.timestamp * 1000,
                    status: 'confirmed',
                    type: isReceived ? 'received' : 'sent',
                    block_number: block.number
                  });
                }
              }
              
              if (transactions.length >= 20) break;
            }
            
            if (transactions.length >= 20) break;
          }
        } catch (batchError) {
          console.warn(`Error scanning block batch starting at ${blockNum}:`, batchError);
          continue;
        }
      }
      
      console.log(`Found ${transactions.length} transactions from blockchain`);
      return transactions;
      
    } catch (error) {
      console.error('Error in blockchain scan:', error);
      return [];
    }
  };

  const formatTransactionValue = (tx: Transaction) => {
    const symbol = tx.token_symbol || 'ETH';
    const value = parseFloat(tx.value).toFixed(6);
    const sign = tx.type === 'received' ? '+' : '-';
    return `${sign}${value} ${symbol}`;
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
        maxWidth: '500px',
        maxHeight: '80vh',
        overflow: 'hidden'
      }}>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          marginBottom: '20px' 
        }}>
          <h3 style={{ fontSize: '20px', fontWeight: 'bold', margin: 0 }}>
            {token ? `${token.symbol} History` : 'Transaction History'}
          </h3>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={fetchTransactions}
              disabled={isLoading}
              style={{
                background: 'none',
                border: 'none',
                cursor: isLoading ? 'not-allowed' : 'pointer',
                padding: '4px',
                color: '#666'
              }}
            >
              <RefreshCw size={20} style={{
                animation: isLoading ? 'spin 1s linear infinite' : 'none'
              }} />
            </button>
            <button
              onClick={onClose}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '4px'
              }}
            >
              <X size={24} color="#666" />
            </button>
          </div>
        </div>
        
        <div style={{
          maxHeight: '60vh',
          overflowY: 'auto',
          paddingRight: '8px'
        }}>
          {isLoading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
              <RefreshCw size={32} style={{ animation: 'spin 1s linear infinite' }} />
              <p>Scanning blockchain...</p>
              <p style={{ fontSize: '12px' }}>This may take a moment</p>
            </div>
          ) : transactions.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
              <History size={48} style={{ opacity: 0.5 }} />
              <p>No transactions found</p>
              <p style={{ fontSize: '14px' }}>
                {token 
                  ? `${token.symbol} transactions will appear here after you send or receive tokens.`
                  : 'ETH transactions will appear here after you send or receive ETH.'
                }
              </p>
              <button
                onClick={fetchTransactions}
                style={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '8px 16px',
                  color: 'white',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  marginTop: '12px'
                }}
              >
                Scan Blockchain
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {transactions.map((tx) => (
                <div 
                  key={tx.hash}
                  style={{
                    background: '#f9fafb',
                    border: '1px solid #e5e7eb',
                    borderRadius: '12px',
                    padding: '16px'
                  }}
                >
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'flex-start', 
                    marginBottom: '8px' 
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        background: tx.type === 'received' 
                          ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
                          : 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        {tx.type === 'received' 
                          ? <ArrowDownLeft size={16} color="white" />
                          : <ArrowUpRight size={16} color="white" />
                        }
                      </div>
                      <div>
                        <p style={{ fontSize: '14px', fontWeight: '600', margin: 0 }}>
                          {tx.type === 'received' ? 'Received' : 'Sent'}
                          {tx.token_symbol && ` ${tx.token_symbol}`}
                        </p>
                        <p style={{ fontSize: '12px', color: '#666', margin: 0 }}>
                          {new Date(tx.timestamp).toLocaleDateString()} {new Date(tx.timestamp).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ 
                        fontSize: '14px', 
                        fontWeight: '600', 
                        margin: 0,
                        color: tx.type === 'received' ? '#10b981' : '#ef4444'
                      }}>
                        {formatTransactionValue(tx)}
                      </p>
                      <span style={{
                        fontSize: '10px',
                        background: tx.status === 'confirmed' ? '#dcfce7' : 
                                  tx.status === 'pending' ? '#fef3c7' : '#fee2e2',
                        color: tx.status === 'confirmed' ? '#166534' :
                               tx.status === 'pending' ? '#92400e' : '#991b1b',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        textTransform: 'capitalize'
                      }}>
                        {tx.status}
                      </span>
                    </div>
                  </div>
                  
                  <div style={{ marginTop: '12px' }}>
                    <p style={{ fontSize: '12px', color: '#666', margin: '0 0 4px 0' }}>
                      {tx.type === 'received' ? 'From:' : 'To:'}
                    </p>
                    <p style={{ 
                      fontSize: '12px', 
                      fontFamily: 'monospace', 
                      color: '#333',
                      margin: '0 0 8px 0',
                      wordBreak: 'break-all'
                    }}>
                      {tx.type === 'received' ? tx.from : tx.to}
                    </p>
                    
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(tx.hash);
                          alert('Transaction hash copied!');
                        }}
                        style={{
                          background: 'none',
                          border: '1px solid #d1d5db',
                          borderRadius: '6px',
                          padding: '4px 8px',
                          color: '#374151',
                          fontSize: '11px',
                          cursor: 'pointer'
                        }}
                      >
                        Copy Hash
                      </button>
                      
                      <a
                        href={`${blockExplorerUrl}/tx/${tx.hash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          background: 'none',
                          border: '1px solid #3b82f6',
                          borderRadius: '6px',
                          padding: '4px 8px',
                          color: '#3b82f6',
                          fontSize: '11px',
                          textDecoration: 'none',
                          display: 'inline-block'
                        }}
                      >
                        View on Explorer
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        
        <button
          onClick={onClose}
          style={{
            width: '100%',
            marginTop: '20px',
            background: '#f3f4f6',
            border: 'none',
            borderRadius: '8px',
            padding: '12px',
            color: '#374151',
            fontSize: '16px',
            fontWeight: '600',
            cursor: 'pointer'
          }}
        >
          Close
        </button>
      </div>
    </div>
  );
} 