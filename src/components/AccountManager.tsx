import { useState } from 'react';
import { Plus, Eye, EyeOff, Trash2 } from 'lucide-react';
import { WalletAccount } from '../lib/database';

interface AccountManagerProps {
  accounts: WalletAccount[];
  activeAccount: WalletAccount | null;
  onSelectAccount: (account: WalletAccount) => void;
  onCreateAccount: (accountName: string) => void;
  onImportAccount: (accountName: string, privateKey: string) => void;
  onDeleteAccount: (accountId: string) => void;
  isLoading: boolean;
}

export default function AccountManager({
  accounts,
  activeAccount,
  onSelectAccount,
  onCreateAccount,
  onImportAccount,
  onDeleteAccount,
  isLoading
}: AccountManagerProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showImportForm, setShowImportForm] = useState(false);
  const [newAccountName, setNewAccountName] = useState('');
  const [importAccountName, setImportAccountName] = useState('');
  const [importPrivateKey, setImportPrivateKey] = useState('');
  const [showPrivateKeys, setShowPrivateKeys] = useState<{ [key: string]: boolean }>({});

  const handleCreateAccount = () => {
    if (newAccountName.trim()) {
      onCreateAccount(newAccountName.trim());
      setNewAccountName('');
      setShowCreateForm(false);
    }
  };

  const handleImportAccount = () => {
    if (importAccountName.trim() && importPrivateKey.trim()) {
      onImportAccount(importAccountName.trim(), importPrivateKey.trim());
      setImportAccountName('');
      setImportPrivateKey('');
      setShowImportForm(false);
    }
  };

  const togglePrivateKeyVisibility = (accountId: string) => {
    setShowPrivateKeys(prev => ({
      ...prev,
      [accountId]: !prev[accountId]
    }));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-800">Accounts</h2>
        <div className="flex gap-2">
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="btn-primary px-3 py-1 text-sm flex items-center gap-1"
          >
            <Plus className="w-4 h-4" />
            Create
          </button>
          <button
            onClick={() => setShowImportForm(!showImportForm)}
            className="btn-secondary px-3 py-1 text-sm"
          >
            Import
          </button>
        </div>
      </div>

      {/* Create Account Form */}
      {showCreateForm && (
        <div className="glass p-4 rounded-lg">
          <h3 className="text-sm font-bold text-white mb-3">Create New Account</h3>
          <input
            type="text"
            placeholder="Account name (e.g., Main Account)"
            value={newAccountName}
            onChange={(e) => setNewAccountName(e.target.value)}
            className="form-input mb-3"
          />
          <div className="flex gap-2">
            <button
              onClick={handleCreateAccount}
              disabled={isLoading || !newAccountName.trim()}
              className="btn-primary px-4 py-2 text-sm disabled:opacity-50"
            >
              {isLoading ? 'Creating...' : 'Create'}
            </button>
            <button
              onClick={() => setShowCreateForm(false)}
              className="btn-secondary px-4 py-2 text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Import Account Form */}
      {showImportForm && (
        <div className="glass p-4 rounded-lg">
          <h3 className="text-sm font-bold text-white mb-3">Import Account</h3>
          <input
            type="text"
            placeholder="Account name"
            value={importAccountName}
            onChange={(e) => setImportAccountName(e.target.value)}
            className="form-input mb-3"
          />
          <input
            type="password"
            placeholder="Private key"
            value={importPrivateKey}
            onChange={(e) => setImportPrivateKey(e.target.value)}
            className="form-input mb-3"
          />
          <div className="flex gap-2">
            <button
              onClick={handleImportAccount}
              disabled={isLoading || !importAccountName.trim() || !importPrivateKey.trim()}
              className="btn-primary px-4 py-2 text-sm disabled:opacity-50"
            >
              {isLoading ? 'Importing...' : 'Import'}
            </button>
            <button
              onClick={() => setShowImportForm(false)}
              className="btn-secondary px-4 py-2 text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Accounts List */}
      <div className="space-y-2">
        {accounts.length === 0 ? (
          <p className="text-xs text-gray-500 text-center py-4">
            No accounts yet. Create or import your first account.
          </p>
        ) : (
          accounts.map((account) => (
            <div
              key={account._id}
              className={`glass p-3 rounded-lg cursor-pointer border-2 transition-colors ${
                activeAccount?._id === account._id
                  ? 'border-purple-400 bg-purple-50/10'
                  : 'border-transparent hover:border-white/20'
              }`}
              onClick={() => onSelectAccount(account)}
            >
              <div className="flex items-center justify-between mb-2">
                <div>
                  <span className="text-sm font-bold text-white">{account.accountName}</span>
                  {activeAccount?._id === account._id && (
                    <span className="ml-2 text-xs bg-purple-600 text-white px-2 py-1 rounded-full">
                      Active
                    </span>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePrivateKeyVisibility(account._id!);
                    }}
                    className="text-white/60 hover:text-white"
                  >
                    {showPrivateKeys[account._id!] ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                  {accounts.length > 1 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm('Are you sure you want to delete this account?')) {
                          onDeleteAccount(account._id!);
                        }
                      }}
                      className="text-red-400 hover:text-red-300"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
              
              <div className="text-xs text-white/80 font-mono break-all">
                {account.address.slice(0, 10)}...{account.address.slice(-8)}
              </div>
              
              {showPrivateKeys[account._id!] && (
                <div className="mt-2 p-2 bg-red-900/20 border border-red-500/30 rounded">
                  <p className="text-xs text-red-300 mb-1">⚠️ Private Key (Keep Secret!):</p>
                  <p className="text-xs font-mono text-white break-all">
                    {account.privateKey}
                  </p>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}