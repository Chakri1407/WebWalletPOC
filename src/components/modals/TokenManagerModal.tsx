import { useState, useEffect } from 'react';
import { Plus, X, Trash2, Eye, EyeOff } from 'lucide-react';
import { ethers } from 'ethers';
import ApiService from '../../lib/api';

interface Token {
  id: string;
  contractAddress: string;
  symbol: string;
  name: string;
  decimals: number;
  balance: string;
  isVisible: boolean;
}

interface TokenManagerModalProps {
  show: boolean;
  onClose: () => void;
  onTokenAdded: () => void;
  activeAccount: any;
  provider: ethers.JsonRpcProvider | null;
}

// Standard ERC20 ABI for basic functions
const ERC20_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function balanceOf(address) view returns (uint256)"
];

export default function TokenManagerModal({ show, onClose, onTokenAdded, activeAccount, provider }: TokenManagerModalProps) {
  const [tokens, setTokens] = useState<Token[]>([]);
  const [newTokenAddress, setNewTokenAddress] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [tokenDetails, setTokenDetails] = useState<{name: string, symbol: string, decimals: number} | null>(null);

  useEffect(() => {
    if (show && activeAccount) {
      loadTokens();
    }
  }, [show, activeAccount]);

  const loadTokens = async () => {
    if (!activeAccount) return;
    
    try {
      setIsLoading(true);
      const userTokens = await ApiService.getTokens(activeAccount.id);
      
      // Fetch current balances
      const tokensWithBalance = await Promise.all(
        userTokens.map(async (token) => {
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

  const validateTokenAddress = async (address: string) => {
    if (!ethers.isAddress(address) || !provider) {
      return null;
    }

    try {
      const contract = new ethers.Contract(address, ERC20_ABI, provider);
      
      const [name, symbol, decimals] = await Promise.all([
        contract.name(),
        contract.symbol(),
        contract.decimals()
      ]);

      return { name, symbol, decimals: Number(decimals) };
    } catch (error) {
      console.error('Error validating token:', error);
      return null;
    }
  };

  const handleAddressChange = async (address: string) => {
    setNewTokenAddress(address);
    setTokenDetails(null);

    if (address.length === 42 && ethers.isAddress(address)) {
      const details = await validateTokenAddress(address);
      setTokenDetails(details);
    }
  };

  const addToken = async () => {
    if (!tokenDetails || !activeAccount) return;

    try {
      setIsAdding(true);
      
      await ApiService.addToken(
        activeAccount.id,
        newTokenAddress,
        tokenDetails.symbol,
        tokenDetails.name,
        tokenDetails.decimals
      );

      setNewTokenAddress('');
      setTokenDetails(null);
      await loadTokens();
      onTokenAdded();
    } catch (error) {
      console.error('Error adding token:', error);
      alert('Failed to add token: ' + (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setIsAdding(false);
    }
  };

  const toggleTokenVisibility = async (tokenId: string, currentVisibility: boolean) => {
    try {
      await ApiService.updateTokenVisibility(tokenId, !currentVisibility);
      setTokens(prev => prev.map(token => 
        token.id === tokenId ? { ...token, isVisible: !currentVisibility } : token
      ));
    } catch (error) {
      console.error('Error toggling token visibility:', error);
    }
  };

  const removeToken = async (tokenId: string) => {
    if (!confirm('Are you sure you want to remove this token?')) return;

    try {
      await ApiService.removeToken(tokenId);
      setTokens(prev => prev.filter(token => token.id !== tokenId));
    } catch (error) {
      console.error('Error removing token:', error);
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
        overflow: 'auto'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3 style={{ fontSize: '20px', fontWeight: 'bold', margin: 0 }}>
            Manage Tokens
          </h3>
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

        {/* Add Token Section */}
        <div style={{
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          padding: '16px',
          marginBottom: '20px'
        }}>
          <h4 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '12px' }}>Add New Token</h4>
          
          <input
            type="text"
            placeholder="Token contract address (0x...)"
            value={newTokenAddress}
            onChange={(e) => handleAddressChange(e.target.value)}
            style={{
              width: '100%',
              padding: '12px',
              border: '2px solid #e5e7eb',
              borderRadius: '8px',
              fontSize: '14px',
              fontFamily: 'monospace',
              marginBottom: '12px',
              boxSizing: 'border-box'
            }}
          />

          {tokenDetails && (
            <div style={{
              background: '#f0f9ff',
              border: '1px solid #0ea5e9',
              borderRadius: '8px',
              padding: '12px',
              marginBottom: '12px'
            }}>
              <p style={{ margin: '0 0 4px 0', fontSize: '14px', fontWeight: '600' }}>
                {tokenDetails.name} ({tokenDetails.symbol})
              </p>
              <p style={{ margin: 0, fontSize: '12px', color: '#666' }}>
                Decimals: {tokenDetails.decimals}
              </p>
            </div>
          )}

          <button
            onClick={addToken}
            disabled={!tokenDetails || isAdding}
            style={{
              width: '100%',
              padding: '12px',
              background: !tokenDetails || isAdding ? '#9ca3af' : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              border: 'none',
              borderRadius: '8px',
              color: 'white',
              fontSize: '14px',
              fontWeight: '600',
              cursor: !tokenDetails || isAdding ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px'
            }}
          >
            <Plus size={16} />
            {isAdding ? 'Adding...' : 'Add Token'}
          </button>
        </div>

        {/* Token List */}
        <div>
          <h4 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '12px' }}>Your Tokens</h4>
          
          {isLoading ? (
            <p style={{ textAlign: 'center', color: '#666', padding: '20px' }}>Loading tokens...</p>
          ) : tokens.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#666', padding: '20px' }}>No tokens added yet</p>
          ) : (
            <div style={{ maxHeight: '300px', overflow: 'auto' }}>
              {tokens.map((token) => (
                <div
                  key={token.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    marginBottom: '8px',
                    background: token.isVisible ? 'white' : '#f9fafb'
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: '0 0 4px 0', fontSize: '14px', fontWeight: '600' }}>
                      {token.name} ({token.symbol})
                    </p>
                    <p style={{ margin: '0 0 4px 0', fontSize: '12px', color: '#666', fontFamily: 'monospace' }}>
                      {token.contractAddress.slice(0, 10)}...{token.contractAddress.slice(-8)}
                    </p>
                    <p style={{ margin: 0, fontSize: '12px', color: '#059669' }}>
                      Balance: {parseFloat(token.balance).toFixed(4)}
                    </p>
                  </div>
                  
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      onClick={() => toggleTokenVisibility(token.id, token.isVisible)}
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '4px',
                        color: token.isVisible ? '#059669' : '#9ca3af'
                      }}
                      title={token.isVisible ? 'Hide token' : 'Show token'}
                    >
                      {token.isVisible ? <Eye size={16} /> : <EyeOff size={16} />}
                    </button>
                    
                    <button
                      onClick={() => removeToken(token.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '4px',
                        color: '#ef4444'
                      }}
                      title="Remove token"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ marginTop: '20px', textAlign: 'center' }}>
          <button
            onClick={onClose}
            style={{
              padding: '12px 24px',
              background: '#f3f4f6',
              border: 'none',
              borderRadius: '8px',
              color: '#374151',
              fontSize: '16px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
} 