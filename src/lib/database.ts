import { MongoClient, Db, Collection } from 'mongodb';

// User and wallet data types
export interface UserData {
  _id?: string;
  email: string;
  password: string;
  username: string;
  createdAt: Date;
}

export interface WalletAccount {
  _id?: string;
  userId: string;
  accountName: string;
  address: string;
  privateKey: string;
  createdAt: Date;
  isActive: boolean;
}

export interface TransactionRecord {
  _id?: string;
  userId: string;
  walletAddress: string;
  hash: string;
  to: string;
  from: string;
  value: string;
  timestamp: number;
  status: 'pending' | 'confirmed' | 'failed';
  type: 'sent' | 'received';
  blockNumber?: number;
}

class DatabaseConnection {
  private client: MongoClient | null = null;
  private db: Db | null = null;
  private readonly connectionString: string;

  constructor() {
    // For MongoDB Compass, use local connection string
    this.connectionString = process.env.MONGODB_URI || 'mongodb://localhost:27017/webwallet';
  }

  async connect(): Promise<void> {
    try {
      this.client = new MongoClient(this.connectionString);
      await this.client.connect();
      this.db = this.client.db('webwallet');
      console.log('Connected to MongoDB');
    } catch (error) {
      console.error('MongoDB connection error:', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.close();
      this.client = null;
      this.db = null;
    }
  }

  getDb(): Db {
    if (!this.db) {
      throw new Error('Database not connected');
    }
    return this.db;
  }

  // Collections
  getUsersCollection(): Collection<UserData> {
    return this.getDb().collection<UserData>('users');
  }

  getWalletsCollection(): Collection<WalletAccount> {
    return this.getDb().collection<WalletAccount>('wallets');
  }

  getTransactionsCollection(): Collection<TransactionRecord> {
    return this.getDb().collection<TransactionRecord>('transactions');
  }
}

// Singleton instance
const dbConnection = new DatabaseConnection();

export default dbConnection;

// Database operations
export class DatabaseService {
  static async initializeConnection(): Promise<void> {
    await dbConnection.connect();
  }

  // User operations
  static async createUser(userData: Omit<UserData, '_id' | 'createdAt'>): Promise<UserData> {
    const collection = dbConnection.getUsersCollection();
    const user: UserData = {
      ...userData,
      createdAt: new Date()
    };
    
    const result = await collection.insertOne(user);
    return { ...user, _id: result.insertedId.toString() };
  }

  static async findUserByEmail(email: string): Promise<UserData | null> {
    const collection = dbConnection.getUsersCollection();
    return await collection.findOne({ email });
  }

  static async findUserById(userId: string): Promise<UserData | null> {
    const collection = dbConnection.getUsersCollection();
    return await collection.findOne({ _id: userId as any });
  }

  // Wallet operations
  static async createWallet(walletData: Omit<WalletAccount, '_id' | 'createdAt'>): Promise<WalletAccount> {
    const collection = dbConnection.getWalletsCollection();
    const wallet: WalletAccount = {
      ...walletData,
      createdAt: new Date()
    };
    
    const result = await collection.insertOne(wallet);
    return { ...wallet, _id: result.insertedId.toString() };
  }

  static async getUserWallets(userId: string): Promise<WalletAccount[]> {
    const collection = dbConnection.getWalletsCollection();
    return await collection.find({ userId }).toArray();
  }

  static async updateWalletStatus(walletId: string, isActive: boolean): Promise<void> {
    const collection = dbConnection.getWalletsCollection();
    await collection.updateOne(
      { _id: walletId as any },
      { $set: { isActive } }
    );
  }

  static async deleteWallet(walletId: string): Promise<void> {
    const collection = dbConnection.getWalletsCollection();
    await collection.deleteOne({ _id: walletId as any });
  }

  // Transaction operations
  static async saveTransaction(transactionData: Omit<TransactionRecord, '_id'>): Promise<TransactionRecord> {
    const collection = dbConnection.getTransactionsCollection();
    const result = await collection.insertOne(transactionData);
    return { ...transactionData, _id: result.insertedId.toString() };
  }

  static async getUserTransactions(userId: string, walletAddress?: string): Promise<TransactionRecord[]> {
    const collection = dbConnection.getTransactionsCollection();
    const filter: any = { userId };
    if (walletAddress) {
      filter.walletAddress = walletAddress;
    }
    
    return await collection.find(filter)
      .sort({ timestamp: -1 })
      .limit(50)
      .toArray();
  }

  static async updateTransactionStatus(hash: string, status: 'confirmed' | 'failed'): Promise<void> {
    const collection = dbConnection.getTransactionsCollection();
    await collection.updateOne(
      { hash },
      { $set: { status } }
    );
  }
}