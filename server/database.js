// Server-side database operations using PostgreSQL
const { Pool } = require('pg');
const bcrypt = require('bcrypt');

// Initialize PostgreSQL connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Initialize database tables
async function initializeDatabase() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        username VARCHAR(255) NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS wallet_accounts (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        account_name VARCHAR(255) NOT NULL,
        address VARCHAR(42) NOT NULL,
        private_key_encrypted TEXT NOT NULL,
        is_active BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS transactions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        wallet_address VARCHAR(42) NOT NULL,
        hash VARCHAR(66) UNIQUE NOT NULL,
        to_address VARCHAR(42) NOT NULL,
        from_address VARCHAR(42) NOT NULL,
        value VARCHAR(255) NOT NULL,
        timestamp BIGINT NOT NULL,
        status VARCHAR(20) DEFAULT 'pending',
        tx_type VARCHAR(20) NOT NULL,
        block_number INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log('Database tables initialized successfully');
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
}

// User operations
async function createUser(email, username, password) {
  const saltRounds = 12;
  const passwordHash = await bcrypt.hash(password, saltRounds);
  
  const result = await pool.query(
    'INSERT INTO users (email, username, password_hash) VALUES ($1, $2, $3) RETURNING id, email, username, created_at',
    [email, username, passwordHash]
  );
  
  return result.rows[0];
}

async function authenticateUser(email, password) {
  const result = await pool.query(
    'SELECT id, email, username, password_hash FROM users WHERE email = $1',
    [email]
  );
  
  if (result.rows.length === 0) {
    return null;
  }
  
  const user = result.rows[0];
  const isValid = await bcrypt.compare(password, user.password_hash);
  
  if (isValid) {
    return {
      id: user.id,
      email: user.email,
      username: user.username
    };
  }
  
  return null;
}

async function findUserById(userId) {
  const result = await pool.query(
    'SELECT id, email, username, created_at FROM users WHERE id = $1',
    [userId]
  );
  
  return result.rows[0] || null;
}

// Wallet operations
async function createWallet(userId, accountName, address, privateKeyEncrypted) {
  // Deactivate other wallets for this user
  await pool.query(
    'UPDATE wallet_accounts SET is_active = FALSE WHERE user_id = $1',
    [userId]
  );
  
  const result = await pool.query(
    'INSERT INTO wallet_accounts (user_id, account_name, address, private_key_encrypted, is_active) VALUES ($1, $2, $3, $4, TRUE) RETURNING *',
    [userId, accountName, address, privateKeyEncrypted]
  );
  
  return result.rows[0];
}

async function getUserWallets(userId) {
  const result = await pool.query(
    'SELECT id, user_id, account_name, address, is_active, created_at FROM wallet_accounts WHERE user_id = $1 ORDER BY created_at DESC',
    [userId]
  );
  
  return result.rows;
}

async function getWalletPrivateKey(walletId, userId) {
  const result = await pool.query(
    'SELECT private_key_encrypted FROM wallet_accounts WHERE id = $1 AND user_id = $2',
    [walletId, userId]
  );
  
  return result.rows[0]?.private_key_encrypted || null;
}

async function setActiveWallet(walletId, userId) {
  // Deactivate all wallets for user
  await pool.query(
    'UPDATE wallet_accounts SET is_active = FALSE WHERE user_id = $1',
    [userId]
  );
  
  // Activate selected wallet
  const result = await pool.query(
    'UPDATE wallet_accounts SET is_active = TRUE WHERE id = $1 AND user_id = $2 RETURNING *',
    [walletId, userId]
  );
  
  return result.rows[0];
}

async function deleteWallet(walletId, userId) {
  const result = await pool.query(
    'DELETE FROM wallet_accounts WHERE id = $1 AND user_id = $2 RETURNING *',
    [walletId, userId]
  );
  
  return result.rows[0];
}

// Transaction operations
async function saveTransaction(userId, walletAddress, hash, toAddress, fromAddress, value, timestamp, txType, blockNumber = null) {
  const result = await pool.query(
    'INSERT INTO transactions (user_id, wallet_address, hash, to_address, from_address, value, timestamp, tx_type, block_number) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *',
    [userId, walletAddress, hash, toAddress, fromAddress, value, timestamp, txType, blockNumber]
  );
  
  return result.rows[0];
}

async function getTransactionByHash(hash, userId) {
  const query = `
    SELECT * FROM transactions 
    WHERE hash = $1 AND user_id = $2
  `;
  
  const result = await pool.query(query, [hash, userId]);
  return result.rows[0];
}

async function updateTransactionStatus(hash, status) {
  const result = await pool.query(
    'UPDATE transactions SET status = $1 WHERE hash = $2 RETURNING *',
    [status, hash]
  );
  
  return result.rows[0];
}

async function getUserTransactions(userId, walletAddress = null, limit = 50) {
  let query = 'SELECT * FROM transactions WHERE user_id = $1';
  let params = [userId];
  
  if (walletAddress) {
    query += ' AND wallet_address = $2';
    params.push(walletAddress);
  }
  
  query += ' ORDER BY timestamp DESC LIMIT $' + (params.length + 1);
  params.push(limit);
  
  const result = await pool.query(query, params);
  return result.rows;
}

module.exports = {
  initializeDatabase,
  createUser,
  authenticateUser,
  findUserById,
  createWallet,
  getUserWallets,
  getWalletPrivateKey,
  setActiveWallet,
  deleteWallet,
  saveTransaction,
  getTransactionByHash,
  updateTransactionStatus,
  getUserTransactions,
  pool
};