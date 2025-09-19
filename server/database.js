// MongoDB database operations with ERC20 token support
const { MongoClient, ObjectId } = require('mongodb');
const bcrypt = require('bcrypt');

// Database connection
let db;
let client;

async function connectToMongoDB() {
  if (db) return db;
  
  const mongoUrl = process.env.MONGODB_URI || 'mongodb://localhost:3002/webwallet';
  console.log('Connecting to MongoDB...');
  
  client = new MongoClient(mongoUrl);
  await client.connect();
  db = client.db('webwallet');
  console.log('✅ Connected to MongoDB');
  return db;
}

// Initialize database and collections
async function initializeDatabase() {
  try {
    const database = await connectToMongoDB();
    
    // Create collections if they don't exist
    const collections = await database.listCollections().toArray();
    const collectionNames = collections.map(c => c.name);
    
    if (!collectionNames.includes('users')) {
      await database.createCollection('users');
      await database.collection('users').createIndex({ email: 1 }, { unique: true });
      console.log('Created users collection');
    }
    
    if (!collectionNames.includes('walletAccounts')) {
      await database.createCollection('walletAccounts');
      await database.collection('walletAccounts').createIndex({ userId: 1 });
      await database.collection('walletAccounts').createIndex({ address: 1 });
      console.log('Created walletAccounts collection');
    }
    
    if (!collectionNames.includes('tokens')) {
      await database.createCollection('tokens');
      await database.collection('tokens').createIndex({ userId: 1 });
      await database.collection('tokens').createIndex({ walletId: 1 });
      await database.collection('tokens').createIndex({ 
        walletId: 1, 
        contractAddress: 1 
      }, { unique: true });
      console.log('Created tokens collection');
    }
    
    if (!collectionNames.includes('transactions')) {
      await database.createCollection('transactions');
      await database.collection('transactions').createIndex({ hash: 1 }, { unique: true });
      await database.collection('transactions').createIndex({ userId: 1 });
      await database.collection('transactions').createIndex({ walletAddress: 1 });
      console.log('Created transactions collection');
    }
    
    console.log('📊 MongoDB database initialized successfully');
  } catch (error) {
    console.error('❌ Error initializing MongoDB:', error);
    throw error;
  }
}

// User operations (unchanged)
async function createUser(email, username, password) {
  const database = await connectToMongoDB();
  const saltRounds = 12;
  const passwordHash = await bcrypt.hash(password, saltRounds);
  
  const user = {
    email,
    username,
    passwordHash,
    createdAt: new Date()
  };
  
  const result = await database.collection('users').insertOne(user);
  
  return {
    id: result.insertedId.toString(),
    email: user.email,
    username: user.username,
    createdAt: user.createdAt
  };
}

async function authenticateUser(email, password) {
  const database = await connectToMongoDB();
  const user = await database.collection('users').findOne({ email });
  
  if (!user) {
    return null;
  }
  
  const isValid = await bcrypt.compare(password, user.passwordHash);
  
  if (isValid) {
    return {
      id: user._id.toString(),
      email: user.email,
      username: user.username
    };
  }
  
  return null;
}

async function findUserById(userId) {
  const database = await connectToMongoDB();
  const user = await database.collection('users').findOne({ 
    _id: new ObjectId(userId) 
  });
  
  if (!user) return null;
  
  return {
    id: user._id.toString(),
    email: user.email,
    username: user.username,
    createdAt: user.createdAt
  };
}

// Wallet operations (unchanged)
async function createWallet(userId, accountName, address, privateKeyEncrypted) {
  const database = await connectToMongoDB();
  
  // Deactivate other wallets for this user
  await database.collection('walletAccounts').updateMany(
    { userId: new ObjectId(userId) },
    { $set: { isActive: false } }
  );
  
  const wallet = {
    userId: new ObjectId(userId),
    accountName,
    address,
    privateKeyEncrypted,
    isActive: true,
    createdAt: new Date()
  };
  
  const result = await database.collection('walletAccounts').insertOne(wallet);
  
  return {
    id: result.insertedId.toString(),
    userId: wallet.userId.toString(),
    account_name: wallet.accountName,
    address: wallet.address,
    is_active: wallet.isActive,
    created_at: wallet.createdAt
  };
}

async function getUserWallets(userId) {
  const database = await connectToMongoDB();
  const wallets = await database.collection('walletAccounts')
    .find({ userId: new ObjectId(userId) })
    .sort({ createdAt: -1 })
    .toArray();
  
  return wallets.map(wallet => ({
    id: wallet._id.toString(),
    account_name: wallet.accountName,
    address: wallet.address,
    is_active: wallet.isActive,
    created_at: wallet.createdAt
  }));
}

async function getWalletById(walletId, userId) {
  const database = await connectToMongoDB();
  const wallet = await database.collection('walletAccounts').findOne({
    _id: new ObjectId(walletId),
    userId: new ObjectId(userId)
  });
  
  if (!wallet) return null;
  
  return {
    id: wallet._id.toString(),
    account_name: wallet.accountName,
    address: wallet.address,
    is_active: wallet.isActive,
    created_at: wallet.createdAt
  };
}

async function getWalletPrivateKey(walletId, userId) {
  const database = await connectToMongoDB();
  const wallet = await database.collection('walletAccounts').findOne({
    _id: new ObjectId(walletId),
    userId: new ObjectId(userId)
  });
  
  return wallet?.privateKeyEncrypted || null;
} 

