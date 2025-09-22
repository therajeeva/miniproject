import React, { useState, useRef } from 'react';
import { MapContainer, TileLayer, Polygon, Circle, useMapEvents, Popup } from 'react-leaflet';
import { GeofenceArea, GeofenceDrawing } from '../types/geofencing';
import L from 'leaflet';

interface AdminGeofencingProps {
  initialCenter?: [number, number];
  onGeofenceCreated?: (geofence: GeofenceArea) => void;
  existingGeofences?: GeofenceArea[];
}

const AdminGeofencing: React.FC<AdminGeofencingProps> = ({
  initialCenter = [28.6139, 77.2090], // Default to Delhi
  onGeofenceCreated,
  existingGeofences = []
}) => {
  const [geofences, setGeofences] = useState<GeofenceArea[]>(existingGeofences);
  const [drawing, setDrawing] = useState<GeofenceDrawing>({
    isDrawing: false,
    currentPath: [],
    drawingMode: 'polygon'
  });
  const [selectedGeofence, setSelectedGeofence] = useState<GeofenceArea | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    type: 'restricted' as GeofenceArea['type'],
    severity: 'medium' as GeofenceArea['severity'],
    alertMessage: '',
    entryRestriction: true,
    exitRestriction: false
  });

  const mapRef = useRef<L.Map | null>(null);

  // Drawing event handler
  const DrawingHandler: React.FC = () => {
    const map = useMapEvents({
      click: (e) => {
        if (!drawing.isDrawing) return;

        const newPoint: [number, number] = [e.latlng.lat, e.latlng.lng];
        
        if (drawing.drawingMode === 'polygon') {
          setDrawing(prev => ({
            ...prev,
            currentPath: [...prev.currentPath, newPoint]
          }));
        } else if (drawing.drawingMode === 'circle' && drawing.currentPath.length === 0) {
          // For circle, first click sets center
          setDrawing(prev => ({
            ...prev,
            currentPath: [newPoint]
          }));
        } else if (drawing.drawingMode === 'circle' && drawing.currentPath.length === 1) {
          // Second click sets radius
          const center = drawing.currentPath[0];
          const radius = map.distance(center, newPoint);
          finishDrawing([center], radius);
        }
      },
      
      dblclick: () => {
        if (drawing.isDrawing && drawing.drawingMode === 'polygon' && drawing.currentPath.length >= 3) {
          finishDrawing(drawing.currentPath);
        }
      }
    });

    mapRef.current = map;
    return null;
  };

  const startDrawing = (mode: 'polygon' | 'circle') => {
    setDrawing({
      isDrawing: true,
      currentPath: [],
      drawingMode: mode
    });
    setShowForm(false);
  };

  const finishDrawing = (coordinates: [number, number][], radius?: number) => {
    if (coordinates.length === 0) return;

    const center: [number, number] = coordinates.length === 1 
      ? coordinates[0] 
      : coordinates.reduce(
          (acc, coord) => [acc[0] + coord[0], acc[1] + coord[1]], 
          [0, 0]
        ).map(sum => sum / coordinates.length) as [number, number];

    setDrawing({
      isDrawing: false,
      currentPath: [],
      drawingMode: 'polygon',
      tempGeofence: {
        coordinates,
        center,
        radius,
        type: formData.type,
        severity: formData.severity
      }
    });
    
    setShowForm(true);
  };

  const saveGeofence = () => {
    if (!drawing.tempGeofence || !formData.name) return;

    const newGeofence: GeofenceArea = {
      id: `geofence_${Date.now()}`,
      name: formData.name,
      description: formData.description,
      type: formData.type,
      severity: formData.severity,
      coordinates: drawing.tempGeofence.coordinates || [],
      center: drawing.tempGeofence.center || [0, 0],
      radius: drawing.tempGeofence.radius,
      createdBy: localStorage.getItem('userId') || 'admin',
      createdAt: new Date().toISOString(),
      isActive: true,
      alertMessage: formData.alertMessage,
      entryRestriction: formData.entryRestriction,
      exitRestriction: formData.exitRestriction
    };

    setGeofences(prev => [...prev, newGeofence]);
    onGeofenceCreated?.(newGeofence);
    
    // Reset form
    setFormData({
      name: '',
      description: '',
      type: 'restricted',
      severity: 'medium',
      alertMessage: '',
      entryRestriction: true,
      exitRestriction: false
    });
    setDrawing({
      isDrawing: false,
      currentPath: [],
      drawingMode: 'polygon'
    });
    setShowForm(false);
  };

  const deleteGeofence = (id: string) => {
    setGeofences(prev => prev.filter(g => g.id !== id));
    setSelectedGeofence(null);
  };

  const getGeofenceColor = (geofence: GeofenceArea) => {
    const colors = {
      restricted: '#dc2626', // Red
      warning: '#f59e0b',    // Amber
      safe: '#16a34a',       // Green
      emergency: '#7c2d12'   // Dark red
    };
    return colors[geofence.type];
  };

  const getSeverityOpacity = (severity: GeofenceArea['severity']) => {
    const opacities = {
      low: 0.2,
      medium: 0.4,
      high: 0.6,
      critical: 0.8
    };
    return opacities[severity];
  };

  return (
    <div className="h-full flex">
      {/* Sidebar Controls */}
      <div className="w-80 bg-white shadow-lg p-4 overflow-y-auto">
        <h2 className="text-xl font-bold mb-4 text-gray-800">Geofencing Admin</h2>
        
        {/* Drawing Controls */}
        <div className="mb-6">
          <h3 className="font-semibold mb-2">Create Geofence</h3>
          <div className="space-y-2">
            <button
              onClick={() => startDrawing('polygon')}
              disabled={drawing.isDrawing}
              className="w-full px-3 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
            >
              {drawing.isDrawing && drawing.drawingMode === 'polygon' ? 'Drawing Polygon...' : 'Draw Polygon Area'}
            </button>
            <button
              onClick={() => startDrawing('circle')}
              disabled={drawing.isDrawing}
              className="w-full px-3 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
            >
              {drawing.isDrawing && drawing.drawingMode === 'circle' ? 'Drawing Circle...' : 'Draw Circular Area'}
            </button>
          </div>
          
          {drawing.isDrawing && (
            <div className="mt-2 p-2 bg-blue-50 rounded text-sm">
              {drawing.drawingMode === 'polygon' ? (
                <>
                  <p>Click to add points. Double-click to finish.</p>
                  <p>Points: {drawing.currentPath.length}</p>
                </>
              ) : (
                <p>Click center, then click edge to set radius.</p>
              )}
            </div>
          )}
        </div>

        {/* Geofence Form */}
        {showForm && (
          <div className="mb-6 p-4 border rounded-lg bg-gray-50">
            <h3 className="font-semibold mb-3">Configure Geofence</h3>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Geofence Name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                className="w-full px-3 py-2 border rounded"
              />
              
              <textarea
                placeholder="Description"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                className="w-full px-3 py-2 border rounded h-20"
              />
              
              <select
                value={formData.type}
                onChange={(e) => setFormData(prev => ({ ...prev, type: e.target.value as GeofenceArea['type'] }))}
                className="w-full px-3 py-2 border rounded"
              >
                <option value="restricted">🚫 Restricted Area</option>
                <option value="warning">⚠️ Warning Zone</option>
                <option value="safe">✅ Safe Zone</option>
                <option value="emergency">🚨 Emergency Area</option>
              </select>
              
              <select
                value={formData.severity}
                onChange={(e) => setFormData(prev => ({ ...prev, severity: e.target.value as GeofenceArea['severity'] }))}
                className="w-full px-3 py-2 border rounded"
              >
                <option value="low">Low Severity</option>
                <option value="medium">Medium Severity</option>
                <option value="high">High Severity</option>
                <option value="critical">Critical Severity</option>
              </select>
              
              <textarea
                placeholder="Alert Message for Tourists"
                value={formData.alertMessage}
                onChange={(e) => setFormData(prev => ({ ...prev, alertMessage: e.target.value }))}
                className="w-full px-3 py-2 border rounded h-16"
              />
              
              <div className="flex items-center space-x-4">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.entryRestriction}
                    onChange={(e) => setFormData(prev => ({ ...prev, entryRestriction: e.target.checked }))}
                    className="mr-2"
                  />
                  Block Entry
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.exitRestriction}
                    onChange={(e) => setFormData(prev => ({ ...prev, exitRestriction: e.target.checked }))}
                    className="mr-2"
                  />
                  Block Exit
                </label>
              </div>
              
              <div className="flex space-x-2">
                <button
                  onClick={saveGeofence}
                  className="flex-1 px-3 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                >
                  Save Geofence
                </button>
                <button
                  onClick={() => setShowForm(false)}
                  className="flex-1 px-3 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Existing Geofences List */}
        <div>
          <h3 className="font-semibold mb-2">Active Geofences ({geofences.length})</h3>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {geofences.map(geofence => (
              <div
                key={geofence.id}
                className={`p-3 border rounded cursor-pointer transition-colors ${
                  selectedGeofence?.id === geofence.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:bg-gray-50'
                }`}
                onClick={() => setSelectedGeofence(geofence)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h4 className="font-medium text-sm">{geofence.name}</h4>
                    <p className="text-xs text-gray-600 capitalize">
                      {geofence.type} • {geofence.severity}
                    </p>
                  </div>
                  <div
                    className="w-4 h-4 rounded"
                    style={{ backgroundColor: getGeofenceColor(geofence) }}
                  />
                </div>
                
                {selectedGeofence?.id === geofence.id && (
                  <div className="mt-2 pt-2 border-t text-xs">
                    <p className="text-gray-600 mb-2">{geofence.description}</p>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteGeofence(geofence.id);
                      }}
                      className="px-2 py-1 bg-red-600 text-white rounded text-xs hover:bg-red-700"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Map */}
      <div className="flex-1">
        <MapContainer
          center={initialCenter}
          zoom={13}
          className="h-full w-full"
          zoomControl={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          <DrawingHandler />
          
          {/* Existing geofences */}
          {geofences.map(geofence => (
            <React.Fragment key={geofence.id}>
              {geofence.radius ? (
                <Circle
                  center={geofence.center}
                  radius={geofence.radius}
                  pathOptions={{
                    color: getGeofenceColor(geofence),
                    fillColor: getGeofenceColor(geofence),
                    fillOpacity: getSeverityOpacity(geofence.severity),
                    weight: 2
                  }}
                >
                  <Popup>
                    <div className="text-center">
                      <h3 className="font-bold">{geofence.name}</h3>
                      <p className="text-sm capitalize">{geofence.type} - {geofence.severity}</p>
                      <p className="text-xs mt-1">{geofence.description}</p>
                    </div>
                  </Popup>
                </Circle>
              ) : (
                <Polygon
                  positions={geofence.coordinates}
                  pathOptions={{
                    color: getGeofenceColor(geofence),
                    fillColor: getGeofenceColor(geofence),
                    fillOpacity: getSeverityOpacity(geofence.severity),
                    weight: 2
                  }}
                >
                  <Popup>
                    <div className="text-center">
                      <h3 className="font-bold">{geofence.name}</h3>
                      <p className="text-sm capitalize">{geofence.type} - {geofence.severity}</p>
                      <p className="text-xs mt-1">{geofence.description}</p>
                    </div>
                  </Popup>
                </Polygon>
              )}
            </React.Fragment>
          ))}
          
          {/* Current drawing */}
          {drawing.currentPath.length > 0 && (
            <>
              {drawing.drawingMode === 'polygon' && drawing.currentPath.length >= 2 && (
                <Polygon
                  positions={drawing.currentPath}
                  pathOptions={{
                    color: '#3b82f6',
                    fillColor: '#3b82f6',
                    fillOpacity: 0.3,
                    weight: 2,
                    dashArray: '5, 5'
                  }}
                />
              )}
              {drawing.drawingMode === 'circle' && drawing.currentPath.length === 1 && mapRef.current && (
                <Circle
                  center={drawing.currentPath[0]}
                  radius={100} // Temporary radius
                  pathOptions={{
                    color: '#3b82f6',
                    fillColor: '#3b82f6',
                    fillOpacity: 0.3,
                    weight: 2,
                    dashArray: '5, 5'
                  }}
                />
              )}
            </>
          )}
        </MapContainer>
      </div>
    </div>
  );
};

export default AdminGeofencing;