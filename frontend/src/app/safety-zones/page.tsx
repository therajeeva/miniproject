'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Navigation from '../../components/Navigation';

interface SafetyZone {
  id: string;
  name: string;
  type: 'safe' | 'danger' | 'restricted' | 'border';
  riskLevel: number;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  radius: number;
  description: string;
  activeAlerts: number;
  touristsInZone: number;
  isActive: boolean;
}

const SafetyZonesPage: React.FC = () => {
  const [zones, setZones] = useState<SafetyZone[]>([]);
  const [selectedZone, setSelectedZone] = useState<SafetyZone | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'safe' | 'danger' | 'restricted' | 'border'>('all');

  useEffect(() => {
    // Simulate loading zone data
    setTimeout(() => {
      const mockZones: SafetyZone[] = [
        {
          id: 'zone_001',
          name: 'Shillong Safe Tourist Zone',
          type: 'safe',
          riskLevel: 15,
          coordinates: { latitude: 25.5788, longitude: 91.8933 },
          radius: 20000,
          description: 'Well-monitored tourist area with 24/7 emergency services',
          activeAlerts: 0,
          touristsInZone: 45,
          isActive: true
        },
        {
          id: 'zone_002',
          name: 'Restricted Military Zone - Arunachal',
          type: 'restricted',
          riskLevel: 95,
          coordinates: { latitude: 27.0844, longitude: 93.6053 },
          radius: 5000,
          description: 'Military installation - unauthorized entry prohibited',
          activeAlerts: 1,
          touristsInZone: 0,
          isActive: true
        },
        {
          id: 'zone_003',
          name: 'Kaziranga Dense Forest',
          type: 'danger',
          riskLevel: 75,
          coordinates: { latitude: 26.5775, longitude: 93.1714 },
          radius: 8000,
          description: 'Wild animal habitat - guide required, daylight only',
          activeAlerts: 2,
          touristsInZone: 12,
          isActive: true
        },
        {
          id: 'zone_004',
          name: 'India-China Border Area',
          type: 'border',
          riskLevel: 90,
          coordinates: { latitude: 27.7000, longitude: 92.1000 },
          radius: 15000,
          description: 'International border - special permits required',
          activeAlerts: 0,
          touristsInZone: 3,
          isActive: true
        },
        {
          id: 'zone_005',
          name: 'Tawang High Altitude Zone',
          type: 'danger',
          riskLevel: 80,
          coordinates: { latitude: 27.5856, longitude: 91.8573 },
          radius: 10000,
          description: 'High altitude area - weather conditions change rapidly',
          activeAlerts: 1,
          touristsInZone: 8,
          isActive: true
        }
      ];
      setZones(mockZones);
      setIsLoading(false);
    }, 1000);
  }, []);

  const filteredZones = zones.filter(zone => 
    filter === 'all' || zone.type === filter
  );

  const getZoneColor = (type: string) => {
    switch (type) {
      case 'safe':
        return 'from-green-500 to-green-600';
      case 'danger':
        return 'from-orange-500 to-red-500';
      case 'restricted':
        return 'from-red-600 to-red-700';
      case 'border':
        return 'from-purple-500 to-purple-600';
      default:
        return 'from-gray-500 to-gray-600';
    }
  };

  const getZoneIcon = (type: string) => {
    switch (type) {
      case 'safe':
        return (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
        );
      case 'danger':
        return (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.861-.833-2.631 0L4.268 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        );
      case 'restricted':
        return (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728L5.636 5.636m12.728 12.728L18.364 5.636A9 9 0 015.636 18.364m12.728 0a9 9 0 01-12.728 0" />
          </svg>
        );
      case 'border':
        return (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Navigation />
        <main className="flex-1 flex items-center justify-center">
          <motion.div
            className="text-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <motion.div
              className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            />
            <h2 className="text-xl font-semibold text-gray-700">Loading Safety Zones...</h2>
          </motion.div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Navigation />
      <main className="flex-1">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Safety Zones</h1>
              <p className="text-gray-600 mt-1">Monitor and manage danger zones across Northeast India</p>
            </div>
            <div className="flex space-x-2">
              {['all', 'safe', 'danger', 'restricted', 'border'].map((filterType) => (
                <button
                  key={filterType}
                  onClick={() => setFilter(filterType as 'all' | 'safe' | 'danger' | 'restricted' | 'border')}
                  className={`px-4 py-2 rounded-lg font-medium transition-all ${
                    filter === filterType
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {filterType.charAt(0).toUpperCase() + filterType.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Zone List */}
            <div className="lg:col-span-2 space-y-4">
              <AnimatePresence>
                {filteredZones.map((zone, index) => (
                  <motion.div
                    key={zone.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ delay: index * 0.1 }}
                    className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden hover:shadow-xl transition-shadow cursor-pointer"
                    onClick={() => setSelectedZone(zone)}
                  >
                    <div className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start space-x-4">
                          <div className={`p-3 rounded-xl bg-gradient-to-r ${getZoneColor(zone.type)} text-white`}>
                            {getZoneIcon(zone.type)}
                          </div>
                          <div>
                            <h3 className="text-xl font-bold text-gray-900">{zone.name}</h3>
                            <p className="text-gray-600 mt-1">{zone.description}</p>
                            <div className="flex items-center space-x-4 mt-3">
                              <span className="text-sm text-gray-500">
                                Risk Level: <span className={`font-semibold ${
                                  zone.riskLevel >= 80 ? 'text-red-600' :
                                  zone.riskLevel >= 50 ? 'text-orange-600' : 'text-green-600'
                                }`}>{zone.riskLevel}/100</span>
                              </span>
                              <span className="text-sm text-gray-500">
                                Radius: {(zone.radius / 1000).toFixed(1)} km
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                            zone.isActive 
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}>
                            {zone.isActive ? 'Active' : 'Inactive'}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-4 mt-6 pt-4 border-t border-gray-100">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-blue-600">{zone.touristsInZone}</div>
                          <p className="text-sm text-gray-600">Tourists</p>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-orange-600">{zone.activeAlerts}</div>
                          <p className="text-sm text-gray-600">Active Alerts</p>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-600">
                            {zone.type === 'safe' ? '24/7' : zone.type === 'danger' ? 'Day' : 'Restricted'}
                          </div>
                          <p className="text-sm text-gray-600">Access</p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {/* Zone Details Panel */}
            <div className="space-y-6">
              {selectedZone ? (
                <motion.div
                  key={selectedZone.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-white rounded-2xl shadow-lg border border-gray-100"
                >
                  <div className="p-6 border-b border-gray-100">
                    <h2 className="text-xl font-bold text-gray-900">Zone Details</h2>
                  </div>
                  <div className="p-6 space-y-4">
                    <div className="text-center">
                      <div className={`w-16 h-16 rounded-xl bg-gradient-to-r ${getZoneColor(selectedZone.type)} text-white flex items-center justify-center mx-auto mb-4`}>
                        {getZoneIcon(selectedZone.type)}
                      </div>
                      <h3 className="text-xl font-bold text-gray-900">{selectedZone.name}</h3>
                      <p className="text-gray-600 mt-2">{selectedZone.description}</p>
                    </div>

                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Type</span>
                        <span className="font-semibold capitalize">{selectedZone.type}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Risk Level</span>
                        <span className={`font-bold ${
                          selectedZone.riskLevel >= 80 ? 'text-red-600' :
                          selectedZone.riskLevel >= 50 ? 'text-orange-600' : 'text-green-600'
                        }`}>{selectedZone.riskLevel}/100</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Coverage Radius</span>
                        <span className="font-semibold">{(selectedZone.radius / 1000).toFixed(1)} km</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Coordinates</span>
                        <span className="font-mono text-sm">
                          {selectedZone.coordinates.latitude.toFixed(4)}, {selectedZone.coordinates.longitude.toFixed(4)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Status</span>
                        <span className={`font-semibold ${selectedZone.isActive ? 'text-green-600' : 'text-red-600'}`}>
                          {selectedZone.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>

                    <div className="pt-4 space-y-2">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="w-full bg-gradient-to-r from-blue-500 to-blue-600 text-white py-3 rounded-lg font-medium"
                      >
                        View on Map
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="w-full bg-gradient-to-r from-orange-500 to-red-500 text-white py-3 rounded-lg font-medium"
                      >
                        Send Zone Alert
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 text-center">
                  <div className="w-16 h-16 bg-gray-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Select a Zone</h3>
                  <p className="text-gray-600">Click on a safety zone to view detailed information</p>
                </div>
              )}

              {/* Quick Statistics */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="bg-white rounded-2xl shadow-lg border border-gray-100"
              >
                <div className="p-6 border-b border-gray-100">
                  <h2 className="text-xl font-bold text-gray-900">Zone Statistics</h2>
                </div>
                <div className="p-6 space-y-4">
                  {[
                    { label: 'Total Zones', value: zones.length, color: 'text-blue-600' },
                    { label: 'High Risk', value: zones.filter(z => z.riskLevel >= 80).length, color: 'text-red-600' },
                    { label: 'Active Alerts', value: zones.reduce((sum, z) => sum + z.activeAlerts, 0), color: 'text-orange-600' },
                    { label: 'Tourists Tracked', value: zones.reduce((sum, z) => sum + z.touristsInZone, 0), color: 'text-green-600' }
                  ].map((stat) => (
                    <div key={stat.label} className="flex justify-between items-center">
                      <span className="text-gray-600">{stat.label}</span>
                      <span className={`text-xl font-bold ${stat.color}`}>{stat.value}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default SafetyZonesPage;