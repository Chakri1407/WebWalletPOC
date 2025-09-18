import { useState } from 'react';
import { ethers } from 'ethers';
import { RefreshCw, History, ArrowDownLeft, ArrowUpRight, X } from 'lucide-react';

interface Transaction {
  hash: string;
  to: string;
  from: string;
  value: string;
  timestamp: number;
  status: 'pending' | 'confirmed' | 'failed';
  type: 'sent' | 'received';
  blockNumber?: number;
}

interface TransactionHistoryProps {
  address: string;
  provider: ethers.JsonRpcProvider | null;
  show: boolean;
  onClose: () => void;
}

export default function TransactionHistory({ address, provider, show, onClose }: TransactionHistoryProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchTransactions = async () => {
    if (!address || !provider) return;

    try {
      setIsLoading(true);
      
      const latestBlock = await provider.getBlockNumber();
      const blocksToScan = 100;
      const startBlock = Math.max(0, latestBlock - blocksToScan);
      
      const accountTransactions: Transaction[] = [];
      
      for (let blockNum = latestBlock; blockNum >= startBlock && accountTransactions.length < 20; blockNum -= 1) {
        try {
          const block = await provider.getBlock(blockNum, true);
          if (block && block.transactions) {
            for (const txHash of block.transactions) {
              try {
                const tx = await provider.getTransaction(txHash as string);
                if (tx && tx.to && tx.from) {
                  const isReceived = tx.to.toLowerCase() === address.toLowerCase();
                  const isSent = tx.from.toLowerCase() === address.toLowerCase();
                  
                  if (isReceived || isSent) {
                    accountTransactions.push({
                      hash: tx.hash,
                      to: tx.to,
                      from: tx.from,
                      value: ethers.formatEther(tx.value),
                      timestamp: block.timestamp * 1000,
                      status: 'confirmed',
                      type: isReceived ? 'received' : 'sent',
                      blockNumber: blockNum
                    });
                  }
                }
              } catch (txError) {
                continue;
              }
            }
          }
        } catch (blockError) {
          continue;
        }
      }
      
      const sortedTransactions = accountTransactions
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, 20);
      
      setTransactions(sortedTransactions);
      
    } catch (error) {
      console.error('Error fetching transaction history:', error);
    } finally {
      setIsLoading(false);
    }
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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3 style={{ fontSize: '20px', fontWeight: 'bold', margin: 0 }}>
            Transaction History
          </h3>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={fetchTransactions}
              disabled={isLoading}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '4px',
                color: '#666'
              }}
            >
              <RefreshCw size={20} />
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
              <RefreshCw size={32} />
              <p>Loading transactions...</p>
            </div>
          ) : transactions.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
              <History size={48} style={{ opacity: 0.5 }} />
              <p>No transactions found</p>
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
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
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
                        {tx.type === 'received' ? '+' : '-'}{parseFloat(tx.value).toFixed(4)} ETH
                      </p>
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
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
} 