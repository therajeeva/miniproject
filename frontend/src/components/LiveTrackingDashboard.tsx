'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Globe3D from './Globe3D';

interface Tourist {
  id: string;
  name: string;
  location: {
    latitude: number;
    longitude: number;
    address: string;
  };
  safetyScore: number;
  riskLevel: 'low' | 'medium' | 'high';
  lastSeen: Date;
  status: 'active' | 'inactive' | 'alert';
}

interface TrackingFilters {
  riskLevel: string;
  status: string;
  searchTerm: string;
}

const LiveTrackingDashboard: React.FC = () => {
  const [tourists, setTourists] = useState<Tourist[]>([]);
  const [selectedTourist, setSelectedTourist] = useState<Tourist | null>(null);
  const [filters, setFilters] = useState<TrackingFilters>({
    riskLevel: 'all',
    status: 'all',
    searchTerm: ''
  });
  const [viewMode, setViewMode] = useState<'globe' | 'list'>('globe');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simulate loading tourist data
    setTimeout(() => {
      const mockTourists: Tourist[] = [
        {
          id: 'TID_001',
          name: 'Rahul Sharma',
          location: {
            latitude: 26.1445,
            longitude: 91.7362,
            address: 'Guwahati, Assam'
          },
          safetyScore: 85,
          riskLevel: 'low',
          lastSeen: new Date(Date.now() - 120000),
          status: 'active'
        },
        {
          id: 'TID_002',
          name: 'Priya Patel',
          location: {
            latitude: 25.5788,
            longitude: 91.8933,
            address: 'Shillong, Meghalaya'
          },
          safetyScore: 92,
          riskLevel: 'low',
          lastSeen: new Date(Date.now() - 300000),
          status: 'active'
        },
        {
          id: 'TID_003',
          name: 'David Wilson',
          location: {
            latitude: 27.0844,
            longitude: 93.6053,
            address: 'Tawang, Arunachal Pradesh'
          },
          safetyScore: 45,
          riskLevel: 'high',
          lastSeen: new Date(Date.now() - 600000),
          status: 'alert'
        },
        {
          id: 'TID_004',
          name: 'Sarah Johnson',
          location: {
            latitude: 24.8170,
            longitude: 93.9368,
            address: 'Imphal, Manipur'
          },
          safetyScore: 78,
          riskLevel: 'medium',
          lastSeen: new Date(Date.now() - 180000),
          status: 'active'
        },
        {
          id: 'TID_005',
          name: 'Amit Kumar',
          location: {
            latitude: 26.5775,
            longitude: 93.1714,
            address: 'Kaziranga, Assam'
          },
          safetyScore: 67,
          riskLevel: 'medium',
          lastSeen: new Date(Date.now() - 900000),
          status: 'inactive'
        }
      ];
      setTourists(mockTourists);
      setIsLoading(false);
    }, 1000);
  }, []);

  const filteredTourists = tourists.filter(tourist => {
    const matchesRisk = filters.riskLevel === 'all' || tourist.riskLevel === filters.riskLevel;
    const matchesStatus = filters.status === 'all' || tourist.status === filters.status;
    const matchesSearch = tourist.name.toLowerCase().includes(filters.searchTerm.toLowerCase()) ||
                         tourist.id.toLowerCase().includes(filters.searchTerm.toLowerCase());
    return matchesRisk && matchesStatus && matchesSearch;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'alert':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'inactive':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getRiskColor = (riskLevel: string) => {
    switch (riskLevel) {
      case 'low':
        return 'text-green-600';
      case 'medium':
        return 'text-yellow-600';
      case 'high':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  const getTimeSince = (date: Date) => {
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return `${diffInSeconds}s ago`;
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    return `${Math.floor(diffInSeconds / 86400)}d ago`;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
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
          <h2 className="text-xl font-semibold text-gray-700">Loading Live Tracking...</h2>
          <p className="text-gray-500 mt-2">Connecting to GPS satellites</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Live Tracking</h1>
            <p className="text-gray-600 mt-1">Real-time GPS monitoring of {tourists.length} tourists</p>
          </div>
          
          {/* View Toggle */}
          <div className="flex bg-gray-100 rounded-xl p-1">
            <button
              onClick={() => setViewMode('globe')}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                viewMode === 'globe'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              3D Globe
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                viewMode === 'list'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              List View
            </button>
          </div>
        </div>
      </div>

      <div className="p-6">
        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 mb-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Search</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search by name or ID..."
                  value={filters.searchTerm}
                  onChange={(e) => setFilters(prev => ({ ...prev, searchTerm: e.target.value }))}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <svg className="w-5 h-5 text-gray-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
            </div>

            {/* Risk Level Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Risk Level</label>
              <select
                value={filters.riskLevel}
                onChange={(e) => setFilters(prev => ({ ...prev, riskLevel: e.target.value }))}
                className="w-full py-2 px-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Levels</option>
                <option value="low">Low Risk</option>
                <option value="medium">Medium Risk</option>
                <option value="high">High Risk</option>
              </select>
            </div>

            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
              <select
                value={filters.status}
                onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
                className="w-full py-2 px-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="alert">Alert</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            {/* Quick Stats */}
            <div className="flex items-center justify-center bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg text-white p-4">
              <div className="text-center">
                <div className="text-2xl font-bold">{filteredTourists.length}</div>
                <div className="text-sm opacity-90">Filtered Results</div>
              </div>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main View */}
          <div className="lg:col-span-2">
            <AnimatePresence mode="wait">
              {viewMode === 'globe' ? (
                <motion.div
                  key="globe"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden"
                >
                  <div className="h-[600px]">
                    <Globe3D tourists={filteredTourists} onTouristSelect={setSelectedTourist} />
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="list"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="bg-white rounded-2xl shadow-lg border border-gray-100"
                >
                  <div className="p-6 border-b border-gray-100">
                    <h2 className="text-xl font-bold text-gray-900">Tourist List</h2>
                  </div>
                  <div className="divide-y divide-gray-100 max-h-[600px] overflow-y-auto">
                    {filteredTourists.map((tourist, index) => (
                      <motion.div
                        key={tourist.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="p-6 hover:bg-gray-50 cursor-pointer transition-colors"
                        onClick={() => setSelectedTourist(tourist)}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-4">
                            <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                              {tourist.name.charAt(0)}
                            </div>
                            <div>
                              <h3 className="font-semibold text-gray-900">{tourist.name}</h3>
                              <p className="text-sm text-gray-600">{tourist.id}</p>
                              <p className="text-sm text-gray-500">{tourist.location.address}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(tourist.status)}`}>
                              {tourist.status.charAt(0).toUpperCase() + tourist.status.slice(1)}
                            </div>
                            <p className="text-sm text-gray-500 mt-1">Last seen: {getTimeSince(tourist.lastSeen)}</p>
                            <div className="flex items-center mt-1">
                              <span className="text-sm text-gray-500 mr-2">Safety:</span>
                              <span className={`font-semibold ${getRiskColor(tourist.riskLevel)}`}>
                                {tourist.safetyScore}/100
                              </span>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Tourist Details Panel */}
          <div className="space-y-6">
            {selectedTourist ? (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white rounded-2xl shadow-lg border border-gray-100"
              >
                <div className="p-6 border-b border-gray-100">
                  <h2 className="text-xl font-bold text-gray-900">Tourist Details</h2>
                </div>
                <div className="p-6 space-y-4">
                  <div className="text-center">
                    <div className="w-20 h-20 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-2xl font-bold mx-auto mb-4">
                      {selectedTourist.name.charAt(0)}
                    </div>
                    <h3 className="text-xl font-bold text-gray-900">{selectedTourist.name}</h3>
                    <p className="text-gray-600">{selectedTourist.id}</p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Status</span>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(selectedTourist.status)}`}>
                        {selectedTourist.status.charAt(0).toUpperCase() + selectedTourist.status.slice(1)}
                      </span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Safety Score</span>
                      <span className={`font-bold ${getRiskColor(selectedTourist.riskLevel)}`}>
                        {selectedTourist.safetyScore}/100
                      </span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Risk Level</span>
                      <span className={`font-semibold ${getRiskColor(selectedTourist.riskLevel)}`}>
                        {selectedTourist.riskLevel.charAt(0).toUpperCase() + selectedTourist.riskLevel.slice(1)}
                      </span>
                    </div>

                    <div>
                      <span className="text-gray-600 block mb-1">Current Location</span>
                      <p className="text-sm text-gray-800">{selectedTourist.location.address}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {selectedTourist.location.latitude.toFixed(4)}, {selectedTourist.location.longitude.toFixed(4)}
                      </p>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Last Seen</span>
                      <span className="text-sm text-gray-800">{getTimeSince(selectedTourist.lastSeen)}</span>
                    </div>
                  </div>

                  <div className="pt-4 space-y-2">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="w-full bg-gradient-to-r from-blue-500 to-blue-600 text-white py-3 rounded-lg font-medium hover:from-blue-600 hover:to-blue-700 transition-all"
                    >
                      Send Message
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="w-full bg-gradient-to-r from-orange-500 to-red-500 text-white py-3 rounded-lg font-medium hover:from-orange-600 hover:to-red-600 transition-all"
                    >
                      Trigger Alert
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 text-center"
              >
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Select a Tourist</h3>
                <p className="text-gray-600">Click on a tourist from the list or globe to view details</p>
              </motion.div>
            )}

            {/* Live Stats */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white rounded-2xl shadow-lg border border-gray-100"
            >
              <div className="p-6 border-b border-gray-100">
                <h2 className="text-xl font-bold text-gray-900">Live Statistics</h2>
              </div>
              <div className="p-6 space-y-4">
                {[
                  { label: 'Total Tourists', value: tourists.length, color: 'text-blue-600' },
                  { label: 'Active Now', value: tourists.filter(t => t.status === 'active').length, color: 'text-green-600' },
                  { label: 'High Risk', value: tourists.filter(t => t.riskLevel === 'high').length, color: 'text-red-600' },
                  { label: 'Need Attention', value: tourists.filter(t => t.status === 'alert').length, color: 'text-orange-600' }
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
    </div>
  );
};

export default LiveTrackingDashboard;