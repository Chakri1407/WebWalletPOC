import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useLocation } from 'wouter';
import { LucideWallet, Mail, Lock, User } from 'lucide-react';

export default function AuthPage() {
  const { user, loginMutation, registerMutation } = useAuth();
  const [, setLocation] = useLocation();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      setLocation('/');
    }
  }, [user, setLocation]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isLogin) {
      loginMutation.mutate({ email, password });
    } else {
      if (!username.trim()) {
        alert('Please enter a username');
        return;
      }
      registerMutation.mutate({ email, password, username });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="card overflow-hidden max-w-4xl w-full floating">
        <div className="flex flex-col md:flex-row">
          {/* Left side - Form */}
          <div className="w-full md:w-1/2 p-8">
            <div className="mb-8">
              <div className="flex items-center gap-3 mb-4">
                <div className="floating">
                  <LucideWallet className="w-10 h-10 text-purple-600" />
                </div>
                <h1 className="text-4xl font-bold gradient-text">Web Wallet</h1>
              </div>
              <p className="text-gray-600 text-lg">
                {isLogin ? '✨ Welcome back! Please sign in to your account.' : '🚀 Create your account to get started with Web3.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Username
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="form-input pl-12"
                      placeholder="👤 Enter your username"
                      required={!isLogin}
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="form-input pl-12"
                    placeholder="📧 Enter your email"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="form-input pl-12"
                    placeholder="🔒 Enter your password"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loginMutation.isPending || registerMutation.isPending}
                className="w-full btn-primary text-xl py-4 disabled:opacity-50"
              >
                {loginMutation.isPending || registerMutation.isPending
                  ? '⏳ Processing...'
                  : isLogin
                  ? '🔐 Sign In'
                  : '✨ Create Account'
                }
              </button>
            </form>

            <div className="mt-6 text-center">
              <button
                onClick={() => setIsLogin(!isLogin)}
                className="text-blue-600 hover:text-blue-800 text-sm"
              >
                {isLogin
                  ? "Don't have an account? Sign up"
                  : 'Already have an account? Sign in'
                }
              </button>
            </div>
          </div>

          {/* Right side - Hero */}
          <div className="w-full md:w-1/2 bg-gradient-to-br from-purple-600 via-blue-600 to-indigo-700 p-8 text-white flex flex-col justify-center relative overflow-hidden">
            <div className="relative z-10 mb-8">
              <div className="floating">
                <LucideWallet className="w-20 h-20 mb-6 opacity-90" />
              </div>
              <h2 className="text-4xl font-bold mb-4 bg-gradient-to-r from-white to-blue-100 bg-clip-text text-transparent">Your Web3 Gateway</h2>
              <p className="text-blue-100 text-xl mb-6 leading-relaxed">
                🌟 Securely manage your cryptocurrency on Holesky testnet with our beautiful, easy-to-use web wallet.
              </p>
            </div>
            
            {/* Decorative Elements */}
            <div className="absolute top-10 right-10 w-32 h-32 bg-white/10 rounded-full blur-3xl"></div>
            <div className="absolute bottom-10 left-10 w-24 h-24 bg-blue-300/20 rounded-full blur-2xl"></div>

            <div className="space-y-6 relative z-10">
              <div className="flex items-start gap-4">
                <div className="w-3 h-3 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full mt-2 flex-shrink-0 shadow-lg"></div>
                <div>
                  <h3 className="font-bold text-white text-lg">✨ Create & Import Wallets</h3>
                  <p className="text-blue-100">Generate new addresses or import existing ones with private keys</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-3 h-3 bg-gradient-to-r from-green-400 to-cyan-500 rounded-full mt-2 flex-shrink-0 shadow-lg"></div>
                <div>
                  <h3 className="font-bold text-white text-lg">💸 Send & Receive ETH</h3>
                  <p className="text-blue-100">Transfer Ethereum easily on the Holesky testnet</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-3 h-3 bg-gradient-to-r from-pink-400 to-purple-500 rounded-full mt-2 flex-shrink-0 shadow-lg"></div>
                <div>
                  <h3 className="font-bold text-white text-lg">🎨 Beautiful & Easy</h3>
                  <p className="text-blue-100">Modern interface designed for the best user experience</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}