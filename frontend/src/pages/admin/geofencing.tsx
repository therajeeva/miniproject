import React, { useState } from 'react';
import AdminGeofencing from '../../components/AdminGeofencing';
import { GeofenceArea } from '../../types/geofencing';

const AdminGeofencingPage: React.FC = () => {
  const [savedGeofences, setSavedGeofences] = useState<GeofenceArea[]>([]);

  const handleGeofenceCreated = (geofence: GeofenceArea) => {
    const updatedGeofences = [...savedGeofences, geofence];
    setSavedGeofences(updatedGeofences);
    
    // Save to localStorage for persistence
    localStorage.setItem('adminGeofences', JSON.stringify(updatedGeofences));
    
    // Optionally save to API
    fetch('/api/geofences', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify(geofence)
    }).catch(error => {
      console.error('Failed to save geofence to server:', error);
    });
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow-sm border-b">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Admin - Geofencing Management</h1>
              <p className="text-sm text-gray-600 mt-1">
                Create and manage restricted areas for tourist safety
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-sm text-gray-500">
                Active Geofences: <span className="font-medium text-gray-900">{savedGeofences.length}</span>
              </div>
              <button
                onClick={() => {
                  localStorage.removeItem('adminGeofences');
                  setSavedGeofences([]);
                }}
                className="px-3 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 text-sm"
              >
                Clear All
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="h-[calc(100vh-80px)]">
        <AdminGeofencing
          onGeofenceCreated={handleGeofenceCreated}
          existingGeofences={savedGeofences}
          initialCenter={[28.6139, 77.2090]} // Delhi coordinates
        />
      </div>

      {/* Usage Instructions */}
      <div className="fixed bottom-4 right-4 bg-white p-4 rounded-lg shadow-lg max-w-sm text-sm">
        <h3 className="font-semibold mb-2">How to Use:</h3>
        <ul className="space-y-1 text-xs text-gray-600">
          <li>• Click &quot;Draw Polygon&quot; and click points on map</li>
          <li>• Double-click to finish polygon</li>
          <li>• Or use &quot;Draw Circle&quot; for circular areas</li>
          <li>• Configure area details and restrictions</li>
          <li>• Tourists will see these areas on their map</li>
        </ul>
      </div>
    </div>
  );
};

export default AdminGeofencingPage;