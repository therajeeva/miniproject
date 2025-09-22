'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Navigation from '../../components/Navigation';

interface EmergencyAlert {
  id: string;
  type: 'medical' | 'security' | 'natural' | 'accident' | 'lost';
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'active' | 'responding' | 'resolved';
  touristId: string;
  touristName: string;
  location: {
    latitude: number;
    longitude: number;
    address: string;
  };
  description: string;
  timestamp: string;
  responseTime?: string;
  assignedTeam?: string;
  contact: string;
}

interface EmergencyContact {
  id: string;
  name: string;
  role: string;
  phone: string;
  location: string;
  availability: 'available' | 'busy' | 'offline';
  responseTime: string;
}

const EmergencyPage: React.FC = () => {
  const [alerts, setAlerts] = useState<EmergencyAlert[]>([]);
  const [emergencyContacts, setEmergencyContacts] = useState<EmergencyContact[]>([]);
  const [selectedAlert, setSelectedAlert] = useState<EmergencyAlert | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'active' | 'responding' | 'resolved'>('all');
  const [showSOSPanel, setShowSOSPanel] = useState(false);

  useEffect(() => {
    // Simulate loading emergency data
    setTimeout(() => {
      const mockAlerts: EmergencyAlert[] = [
        {
          id: 'alert_001',
          type: 'medical',
          severity: 'critical',
          status: 'active',
          touristId: 'tourist_123',
          touristName: 'John Anderson',
          location: {
            latitude: 25.5788,
            longitude: 91.8933,
            address: 'Police Bazaar, Shillong, Meghalaya'
          },
          description: 'Tourist experiencing chest pain and difficulty breathing',
          timestamp: '2024-01-15T14:30:00Z',
          contact: '+1-555-0123'
        },
        {
          id: 'alert_002',
          type: 'security',
          severity: 'high',
          status: 'responding',
          touristId: 'tourist_456',
          touristName: 'Sarah Chen',
          location: {
            latitude: 26.1445,
            longitude: 91.7362,
            address: 'Kamakhya Temple, Guwahati, Assam'
          },
          description: 'Tourist reports feeling followed and threatened',
          timestamp: '2024-01-15T13:45:00Z',
          responseTime: '00:08:00',
          assignedTeam: 'Security Team Alpha',
          contact: '+86-138-0013-8000'
        },
        {
          id: 'alert_003',
          type: 'lost',
          severity: 'medium',
          status: 'active',
          touristId: 'tourist_789',
          touristName: 'Michel Dubois',
          location: {
            latitude: 27.0844,
            longitude: 93.6053,
            address: 'Tawang Monastery, Arunachal Pradesh'
          },
          description: 'Tourist lost contact 3 hours ago, last seen near monastery',
          timestamp: '2024-01-15T11:00:00Z',
          contact: '+33-6-12-34-56-78'
        },
        {
          id: 'alert_004',
          type: 'natural',
          severity: 'high',
          status: 'resolved',
          touristId: 'tourist_012',
          touristName: 'Emma Wilson',
          location: {
            latitude: 25.0961,
            longitude: 94.9194,
            address: 'Loktak Lake, Manipur'
          },
          description: 'Flash flood warning - tourist evacuated safely',
          timestamp: '2024-01-15T10:15:00Z',
          responseTime: '00:25:00',
          assignedTeam: 'Rescue Team Bravo',
          contact: '+44-7700-900123'
        }
      ];

      const mockContacts: EmergencyContact[] = [
        {
          id: 'contact_001',
          name: 'Dr. Rajesh Kumar',
          role: 'Emergency Medical Officer',
          phone: '+91-98765-43210',
          location: 'Shillong Civil Hospital',
          availability: 'available',
          responseTime: '5-10 min'
        },
        {
          id: 'contact_002',
          name: 'Inspector Priya Sharma',
          role: 'Tourist Police Chief',
          phone: '+91-98765-43211',
          location: 'Shillong Police Station',
          availability: 'available',
          responseTime: '3-8 min'
        },
        {
          id: 'contact_003',
          name: 'Captain Vikram Singh',
          role: 'Mountain Rescue Team',
          phone: '+91-98765-43212',
          location: 'Tawang Base Camp',
          availability: 'busy',
          responseTime: '15-30 min'
        },
        {
          id: 'contact_004',
          name: 'Ms. Anita Devi',
          role: 'Tourist Helpline Coordinator',
          phone: '+91-1800-111-363',
          location: 'Tourism Control Room',
          availability: 'available',
          responseTime: '2-5 min'
        }
      ];

      setAlerts(mockAlerts);
      setEmergencyContacts(mockContacts);
      setIsLoading(false);
    }, 1000);
  }, []);

  const filteredAlerts = alerts.filter(alert => 
    filter === 'all' || alert.status === filter
  );

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'from-red-600 to-red-700';
      case 'high':
        return 'from-orange-500 to-red-500';
      case 'medium':
        return 'from-yellow-500 to-orange-500';
      case 'low':
        return 'from-blue-500 to-blue-600';
      default:
        return 'from-gray-500 to-gray-600';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'medical':
        return (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
        );
      case 'security':
        return (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
        );
      case 'natural':
        return (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        );
      case 'accident':
        return (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.861-.833-2.631 0L4.268 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        );
      case 'lost':
        return (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          </svg>
        );
      default:
        return null;
    }
  };

  const getAvailabilityColor = (availability: string) => {
    switch (availability) {
      case 'available':
        return 'bg-green-100 text-green-800';
      case 'busy':
        return 'bg-yellow-100 text-yellow-800';
      case 'offline':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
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
              className="w-16 h-16 border-4 border-red-500 border-t-transparent rounded-full mx-auto mb-4"
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            />
            <h2 className="text-xl font-semibold text-gray-700">Loading Emergency Center...</h2>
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
              <h1 className="text-3xl font-bold text-gray-900">Emergency Response Center</h1>
              <p className="text-gray-600 mt-1">24/7 Emergency monitoring and response coordination</p>
            </div>
            <div className="flex space-x-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowSOSPanel(true)}
                className="bg-gradient-to-r from-red-600 to-red-700 text-white px-6 py-3 rounded-lg font-bold flex items-center space-x-2 shadow-lg"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75-6.75h7.5" />
                </svg>
                <span>EMERGENCY SOS</span>
              </motion.button>
              <div className="flex space-x-2">
                {['all', 'active', 'responding', 'resolved'].map((filterType) => (
                  <button
                    key={filterType}
                    onClick={() => setFilter(filterType as 'all' | 'active' | 'responding' | 'resolved')}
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
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Emergency Alerts */}
            <div className="lg:col-span-3 space-y-4">
              <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Active Emergency Alerts</h2>
                
                <div className="space-y-4">
                  <AnimatePresence>
                    {filteredAlerts.map((alert, index) => (
                      <motion.div
                        key={alert.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ delay: index * 0.1 }}
                        className={`border-l-4 rounded-lg p-4 cursor-pointer transition-all ${
                          alert.severity === 'critical' ? 'border-red-600 bg-red-50' :
                          alert.severity === 'high' ? 'border-orange-500 bg-orange-50' :
                          alert.severity === 'medium' ? 'border-yellow-500 bg-yellow-50' :
                          'border-blue-500 bg-blue-50'
                        } hover:shadow-md`}
                        onClick={() => setSelectedAlert(alert)}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-start space-x-3">
                            <div className={`p-2 rounded-lg bg-gradient-to-r ${getSeverityColor(alert.severity)} text-white`}>
                              {getTypeIcon(alert.type)}
                            </div>
                            <div>
                              <div className="flex items-center space-x-2">
                                <h3 className="font-bold text-gray-900">{alert.touristName}</h3>
                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                  alert.status === 'active' ? 'bg-red-100 text-red-800' :
                                  alert.status === 'responding' ? 'bg-yellow-100 text-yellow-800' :
                                  'bg-green-100 text-green-800'
                                }`}>
                                  {alert.status.toUpperCase()}
                                </span>
                              </div>
                              <p className="text-gray-600 mt-1">{alert.description}</p>
                              <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                                <span>📍 {alert.location.address}</span>
                                <span>⏰ {new Date(alert.timestamp).toLocaleTimeString()}</span>
                                <span>📞 {alert.contact}</span>
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className={`text-xs font-bold uppercase ${
                              alert.severity === 'critical' ? 'text-red-600' :
                              alert.severity === 'high' ? 'text-orange-600' :
                              alert.severity === 'medium' ? 'text-yellow-600' :
                              'text-blue-600'
                            }`}>
                              {alert.severity}
                            </div>
                            {alert.responseTime && (
                              <div className="text-xs text-gray-500 mt-1">
                                Response: {alert.responseTime}
                              </div>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* Emergency Contacts & Details Panel */}
            <div className="space-y-6">
              {/* Emergency Contacts */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white rounded-2xl shadow-lg border border-gray-100"
              >
                <div className="p-6 border-b border-gray-100">
                  <h2 className="text-xl font-bold text-gray-900">Emergency Contacts</h2>
                </div>
                <div className="p-6 space-y-4">
                  {emergencyContacts.map((contact) => (
                    <div key={contact.id} className="border border-gray-100 rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-semibold text-gray-900">{contact.name}</h3>
                          <p className="text-sm text-gray-600">{contact.role}</p>
                          <p className="text-sm text-gray-500 mt-1">{contact.location}</p>
                          <p className="text-sm font-mono text-blue-600 mt-1">{contact.phone}</p>
                        </div>
                        <div className="text-right">
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getAvailabilityColor(contact.availability)}`}>
                            {contact.availability}
                          </span>
                          <p className="text-xs text-gray-500 mt-1">{contact.responseTime}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>

              {/* Selected Alert Details */}
              {selectedAlert && (
                <motion.div
                  key={selectedAlert.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-white rounded-2xl shadow-lg border border-gray-100"
                >
                  <div className="p-6 border-b border-gray-100">
                    <h2 className="text-xl font-bold text-gray-900">Alert Details</h2>
                  </div>
                  <div className="p-6 space-y-4">
                    <div className="text-center">
                      <div className={`w-16 h-16 rounded-xl bg-gradient-to-r ${getSeverityColor(selectedAlert.severity)} text-white flex items-center justify-center mx-auto mb-4`}>
                        {getTypeIcon(selectedAlert.type)}
                      </div>
                      <h3 className="text-xl font-bold text-gray-900">{selectedAlert.touristName}</h3>
                      <p className="text-gray-600 mt-2">{selectedAlert.description}</p>
                    </div>

                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Alert Type</span>
                        <span className="font-semibold capitalize">{selectedAlert.type}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Severity</span>
                        <span className={`font-bold capitalize ${
                          selectedAlert.severity === 'critical' ? 'text-red-600' :
                          selectedAlert.severity === 'high' ? 'text-orange-600' :
                          selectedAlert.severity === 'medium' ? 'text-yellow-600' :
                          'text-blue-600'
                        }`}>{selectedAlert.severity}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Status</span>
                        <span className={`font-semibold capitalize ${
                          selectedAlert.status === 'active' ? 'text-red-600' :
                          selectedAlert.status === 'responding' ? 'text-yellow-600' :
                          'text-green-600'
                        }`}>{selectedAlert.status}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Contact</span>
                        <span className="font-mono text-sm">{selectedAlert.contact}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Location</span>
                        <span className="text-sm text-right max-w-40">{selectedAlert.location.address}</span>
                      </div>
                      {selectedAlert.assignedTeam && (
                        <div className="flex justify-between">
                          <span className="text-gray-600">Assigned Team</span>
                          <span className="font-semibold">{selectedAlert.assignedTeam}</span>
                        </div>
                      )}
                    </div>

                    <div className="pt-4 space-y-2">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="w-full bg-gradient-to-r from-red-500 to-red-600 text-white py-3 rounded-lg font-medium"
                      >
                        Call Tourist
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="w-full bg-gradient-to-r from-blue-500 to-blue-600 text-white py-3 rounded-lg font-medium"
                      >
                        Dispatch Team
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="w-full bg-gradient-to-r from-green-500 to-green-600 text-white py-3 rounded-lg font-medium"
                      >
                        Update Status
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </div>

        {/* SOS Panel */}
        <AnimatePresence>
          {showSOSPanel && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
              onClick={() => setShowSOSPanel(false)}
            >
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                className="bg-white rounded-2xl p-8 max-w-md w-full"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="text-center">
                  <div className="w-20 h-20 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-full flex items-center justify-center mx-auto mb-6">
                    <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75-6.75h7.5" />
                    </svg>
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">Emergency SOS Alert</h2>
                  <p className="text-gray-600 mb-6">This will immediately alert all emergency services and dispatch teams to your location.</p>
                  
                  <div className="space-y-3">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="w-full bg-gradient-to-r from-red-600 to-red-700 text-white py-4 rounded-lg font-bold text-lg"
                    >
                      🚨 ACTIVATE EMERGENCY SOS
                    </motion.button>
                    <button
                      onClick={() => setShowSOSPanel(false)}
                      className="w-full bg-gray-100 text-gray-700 py-3 rounded-lg font-medium"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

export default EmergencyPage;