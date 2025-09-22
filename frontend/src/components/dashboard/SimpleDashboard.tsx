// components/dashboard/SimpleDashboard.tsx - Simplified Real-time Dashboard
'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Shield, 
  AlertTriangle, 
  Users, 
  MapPin, 
  Activity,
  Bell
} from 'lucide-react';
import Globe3D from '../Globe3D';
import GeolocationTracker from '../tracking/GeolocationTracker';
import RealTimeSimulator from '../realtime/RealTimeSimulator';

// Simplified types
interface Stats {
  activeTourists: number;
  activeAlerts: number;
  totalAlerts: number;
  resolvedAlerts: number;
  safetyScore: number;
}

interface SimpleAlert {
  id: string;
  type: string;
  severity: string;
  timestamp: string;
  location: { latitude: number; longitude: number };
}

interface SimpleLocation {
  userId: string;
  latitude: number;
  longitude: number;
  timestamp: string;
}

// Stats Card Component
function StatCard({ 
  title, 
  value, 
  icon: Icon, 
  color, 
  trend 
}: { 
  title: string; 
  value: number; 
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>; 
  color: string;
  trend?: number;
}) {
  return (
    <motion.div
      className={`bg-white rounded-xl p-6 shadow-lg border-l-4 ${color}`}
      whileHover={{ scale: 1.02 }}
      transition={{ duration: 0.2 }}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <motion.p 
            className="text-3xl font-bold text-gray-900"
            key={value}
            initial={{ scale: 1.2, color: '#3B82F6' }}
            animate={{ scale: 1, color: '#111827' }}
            transition={{ duration: 0.3 }}
          >
            {value}
          </motion.p>
          {trend && (
            <p className={`text-sm ${trend > 0 ? 'text-green-600' : 'text-red-600'}`}>
              {trend > 0 ? '+' : ''}{trend}% from last hour
            </p>
          )}
        </div>
        <Icon className={`h-12 w-12 ${color.replace('border-l-', 'text-')}`} />
      </div>
    </motion.div>
  );
}

