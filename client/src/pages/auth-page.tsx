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
      <div className="card overflow-hidden max-w-4xl w-full">
        <div className="flex flex-col md:flex-row">
          {/* Left side - Form */}
          <div className="w-full md:w-1/2 p-8">
            <div className="mb-8">
              <div className="flex items-center gap-3 mb-4">
                <LucideWallet className="w-10 h-10 text-purple-600" />
                <h1 className="text-4xl font-bold gradient-text">Web Wallet</h1>
              </div>
              <p className="text-gray-600 text-lg">
                {isLogin ? 'Welcome back! Please sign in to your account.' : 'Create your account to get started with Web3.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Username
                  </label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 transform -translate-y-1/2 w-6 h-6 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                      <User className="text-white w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="form-input pl-14"
                      placeholder="Enter your username"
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
                  <div className="absolute left-3 top-1/2 transform -translate-y-1/2 w-6 h-6 bg-gradient-to-r from-green-500 to-teal-600 rounded-lg flex items-center justify-center">
                    <Mail className="text-white w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="form-input pl-14"
                    placeholder="Enter your email address"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 transform -translate-y-1/2 w-6 h-6 bg-gradient-to-r from-orange-500 to-red-600 rounded-lg flex items-center justify-center">
                    <Lock className="text-white w-4 h-4" />
                  </div>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="form-input pl-14"
                    placeholder="Enter your secure password"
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
                  ? 'Processing...'
                  : isLogin
                  ? 'Sign In'
                  : 'Create Account'
                }
              </button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-gray-600 text-sm mb-2">
                {isLogin ? "New to Web Wallet?" : "Already joined us?"}
              </p>
              <button
                onClick={() => setIsLogin(!isLogin)}
                className="bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent font-semibold text-sm hover:from-purple-700 hover:to-blue-700 transition-all duration-300 underline decoration-2 decoration-purple-300 hover:decoration-purple-500"
              >
                {isLogin 
                  ? "Create your free account" 
                  : "Sign in to your account"
                }
              </button>
            </div>
          </div>

          {/* Right side - Simple Design */}
          <div className="w-full md:w-1/2 bg-gradient-to-br from-purple-600 via-blue-600 to-indigo-700 p-8 text-white flex flex-col justify-center relative overflow-hidden">            
            {/* Decorative Elements */}
            <div className="absolute top-10 right-10 w-32 h-32 bg-white/10 rounded-full blur-3xl"></div>
            <div className="absolute bottom-10 left-10 w-24 h-24 bg-blue-300/20 rounded-full blur-2xl"></div>
          </div>
        </div>
      </div>
    </div>
  );
}