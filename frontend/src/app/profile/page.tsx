'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  ArrowLeft, 
  Copy, 
  Download, 
  Share2, 
  Shield, 
  User, 
  Mail, 
  QrCode,
  CheckCircle,
  IdCard,
  Globe,
  Camera
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { getTouristId } from '../../utils/touristId';
import Image from 'next/image';

interface User {
  email: string;
  name: string;
  userType: 'tourist' | 'police';
}

export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [touristId, setTouristId] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [qrDataURL, setQrDataURL] = useState<string>('');
  const router = useRouter();

  useEffect(() => {
    // Load user data
    const userData = localStorage.getItem('user');
    if (!userData) {
      router.push('/login');
      return;
    }

    const parsedUser = JSON.parse(userData);
    setUser(parsedUser);

    // Get tourist ID
    const storedTouristId = getTouristId(parsedUser.email) || localStorage.getItem('touristId');
    if (storedTouristId) {
      setTouristId(storedTouristId);
      generateQRCode(storedTouristId);
    }
  }, [router]);

  const generateQRCode = async (touristIdParam: string) => {
    // In a real app, you'd use a QR code library like qrcode
    // For now, we'll create a placeholder with the tourist ID
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 200;
    canvas.height = 200;
    
    if (ctx) {
      // Create a simple pattern as QR code placeholder
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, 200, 200);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(10, 10, 180, 180);
      ctx.fillStyle = '#000000';
      
      // Create a pattern that represents the tourist ID
      const hash = touristIdParam.split('').reduce((a, b) => {
        a = ((a << 5) - a) + b.charCodeAt(0);
        return a & a;
      }, 0);
      
      // Create a pattern based on the ID hash
      for (let i = 0; i < 10; i++) {
        for (let j = 0; j < 10; j++) {
          if ((hash + i + j) % 3 === 0) {
            ctx.fillRect(20 + i * 16, 20 + j * 16, 14, 14);
          }
        }
      }
      
      setQrDataURL(canvas.toDataURL());
    }
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(touristId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy to clipboard:', err);
    }
  };

  const downloadQRCode = () => {
    if (qrDataURL) {
      const link = document.createElement('a');
      link.href = qrDataURL;
      link.download = `digital-id-${touristId}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const shareProfile = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'My Digital Tourist ID',
          text: `My Digital Tourist ID: ${touristId}`,
          url: window.location.origin + '/verify/' + touristId
        });
      } catch (err) {
        console.error('Error sharing:', err);
      }
    } else {
      // Fallback for browsers that don't support Web Share API
      copyToClipboard();
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p>Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <header className="bg-white/10 backdrop-blur-md border-b border-white/20 p-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => router.back()}
              className="p-2 text-white/60 hover:text-white transition-colors rounded-lg hover:bg-white/10"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl font-bold text-white">Digital Profile</h1>
              <p className="text-purple-200 text-sm">Secure Digital Identity</p>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto p-6 space-y-6">
        {/* Profile Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-8"
        >
          <div className="flex flex-col lg:flex-row items-center lg:items-start space-y-6 lg:space-y-0 lg:space-x-8">
            {/* Profile Picture */}
            <div className="relative">
              <div className="w-32 h-32 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full flex items-center justify-center">
                <User className="w-16 h-16 text-white" />
              </div>
              <button className="absolute bottom-2 right-2 p-2 bg-white/20 backdrop-blur-sm rounded-full border border-white/30 hover:bg-white/30 transition-colors">
                <Camera className="w-4 h-4 text-white" />
              </button>
            </div>

            {/* Profile Info */}
            <div className="flex-1 text-center lg:text-left">
              <h2 className="text-3xl font-bold text-white mb-2">{user.name}</h2>
              <p className="text-purple-200 mb-4 flex items-center justify-center lg:justify-start">
                <Mail className="w-4 h-4 mr-2" />
                {user.email}
              </p>
              <div className="flex flex-wrap gap-4 justify-center lg:justify-start">
                <div className="bg-purple-600/20 px-3 py-1 rounded-lg border border-purple-500/30">
                  <span className="text-purple-200 text-sm">Tourist</span>
                </div>
                <div className="bg-green-600/20 px-3 py-1 rounded-lg border border-green-500/30">
                  <span className="text-green-200 text-sm">Verified</span>
                </div>
                <div className="bg-blue-600/20 px-3 py-1 rounded-lg border border-blue-500/30">
                  <span className="text-blue-200 text-sm">Active</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Digital ID Card */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6"
          >
            <div className="flex items-center space-x-3 mb-6">
              <div className="p-2 bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg">
                <IdCard className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-white">Digital Tourist ID</h3>
            </div>

            <div className="space-y-4">
              <div className="bg-gradient-to-r from-purple-600/20 to-pink-600/20 border border-purple-500/30 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-purple-200 text-sm font-medium">Tourist ID</span>
                  <button
                    onClick={copyToClipboard}
                    className="p-1 text-purple-300 hover:text-white transition-colors"
                  >
                    {copied ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-white font-mono text-lg break-all">{touristId}</p>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-400">Issued Date</span>
                  <p className="text-white font-medium">{new Date().toLocaleDateString()}</p>
                </div>
                <div>
                  <span className="text-gray-400">Status</span>
                  <p className="text-green-400 font-medium flex items-center">
                    <Shield className="w-3 h-3 mr-1" />
                    Active
                  </p>
                </div>
                <div>
                  <span className="text-gray-400">Type</span>
                  <p className="text-white font-medium">Digital Tourist</p>
                </div>
                <div>
                  <span className="text-gray-400">Region</span>
                  <p className="text-white font-medium flex items-center">
                    <Globe className="w-3 h-3 mr-1" />
                    Global
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* QR Code */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6"
          >
            <div className="flex items-center space-x-3 mb-6">
              <div className="p-2 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg">
                <QrCode className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-white">QR Code</h3>
            </div>

            <div className="text-center">
              <div className="bg-white p-4 rounded-xl mb-4 inline-block">
                {qrDataURL && (
                  <Image
                    src={qrDataURL}
                    alt="Digital ID QR Code"
                    width={200}
                    height={200}
                    className="rounded-lg"
                  />
                )}
              </div>
              <p className="text-gray-300 text-sm mb-4">
                Scan this QR code to verify identity instantly
              </p>
              <div className="flex space-x-2 justify-center">
                <button
                  onClick={downloadQRCode}
                  className="flex items-center space-x-2 px-4 py-2 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-300 rounded-lg transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Download</span>
                </button>
                <button
                  onClick={shareProfile}
                  className="flex items-center space-x-2 px-4 py-2 bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/30 text-purple-300 rounded-lg transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Share</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Additional Information */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
          className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6"
        >
          <h3 className="text-xl font-semibold text-white mb-6 flex items-center">
            <Shield className="w-5 h-5 mr-2" />
            Security Features
          </h3>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="w-12 h-12 bg-green-600/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <Shield className="w-6 h-6 text-green-400" />
              </div>
              <h4 className="text-white font-medium mb-2">Encrypted Storage</h4>
              <p className="text-gray-400 text-sm">Your data is protected with end-to-end encryption</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-600/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <QrCode className="w-6 h-6 text-blue-400" />
              </div>
              <h4 className="text-white font-medium mb-2">Instant Verification</h4>
              <p className="text-gray-400 text-sm">QR code provides immediate identity verification</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-purple-600/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <Globe className="w-6 h-6 text-purple-400" />
              </div>
              <h4 className="text-white font-medium mb-2">Global Access</h4>
              <p className="text-gray-400 text-sm">Valid across all supported regions and services</p>
            </div>
          </div>
        </motion.div>

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.8 }}
          className="flex flex-col sm:flex-row gap-4"
        >
          <button
            onClick={() => router.push('/tourist-dashboard')}
            className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-6 py-3 rounded-lg font-medium transition-all transform hover:scale-[1.02] active:scale-[0.98]"
          >
            Back to Dashboard
          </button>
          <button
            onClick={() => router.push('/settings')}
            className="flex-1 bg-white/10 hover:bg-white/20 border border-white/20 text-white px-6 py-3 rounded-lg font-medium transition-colors"
          >
            Account Settings
          </button>
        </motion.div>
      </div>
    </div>
  );
}