// Client-side API service for secure wallet operations
const API_BASE_URL = '/api';

interface User {
  id: string;
  email: string;
  username: string;
}

interface LoginResponse {
  user: User;
  token: string;
}

interface WalletAccount {
  id: string;
  accountName: string;
  address: string;
  isActive: boolean;
  createdAt: string;
}

interface TransactionRecord {
  id: string;
  user_id: string;
  wallet_address: string;
  hash: string;
  to: string;
  from: string;
  value: string;
  timestamp: number;
  status: 'pending' | 'confirmed' | 'failed';
  type: 'sent' | 'received';
  block_number?: number;
  created_at: string;
}

class ApiService {
  private static getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('auth_token');
    return {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` })
    };
  }

  private static async handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || `HTTP ${response.status}`);
    }
    return response.json();
  }

  // Authentication
  static async register(email: string, username: string, password: string): Promise<LoginResponse> {
    const response = await fetch(`${API_BASE_URL}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, username, password })
    });

    const result = await this.handleResponse<LoginResponse>(response);
    localStorage.setItem('auth_token', result.token);
    return result;
  }

  static async login(email: string, password: string): Promise<LoginResponse> {
    const response = await fetch(`${API_BASE_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const result = await this.handleResponse<LoginResponse>(response);
    localStorage.setItem('auth_token', result.token);
    return result;
  }

  static async getCurrentUser(): Promise<User | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/user`, {
        headers: this.getAuthHeaders()
      });

      return await this.handleResponse<User>(response);
    } catch (error) {
      localStorage.removeItem('auth_token');
      return null;
    }
  }

  static logout(): void {
    localStorage.removeItem('auth_token');
  }

  // Wallet operations - FIXED
  static async getWallets(): Promise<WalletAccount[]> {
    const response = await fetch(`${API_BASE_URL}/wallets`, {
      headers: this.getAuthHeaders()
    });

    return this.handleResponse<WalletAccount[]>(response);
  }

  // FIXED: Now includes password parameter
  static async createWallet(accountName: string, password: string, privateKey?: string): Promise<WalletAccount> {
    const response = await fetch(`${API_BASE_URL}/wallets`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ 
        accountName, 
        password, // Required field
        privateKey 
      })
    });

    return this.handleResponse<WalletAccount>(response);
  }

  static async setActiveWallet(walletId: string): Promise<WalletAccount> {
    const response = await fetch(`${API_BASE_URL}/wallets/${walletId}/active`, {
      method: 'PUT',
      headers: this.getAuthHeaders()
    });

    return this.handleResponse<WalletAccount>(response);
  }

  static async deleteWallet(walletId: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/wallets/${walletId}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders()
    });

    await this.handleResponse<{ message: string }>(response);
  }

  static async getWalletPrivateKey(walletId: string, password: string): Promise<string> {
    const response = await fetch(`${API_BASE_URL}/wallets/${walletId}/private-key`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ password })
    });

    const result = await this.handleResponse<{ privateKey: string }>(response);
    return result.privateKey;
  }

  // Transaction operations
  static async getTransactions(walletAddress?: string): Promise<TransactionRecord[]> {
    const params = new URLSearchParams();
    if (walletAddress) {
      params.append('walletAddress', walletAddress);
    }

    const response = await fetch(`${API_BASE_URL}/transactions?${params}`, {
      headers: this.getAuthHeaders()
    });

    return this.handleResponse<TransactionRecord[]>(response);
  }

  static async saveTransaction(
    walletAddress: string,
    hash: string,
    toAddress: string,
    fromAddress: string,
    value: string,
    timestamp: number,
    txType: 'sent' | 'received',
    blockNumber?: number
  ): Promise<TransactionRecord> {
    const response = await fetch(`${API_BASE_URL}/transactions`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({
        walletAddress,
        hash,
        toAddress,
        fromAddress,
        value,
        timestamp,
        txType,
        blockNumber
      })
    });

    return this.handleResponse<TransactionRecord>(response);
  }

  static async updateTransactionStatus(hash: string, status: 'confirmed' | 'failed'): Promise<TransactionRecord> {
    const response = await fetch(`${API_BASE_URL}/transactions/${hash}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ status })
    });

    return this.handleResponse<TransactionRecord>(response);
  }

  // Health check
  static async healthCheck(): Promise<{ status: string; timestamp: string }> {
    const response = await fetch(`${API_BASE_URL}/health`);
    return this.handleResponse<{ status: string; timestamp: string }>(response);
  }
}

export default ApiService;
export type { User, WalletAccount, TransactionRecord, LoginResponse }; 