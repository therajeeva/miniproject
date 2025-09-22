// components/dashboard/RealTimeDashboard.tsx - Main Dashboard Component
'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Shield, 
  AlertTriangle, 
  Users, 
  MapPin, 
  Activity,
  Bell,
  Eye,
  TrendingUp,
  Navigation
} from 'lucide-react';
import Globe3D from '../Globe3D';
import GeolocationTracker from '../tracking/GeolocationTracker';

// Define comprehensive types for our dashboard
interface DashboardStats {
  activeTourists: number;
  activeAlerts: number;
  totalAlerts: number;
  criticalAlerts: number;
  totalTourists: number;
  resolvedAlerts: number;
  safetyScore: number;
  onlineStatus: 'online' | 'offline';
  lastUpdated: string;
}

interface Alert {
  _id: string;
  id: string;
  touristId: string;
  type: 'emergency' | 'incident' | 'warning' | 'info';
  severity: 'critical' | 'high' | 'medium' | 'low';
  message: string;
  location: {
    lat: number;
    lng: number;
    latitude?: number;
    longitude?: number;
  };
  timestamp: string;
  status: 'active' | 'resolved' | 'investigating';
  zoneName?: string;
  description?: string;
}

interface LocationLog {
  touristId: string;
  id: string;
  location: {
    lat: number;
    lng: number;
  };
  timestamp: string;
  accuracy: number;
  speed?: number;
  heading?: number;
}

// Animated stat card component
interface StatCardProps {
  icon: React.ReactNode;
  title: string;
  value: string | number;
  change?: string;
  trend?: 'up' | 'down' | 'neutral';
  color: string;
  delay?: number;
}

function StatCard({ icon, title, value, change, trend, color, delay = 0 }: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5 }}
      className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20 hover:bg-white/15 transition-all duration-300"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-400 text-sm font-medium">{title}</p>
          <motion.p 
            key={value}
            initial={{ scale: 1.2, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-2xl font-bold text-white mt-1"
          >
            {value}
          </motion.p>
          {change && (
            <div className={`flex items-center mt-2 text-sm ${
              trend === 'up' ? 'text-green-400' : 
              trend === 'down' ? 'text-red-400' : 
              'text-gray-400'
            }`}>
              <TrendingUp className={`w-4 h-4 mr-1 ${trend === 'down' ? 'rotate-180' : ''}`} />
              {change}
            </div>
          )}
        </div>
        <div className={`p-3 rounded-lg ${color}`}>
          {icon}
        </div>
      </div>
    </motion.div>
  );
}

