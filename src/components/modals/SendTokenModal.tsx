import { useState } from 'react';
import { X } from 'lucide-react';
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

interface SendTokenModalProps {
  show: boolean;
  onClose: () => void;
  onSuccess: () => void;
  activeAccount: any;
  provider: ethers.JsonRpcProvider | null;
  token: Token | null;
}

const ERC20_ABI = [
  "function transfer(address to, uint256 amount) returns (bool)",
  "function balanceOf(address) view returns (uint256)"
];

export default function SendTokenModal({ show, onClose, onSuccess, activeAccount, provider, token }: SendTokenModalProps) {
  const [address, setAddress] = useState('');
  const [amount, setAmount] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSend = async () => {
    if (!activeAccount || !provider || !token || !address || !amount) {
      alert('Please fill in all fields');
      return;
    }

    if (!ethers.isAddress(address)) {
      alert('Invalid recipient address');
      return;
    }

    const amountNum = parseFloat(amount);
    const balanceNum = parseFloat(token.balance);

    if (amountNum <= 0) {
      alert('Amount must be greater than 0');
      return;
    }

    if (amountNum > balanceNum) {
      alert('Insufficient token balance');
      return;
    }

    try {
      setIsLoading(true);
      
      // Get private key
      const privateKey = await ApiService.getWalletPrivateKey(activeAccount.id);
      const wallet = new ethers.Wallet(privateKey, provider);
      
      // Create contract instance
      const contract = new ethers.Contract(token.contractAddress, ERC20_ABI, wallet);
      
      // Convert amount to token decimals
      const amountInWei = ethers.parseUnits(amount, token.decimals);
      
      // Send transaction
      const tx = await contract.transfer(address, amountInWei);

      alert(`Token transfer sent! Hash: ${tx.hash}`);
      
      // Save transaction to database immediately as pending
      try {
        await ApiService.saveTransaction(
          activeAccount.address,
          tx.hash,
          address, // to address
          activeAccount.address, // from address
          amount,
          Math.floor(Date.now() / 1000),
          'sent'
        );
        console.log('Token transaction saved to database');
      } catch (saveError) {
        console.warn('Failed to save token transaction to database:', saveError);
      }
      
      // Reset form
      setAddress('');
      setAmount('');
      onSuccess();
      onClose();
      
      // Wait for confirmation in background and update status
      (async () => {
        try {
          const receipt = await tx.wait();
          console.log('Token transaction confirmed:', receipt);
          
          // Update transaction status to confirmed
          await ApiService.updateTransactionStatus(tx.hash, 'confirmed');
          console.log('Token transaction status updated to confirmed');
        } catch (confirmError) {
          console.error('Token transaction failed:', confirmError);
          
          // Update transaction status to failed
          try {
            await ApiService.updateTransactionStatus(tx.hash, 'failed');
          } catch (updateError) {
            console.warn('Failed to update token transaction status:', updateError);
          }
        }
      })();
      
      // Reset form
      setAddress('');
      setAmount('');
      onSuccess();
      onClose();
      
      // Wait for confirmation
      await tx.wait();
      
    } catch (error) {
      console.error('Error sending token:', error);
      
      let errorMessage = 'Token transfer failed: ';
      if (error instanceof Error) {
        if (error.message.includes('insufficient funds')) {
          errorMessage += 'Insufficient ETH for gas fees.';
        } else if (error.message.includes('transfer amount exceeds balance')) {
          errorMessage += 'Insufficient token balance.';
        } else if (error.message.includes('execution reverted')) {
          errorMessage += 'Transaction was rejected by the contract.';
        } else {
          errorMessage += error.message;
        }
      } else {
        errorMessage += 'Unknown error occurred';
      }
      
      alert(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    onClose();
    setAddress('');
    setAmount('');
  };

  const setMaxAmount = () => {
    if (token) {
      setAmount(token.balance);
    }
  };

  if (!show || !token) return null;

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
        maxWidth: '400px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3 style={{ fontSize: '20px', fontWeight: 'bold', margin: 0 }}>
            Send {token.symbol}
          </h3>
          <button
            onClick={handleClose}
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

        {/* Token Info */}
        <div style={{
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '8px',
          padding: '12px',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <div style={{
            width: '32px',
            height: '32px',
            background: `linear-gradient(135deg, #${token.contractAddress.slice(2, 8)} 0%, #${token.contractAddress.slice(-6)} 100%)`,
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '14px',
            fontWeight: 'bold',
            color: 'white'
          }}>
            {token.symbol.charAt(0)}
          </div>
          <div>
            <p style={{ margin: 0, fontSize: '16px', fontWeight: '600' }}>
              {token.name} ({token.symbol})
            </p>
            <p style={{ margin: 0, fontSize: '12px', color: '#6b7280' }}>
              Balance: {parseFloat(token.balance).toFixed(6)}
            </p>
          </div>
        </div>

        <input
          type="text"
          placeholder="Recipient address (0x...)"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          style={{
            width: '100%',
            padding: '12px 16px',
            border: '2px solid #e5e7eb',
            borderRadius: '8px',
            fontSize: '14px',
            fontFamily: 'monospace',
            marginBottom: '16px',
            boxSizing: 'border-box'
          }}
        />

        <div style={{ position: 'relative', marginBottom: '16px' }}>
          <input
            type="number"
            step="any"
            placeholder={`Amount (${token.symbol})`}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            style={{
              width: '100%',
              padding: '12px 16px',
              paddingRight: '60px',
              border: '2px solid #e5e7eb',
              borderRadius: '8px',
              fontSize: '16px',
              boxSizing: 'border-box'
            }}
          />
          <button
            type="button"
            onClick={setMaxAmount}
            style={{
              position: 'absolute',
              right: '8px',
              top: '50%',
              transform: 'translateY(-50%)',
              background: '#e5e7eb',
              border: 'none',
              borderRadius: '4px',
              padding: '4px 8px',
              fontSize: '12px',
              fontWeight: '600',
              color: '#374151',
              cursor: 'pointer'
            }}
          >
            MAX
          </button>
        </div>

        {/* Gas Fee Warning */}
        <div style={{
          background: '#fef3c7',
          border: '1px solid #f59e0b',
          borderRadius: '8px',
          padding: '12px',
          marginBottom: '20px'
        }}>
          <p style={{ fontSize: '12px', color: '#92400e', margin: 0 }}>
            ⚠️ You'll need ETH in your account to pay for gas fees for this token transfer.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            onClick={handleSend}
            disabled={isLoading || !address || !amount}
            style={{
              flex: 1,
              padding: '12px',
              background: isLoading || !address || !amount
                ? '#9ca3af' 
                : 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
              border: 'none',
              borderRadius: '8px',
              color: 'white',
              fontSize: '16px',
              fontWeight: '600',
              cursor: isLoading || !address || !amount ? 'not-allowed' : 'pointer'
            }}
          >
            {isLoading ? 'Sending...' : `Send ${token.symbol}`}
          </button>
          <button
            onClick={handleClose}
            style={{
              flex: 1,
              padding: '12px',
              background: '#f3f4f6',
              border: 'none',
              borderRadius: '8px',
              color: '#374151',
              fontSize: '16px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
} 