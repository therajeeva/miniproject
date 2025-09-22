'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Users, MapPin, Eye, EyeOff, ArrowRight, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface LoginData {
  email: string;
  password: string;
  userType: 'tourist' | 'police';
}

const RoleSelectionPage: React.FC = () => {
  const [selectedRole, setSelectedRole] = useState<'tourist' | 'police' | null>(null);
  const [loginData, setLoginData] = useState<LoginData>({
    email: '',
    password: '',
    userType: 'tourist'
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleRoleSelect = (role: 'tourist' | 'police') => {
    setSelectedRole(role);
    setLoginData(prev => ({ ...prev, userType: role }));
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Mock authentication - In real app, this would call your backend
      if (loginData.email && loginData.password) {
        // Store user data in localStorage
        const userData = {
          email: loginData.email,
          userType: loginData.userType,
          token: `mock_token_${Date.now()}`,
          isAuthenticated: true
        };
        localStorage.setItem('user', JSON.stringify(userData));
        localStorage.setItem('authToken', userData.token);

        // Redirect based on user type
        if (loginData.userType === 'police') {
          router.push('/police-dashboard');
        } else {
          router.push('/tourist-dashboard');
        }
      } else {
        setError('Please fill in all fields');
      }
    } catch {
      setError('Login failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <AnimatePresence mode="wait">
          {!selectedRole ? (
            // Role Selection Screen
            <motion.div
              key="role-selection"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {/* Header */}
              <div className="text-center mb-8">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2 }}
                  className="w-20 h-20 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4"
                >
                  <Shield className="w-10 h-10 text-white" />
                </motion.div>
                <h1 className="text-3xl font-bold text-white mb-2">Tourist Safety System</h1>
                <p className="text-blue-200">Choose your role to continue</p>
              </div>

              {/* Role Cards */}
              <div className="space-y-4">
                {/* Tourist Card */}
                <motion.button
                  whileHover={{ scale: 1.02, y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleRoleSelect('tourist')}
                  className="w-full bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6 text-left transition-all hover:bg-white/15"
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-blue-500 rounded-xl flex items-center justify-center">
                      <Users className="w-8 h-8 text-white" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-white mb-1">Tourist</h3>
                      <p className="text-blue-200 text-sm">Access safety features, emergency SOS, and location tracking</p>
                      <div className="flex items-center mt-2 text-green-400 text-sm">
                        <MapPin className="w-4 h-4 mr-1" />
                        GPS Tracking • Emergency Alerts • Safety Zones
                      </div>
                    </div>
                    <ArrowRight className="w-6 h-6 text-white/60" />
                  </div>
                </motion.button>

                {/* Police Card */}
                <motion.button
                  whileHover={{ scale: 1.02, y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleRoleSelect('police')}
                  className="w-full bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6 text-left transition-all hover:bg-white/15"
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-gradient-to-r from-red-500 to-orange-500 rounded-xl flex items-center justify-center">
                      <Shield className="w-8 h-8 text-white" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-white mb-1">Police Officer</h3>
                      <p className="text-blue-200 text-sm">Monitor tourists, respond to emergencies, and manage safety zones</p>
                      <div className="flex items-center mt-2 text-orange-400 text-sm">
                        <AlertTriangle className="w-4 h-4 mr-1" />
                        Emergency Response • Live Monitoring • Command Center
                      </div>
                    </div>
                    <ArrowRight className="w-6 h-6 text-white/60" />
                  </div>
                </motion.button>
              </div>

              {/* Footer */}
              <div className="text-center text-blue-300 text-sm">
                <p>Secure access with end-to-end encryption</p>
              </div>
            </motion.div>
          ) : (
            // Login Form
            <motion.div
              key="login-form"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-8"
            >
              {/* Header */}
              <div className="text-center mb-6">
                <button
                  onClick={() => setSelectedRole(null)}
                  className="absolute top-4 left-4 p-2 text-white/60 hover:text-white transition-colors"
                >
                  ←
                </button>
                <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
                  selectedRole === 'police' 
                    ? 'bg-gradient-to-r from-red-500 to-orange-500' 
                    : 'bg-gradient-to-r from-green-500 to-blue-500'
                }`}>
                  {selectedRole === 'police' ? (
                    <Shield className="w-8 h-8 text-white" />
                  ) : (
                    <Users className="w-8 h-8 text-white" />
                  )}
                </div>
                <h2 className="text-2xl font-bold text-white mb-1">
                  {selectedRole === 'police' ? 'Police Login' : 'Tourist Login'}
                </h2>
                <p className="text-blue-200 text-sm">
                  {selectedRole === 'police' 
                    ? 'Access your command center dashboard' 
                    : 'Access your safety and tracking features'
                  }
                </p>
              </div>

              {/* Login Form */}
              <form onSubmit={handleLogin} className="space-y-4">
                {/* Email Field */}
                <div>
                  <label className="block text-white text-sm font-medium mb-2">Email Address</label>
                  <input
                    type="email"
                    value={loginData.email}
                    onChange={(e) => setLoginData(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    placeholder={selectedRole === 'police' ? 'officer@police.gov' : 'tourist@example.com'}
                    required
                  />
                </div>

                {/* Password Field */}
                <div>
                  <label className="block text-white text-sm font-medium mb-2">Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={loginData.password}
                      onChange={(e) => setLoginData(prev => ({ ...prev, password: e.target.value }))}
                      className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all pr-12"
                      placeholder="Enter your password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/60 hover:text-white transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {/* Error Message */}
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-red-500/20 border border-red-500/30 rounded-lg p-3 text-red-300 text-sm"
                  >
                    {error}
                  </motion.div>
                )}

                {/* Demo Credentials */}
                <div className="bg-blue-500/20 border border-blue-500/30 rounded-lg p-3 text-blue-300 text-sm">
                  <p className="font-medium mb-1">Demo Credentials:</p>
                  <p>Email: {selectedRole}@demo.com</p>
                  <p>Password: demo123</p>
                </div>

                {/* Login Button */}
                <motion.button
                  type="submit"
                  disabled={isLoading}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className={`w-full py-3 rounded-lg font-medium text-white transition-all ${
                    selectedRole === 'police'
                      ? 'bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600'
                      : 'bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600'
                  } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {isLoading ? (
                    <div className="flex items-center justify-center space-x-2">
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Signing In...</span>
                    </div>
                  ) : (
                    `Sign In as ${selectedRole === 'police' ? 'Police Officer' : 'Tourist'}`
                  )}
                </motion.button>
              </form>

              {/* Footer */}
              <div className="text-center mt-6">
                <p className="text-white/60 text-sm">
                  Don&apos;t have an account?{' '}
                  <Link href="/register" className="text-blue-400 hover:text-blue-300 transition-colors">
                    Register here
                  </Link>
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default RoleSelectionPage;