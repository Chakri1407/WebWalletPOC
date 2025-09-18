import { useState, useEffect } from 'react';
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
}

export default function TransactionHistoryModal({ 
  show, 
  onClose, 
  activeAccount, 
  provider, 
  blockExplorerUrl 
}: TransactionHistoryModalProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (show && activeAccount && provider) {
      fetchTransactions();
    }
  }, [show, activeAccount, provider]);

  const fetchTransactions = async () => {
  if (!activeAccount || !provider) return;

  try {
    setIsLoading(true);
    
    // Add a small delay to simulate loading
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Mock transactions for testing - REMOVE THIS LATER
    const mockTransactions: Transaction[] = [
      {
        hash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
        to: activeAccount.address,
        from: '0x742d35Cc7bA1120e8D4E8d4E8d4E8d4E8d4E8d4E',
        value: '0.1',
        timestamp: Date.now() - 86400000, // 1 day ago
        status: 'confirmed',
        type: 'received',
        blockNumber: 12345
      },
      {
        hash: '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
        to: '0x742d35Cc7bA1120e8D4E8d4E8d4E8d4E8d4E8d4E',
        from: activeAccount.address,
        value: '0.05',
        timestamp: Date.now() - 172800000, // 2 days ago
        status: 'confirmed',
        type: 'sent',
        blockNumber: 12340
      }
    ];
    
    // Use mock data for now
    setTransactions(mockTransactions);
    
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
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          marginBottom: '20px' 
        }}>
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
              <p style={{ fontSize: '14px' }}>
                Transactions will appear here once you send or receive ETH.
              </p>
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