async function setActiveWallet(walletId, userId) {
  const database = await connectToMongoDB();
  
  // Deactivate all wallets for user
  await database.collection('walletAccounts').updateMany(
    { userId: new ObjectId(userId) },
    { $set: { isActive: false } }
  );
  
  // Activate selected wallet
  const result = await database.collection('walletAccounts').findOneAndUpdate(
    { 
      _id: new ObjectId(walletId),
      userId: new ObjectId(userId) 
    },
    { $set: { isActive: true } },
    { returnDocument: 'after' }
  );
  
  if (!result) {
    return null;
  }
  
  return {
    id: result._id.toString(),
    account_name: result.accountName,
    address: result.address,
    is_active: result.isActive,
    created_at: result.createdAt
  };
} 

async function deleteWallet(walletId, userId) {
  const database = await connectToMongoDB();
  
  // Also delete associated tokens
  await database.collection('tokens').deleteMany({
    walletId: new ObjectId(walletId),
    userId: new ObjectId(userId)
  });
  
  const result = await database.collection('walletAccounts').findOneAndDelete({
    _id: new ObjectId(walletId),
    userId: new ObjectId(userId)
  });
  
  return result;
}

// Token operations - NEW
async function addToken(userId, walletId, contractAddress, symbol, name, decimals) {
  const database = await connectToMongoDB();
  
  // Check if token already exists for this wallet
  const existingToken = await database.collection('tokens').findOne({
    walletId: new ObjectId(walletId),
    contractAddress: contractAddress.toLowerCase()
  });
  
  if (existingToken) {
    throw new Error('Token already exists for this wallet');
  }
  
  const token = {
    userId: new ObjectId(userId),
    walletId: new ObjectId(walletId),
    contractAddress: contractAddress.toLowerCase(),
    symbol,
    name,
    decimals,
    isVisible: true,
    createdAt: new Date()
  };
  
  const result = await database.collection('tokens').insertOne(token);
  
  return {
    id: result.insertedId.toString(),
    contract_address: token.contractAddress,
    symbol: token.symbol,
    name: token.name,
    decimals: token.decimals,
    is_visible: token.isVisible
  };
}

async function getWalletTokens(walletId, userId) {
  const database = await connectToMongoDB();
  const tokens = await database.collection('tokens')
    .find({ 
      walletId: new ObjectId(walletId),
      userId: new ObjectId(userId)
    })
    .sort({ createdAt: -1 })
    .toArray();
  
  return tokens.map(token => ({
    id: token._id.toString(),
    contract_address: token.contractAddress,
    symbol: token.symbol,
    name: token.name,
    decimals: token.decimals,
    is_visible: token.isVisible
  }));
}

async function updateTokenVisibility(tokenId, userId, isVisible) {
  const database = await connectToMongoDB();
  
  const result = await database.collection('tokens').findOneAndUpdate(
    {
      _id: new ObjectId(tokenId),
      userId: new ObjectId(userId)
    },
    { $set: { isVisible } },
    { returnDocument: 'after' }
  );
  
  return result;
}

async function removeToken(tokenId, userId) {
  const database = await connectToMongoDB();
  
  const result = await database.collection('tokens').findOneAndDelete({
    _id: new ObjectId(tokenId),
    userId: new ObjectId(userId)
  });
  
  return result;
}

// Transaction operations (updated to support token transactions)
async function saveTransaction(userId, walletAddress, hash, toAddress, fromAddress, value, timestamp, txType, blockNumber = null, tokenAddress = null, tokenSymbol = null, tokenDecimals = null) {
  const database = await connectToMongoDB();
  
  const transaction = {
    userId: new ObjectId(userId),
    walletAddress,
    hash,
    toAddress,
    fromAddress,
    value,
    timestamp,
    status: 'pending',
    txType,
    blockNumber,
    tokenAddress,
    tokenSymbol, 
    tokenDecimals,
    createdAt: new Date()
  };
  
  const result = await database.collection('transactions').insertOne(transaction);
  
  return {
    id: result.insertedId.toString(),
    ...transaction,
    userId: transaction.userId.toString()
  };
}

async function getTransactionByHash(hash, userId) {
  const database = await connectToMongoDB();
  const transaction = await database.collection('transactions').findOne({
    hash,
    userId: new ObjectId(userId)
  });
  
  if (!transaction) return null;
  
  return {
    ...transaction,
    id: transaction._id.toString(),
    userId: transaction.userId.toString()
  };
}

async function updateTransactionStatus(hash, status) {
  const database = await connectToMongoDB();
  const result = await database.collection('transactions').findOneAndUpdate(
    { hash },
    { $set: { status, updatedAt: new Date() } },
    { returnDocument: 'after' }
  );
  
  if (!result) return null;
  
  return {
    ...result,
    id: result._id.toString(),
    userId: result.userId.toString()
  };
}

async function getUserTransactions(userId, walletAddress = null, tokenAddress = null, limit = 50) {
  const database = await connectToMongoDB();
  
  const query = { userId: new ObjectId(userId) };
  if (walletAddress) {
    query.walletAddress = walletAddress;
  }
  if (tokenAddress) {
    query.tokenAddress = tokenAddress;
  }
  
  const transactions = await database.collection('transactions')
    .find(query)
    .sort({ timestamp: -1 })
    .limit(limit)
    .toArray();
  
  return transactions.map(tx => ({
    ...tx,
    id: tx._id.toString(),
    userId: tx.userId.toString()
  }));
}

// Cleanup function
async function closeConnection() {
  if (client) {
    await client.close();
    console.log('MongoDB connection closed');
  }
}

module.exports = {
  initializeDatabase,
  createUser,
  authenticateUser,
  findUserById,
  createWallet,
  getUserWallets,
  getWalletById,
  getWalletPrivateKey,
  setActiveWallet,
  deleteWallet,
  addToken,
  getWalletTokens,
  updateTokenVisibility,
  removeToken,
  saveTransaction,
  getTransactionByHash,
  updateTransactionStatus,
  getUserTransactions,
  closeConnection
}; 