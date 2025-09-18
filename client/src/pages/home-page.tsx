import React from 'react';
import { useAuth } from '@/hooks/use-auth';
import Wallet from '@/components/Wallet';
import { LogOut } from 'lucide-react';

export default function HomePage() {
  const { user, logoutMutation } = useAuth();

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  return (
    <div className="min-h-screen">
      <header className="glass backdrop-blur-lg border-b border-white/20 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <h1 className="text-2xl font-bold text-white">
              👋 Welcome, <span className="gradient-text">{user?.username || user?.email}</span>
            </h1>
            <button
              onClick={handleLogout}
              className="btn-secondary flex items-center gap-2 px-4 py-2"
            >
              <LogOut className="w-4 h-4" />
              🚪 Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-center">
          <Wallet />
        </div>
      </main>
    </div>
  );
}