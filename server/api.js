// Express API server with ERC20 token support
const express = require('express');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const cors = require('cors');
const scrypt = require('crypto').scrypt;
const { ethers } = require('ethers');
const db = require('./database');

const app = express();
const JWT_SECRET = process.env.JWT_SECRET || (() => {
  console.warn('WARNING: JWT_SECRET not set, using random key. Tokens will be invalid after restart.');
  return crypto.randomBytes(64).toString('hex');
})();

// Use a simple static key for encryption (in production, use proper key management)
const ENCRYPTION_KEY = crypto.scryptSync('wallet-encryption-key', 'salt', 32);

// Middleware
app.use(cors());
app.use(express.json());

// Simple encryption/decryption using AES-256-GCM
function encryptPrivateKey(privateKey) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', ENCRYPTION_KEY, iv);
  
  let encrypted = cipher.update(privateKey, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag();
  
  return JSON.stringify({
    iv: iv.toString('hex'),
    encrypted,
    authTag: authTag.toString('hex')
  });
}

function decryptPrivateKey(encryptedDataString) {
  const { iv, encrypted, authTag } = JSON.parse(encryptedDataString);
  
  const decipher = crypto.createDecipheriv('aes-256-gcm', ENCRYPTION_KEY, Buffer.from(iv, 'hex'));
  decipher.setAuthTag(Buffer.from(authTag, 'hex'));
  
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
}

// JWT middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid token' });
    }
    req.user = user;
    next();
  });
}

// Auth endpoints (existing code...)
app.post('/api/register', async (req, res) => {
  try {
    const { email, username, password } = req.body;

    if (!email || !username || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const user = await db.createUser(email, username, password);
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      user: { id: user.id, email: user.email, username: user.username },
      token
    });
  } catch (error) {
    console.error('Registration error:', error);
    if (error.code === '23505') {
      res.status(400).json({ error: 'Email already exists' });
    } else {
      res.status(500).json({ error: 'Registration failed' });
    }
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await db.authenticateUser(email, password);
    
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      user: { id: user.id, email: user.email, username: user.username },
      token
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

app.get('/api/user', authenticateToken, async (req, res) => {
  try {
    const user = await db.findUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ id: user.id, email: user.email, username: user.username });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user' });
  }
});

// Wallet endpoints (existing code...)
app.get('/api/wallets', authenticateToken, async (req, res) => {
  try {
    const wallets = await db.getUserWallets(req.user.id);
    const formattedWallets = wallets.map(wallet => ({
      id: wallet.id,
      accountName: wallet.account_name,
      address: wallet.address,
      isActive: wallet.is_active,
      createdAt: wallet.created_at
    }));
    res.json(formattedWallets);
  } catch (error) {
    console.error('Get wallets error:', error);
    res.status(500).json({ error: 'Failed to get wallets' });
  }
});

app.post('/api/wallets', authenticateToken, async (req, res) => {
  try {
    const { accountName, privateKey } = req.body;

    if (!accountName) {
      return res.status(400).json({ error: 'Account name is required' });
    }

    let wallet;
    if (privateKey) {
      try {
        wallet = new ethers.Wallet(privateKey);
      } catch (error) {
        return res.status(400).json({ error: 'Invalid private key' });
      }
    } else {
      wallet = ethers.Wallet.createRandom();
    }

    const encryptedPrivateKey = encryptPrivateKey(wallet.privateKey);

    const newWallet = await db.createWallet(
      req.user.id,
      accountName,
      wallet.address,
      encryptedPrivateKey
    );

    res.json({
      id: newWallet.id,
      accountName: newWallet.account_name,
      address: newWallet.address,
      isActive: newWallet.is_active,
      createdAt: newWallet.created_at
    });
  } catch (error) {
    console.error('Create wallet error:', error);
    res.status(500).json({ error: 'Failed to create wallet' });
  }
});

app.put('/api/wallets/:id/active', authenticateToken, async (req, res) => {
  try {
    const walletId = req.params.id;
    const wallet = await db.setActiveWallet(walletId, req.user.id);
    
    if (!wallet) {
      return res.status(404).json({ error: 'Wallet not found' });
    }

    res.json({
      id: wallet.id,
      accountName: wallet.account_name,
      address: wallet.address,
      isActive: wallet.is_active
    });
  } catch (error) {
    console.error('Set active wallet error:', error);
    res.status(500).json({ error: 'Failed to set active wallet' });
  }
}); 

app.delete('/api/wallets/:id', authenticateToken, async (req, res) => {
  try {
    const walletId = req.params.id;
    const wallet = await db.deleteWallet(walletId, req.user.id);
    
    if (!wallet) {
      return res.status(404).json({ error: 'Wallet not found' });
    }

    res.json({ message: 'Wallet deleted successfully' });
  } catch (error) {
    console.error('Delete wallet error:', error);
    res.status(500).json({ error: 'Failed to delete wallet' });
  }
});

