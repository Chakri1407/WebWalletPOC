import { useState, useEffect } from 'react';
import { Send, ArrowDownToLine, Settings } from 'lucide-react';
import { ethers } from 'ethers';
import ApiService from '../lib/api';

interface Token {
  id: string;
  contractAddress: string;
  symbol: string;
  name: string;
  decimals: number;
  balance: string;
  isVisible: boolean;
}

interface TokenListProps {
  activeAccount: any;
  provider: ethers.JsonRpcProvider | null;
  onSendToken: (token: Token) => void;
  onReceiveToken: (token: Token) => void;
  onManageTokens: () => void;
  refreshTrigger?: number;
}

const ERC20_ABI = [
  "function balanceOf(address) view returns (uint256)"
];

export default function TokenList({ 
  activeAccount, 
  provider, 
  onSendToken, 
  onReceiveToken, 
  onManageTokens,
  refreshTrigger 
}: TokenListProps) {
  const [tokens, setTokens] = useState<Token[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (activeAccount) {
      loadTokens();
    }
  }, [activeAccount, refreshTrigger]);

  const loadTokens = async () => {
    if (!activeAccount) return;
    
    try {
      setIsLoading(true);
      const userTokens = await ApiService.getTokens(activeAccount.id);
      
      // Filter only visible tokens and fetch current balances
      const visibleTokens = userTokens.filter(token => token.isVisible);
      const tokensWithBalance = await Promise.all(
        visibleTokens.map(async (token) => {
          const balance = await getTokenBalance(token.contractAddress, token.decimals);
          return { ...token, balance };
        })
      );
      
      setTokens(tokensWithBalance);
    } catch (error) {
      console.error('Error loading tokens:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getTokenBalance = async (contractAddress: string, decimals: number): Promise<string> => {
    if (!provider || !activeAccount) return '0';
    
    try {
      const contract = new ethers.Contract(contractAddress, ERC20_ABI, provider);
      const balance = await contract.balanceOf(activeAccount.address);
      return ethers.formatUnits(balance, decimals);
    } catch (error) {
      console.error('Error getting token balance:', error);
      return '0';
    }
  };

  const refreshTokenBalances = async () => {
    if (tokens.length === 0) return;
    
    try {
      const updatedTokens = await Promise.all(
        tokens.map(async (token) => {
          const balance = await getTokenBalance(token.contractAddress, token.decimals);
          return { ...token, balance };
        })
      );
      setTokens(updatedTokens);
    } catch (error) {
      console.error('Error refreshing token balances:', error);
    }
  };

  if (!activeAccount) return null;

  return (
    <div style={{ padding: '0 20px 20px' }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '16px'
      }}>
        <h4 style={{ fontSize: '16px', fontWeight: '600', margin: 0, color: '#374151' }}>
          Tokens
        </h4>
        <button
          onClick={onManageTokens}
          style={{
            background: 'none',
            border: '1px solid #e5e7eb',
            borderRadius: '6px',
            padding: '6px 12px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            color: '#6b7280',
            fontSize: '12px',
            fontWeight: '500'
          }}
        >
          <Settings size={14} />
          Manage
        </button>
      </div>

      {isLoading ? (
        <div style={{
          background: '#f9fafb',
          border: '1px solid #e5e7eb',
          borderRadius: '12px',
          padding: '20px',
          textAlign: 'center',
          color: '#6b7280'
        }}>
          Loading tokens...
        </div>
      ) : tokens.length === 0 ? (
        <div style={{
          background: '#f9fafb',
          border: '1px solid #e5e7eb',
          borderRadius: '12px',
          padding: '20px',
          textAlign: 'center'
        }}>
          <p style={{ margin: '0 0 12px 0', color: '#6b7280', fontSize: '14px' }}>
            No tokens added yet
          </p>
          <button
            onClick={onManageTokens}
            style={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              border: 'none',
              borderRadius: '8px',
              padding: '8px 16px',
              color: 'white',
              fontSize: '12px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Add Tokens
          </button>
        </div>
      ) : (
        <div style={{
          border: '1px solid #e5e7eb',
          borderRadius: '12px',
          overflow: 'hidden'
        }}>
          {tokens.map((token, index) => (
            <div
              key={token.id}
              style={{
                padding: '16px',
                borderBottom: index < tokens.length - 1 ? '1px solid #f3f4f6' : 'none',
                background: 'white'
              }}
            >
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div style={{ flex: 1 }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    marginBottom: '4px'
                  }}>
                    <div style={{
                      width: '32px',
                      height: '32px',
                      background: `linear-gradient(135deg, #${token.contractAddress.slice(2, 8)} 0%, #${token.contractAddress.slice(-6)} 100%)`,
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      color: 'white'
                    }}>
                      {token.symbol.charAt(0)}
                    </div>
                    <div>
                      <p style={{ fontSize: '16px', fontWeight: '600', margin: 0 }}>
                        {parseFloat(token.balance).toFixed(4)} {token.symbol}
                      </p>
                      <p style={{ fontSize: '12px', color: '#6b7280', margin: 0 }}>
                        {token.name}
                      </p>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={() => onSendToken(token)}
                    style={{
                      background: '#ef4444',
                      border: 'none',
                      borderRadius: '6px',
                      padding: '8px',
                      color: 'white',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                    title="Send token"
                  >
                    <Send size={14} />
                  </button>
                  
                  <button
                    onClick={() => onReceiveToken(token)}
                    style={{
                      background: '#10b981',
                      border: 'none',
                      borderRadius: '6px',
                      padding: '8px',
                      color: 'white',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                    title="Receive token"
                  >
                    <ArrowDownToLine size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
          
          {tokens.length > 0 && (
            <div style={{
              padding: '12px 16px',
              background: '#f8fafc',
              borderTop: '1px solid #e5e7eb',
              textAlign: 'center'
            }}>
              <button
                onClick={refreshTokenBalances}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#6b7280',
                  fontSize: '12px',
                  cursor: 'pointer',
                  textDecoration: 'underline'
                }}
              >
                Refresh Balances
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
} 