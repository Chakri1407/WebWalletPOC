// Client-side API service with ERC20 token support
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

interface Token {
  id: string;
  contractAddress: string;
  symbol: string;
  name: string;
  decimals: number;
  balance?: string;
  isVisible: boolean;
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

  // Wallet operations
  static async getWallets(): Promise<WalletAccount[]> {
    const response = await fetch(`${API_BASE_URL}/wallets`, {
      headers: this.getAuthHeaders()
    });

    return this.handleResponse<WalletAccount[]>(response);
  }

  static async createWallet(accountName: string, privateKey?: string): Promise<WalletAccount> {
    const response = await fetch(`${API_BASE_URL}/wallets`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ 
        accountName,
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

  static async getWalletPrivateKey(walletId: string): Promise<string> {
    const response = await fetch(`${API_BASE_URL}/wallets/${walletId}/private-key`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({})
    });

    const result = await this.handleResponse<{ privateKey: string }>(response);
    return result.privateKey;
  }

  // Token operations
  static async getTokens(walletId: string): Promise<Token[]> {
    const response = await fetch(`${API_BASE_URL}/tokens/${walletId}`, {
      headers: this.getAuthHeaders()
    });

    return this.handleResponse<Token[]>(response);
  }

  static async addToken(
    walletId: string,
    contractAddress: string,
    symbol: string,
    name: string,
    decimals: number
  ): Promise<Token> {
    const response = await fetch(`${API_BASE_URL}/tokens`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({
        walletId,
        contractAddress,
        symbol,
        name,
        decimals
      })
    });

    return this.handleResponse<Token>(response);
  }

  static async updateTokenVisibility(tokenId: string, isVisible: boolean): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/tokens/${tokenId}/visibility`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ isVisible })
    });

    await this.handleResponse<{ message: string }>(response);
  }

  static async removeToken(tokenId: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/tokens/${tokenId}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders()
    });

    await this.handleResponse<{ message: string }>(response);
  }

  // Transaction operations
  static async getTransactions(walletAddress?: string, tokenAddress?: string): Promise<TransactionRecord[]> {
    const params = new URLSearchParams();
    if (walletAddress) {
      params.append('walletAddress', walletAddress);
    }
    if (tokenAddress) {
      params.append('tokenAddress', tokenAddress);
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

  // Utility methods
  static isAuthenticated(): boolean {
    return !!localStorage.getItem('auth_token');
  }
}

export default ApiService;
export type { User, WalletAccount, Token, TransactionRecord, LoginResponse }; 