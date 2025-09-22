'use client';

import React from 'react';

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

interface Globe3DProps {
  tourists: Tourist[];
  onTouristSelect: (tourist: Tourist) => void;
}

// Simplified globe view without Three.js dependencies
const Globe3D: React.FC<Globe3DProps> = ({ tourists, onTouristSelect }) => {

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return '#10b981'; // green
      case 'alert':
        return '#ef4444'; // red
      case 'inactive':
        return '#6b7280'; // gray
      default:
        return '#3b82f6'; // blue
    }
  };

  const getRiskColor = (riskLevel: string) => {
    switch (riskLevel) {
      case 'high':
        return '#dc2626';
      case 'medium':
        return '#ea580c';
      case 'low':
        return '#16a34a';
      default:
        return '#3b82f6';
    }
  };

  const handleTouristClick = (tourist: Tourist) => {
    onTouristSelect(tourist);
  };

  return (
    <div className="w-full h-full relative bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 rounded-2xl overflow-hidden">
      {/* Background Globe Pattern */}
      <div className="absolute inset-0">
        <svg viewBox="0 0 400 400" className="w-full h-full opacity-20">
          <defs>
            <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#60a5fa" strokeWidth="0.5"/>
            </pattern>
          </defs>
          <circle cx="200" cy="200" r="180" fill="none" stroke="#3b82f6" strokeWidth="2"/>
          <circle cx="200" cy="200" r="140" fill="none" stroke="#3b82f6" strokeWidth="1" opacity="0.6"/>
          <circle cx="200" cy="200" r="100" fill="none" stroke="#3b82f6" strokeWidth="1" opacity="0.4"/>
          <rect width="400" height="400" fill="url(#grid)"/>
          
          {/* Longitude lines */}
          <g opacity="0.3">
            <path d="M 200 20 Q 200 200 200 380" stroke="#60a5fa" strokeWidth="1" fill="none"/>
            <path d="M 110 200 Q 200 200 290 200" stroke="#60a5fa" strokeWidth="1" fill="none"/>
            <path d="M 140 60 Q 200 200 260 340" stroke="#60a5fa" strokeWidth="1" fill="none"/>
            <path d="M 260 60 Q 200 200 140 340" stroke="#60a5fa" strokeWidth="1" fill="none"/>
          </g>
        </svg>
      </div>

      {/* Tourist Markers */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative w-80 h-80">
          {tourists.map((tourist) => {
            // Simple positioning based on coordinates
            const x = 50 + (tourist.location.longitude + 180) * 0.7;
            const y = 50 + (90 - tourist.location.latitude) * 0.7;
            
            return (
              <div
                key={tourist.id}
                className="absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer group"
                style={{
                  left: `${Math.min(90, Math.max(10, x))}%`,
                  top: `${Math.min(90, Math.max(10, y))}%`,
                }}
                onClick={() => handleTouristClick(tourist)}
              >
                {/* Main marker */}
                <div
                  className="w-4 h-4 rounded-full border-2 border-white shadow-lg transition-all duration-200 group-hover:scale-150 group-hover:z-10"
                  style={{ backgroundColor: getStatusColor(tourist.status) }}
                />
                
                {/* Risk indicator ring */}
                <div
                  className="absolute inset-0 w-6 h-6 rounded-full border-2 -translate-x-1 -translate-y-1 opacity-60"
                  style={{ borderColor: getRiskColor(tourist.riskLevel) }}
                />
                
                {/* Pulse effect for alerts */}
                {tourist.status === 'alert' && (
                  <div className="absolute inset-0 w-8 h-8 rounded-full border-2 border-red-500 -translate-x-2 -translate-y-2 animate-ping opacity-75" />
                )}
                
                {/* Tooltip */}
                <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 bg-white rounded-lg shadow-lg p-3 text-sm border border-gray-200 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-20 min-w-48">
                  <div className="font-semibold text-gray-900">{tourist.name}</div>
                  <div className="text-gray-600 text-xs">{tourist.id}</div>
                  <div className="text-gray-500 text-xs mt-1">{tourist.location.address}</div>
                  <div className="flex items-center space-x-2 mt-2">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      tourist.status === 'active' ? 'bg-green-100 text-green-800' :
                      tourist.status === 'alert' ? 'bg-red-100 text-red-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {tourist.status}
                    </span>
                    <span className="text-xs text-gray-500">
                      Safety: {tourist.safetyScore}/100
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="absolute top-4 left-4 bg-white bg-opacity-90 rounded-lg p-3 text-xs">
        <h3 className="font-semibold mb-2">Legend</h3>
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <span>Active</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-red-500 rounded-full"></div>
            <span>Alert</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-gray-500 rounded-full"></div>
            <span>Inactive</span>
          </div>
        </div>
      </div>
      
      {/* Stats overlay */}
      <div className="absolute top-4 right-4 bg-white bg-opacity-90 rounded-lg p-3 text-xs">
        <h3 className="font-semibold mb-2">Live Stats</h3>
        <div className="space-y-1">
          <div>Total: {tourists.length}</div>
          <div className="text-green-600">
            Active: {tourists.filter(t => t.status === 'active').length}
          </div>
          <div className="text-red-600">
            Alerts: {tourists.filter(t => t.status === 'alert').length}
          </div>
          <div className="text-gray-600">
            Inactive: {tourists.filter(t => t.status === 'inactive').length}
          </div>
        </div>
      </div>

      {/* Center Info */}
      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 text-center text-white">
        <div className="bg-black bg-opacity-50 rounded-lg px-4 py-2">
          <h3 className="font-semibold">Northeast India</h3>
          <p className="text-xs opacity-80">Tourist Safety Monitoring</p>
        </div>
      </div>
    </div>
  );
};

export default Globe3D;