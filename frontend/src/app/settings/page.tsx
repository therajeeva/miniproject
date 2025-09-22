'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  ArrowLeft,
  Shield, 
  Bell, 
  MapPin, 
  Eye, 
  Lock, 
  Smartphone, 
  Globe, 
  User, 
  Mail, 
  Key,
  Database,
  AlertTriangle,
  CheckCircle,
  Settings,
  Moon,
  Sun,
  Volume2,
  VolumeX,
  Vibrate,
  Trash2,
  Download,
  Upload,
  RefreshCw,
  Save,
  X
} from 'lucide-react';
import { useRouter } from 'next/navigation';

interface User {
  email: string;
  name: string;
  userType: 'tourist' | 'police';
}

interface SettingsState {
  // Privacy Settings
  shareLocation: boolean;
  dataCollection: boolean;
  analyticsTracking: boolean;
  thirdPartySharing: boolean;
  
  // Notification Settings
  emergencyAlerts: boolean;
  pushNotifications: boolean;
  emailNotifications: boolean;
  smsAlerts: boolean;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  
  // Security Settings
  twoFactorAuth: boolean;
  biometricAuth: boolean;
  sessionTimeout: number;
  autoLogout: boolean;
  
  // Display Settings
  darkMode: boolean;
  language: string;
  mapStyle: string;
  units: 'metric' | 'imperial';
  
  // Data Settings
  autoBackup: boolean;
  dataRetention: number;
  lowDataMode: boolean;
}

