'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Shield, 
  AlertTriangle, 
  MapPin, 
  Clock, 
  Phone, 
  MessageCircle, 
  Navigation,
  User,
  LogOut,
  Settings,
  Eye,
  RadioIcon,
  CheckCircle,
  Zap,
  Heart
} from 'lucide-react';
import { useRouter } from 'next/navigation';

interface User {
  email: string;
  userType: 'tourist' | 'police';
  token: string;
  isAuthenticated: boolean;
}

interface EmergencyAlert {
  id: string;
  touristId: string;
  touristName: string;
  touristEmail: string;
  type: 'auto-escalated' | 'manual-sos' | 'panic-button';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  location: {
    lat: number;
    lng: number;
    address: string;
  };
  timestamp: string;
  status: 'pending' | 'acknowledged' | 'responding' | 'resolved';
  responseTime?: string;
  assignedOfficer?: string;
}

interface TouristStatus {
  id: string;
  name: string;
  email: string;
  location: {
    lat: number;
    lng: number;
    address: string;
  };
  safetyScore: number;
  status: 'safe' | 'caution' | 'danger' | 'emergency';
  lastUpdate: string;
  heartRate?: number;
  batteryLevel?: number;
}

const PoliceDashboard: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [emergencyAlerts, setEmergencyAlerts] = useState<EmergencyAlert[]>([]);
  const [tourists, setTourists] = useState<TouristStatus[]>([]);
  const [selectedAlert, setSelectedAlert] = useState<EmergencyAlert | null>(null);
  const [activeTab, setActiveTab] = useState<'alerts' | 'tourists' | 'map'>('alerts');
  const router = useRouter();

  useEffect(() => {
    // Check authentication
    const userData = localStorage.getItem('user');
    if (!userData) {
      router.push('/auth');
      return;
    }

    const parsedUser = JSON.parse(userData);
    if (parsedUser.userType !== 'police') {
      router.push('/auth');
      return;
    }

    setUser(parsedUser);

    // Mock emergency alerts
    setEmergencyAlerts([
      {
        id: '1',
        touristId: 'tourist_001',
        touristName: 'John Smith',
        touristEmail: 'john.smith@email.com',
        type: 'auto-escalated',
        severity: 'high',
        message: 'Tourist entered high-crime area and did not respond to safety alert',
        location: {
          lat: 28.6139,
          lng: 77.2090,
          address: 'Paharganj Market, New Delhi, India'
        },
        timestamp: new Date(Date.now() - 300000).toISOString(),
        status: 'pending'
      },
      {
        id: '2',
        touristId: 'tourist_002',
        touristName: 'Sarah Johnson',
        touristEmail: 'sarah.j@email.com',
        type: 'manual-sos',
        severity: 'critical',
        message: 'EMERGENCY SOS ACTIVATED - Tourist in distress',
        location: {
          lat: 28.6129,
          lng: 77.2295,
          address: 'Red Fort Area, Delhi'
        },
        timestamp: new Date(Date.now() - 600000).toISOString(),
        status: 'acknowledged',
        assignedOfficer: 'Officer Kumar'
      }
    ]);

    // Mock tourist data
    setTourists([
      {
        id: 'tourist_001',
        name: 'John Smith',
        email: 'john.smith@email.com',
        location: {
          lat: 28.6139,
          lng: 77.2090,
          address: 'Paharganj Market, New Delhi'
        },
        safetyScore: 45,
        status: 'danger',
        lastUpdate: new Date(Date.now() - 60000).toISOString(),
        heartRate: 95,
        batteryLevel: 67
      },
      {
        id: 'tourist_002',
        name: 'Sarah Johnson',
        email: 'sarah.j@email.com',
        location: {
          lat: 28.6129,
          lng: 77.2295,
          address: 'Red Fort Area, Delhi'
        },
        safetyScore: 15,
        status: 'emergency',
        lastUpdate: new Date(Date.now() - 30000).toISOString(),
        heartRate: 120,
        batteryLevel: 23
      },
      {
        id: 'tourist_003',
        name: 'Mike Davis',
        email: 'mike.davis@email.com',
        location: {
          lat: 28.6289,
          lng: 77.2065,
          address: 'India Gate, New Delhi'
        },
        safetyScore: 90,
        status: 'safe',
        lastUpdate: new Date(Date.now() - 120000).toISOString(),
        heartRate: 72,
        batteryLevel: 89
      }
    ]);

    // Simulate new alerts
    const alertInterval = setInterval(() => {
      const shouldAddAlert = Math.random() > 0.95; // 5% chance every 15 seconds
      if (shouldAddAlert) {
        const newAlert: EmergencyAlert = {
          id: Date.now().toString(),
          touristId: `tourist_${Math.floor(Math.random() * 1000)}`,
          touristName: `Tourist ${Math.floor(Math.random() * 100)}`,
          touristEmail: `tourist${Math.floor(Math.random() * 100)}@email.com`,
          type: Math.random() > 0.5 ? 'auto-escalated' : 'manual-sos',
          severity: 'high',
          message: 'New emergency situation detected',
          location: {
            lat: 28.6 + Math.random() * 0.1,
            lng: 77.2 + Math.random() * 0.1,
            address: `Location ${Math.floor(Math.random() * 100)}, Delhi`
          },
          timestamp: new Date().toISOString(),
          status: 'pending'
        };
        setEmergencyAlerts(prev => [newAlert, ...prev]);
      }
    }, 15000);

    return () => clearInterval(alertInterval);
  }, [router]);

  const handleAcknowledgeAlert = (alertId: string) => {
    setEmergencyAlerts(prev => prev.map(alert => 
      alert.id === alertId 
        ? { ...alert, status: 'acknowledged', assignedOfficer: user?.email || 'Unknown Officer' }
        : alert
    ));
  };

  const handleRespondToAlert = (alertId: string) => {
    setEmergencyAlerts(prev => prev.map(alert => 
      alert.id === alertId 
        ? { ...alert, status: 'responding', responseTime: new Date().toISOString() }
        : alert
    ));
  };

  const handleResolveAlert = (alertId: string) => {
    setEmergencyAlerts(prev => prev.map(alert => 
      alert.id === alertId 
        ? { ...alert, status: 'resolved' }
        : alert
    ));
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('authToken');
    router.push('/auth');
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-400 bg-red-500/20 border-red-500/30';
      case 'high': return 'text-orange-400 bg-orange-500/20 border-orange-500/30';
      case 'medium': return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/30';
      case 'low': return 'text-blue-400 bg-blue-500/20 border-blue-500/30';
      default: return 'text-gray-400 bg-gray-500/20 border-gray-500/30';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'text-red-400';
      case 'acknowledged': return 'text-yellow-400';
      case 'responding': return 'text-blue-400';
      case 'resolved': return 'text-green-400';
      default: return 'text-gray-400';
    }
  };

  const getTouristStatusColor = (status: string) => {
    switch (status) {
      case 'safe': return 'text-green-400 bg-green-500/20 border-green-500/30';
      case 'caution': return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/30';
      case 'danger': return 'text-orange-400 bg-orange-500/20 border-orange-500/30';
      case 'emergency': return 'text-red-400 bg-red-500/20 border-red-500/30';
      default: return 'text-gray-400 bg-gray-500/20 border-gray-500/30';
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 to-purple-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900">
      {/* Header */}
      <header className="bg-gradient-to-r from-slate-900/80 via-blue-900/80 to-indigo-900/80 backdrop-blur-md border-b border-blue-500/30 p-6 shadow-xl">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-6">
            <div className="w-14 h-14 bg-gradient-to-br from-red-500 via-orange-500 to-yellow-500 rounded-xl flex items-center justify-center shadow-lg">
              <Shield className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent">
                Police Command Center
              </h1>
              <p className="text-blue-300 text-sm font-medium">{user.email}</p>
            </div>
          </div>
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-3 bg-gradient-to-r from-green-500/20 to-emerald-500/20 px-4 py-2 rounded-xl border border-green-500/30">
              <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse shadow-lg shadow-green-400/50" />
              <span className="text-green-400 text-sm font-bold">On Duty</span>
            </div>
            <button 
              onClick={() => router.push('/profile')}
              className="p-3 text-white/70 hover:text-white transition-all rounded-xl hover:bg-gradient-to-r hover:from-blue-500/20 hover:to-purple-500/20 hover:scale-105"
              title="View Profile"
            >
              <User className="w-6 h-6" />
            </button>
            <button 
              onClick={() => router.push('/settings')}
              className="p-3 text-white/70 hover:text-white transition-all rounded-xl hover:bg-gradient-to-r hover:from-blue-500/20 hover:to-purple-500/20 hover:scale-105"
              title="Settings"
            >
              <Settings className="w-6 h-6" />
            </button>
            <button 
              onClick={handleLogout}
              className="p-3 text-white/70 hover:text-red-400 transition-all rounded-xl hover:bg-gradient-to-r hover:from-red-500/20 hover:to-pink-500/20 hover:scale-105"
              title="Logout"
            >
              <LogOut className="w-6 h-6" />
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-6">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-gradient-to-br from-red-900/40 via-rose-900/40 to-pink-900/40 backdrop-blur-md border border-red-500/30 rounded-2xl p-6 text-center shadow-xl hover:shadow-red-500/20 transition-all hover:scale-105"
          >
            <div className="p-3 bg-gradient-to-br from-red-500 to-rose-500 rounded-xl mx-auto mb-4 w-fit shadow-lg">
              <AlertTriangle className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-white font-bold mb-2 text-lg">Active Alerts</h3>
            <p className="text-4xl font-bold bg-gradient-to-r from-red-400 to-rose-400 bg-clip-text text-transparent mb-1">
              {emergencyAlerts.filter(a => a.status === 'pending' || a.status === 'acknowledged').length}
            </p>
            <div className="flex items-center justify-center space-x-2">
              <div className="w-2 h-2 bg-red-400 rounded-full animate-pulse"></div>
              <p className="text-red-300 text-sm font-medium">Requires Attention</p>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-gradient-to-br from-blue-900/40 via-cyan-900/40 to-teal-900/40 backdrop-blur-md border border-blue-500/30 rounded-2xl p-6 text-center shadow-xl hover:shadow-blue-500/20 transition-all hover:scale-105"
          >
            <div className="p-3 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl mx-auto mb-4 w-fit shadow-lg">
              <User className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-white font-bold mb-2 text-lg">Tourists Tracked</h3>
            <p className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent mb-1">{tourists.length}</p>
            <div className="flex items-center justify-center space-x-2">
              <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
              <p className="text-blue-300 text-sm font-medium">Under Surveillance</p>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-gradient-to-br from-orange-900/40 via-amber-900/40 to-yellow-900/40 backdrop-blur-md border border-orange-500/30 rounded-2xl p-6 text-center shadow-xl hover:shadow-orange-500/20 transition-all hover:scale-105"
          >
            <div className="p-3 bg-gradient-to-br from-orange-500 to-amber-500 rounded-xl mx-auto mb-4 w-fit shadow-lg">
              <RadioIcon className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-white font-bold mb-2 text-lg">High Risk</h3>
            <p className="text-4xl font-bold bg-gradient-to-r from-orange-400 to-amber-400 bg-clip-text text-transparent mb-1">
              {tourists.filter(t => t.status === 'danger' || t.status === 'emergency').length}
            </p>
            <div className="flex items-center justify-center space-x-2">
              <div className="w-2 h-2 bg-orange-400 rounded-full animate-pulse"></div>
              <p className="text-orange-300 text-sm font-medium">Immediate Action</p>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-gradient-to-br from-green-900/40 via-emerald-900/40 to-teal-900/40 backdrop-blur-md border border-green-500/30 rounded-2xl p-6 text-center shadow-xl hover:shadow-green-500/20 transition-all hover:scale-105"
          >
            <div className="p-3 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl mx-auto mb-4 w-fit shadow-lg">
              <CheckCircle className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-white font-bold mb-2 text-lg">Resolved Today</h3>
            <p className="text-4xl font-bold bg-gradient-to-r from-green-400 to-emerald-400 bg-clip-text text-transparent mb-1">
              {emergencyAlerts.filter(a => a.status === 'resolved').length}
            </p>
            <div className="flex items-center justify-center space-x-2">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <p className="text-green-300 text-sm font-medium">Successfully Handled</p>
            </div>
          </motion.div>
        </div>

        {/* Tab Navigation */}
        <div className="flex space-x-1 bg-white/10 p-1 rounded-lg mb-6">
          {[
            { id: 'alerts', label: 'Emergency Alerts', icon: AlertTriangle },
            { id: 'tourists', label: 'Tourist Monitoring', icon: User },
            { id: 'map', label: 'Live Map', icon: MapPin }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex-1 flex items-center justify-center space-x-2 py-3 px-4 rounded-lg transition-all ${
                activeTab === tab.id
                  ? 'bg-white/20 text-white'
                  : 'text-white/60 hover:text-white hover:bg-white/10'
              }`}
            >
              <tab.icon className="w-5 h-5" />
              <span className="font-medium">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Content Area */}
        {activeTab === 'alerts' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Alerts List */}
            <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Emergency Alerts</h3>
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {emergencyAlerts.map((alert) => (
                  <motion.div
                    key={alert.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`p-4 rounded-lg border cursor-pointer transition-all hover:scale-[1.02] ${getSeverityColor(alert.severity)}`}
                    onClick={() => setSelectedAlert(alert)}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h4 className="text-white font-semibold">{alert.touristName}</h4>
                        <p className="text-white/80 text-sm">{alert.touristEmail}</p>
                      </div>
                      <div className="text-right">
                        <span className={`text-xs font-medium px-2 py-1 rounded ${getSeverityColor(alert.severity)}`}>
                          {alert.severity.toUpperCase()}
                        </span>
                        <p className={`text-sm font-medium mt-1 ${getStatusColor(alert.status)}`}>
                          {alert.status.toUpperCase()}
                        </p>
                      </div>
                    </div>
                    <p className="text-white/90 text-sm mb-2">{alert.message}</p>
                    <div className="flex items-center justify-between text-xs text-white/60">
                      <span className="flex items-center">
                        <MapPin className="w-3 h-3 mr-1" />
                        {alert.location.address}
                      </span>
                      <span className="flex items-center">
                        <Clock className="w-3 h-3 mr-1" />
                        {new Date(alert.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Alert Details */}
            <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Alert Details</h3>
              {selectedAlert ? (
                <div className="space-y-4">
                  <div className={`p-4 rounded-lg border ${getSeverityColor(selectedAlert.severity)}`}>
                    <h4 className="text-white font-semibold text-lg mb-2">{selectedAlert.touristName}</h4>
                    <p className="text-white/90 mb-3">{selectedAlert.message}</p>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-white/60">Type:</span>
                        <p className="text-white">{selectedAlert.type.replace('-', ' ').toUpperCase()}</p>
                      </div>
                      <div>
                        <span className="text-white/60">Severity:</span>
                        <p className="text-white">{selectedAlert.severity.toUpperCase()}</p>
                      </div>
                      <div>
                        <span className="text-white/60">Status:</span>
                        <p className={getStatusColor(selectedAlert.status)}>{selectedAlert.status.toUpperCase()}</p>
                      </div>
                      <div>
                        <span className="text-white/60">Time:</span>
                        <p className="text-white">{new Date(selectedAlert.timestamp).toLocaleString()}</p>
                      </div>
                    </div>
                    <div className="mt-3">
                      <span className="text-white/60">Location:</span>
                      <p className="text-white">{selectedAlert.location.address}</p>
                      <p className="text-white/60 text-sm">
                        {selectedAlert.location.lat.toFixed(4)}, {selectedAlert.location.lng.toFixed(4)}
                      </p>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="grid grid-cols-2 gap-3">
                    {selectedAlert.status === 'pending' && (
                      <>
                        <button
                          onClick={() => handleAcknowledgeAlert(selectedAlert.id)}
                          className="flex items-center justify-center space-x-2 p-3 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition-colors"
                        >
                          <Eye className="w-5 h-5" />
                          <span>Acknowledge</span>
                        </button>
                        <button
                          onClick={() => handleRespondToAlert(selectedAlert.id)}
                          className="flex items-center justify-center space-x-2 p-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                        >
                          <Navigation className="w-5 h-5" />
                          <span>Respond</span>
                        </button>
                      </>
                    )}
                    {selectedAlert.status === 'acknowledged' && (
                      <button
                        onClick={() => handleRespondToAlert(selectedAlert.id)}
                        className="col-span-2 flex items-center justify-center space-x-2 p-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                      >
                        <Navigation className="w-5 h-5" />
                        <span>Dispatch Unit</span>
                      </button>
                    )}
                    {selectedAlert.status === 'responding' && (
                      <button
                        onClick={() => handleResolveAlert(selectedAlert.id)}
                        className="col-span-2 flex items-center justify-center space-x-2 p-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                      >
                        <CheckCircle className="w-5 h-5" />
                        <span>Mark Resolved</span>
                      </button>
                    )}
                  </div>

                  {/* Contact Actions */}
                  <div className="grid grid-cols-2 gap-3">
                    <button className="flex items-center justify-center space-x-2 p-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors">
                      <Phone className="w-5 h-5" />
                      <span>Call Tourist</span>
                    </button>
                    <button className="flex items-center justify-center space-x-2 p-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors">
                      <MessageCircle className="w-5 h-5" />
                      <span>Send Message</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center text-white/60 py-12">
                  <AlertTriangle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Select an alert to view details</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'tourists' && (
          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Tourist Monitoring</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {tourists.map((tourist) => (
                <div key={tourist.id} className={`p-4 rounded-lg border ${getTouristStatusColor(tourist.status)}`}>
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h4 className="text-white font-semibold">{tourist.name}</h4>
                      <p className="text-white/80 text-sm">{tourist.email}</p>
                    </div>
                    <span className={`text-xs font-medium px-2 py-1 rounded ${getTouristStatusColor(tourist.status)}`}>
                      {tourist.status.toUpperCase()}
                    </span>
                  </div>
                  
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-white/60">Safety Score:</span>
                      <span className="text-white font-medium">{tourist.safetyScore}%</span>
                    </div>
                    <div className="w-full bg-white/20 rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full transition-all ${
                          tourist.safetyScore >= 70 ? 'bg-green-500' :
                          tourist.safetyScore >= 40 ? 'bg-yellow-500' :
                          tourist.safetyScore >= 20 ? 'bg-orange-500' : 'bg-red-500'
                        }`}
                        style={{ width: `${tourist.safetyScore}%` }}
                      />
                    </div>
                    
                    {tourist.heartRate && (
                      <div className="flex items-center justify-between">
                        <span className="text-white/60 flex items-center">
                          <Heart className="w-4 h-4 mr-1" />
                          Heart Rate:
                        </span>
                        <span className="text-white font-medium">{tourist.heartRate} BPM</span>
                      </div>
                    )}
                    
                    {tourist.batteryLevel && (
                      <div className="flex items-center justify-between">
                        <span className="text-white/60 flex items-center">
                          <Zap className="w-4 h-4 mr-1" />
                          Battery:
                        </span>
                        <span className="text-white font-medium">{tourist.batteryLevel}%</span>
                      </div>
                    )}
                    
                    <div className="pt-2 border-t border-white/20">
                      <span className="text-white/60 text-xs">Location:</span>
                      <p className="text-white text-xs">{tourist.location.address}</p>
                      <span className="text-white/60 text-xs">
                        Last update: {new Date(tourist.lastUpdate).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mt-3">
                    <button className="flex items-center justify-center space-x-1 p-2 bg-white/10 rounded text-white text-xs hover:bg-white/20 transition-colors">
                      <MapPin className="w-3 h-3" />
                      <span>Locate</span>
                    </button>
                    <button className="flex items-center justify-center space-x-1 p-2 bg-white/10 rounded text-white text-xs hover:bg-white/20 transition-colors">
                      <MessageCircle className="w-3 h-3" />
                      <span>Contact</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'map' && (
          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Live Map View</h3>
            <div className="bg-slate-800 rounded-lg p-8 text-center">
              <MapPin className="w-16 h-16 text-white/40 mx-auto mb-4" />
              <p className="text-white/60 text-lg">Interactive Map Coming Soon</p>
              <p className="text-white/40 text-sm mt-2">Real-time tourist locations and emergency alerts</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PoliceDashboard;