app.post('/api/wallets/:id/private-key', authenticateToken, async (req, res) => {
  try {
    const walletId = req.params.id;
    
    const encryptedPrivateKey = await db.getWalletPrivateKey(walletId, req.user.id);
    
    if (!encryptedPrivateKey) {
      return res.status(404).json({ error: 'Wallet not found' });
    }

    const privateKey = decryptPrivateKey(encryptedPrivateKey);
    res.json({ privateKey });
  } catch (error) {
    console.error('Get private key error:', error);
    res.status(500).json({ error: 'Failed to decrypt private key' });
  }
});

// Token endpoints - NEW
app.get('/api/tokens/:walletId', authenticateToken, async (req, res) => {
  try {
    const { walletId } = req.params;
    const tokens = await db.getWalletTokens(walletId, req.user.id);
    
    const formattedTokens = tokens.map(token => ({
      id: token.id,
      contractAddress: token.contract_address,
      symbol: token.symbol,
      name: token.name,
      decimals: token.decimals,
      isVisible: token.is_visible
    }));
    
    res.json(formattedTokens);
  } catch (error) {
    console.error('Get tokens error:', error);
    res.status(500).json({ error: 'Failed to get tokens' });
  }
});

app.post('/api/tokens', authenticateToken, async (req, res) => {
  try {
    const { walletId, contractAddress, symbol, name, decimals } = req.body;

    if (!walletId || !contractAddress || !symbol || !name || decimals === undefined) {
      return res.status(400).json({ error: 'All token fields are required' });
    }

    // Verify wallet belongs to user
    const wallet = await db.getWalletById(walletId, req.user.id);
    if (!wallet) {
      return res.status(404).json({ error: 'Wallet not found' });
    }

    const token = await db.addToken(
      req.user.id,
      walletId,
      contractAddress,
      symbol,
      name,
      decimals
    );

    res.json({
      id: token.id,
      contractAddress: token.contract_address,
      symbol: token.symbol,
      name: token.name,
      decimals: token.decimals,
      isVisible: token.is_visible
    });
  } catch (error) {
    console.error('Add token error:', error);
    if (error.message && error.message.includes('duplicate')) {
      res.status(400).json({ error: 'Token already added to this wallet' });
    } else {
      res.status(500).json({ error: 'Failed to add token' });
    }
  }
});

app.put('/api/tokens/:id/visibility', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { isVisible } = req.body;

    if (typeof isVisible !== 'boolean') {
      return res.status(400).json({ error: 'isVisible must be a boolean' });
    }

    const token = await db.updateTokenVisibility(id, req.user.id, isVisible);
    
    if (!token) {
      return res.status(404).json({ error: 'Token not found' });
    }

    res.json({ message: 'Token visibility updated' });
  } catch (error) {
    console.error('Update token visibility error:', error);
    res.status(500).json({ error: 'Failed to update token visibility' });
  }
});

app.delete('/api/tokens/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const token = await db.removeToken(id, req.user.id);
    
    if (!token) {
      return res.status(404).json({ error: 'Token not found' });
    }

    res.json({ message: 'Token removed successfully' });
  } catch (error) {
    console.error('Remove token error:', error);
    res.status(500).json({ error: 'Failed to remove token' });
  }
});

// Transaction endpoints (updated)
app.get('/api/transactions', authenticateToken, async (req, res) => {
  try {
    const { walletAddress, tokenAddress, limit } = req.query;
    const transactions = await db.getUserTransactions(
      req.user.id,
      walletAddress,
      tokenAddress,
      limit ? parseInt(limit) : 50
    );
    res.json(transactions);
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ error: 'Failed to get transactions' });
  }
});

app.post('/api/transactions', authenticateToken, async (req, res) => {
  try {
    const { walletAddress, hash, toAddress, fromAddress, value, timestamp, txType, blockNumber } = req.body;

    const transaction = await db.saveTransaction(
      req.user.id,
      walletAddress,
      hash,
      toAddress,
      fromAddress,
      value,
      timestamp,
      txType,
      blockNumber
    );

    res.json(transaction);
  } catch (error) {
    console.error('Save transaction error:', error);
    res.status(500).json({ error: 'Failed to save transaction' });
  }
});

app.put('/api/transactions/:hash', authenticateToken, async (req, res) => {
  try {
    const { hash } = req.params;
    const { status } = req.body;

    const existingTx = await db.getTransactionByHash(hash, req.user.id);
    if (!existingTx) {
      return res.status(404).json({ error: 'Transaction not found or unauthorized' });
    }

    const transaction = await db.updateTransactionStatus(hash, status);
    
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    res.json(transaction);
  } catch (error) {
    console.error('Update transaction error:', error);
    res.status(500).json({ error: 'Failed to update transaction' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Initialize database and start server
async function startServer() {
  try {
    await db.initializeDatabase();
    
    const PORT = process.env.PORT || 3001;
    app.listen(PORT, () => {
      console.log(`API server running on port ${PORT}`);
      console.log('ERC20 token support enabled');
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app; 