// Real-time Alert Feed
function AlertFeed({ alerts }: { alerts: SimpleAlert[] }) {
  return (
    <div className="bg-white rounded-xl p-6 shadow-lg">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Real-time Alerts</h3>
        <Bell className="h-5 w-5 text-red-500" />
      </div>
      <div className="space-y-3 max-h-96 overflow-y-auto">
        {alerts.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No active alerts</p>
        ) : (
          alerts.map((alert, index) => (
            <motion.div
              key={alert.id}
              className={`p-3 rounded-lg border-l-4 ${
                alert.severity === 'critical' ? 'border-red-500 bg-red-50' :
                alert.severity === 'high' ? 'border-orange-500 bg-orange-50' :
                'border-yellow-500 bg-yellow-50'
              }`}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <AlertTriangle className={`h-4 w-4 mr-2 ${
                    alert.severity === 'critical' ? 'text-red-500' :
                    alert.severity === 'high' ? 'text-orange-500' :
                    'text-yellow-500'
                  }`} />
                  <span className="font-medium text-gray-900">
                    {alert.type === 'panic' ? 'Panic Alert' :
                     alert.type === 'geo-fence' ? 'Geofence Alert' :
                     'Anomaly Alert'}
                  </span>
                </div>
                <span className="text-xs text-gray-500">
                  {new Date(alert.timestamp).toLocaleTimeString()}
                </span>
              </div>
              <p className="text-sm text-gray-600 mt-1">
                Location: {alert.location.latitude.toFixed(4)}, {alert.location.longitude.toFixed(4)}
              </p>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}

// Live Locations Display
function LiveLocations({ locations }: { locations: SimpleLocation[] }) {
  return (
    <div className="bg-white rounded-xl p-6 shadow-lg">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Live Tourist Locations</h3>
        <MapPin className="h-5 w-5 text-blue-500" />
      </div>
      <div className="space-y-2 max-h-96 overflow-y-auto">
        {locations.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No live locations</p>
        ) : (
          locations.slice(0, 10).map((location, index) => (
            <motion.div
              key={`${location.userId}-${location.timestamp}`}
              className="flex items-center justify-between p-2 rounded-lg bg-blue-50"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <div className="flex items-center">
                <Activity className="h-4 w-4 text-blue-500 mr-2" />
                <span className="text-sm font-medium">Tourist {location.userId.slice(-6)}</span>
              </div>
              <div className="text-xs text-gray-500">
                {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}

export default function SimpleDashboard() {
  const [stats, setStats] = useState<Stats>({
    activeTourists: 0,
    activeAlerts: 0,
    totalAlerts: 0,
    resolvedAlerts: 0,
    safetyScore: 85
  });
  
  const [alerts, setAlerts] = useState<SimpleAlert[]>([]);
  const [locations, setLocations] = useState<SimpleLocation[]>([]);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Load mock data instead of API calls
    const loadDashboardData = async () => {
      try {
        // Mock stats data
        setStats({
          activeTourists: 12,
          activeAlerts: 3,
          totalAlerts: 25,
          resolvedAlerts: 22,
          safetyScore: 85
        });
        
        // Mock alerts data
        setAlerts([
          {
            id: 'alert_1',
            type: 'panic',
            severity: 'critical',
            timestamp: new Date().toISOString(),
            location: { latitude: 25.5788, longitude: 91.8933 }
          },
          {
            id: 'alert_2',
            type: 'geo-fence',
            severity: 'high',
            timestamp: new Date(Date.now() - 300000).toISOString(),
            location: { latitude: 26.1445, longitude: 91.7362 }
          }
        ]);
      } catch (error) {
        console.error('Error loading dashboard data:', error);
      }
    };

    loadDashboardData();
  }, []);

  useEffect(() => {
    // Mock real-time connection
    setIsConnected(true);

    // Simulate real-time updates with mock data
    const interval = setInterval(() => {
      // Add mock location updates
      setLocations(prev => [
        {
          userId: `tourist_${Math.random().toString(36).substr(2, 9)}`,
          latitude: 25.5 + Math.random() * 2,
          longitude: 91.5 + Math.random() * 2,
          timestamp: new Date().toISOString()
        },
        ...prev
      ].slice(0, 20));
    }, 5000);

    return () => {
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Real-time Tourist Safety Dashboard</h1>
              <p className="text-gray-600 mt-2">Live monitoring and emergency response system</p>
            </div>
            <div className="flex items-center space-x-4">
              <div className={`flex items-center px-3 py-1 rounded-full text-sm ${
                isConnected ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
              }`}>
                <div className={`w-2 h-2 rounded-full mr-2 ${
                  isConnected ? 'bg-green-500' : 'bg-red-500'
                }`} />
                {isConnected ? 'Connected' : 'Disconnected'}
              </div>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          <StatCard
            title="Active Tourists"
            value={stats.activeTourists}
            icon={Users}
            color="border-l-blue-500"
            trend={2}
          />
          <StatCard
            title="Active Alerts"
            value={stats.activeAlerts}
            icon={AlertTriangle}
            color="border-l-red-500"
            trend={-1}
          />
          <StatCard
            title="Total Alerts"
            value={stats.totalAlerts}
            icon={Bell}
            color="border-l-orange-500"
          />
          <StatCard
            title="Resolved Alerts"
            value={stats.resolvedAlerts}
            icon={Shield}
            color="border-l-green-500"
            trend={5}
          />
          <StatCard
            title="Safety Score"
            value={stats.safetyScore}
            icon={Activity}
            color="border-l-purple-500"
            trend={1}
          />
        </div>

        {/* Main Dashboard Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* 3D Globe - Takes up 2 columns */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl p-6 shadow-lg">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Live 3D Globe</h3>
              <div className="h-96">
                <Globe3D 
                  tourists={[]} 
                  onTouristSelect={(tourist) => console.log('Tourist selected:', tourist)}
                />
              </div>
            </div>
          </div>

          {/* Alert Feed */}
          <div>
            <AlertFeed alerts={alerts} />
          </div>
        </div>

        {/* Bottom Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Live Locations */}
          <div>
            <LiveLocations locations={locations} />
          </div>

          {/* GPS Tracker */}
          <div>
            <div className="bg-white rounded-xl p-6 shadow-lg">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">GPS Tracking</h3>
              <GeolocationTracker />
            </div>
          </div>

          {/* Real-time Simulator */}
          <div>
            <div className="bg-white rounded-xl p-6 shadow-lg">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Live Data Simulator</h3>
              <RealTimeSimulator />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}