// Real-time alert feed component
function AlertFeed({ alerts }: { alerts: Alert[] }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white flex items-center">
          <Bell className="w-5 h-5 mr-2" />
          Recent Alerts
        </h3>
        <div className="text-sm text-gray-400">
          {alerts.filter(a => a.status === 'active').length} active
        </div>
      </div>
      
      <div className="space-y-3 max-h-80 overflow-y-auto">
        <AnimatePresence>
          {alerts.slice(0, 10).map((alert, index) => (
            <motion.div
              key={alert._id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ delay: index * 0.1 }}
              className={`p-3 rounded-lg border-l-4 ${
                alert.severity === 'critical' ? 'border-red-500 bg-red-500/10' :
                alert.severity === 'high' ? 'border-orange-500 bg-orange-500/10' :
                alert.severity === 'medium' ? 'border-yellow-500 bg-yellow-500/10' :
                'border-blue-500 bg-blue-500/10'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      alert.status === 'active' ? 'bg-red-500/20 text-red-400' :
                      alert.status === 'resolved' ? 'bg-green-500/20 text-green-400' :
                      'bg-yellow-500/20 text-yellow-400'
                    }`}>
                      {alert.status}
                    </span>
                    <span className="text-white font-medium capitalize">
                      {alert.type}
                    </span>
                  </div>
                  <p className="text-gray-300 text-sm mt-1">
                    {alert.description || 'No description available'}
                  </p>
                  <div className="flex items-center text-gray-400 text-xs mt-2">
                    <MapPin className="w-3 h-3 mr-1" />
                    {alert.location.lat.toFixed(4)}, {alert.location.lng.toFixed(4)}
                    <span className="ml-2">
                      {new Date(alert.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
                <AlertTriangle className={`w-5 h-5 ${
                  alert.severity === 'critical' ? 'text-red-500' :
                  alert.severity === 'high' ? 'text-orange-500' :
                  alert.severity === 'medium' ? 'text-yellow-500' :
                  'text-blue-500'
                }`} />
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

// Active tourists component
function ActiveTourists({ locations }: { locations: LocationLog[] }) {
  const uniqueTourists = locations.reduce((acc, location) => {
    if (!acc.find(l => l.touristId === location.touristId)) {
      acc.push(location);
    }
    return acc;
  }, [] as LocationLog[]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white flex items-center">
          <Eye className="w-5 h-5 mr-2" />
          Active Tourists
        </h3>
        <div className="text-sm text-gray-400">
          {uniqueTourists.length} online
        </div>
      </div>
      
      <div className="space-y-2 max-h-60 overflow-y-auto">
        {uniqueTourists.slice(0, 8).map((location, index) => (
          <motion.div
            key={location.touristId}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.1 }}
            className="flex items-center justify-between p-3 bg-white/5 rounded-lg hover:bg-white/10 transition-colors"
          >
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                <Users className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-white text-sm font-medium">
                  Tourist #{location.touristId.slice(-6)}
                </p>
                <p className="text-gray-400 text-xs">
                  {new Date(location.timestamp).toLocaleTimeString()}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              {location.speed !== undefined && (
                <div className="text-xs text-gray-400">
                  <Navigation className="w-3 h-3 inline mr-1" />
                  {location.speed.toFixed(1)} km/h
                </div>
              )}
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

// Main dashboard component with mock data
export default function RealTimeDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalTourists: 1247,
    activeTourists: 89,
    totalAlerts: 45,
    activeAlerts: 12,
    criticalAlerts: 3,
    resolvedAlerts: 33,
    safetyScore: 87.5,
    onlineStatus: 'online',
    lastUpdated: new Date().toISOString(),
  });
  
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [locations, setLocations] = useState<LocationLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Mock data generators
  const generateMockAlerts = (): Alert[] => {
    const alertTypes = ['emergency', 'incident', 'warning', 'info'] as const;
    const severities = ['critical', 'high', 'medium', 'low'] as const;
    const statuses = ['active', 'resolved', 'investigating'] as const;
    const messages = [
      'Tourist reported missing in Kamakhya Temple area',
      'Heavy rainfall warning issued for Shillong region',
      'Traffic congestion on NH-40 near Guwahati',
      'Medical assistance requested at Kaziranga National Park',
      'Landslide alert for Haflong-Silchar route',
    ];

    return Array.from({ length: 15 }, (_, i) => ({
      _id: `alert_${i + 1}`,
      id: `alert_${i + 1}`,
      touristId: `tourist_${Math.floor(Math.random() * 100) + 1}`,
      type: alertTypes[Math.floor(Math.random() * alertTypes.length)],
      severity: severities[Math.floor(Math.random() * severities.length)],
      message: messages[Math.floor(Math.random() * messages.length)],
      location: {
        lat: 26.1445 + (Math.random() - 0.5) * 2,
        lng: 91.7362 + (Math.random() - 0.5) * 2,
      },
      timestamp: new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000).toISOString(),
      status: statuses[Math.floor(Math.random() * statuses.length)],
      zoneName: ['Guwahati', 'Shillong', 'Kaziranga', 'Tezpur'][Math.floor(Math.random() * 4)],
    }));
  };

  const generateMockLocations = (): LocationLog[] => {
    return Array.from({ length: 20 }, (_, i) => ({
      touristId: `tourist_${i + 1}`,
      id: `location_${i + 1}`,
      location: {
        lat: 26.1445 + (Math.random() - 0.5) * 2,
        lng: 91.7362 + (Math.random() - 0.5) * 2,
      },
      timestamp: new Date(Date.now() - Math.random() * 60 * 60 * 1000).toISOString(),
      accuracy: Math.random() * 10 + 5,
      speed: Math.random() * 80,
      heading: Math.random() * 360,
    }));
  };

  // Load initial data with mock data
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setLoading(true);
        
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        setAlerts(generateMockAlerts());
        setLocations(generateMockLocations());
        
      } catch (error) {
        console.error('Error loading dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadInitialData();
  }, []);

  // Simulate real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      // Randomly add new alerts
      if (Math.random() > 0.8) {
        const newAlert = generateMockAlerts()[0];
        newAlert._id = `alert_${Date.now()}`;
        newAlert.id = `alert_${Date.now()}`;
        newAlert.timestamp = new Date().toISOString();
        
        setAlerts(prev => [newAlert, ...prev].slice(0, 50));
        setStats(prev => ({
          ...prev,
          totalAlerts: prev.totalAlerts + 1,
          activeAlerts: newAlert.status === 'active' ? prev.activeAlerts + 1 : prev.activeAlerts,
          criticalAlerts: newAlert.severity === 'critical' ? prev.criticalAlerts + 1 : prev.criticalAlerts,
        }));
      }

      // Update location data
      setLocations(generateMockLocations());
    }, 10000); // Update every 10 seconds

    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 text-white">
      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-black/30 backdrop-blur-md border-b border-white/10 px-6 py-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-600 bg-clip-text text-transparent">
              Tourist Safety Command Center
            </h1>
            <p className="text-gray-400 text-sm">Real-time monitoring and alert system</p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-sm text-gray-400">Live</span>
            </div>
          </div>
        </div>
      </motion.header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 p-6">
        {/* Stats Cards */}
        <div className="lg:col-span-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
          <StatCard
            icon={<Users className="w-6 h-6 text-white" />}
            title="Total Tourists"
            value={stats.totalTourists}
            color="bg-blue-500/20"
            delay={0.1}
          />
          <StatCard
            icon={<Activity className="w-6 h-6 text-white" />}
            title="Active Now"
            value={stats.activeTourists}
            change="+5.2%"
            trend="up"
            color="bg-green-500/20"
            delay={0.2}
          />
          <StatCard
            icon={<AlertTriangle className="w-6 h-6 text-white" />}
            title="Total Alerts"
            value={stats.totalAlerts}
            color="bg-orange-500/20"
            delay={0.3}
          />
          <StatCard
            icon={<Bell className="w-6 h-6 text-white" />}
            title="Active Alerts"
            value={stats.activeAlerts}
            color="bg-red-500/20"
            delay={0.4}
          />
          <StatCard
            icon={<Shield className="w-6 h-6 text-white" />}
            title="Safety Score"
            value={`${stats.safetyScore}/100`}
            change="+2.1%"
            trend="up"
            color="bg-purple-500/20"
            delay={0.5}
          />
          <StatCard
            icon={<AlertTriangle className="w-6 h-6 text-white" />}
            title="Critical"
            value={stats.criticalAlerts}
            color="bg-red-600/20"
            delay={0.6}
          />
        </div>

        {/* 3D Globe */}
        <div className="lg:col-span-3 h-[600px]">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.7, duration: 0.8 }}
            className="h-full bg-white/5 rounded-xl border border-white/10 overflow-hidden"
          >
            <Globe3D
              tourists={locations.map(location => ({
                id: location.touristId,
                name: `Tourist ${location.touristId.slice(-6)}`,
                location: {
                  latitude: location.location.lat,
                  longitude: location.location.lng,
                  address: 'Northeast India'
                },
                safetyScore: 85,
                riskLevel: 'low' as const,
                lastSeen: new Date(location.timestamp),
                status: 'active' as const
              }))}
              onTouristSelect={(tourist) => {
                console.log('Tourist selected:', tourist);
              }}
            />
          </motion.div>
        </div>

        {/* Side Panel */}
        <div className="lg:col-span-1 space-y-6">
          {/* GPS Tracker */}
          <GeolocationTracker 
            onLocationUpdate={(location) => {
              console.log('Live location update:', location);
              // Here the location will be sent to backend automatically
            }}
          />
          
          {/* Alert Feed */}
          <AlertFeed alerts={alerts} />
          
          {/* Active Tourists */}
          <ActiveTourists locations={locations} />
        </div>
      </div>
    </div>
  );
}