export default function SettingsPage() {
  const [user, setUser] = useState<User | null>(null);
  const [settings, setSettings] = useState<SettingsState>({
    // Privacy Settings
    shareLocation: true,
    dataCollection: true,
    analyticsTracking: false,
    thirdPartySharing: false,
    
    // Notification Settings
    emergencyAlerts: true,
    pushNotifications: true,
    emailNotifications: true,
    smsAlerts: true,
    soundEnabled: true,
    vibrationEnabled: true,
    
    // Security Settings
    twoFactorAuth: false,
    biometricAuth: false,
    sessionTimeout: 30,
    autoLogout: true,
    
    // Display Settings
    darkMode: true,
    language: 'en',
    mapStyle: 'satellite',
    units: 'metric',
    
    // Data Settings
    autoBackup: true,
    dataRetention: 90,
    lowDataMode: false,
  });
  const [activeTab, setActiveTab] = useState('privacy');
  const [hasChanges, setHasChanges] = useState(false);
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

    // Load saved settings
    const savedSettings = localStorage.getItem('userSettings');
    if (savedSettings) {
      setSettings(prev => ({ ...prev, ...JSON.parse(savedSettings) }));
    }
  }, [router]);

  const updateSetting = (key: keyof SettingsState, value: any) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }));
    setHasChanges(true);
  };

  const saveSettings = async () => {
    try {
      localStorage.setItem('userSettings', JSON.stringify(settings));
      setHasChanges(false);
      // In a real app, you'd also send to backend
      console.log('Settings saved successfully');
    } catch (error) {
      console.error('Failed to save settings:', error);
    }
  };

  const resetSettings = () => {
    const defaultSettings: SettingsState = {
      shareLocation: true,
      dataCollection: true,
      analyticsTracking: false,
      thirdPartySharing: false,
      emergencyAlerts: true,
      pushNotifications: true,
      emailNotifications: true,
      smsAlerts: true,
      soundEnabled: true,
      vibrationEnabled: true,
      twoFactorAuth: false,
      biometricAuth: false,
      sessionTimeout: 30,
      autoLogout: true,
      darkMode: true,
      language: 'en',
      mapStyle: 'satellite',
      units: 'metric',
      autoBackup: true,
      dataRetention: 90,
      lowDataMode: false,
    };
    setSettings(defaultSettings);
    setHasChanges(true);
  };

  const exportData = () => {
    const dataToExport = {
      user,
      settings,
      exportDate: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(dataToExport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `safetrack-data-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const tabs = [
    { id: 'privacy', label: 'Privacy', icon: Shield },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: Lock },
    { id: 'display', label: 'Display', icon: Eye },
    { id: 'data', label: 'Data', icon: Database },
  ];

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p>Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <header className="bg-white/10 backdrop-blur-md border-b border-white/20 p-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => router.back()}
              className="p-2 text-white/60 hover:text-white transition-colors rounded-lg hover:bg-white/10"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl font-bold text-white">Settings</h1>
              <p className="text-purple-200 text-sm">Manage your preferences and privacy</p>
            </div>
          </div>
          
          {hasChanges && (
            <div className="flex items-center space-x-3">
              <span className="text-sm text-yellow-300">Unsaved changes</span>
              <button
                onClick={saveSettings}
                className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>Save</span>
              </button>
            </div>
          )}
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-6">
        <div className="grid lg:grid-cols-4 gap-6">
          {/* Sidebar Navigation */}
          <div className="lg:col-span-1">
            <nav className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-4 space-y-2">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors text-left ${
                      activeTab === tab.id
                        ? 'bg-purple-600/30 text-white border border-purple-500/50'
                        : 'text-white/70 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Content Area */}
          <div className="lg:col-span-3">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
              className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6"
            >
              {/* Privacy Settings */}
              {activeTab === 'privacy' && (
                <div className="space-y-6">
                  <div className="flex items-center space-x-3 mb-6">
                    <Shield className="w-6 h-6 text-purple-400" />
                    <h2 className="text-2xl font-bold text-white">Privacy Settings</h2>
                  </div>

                  <div className="space-y-6">
                    <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                      <div>
                        <h3 className="text-white font-medium">Location Sharing</h3>
                        <p className="text-gray-300 text-sm">Allow SafeTrack to access and share your location for safety monitoring</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.shareLocation}
                          onChange={(e) => updateSetting('shareLocation', e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                      </label>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                      <div>
                        <h3 className="text-white font-medium">Data Collection</h3>
                        <p className="text-gray-300 text-sm">Allow collection of usage data to improve services</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.dataCollection}
                          onChange={(e) => updateSetting('dataCollection', e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                      </label>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                      <div>
                        <h3 className="text-white font-medium">Analytics Tracking</h3>
                        <p className="text-gray-300 text-sm">Allow anonymous analytics to help improve the platform</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.analyticsTracking}
                          onChange={(e) => updateSetting('analyticsTracking', e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                      </label>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                      <div>
                        <h3 className="text-white font-medium">Third-Party Sharing</h3>
                        <p className="text-gray-300 text-sm">Allow sharing data with trusted partners (emergency services)</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.thirdPartySharing}
                          onChange={(e) => updateSetting('thirdPartySharing', e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* Notification Settings */}
              {activeTab === 'notifications' && (
                <div className="space-y-6">
                  <div className="flex items-center space-x-3 mb-6">
                    <Bell className="w-6 h-6 text-blue-400" />
                    <h2 className="text-2xl font-bold text-white">Notification Settings</h2>
                  </div>

                  <div className="space-y-6">
                    <div className="flex items-center justify-between p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
                      <div>
                        <h3 className="text-white font-medium flex items-center">
                          <AlertTriangle className="w-4 h-4 mr-2 text-red-400" />
                          Emergency Alerts
                        </h3>
                        <p className="text-gray-300 text-sm">Critical safety alerts and emergency notifications</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.emergencyAlerts}
                          onChange={(e) => updateSetting('emergencyAlerts', e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
                      </label>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                      <div>
                        <h3 className="text-white font-medium flex items-center">
                          <Smartphone className="w-4 h-4 mr-2 text-blue-400" />
                          Push Notifications
                        </h3>
                        <p className="text-gray-300 text-sm">Real-time app notifications</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.pushNotifications}
                          onChange={(e) => updateSetting('pushNotifications', e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                      </label>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                      <div>
                        <h3 className="text-white font-medium flex items-center">
                          <Mail className="w-4 h-4 mr-2 text-green-400" />
                          Email Notifications
                        </h3>
                        <p className="text-gray-300 text-sm">Safety reports and updates via email</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.emailNotifications}
                          onChange={(e) => updateSetting('emailNotifications', e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600"></div>
                      </label>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                        <div>
                          <h3 className="text-white font-medium flex items-center">
                            {settings.soundEnabled ? <Volume2 className="w-4 h-4 mr-2" /> : <VolumeX className="w-4 h-4 mr-2" />}
                            Sound
                          </h3>
                          <p className="text-gray-300 text-sm">Audio alerts</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={settings.soundEnabled}
                            onChange={(e) => updateSetting('soundEnabled', e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                        </label>
                      </div>

                      <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                        <div>
                          <h3 className="text-white font-medium flex items-center">
                            <Vibrate className="w-4 h-4 mr-2" />
                            Vibration
                          </h3>
                          <p className="text-gray-300 text-sm">Haptic feedback</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={settings.vibrationEnabled}
                            onChange={(e) => updateSetting('vibrationEnabled', e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Security Settings */}
              {activeTab === 'security' && (
                <div className="space-y-6">
                  <div className="flex items-center space-x-3 mb-6">
                    <Lock className="w-6 h-6 text-yellow-400" />
                    <h2 className="text-2xl font-bold text-white">Security Settings</h2>
                  </div>

                  <div className="space-y-6">
                    <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                      <div>
                        <h3 className="text-white font-medium">Two-Factor Authentication</h3>
                        <p className="text-gray-300 text-sm">Add an extra layer of security to your account</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.twoFactorAuth}
                          onChange={(e) => updateSetting('twoFactorAuth', e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-yellow-600"></div>
                      </label>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                      <div>
                        <h3 className="text-white font-medium">Biometric Authentication</h3>
                        <p className="text-gray-300 text-sm">Use fingerprint or face recognition</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.biometricAuth}
                          onChange={(e) => updateSetting('biometricAuth', e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-yellow-600"></div>
                      </label>
                    </div>

                    <div className="p-4 bg-white/5 rounded-lg">
                      <h3 className="text-white font-medium mb-2">Session Timeout</h3>
                      <p className="text-gray-300 text-sm mb-4">Automatically log out after inactivity (minutes)</p>
                      <select
                        value={settings.sessionTimeout}
                        onChange={(e) => updateSetting('sessionTimeout', parseInt(e.target.value))}
                        className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      >
                        <option value={15}>15 minutes</option>
                        <option value={30}>30 minutes</option>
                        <option value={60}>1 hour</option>
                        <option value={120}>2 hours</option>
                        <option value={0}>Never</option>
                      </select>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                      <div>
                        <h3 className="text-white font-medium">Auto Logout</h3>
                        <p className="text-gray-300 text-sm">Automatically logout when app is closed</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.autoLogout}
                          onChange={(e) => updateSetting('autoLogout', e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-yellow-600"></div>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* Display Settings */}
              {activeTab === 'display' && (
                <div className="space-y-6">
                  <div className="flex items-center space-x-3 mb-6">
                    <Eye className="w-6 h-6 text-cyan-400" />
                    <h2 className="text-2xl font-bold text-white">Display Settings</h2>
                  </div>

                  <div className="space-y-6">
                    <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                      <div>
                        <h3 className="text-white font-medium flex items-center">
                          {settings.darkMode ? <Moon className="w-4 h-4 mr-2" /> : <Sun className="w-4 h-4 mr-2" />}
                          Dark Mode
                        </h3>
                        <p className="text-gray-300 text-sm">Use dark theme for better battery life</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.darkMode}
                          onChange={(e) => updateSetting('darkMode', e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-600"></div>
                      </label>
                    </div>

                    <div className="p-4 bg-white/5 rounded-lg">
                      <h3 className="text-white font-medium mb-2 flex items-center">
                        <Globe className="w-4 h-4 mr-2" />
                        Language
                      </h3>
                      <p className="text-gray-300 text-sm mb-4">Choose your preferred language</p>
                      <select
                        value={settings.language}
                        onChange={(e) => updateSetting('language', e.target.value)}
                        className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                      >
                        <option value="en">English</option>
                        <option value="es">Español</option>
                        <option value="fr">Français</option>
                        <option value="de">Deutsch</option>
                        <option value="hi">हिन्दी</option>
                        <option value="zh">中文</option>
                      </select>
                    </div>

                    <div className="p-4 bg-white/5 rounded-lg">
                      <h3 className="text-white font-medium mb-2 flex items-center">
                        <MapPin className="w-4 h-4 mr-2" />
                        Map Style
                      </h3>
                      <p className="text-gray-300 text-sm mb-4">Choose map display style</p>
                      <select
                        value={settings.mapStyle}
                        onChange={(e) => updateSetting('mapStyle', e.target.value)}
                        className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                      >
                        <option value="satellite">Satellite</option>
                        <option value="street">Street Map</option>
                        <option value="terrain">Terrain</option>
                        <option value="hybrid">Hybrid</option>
                      </select>
                    </div>

                    <div className="p-4 bg-white/5 rounded-lg">
                      <h3 className="text-white font-medium mb-2">Units</h3>
                      <p className="text-gray-300 text-sm mb-4">Measurement units preference</p>
                      <div className="flex space-x-4">
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input
                            type="radio"
                            name="units"
                            value="metric"
                            checked={settings.units === 'metric'}
                            onChange={(e) => updateSetting('units', e.target.value as 'metric' | 'imperial')}
                            className="text-cyan-600 focus:ring-cyan-500"
                          />
                          <span className="text-white">Metric (km, °C)</span>
                        </label>
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input
                            type="radio"
                            name="units"
                            value="imperial"
                            checked={settings.units === 'imperial'}
                            onChange={(e) => updateSetting('units', e.target.value as 'metric' | 'imperial')}
                            className="text-cyan-600 focus:ring-cyan-500"
                          />
                          <span className="text-white">Imperial (mi, °F)</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Data Settings */}
              {activeTab === 'data' && (
                <div className="space-y-6">
                  <div className="flex items-center space-x-3 mb-6">
                    <Database className="w-6 h-6 text-green-400" />
                    <h2 className="text-2xl font-bold text-white">Data Management</h2>
                  </div>

                  <div className="space-y-6">
                    <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                      <div>
                        <h3 className="text-white font-medium">Auto Backup</h3>
                        <p className="text-gray-300 text-sm">Automatically backup your data to cloud</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.autoBackup}
                          onChange={(e) => updateSetting('autoBackup', e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600"></div>
                      </label>
                    </div>

                    <div className="p-4 bg-white/5 rounded-lg">
                      <h3 className="text-white font-medium mb-2">Data Retention</h3>
                      <p className="text-gray-300 text-sm mb-4">How long to keep your data (days)</p>
                      <select
                        value={settings.dataRetention}
                        onChange={(e) => updateSetting('dataRetention', parseInt(e.target.value))}
                        className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-green-500"
                      >
                        <option value={30}>30 days</option>
                        <option value={90}>90 days</option>
                        <option value={180}>6 months</option>
                        <option value={365}>1 year</option>
                        <option value={-1}>Forever</option>
                      </select>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                      <div>
                        <h3 className="text-white font-medium">Low Data Mode</h3>
                        <p className="text-gray-300 text-sm">Reduce data usage for limited connections</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.lowDataMode}
                          onChange={(e) => updateSetting('lowDataMode', e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600"></div>
                      </label>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <button
                        onClick={exportData}
                        className="flex items-center justify-center space-x-2 p-4 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-300 rounded-lg transition-colors"
                      >
                        <Download className="w-5 h-5" />
                        <span>Export Data</span>
                      </button>

                      <button
                        className="flex items-center justify-center space-x-2 p-4 bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/30 text-purple-300 rounded-lg transition-colors"
                      >
                        <Upload className="w-5 h-5" />
                        <span>Import Data</span>
                      </button>
                    </div>

                    <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
                      <h3 className="text-red-300 font-medium mb-2 flex items-center">
                        <Trash2 className="w-4 h-4 mr-2" />
                        Danger Zone
                      </h3>
                      <p className="text-red-200 text-sm mb-4">These actions cannot be undone</p>
                      <div className="space-y-3">
                        <button className="w-full bg-red-600/20 hover:bg-red-600/30 border border-red-500/50 text-red-300 px-4 py-2 rounded-lg transition-colors">
                          Clear All Data
                        </button>
                        <button className="w-full bg-red-600/20 hover:bg-red-600/30 border border-red-500/50 text-red-300 px-4 py-2 rounded-lg transition-colors">
                          Delete Account
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={resetSettings}
            className="flex items-center justify-center space-x-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white px-6 py-3 rounded-lg transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Reset to Defaults</span>
          </button>
          
          {hasChanges && (
            <button
              onClick={saveSettings}
              className="flex items-center justify-center space-x-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-6 py-3 rounded-lg transition-all transform hover:scale-[1.02]"
            >
              <Save className="w-4 h-4" />
              <span>Save Changes</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}