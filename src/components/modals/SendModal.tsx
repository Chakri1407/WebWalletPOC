import { useState } from 'react';
import { ethers } from 'ethers';
import ApiService from '../../lib/api';

interface Account {
  id: string;
  name: string;
  address: string;
  balance: string;
  isActive: boolean;
}

interface SendModalProps {
  show: boolean;
  onClose: () => void;
  onSuccess: () => void;
  activeAccount: Account | null;
  provider: ethers.JsonRpcProvider | null;
}

export default function SendModal({ show, onClose, onSuccess, activeAccount, provider }: SendModalProps) {
  const [address, setAddress] = useState('');
  const [amount, setAmount] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSend = async () => {
    if (!activeAccount || !provider || !address || !amount) {
      alert('Please fill in all fields');
      return;
    }

    if (!ethers.isAddress(address)) {
      alert('Invalid recipient address');
      return;
    }

    try {
      setIsLoading(true);
      
      // Get private key directly - no password needed
      const privateKey = await ApiService.getWalletPrivateKey(activeAccount.id);
      const wallet = new ethers.Wallet(privateKey, provider);
      
      // Send transaction
      const tx = await wallet.sendTransaction({
        to: address,
        value: ethers.parseEther(amount)
      });

      alert(`Transaction sent! Hash: ${tx.hash}`);
      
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
        console.log('Transaction saved to database');
      } catch (saveError) {
        console.warn('Failed to save transaction to database:', saveError);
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
          console.log('Transaction confirmed:', receipt);
          
          // Update transaction status to confirmed
          await ApiService.updateTransactionStatus(tx.hash, 'confirmed');
          console.log('Transaction status updated to confirmed');
        } catch (confirmError) {
          console.error('Transaction failed:', confirmError);
          
          // Update transaction status to failed
          try {
            await ApiService.updateTransactionStatus(tx.hash, 'failed');
          } catch (updateError) {
            console.warn('Failed to update transaction status:', updateError);
          }
        }
      })();
      
    } catch (error) {
      console.error('Error sending transaction:', error);
      
      let errorMessage = 'Transaction failed: ';
      if (error instanceof Error) {
        if (error.message.includes('Wallet not found')) {
          errorMessage += 'Account not found. Please try switching accounts and try again.';
        } else if (error.message.includes('insufficient funds')) {
          errorMessage += 'Insufficient funds for this transaction.';
        } else if (error.message.includes('private key')) {
          errorMessage += 'Failed to decrypt account. Please try again.';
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
        maxWidth: '400px'
      }}>
        <h3 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '20px' }}>
          Send ETH
        </h3>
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
        <input
          type="number"
          step="0.001"
          placeholder="Amount (ETH)"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          style={{
            width: '100%',
            padding: '12px 16px',
            border: '2px solid #e5e7eb',
            borderRadius: '8px',
            fontSize: '16px',
            marginBottom: '20px',
            boxSizing: 'border-box'
          }}
        />
        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            onClick={handleSend}
            disabled={isLoading || !address || !amount}
            style={{
              flex: 1,
              padding: '12px',
              background: isLoading || !address || !amount
                ? '#9ca3af' 
                : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              border: 'none',
              borderRadius: '8px',
              color: 'white',
              fontSize: '16px',
              fontWeight: '600',
              cursor: isLoading || !address || !amount ? 'not-allowed' : 'pointer'
            }}
          >
            {isLoading ? 'Sending...' : 'Send Transaction'}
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