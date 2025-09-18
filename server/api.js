// Express API server for wallet operations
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

// Middleware
app.use(cors());
app.use(express.json());

// Secure private key encryption using AES-256-GCM with proper KDF
function encryptPrivateKey(privateKey, userPassword) {
  const salt = crypto.randomBytes(32);
  const iv = crypto.randomBytes(12); // 12 bytes for GCM
  
  return new Promise((resolve, reject) => {
    scrypt(userPassword, salt, 32, (err, derivedKey) => {
      if (err) reject(err);
      
      try {
        const cipher = crypto.createCipheriv('aes-256-gcm', derivedKey, iv);
        let encrypted = cipher.update(privateKey, 'utf8', 'hex');
        encrypted += cipher.final('hex');
        const authTag = cipher.getAuthTag();
        
        // Return JSON string for database storage
        const encryptedData = {
          salt: salt.toString('hex'),
          iv: iv.toString('hex'),
          encrypted,
          authTag: authTag.toString('hex')
        };
        resolve(JSON.stringify(encryptedData));
      } catch (error) {
        reject(error);
      }
    });
  });
}

function decryptPrivateKey(encryptedDataString, userPassword) {
  return new Promise((resolve, reject) => {
    try {
      const { salt, iv, encrypted, authTag } = JSON.parse(encryptedDataString);
      
      scrypt(userPassword, Buffer.from(salt, 'hex'), 32, (err, derivedKey) => {
        if (err) reject(err);
        
        try {
          const decipher = crypto.createDecipheriv('aes-256-gcm', derivedKey, Buffer.from(iv, 'hex'));
          decipher.setAuthTag(Buffer.from(authTag, 'hex'));
          
          let decrypted = decipher.update(encrypted, 'hex', 'utf8');
          decrypted += decipher.final('utf8');
          resolve(decrypted);
        } catch (error) {
          reject(error);
        }
      });
    } catch (error) {
      reject(error);
    }
  });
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

// Auth endpoints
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
    if (error.code === '23505') { // Unique constraint violation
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

// Wallet endpoints
app.get('/api/wallets', authenticateToken, async (req, res) => {
  try {
    const wallets = await db.getUserWallets(req.user.id);
    // Convert snake_case to camelCase for client compatibility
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
      // Import existing wallet
      try {
        wallet = new ethers.Wallet(privateKey);
      } catch (error) {
        return res.status(400).json({ error: 'Invalid private key' });
      }
    } else {
      // Create new wallet
      wallet = ethers.Wallet.createRandom();
    }

    // Require password for private key encryption
    const userPassword = req.body.password;
    if (!userPassword) {
      return res.status(400).json({ error: 'Password required for wallet encryption' });
    }
    
    const encryptedPrivateKey = await encryptPrivateKey(wallet.privateKey, userPassword);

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
    console.log('Attempting to set active wallet:', walletId);
    console.log('For user:', req.user.id);
    
    // First, let's check what wallets exist for this user
    const userWallets = await db.getUserWallets(req.user.id);
    console.log('User wallets:', userWallets.map(w => ({ id: w.id, name: w.account_name })));
    
    const wallet = await db.setActiveWallet(walletId, req.user.id);
    
    if (!wallet) {
      console.log('Wallet not found after setActiveWallet call');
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
    const { password } = req.body;
    
    if (!password) {
      return res.status(400).json({ error: 'Password required to decrypt private key' });
    }
    
    const encryptedPrivateKey = await db.getWalletPrivateKey(walletId, req.user.id);
    
    if (!encryptedPrivateKey) {
      return res.status(404).json({ error: 'Wallet not found' });
    }

    const privateKey = await decryptPrivateKey(encryptedPrivateKey, password);
    res.json({ privateKey });
  } catch (error) {
    console.error('Get private key error:', error);
    res.status(500).json({ error: 'Failed to decrypt private key' });
  }
});

// Transaction endpoints
app.get('/api/transactions', authenticateToken, async (req, res) => {
  try {
    const { walletAddress, limit } = req.query;
    const transactions = await db.getUserTransactions(
      req.user.id,
      walletAddress,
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

    // Verify the transaction belongs to the authenticated user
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