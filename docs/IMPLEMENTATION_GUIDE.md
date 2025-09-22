# 🛠️ Feature Implementation Guide

## Overview
This comprehensive guide provides step-by-step instructions for implementing each feature of the Tourist Safety Platform from scratch. Follow this guide to build the complete system or implement individual features.

## 🗺️ Phase 1: Basic Map Setup

### Step 1: Project Initialization

#### 1.1 Create Next.js Project
```bash
npx create-next-app@latest tourist-safety-platform --typescript --tailwind --eslint --app
cd tourist-safety-platform
```

#### 1.2 Install Required Dependencies
```bash
npm install leaflet react-leaflet @types/leaflet lucide-react framer-motion
```

#### 1.3 Basic Project Structure
```bash
mkdir -p src/components src/types src/utils src/app/admin src/app/dashboard
```

### Step 2: Basic Map Component

#### 2.1 Create RealTimeMap Component
```typescript
// src/components/RealTimeMap.tsx
'use client';
import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { LatLngExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default markers in React-Leaflet
import L from 'leaflet';
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

interface RealTimeMapProps {
  center?: LatLngExpression;
  zoom?: number;
  className?: string;
}

const RealTimeMap: React.FC<RealTimeMapProps> = ({ 
  center = [28.6139, 77.2090], // Delhi coordinates
  zoom = 13,
  className = "w-full h-96"
}) => {
  const [userLocation, setUserLocation] = useState<LatLngExpression | null>(null);

  useEffect(() => {
    // Request user location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation([position.coords.latitude, position.coords.longitude]);
        },
        (error) => {
          console.error('Error getting location:', error);
        }
      );
    }
  }, []);

  return (
    <MapContainer
      center={userLocation || center}
      zoom={zoom}
      className={className}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      
      {userLocation && (
        <Marker position={userLocation}>
          <Popup>Your current location</Popup>
        </Marker>
      )}
    </MapContainer>
  );
};

export default RealTimeMap;
```

#### 2.2 Create Main Page
```typescript
// src/app/page.tsx
import RealTimeMap from '@/components/RealTimeMap';

export default function Home() {
  return (
    <main className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-center mb-8">
          Tourist Safety Platform
        </h1>
        <div className="bg-white rounded-lg shadow-lg p-6">
          <RealTimeMap className="w-full h-[500px] rounded-lg" />
        </div>
      </div>
    </main>
  );
}
```

## 🌤️ Phase 2: Weather Integration

### Step 1: Weather Types and Interfaces

#### 1.1 Create Weather Types
```typescript
// src/types/weather.ts
export interface WeatherData {
  temperature: number;
  condition: string;
  humidity: number;
  windSpeed: number;
  visibility: number;
  riskLevel: 'low' | 'medium' | 'high' | 'extreme';
  alerts: string[];
  lastUpdated: Date;
}

export interface WeatherAlert {
  type: 'storm' | 'heat' | 'cold' | 'visibility' | 'wind';
  severity: 'low' | 'medium' | 'high' | 'extreme';
  message: string;
  isActive: boolean;
}
```

### Step 2: Weather Widget Component

#### 2.1 Create WeatherWidget
```typescript
// src/components/WeatherWidget.tsx
'use client';
import React, { useState, useEffect } from 'react';
import { Cloud, CloudRain, Sun, Snowflake, Wind } from 'lucide-react';

interface WeatherWidgetProps {
  location?: { lat: number; lng: number };
}

const WeatherWidget: React.FC<WeatherWidgetProps> = ({ location }) => {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Weather API configuration
  const RAPIDAPI_KEY = process.env.NEXT_PUBLIC_RAPIDAPI_KEY;
  const WEATHER_API_HOST = 'open-weather13.p.rapidapi.com';

  useEffect(() => {
    const fetchWeatherData = async (lat: number, lng: number) => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(
          `https://${WEATHER_API_HOST}/city/latlon/${lat}/${lng}`,
          {
            method: 'GET',
            headers: {
              'X-RapidAPI-Key': RAPIDAPI_KEY,
              'X-RapidAPI-Host': WEATHER_API_HOST,
            },
          }
        );

        if (!response.ok) {
          throw new Error(`Weather API error: ${response.status}`);
        }

        const data = await response.json();
        const processedWeather = processWeatherData(data);
        setWeather(processedWeather);
      } catch (err) {
        console.error('Failed to fetch weather data:', err);
        setError('Unable to fetch weather data');
        // Fallback to mock data
        setWeather(generateMockWeather());
      } finally {
        setLoading(false);
      }
    };

    if (location) {
      fetchWeatherData(location.lat, location.lng);
    } else {
      // Use default location (Delhi)
      fetchWeatherData(28.6139, 77.2090);
    }
  }, [location]);

  const processWeatherData = (data: any): WeatherData => {
    const temp = data.main?.temp || 25;
    const condition = data.weather?.[0]?.main || 'Clear';
    const humidity = data.main?.humidity || 60;
    const windSpeed = data.wind?.speed || 5;
    const visibility = data.visibility || 10000;

    // Calculate risk level
    let riskScore = 0;
    if (temp > 35 || temp < 5) riskScore += 2;
    if (condition.includes('Storm') || condition.includes('Rain')) riskScore += 2;
    if (windSpeed > 15) riskScore += 1;
    if (visibility < 1000) riskScore += 2;

    let severity: 'low' | 'medium' | 'high' | 'extreme' = 'low';
    if (riskScore >= 6) severity = 'extreme';
    else if (riskScore >= 4) severity = 'high';
    else if (riskScore >= 2) severity = 'medium';

    return {
      temperature: temp,
      condition,
      humidity,
      windSpeed,
      visibility,
      riskLevel: severity,
      alerts: generateWeatherAlerts(data),
      lastUpdated: new Date()
    };
  };

  const generateMockWeather = (): WeatherData => ({
    temperature: 25,
    condition: 'Clear',
    humidity: 60,
    windSpeed: 5,
    visibility: 10000,
    riskLevel: 'low',
    alerts: [],
    lastUpdated: new Date()
  });

  const getWeatherIcon = (condition: string) => {
    switch (condition.toLowerCase()) {
      case 'rain':
        return <CloudRain className="w-8 h-8 text-blue-400" />;
      case 'cloud':
        return <Cloud className="w-8 h-8 text-gray-400" />;
      case 'snow':
        return <Snowflake className="w-8 h-8 text-blue-200" />;
      default:
        return <Sun className="w-8 h-8 text-yellow-400" />;
    }
  };

  if (loading) return <div>Loading weather...</div>;
  if (error && !weather) return <div>Error: {error}</div>;

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h3 className="text-lg font-semibold mb-4">Weather Conditions</h3>
      
      {weather && (
        <div className="space-y-4">
          <div className="flex items-center space-x-4">
            {getWeatherIcon(weather.condition)}
            <div>
              <p className="text-2xl font-bold">{weather.temperature}°C</p>
              <p className="text-gray-600">{weather.condition}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-500">Humidity</p>
              <p className="font-semibold">{weather.humidity}%</p>
            </div>
            <div>
              <p className="text-gray-500">Wind Speed</p>
              <p className="font-semibold">{weather.windSpeed} m/s</p>
            </div>
          </div>

          <div className={`p-3 rounded-lg ${
            weather.riskLevel === 'extreme' ? 'bg-red-100 text-red-800' :
            weather.riskLevel === 'high' ? 'bg-orange-100 text-orange-800' :
            weather.riskLevel === 'medium' ? 'bg-yellow-100 text-yellow-800' :
            'bg-green-100 text-green-800'
          }`}>
            <p className="font-semibold">Risk Level: {weather.riskLevel.toUpperCase()}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default WeatherWidget;
```

### Step 3: Integrate Weather into Map

#### 3.1 Update RealTimeMap with Weather
```typescript
// Update src/components/RealTimeMap.tsx
import WeatherWidget from './WeatherWidget';

// Add weather widget to your map component
const RealTimeMap: React.FC<RealTimeMapProps> = ({ /* props */ }) => {
  // ... existing code ...

  return (
    <div className="relative">
      <MapContainer>
        {/* ... existing map content ... */}
      </MapContainer>
      
      {/* Weather widget overlay */}
      <div className="absolute top-4 right-4 z-[1000]">
        <WeatherWidget location={userLocation ? { 
          lat: userLocation[0], 
          lng: userLocation[1] 
        } : undefined} />
      </div>
    </div>
  );
};
```

## 🚨 Phase 3: Crime Data Integration

### Step 1: Crime Data Types

#### 1.1 Create Crime Types
```typescript
// src/types/crime.ts
export interface CrimeData {
  id: string;
  type: string;
  severity: 'low' | 'medium' | 'high' | 'extreme';
  location: {
    lat: number;
    lng: number;
    address?: string;
  };
  timestamp: Date;
  description: string;
  source: string;
}

export interface CrimeStatistics {
  totalIncidents: number;
  riskLevel: 'low' | 'medium' | 'high' | 'extreme';
  commonCrimeTypes: string[];
  trends: {
    last30Days: number;
    changePercentage: number;
  };
}
```

### Step 2: Crime Data Integration

#### 2.1 Create Crime Service
```typescript
// src/utils/crimeService.ts
export class CrimeService {
  private static readonly API_KEY = process.env.NEXT_PUBLIC_CRIMEOMETER_API_KEY;
  private static readonly BASE_URL = 'https://api.crimeometer.com/v1';

  static async fetchCrimeData(lat: number, lng: number): Promise<CrimeData[]> {
    try {
      const endDate = new Date().toISOString().split('T')[0];
      const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        .toISOString().split('T')[0];

      const response = await fetch(
        `${this.BASE_URL}/incidents/stats?lat=${lat}&lon=${lng}&distance=1mi&datetime_ini=${startDate}&datetime_end=${endDate}`,
        {
          headers: {
            'x-api-key': this.API_KEY || '',
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Crime API error: ${response.status}`);
      }

      const data = await response.json();
      return this.processCrimeData(data);
    } catch (error) {
      console.error('Crime API error:', error);
      return this.generateMockCrimeData(lat, lng);
    }
  }

  private static processCrimeData(apiData: any): CrimeData[] {
    return apiData.incidents?.map((incident: any) => ({
      id: incident.incident_id,
      type: incident.incident_type_primary,
      severity: this.calculateSeverity(incident.incident_type_primary),
      location: {
        lat: incident.incident_latitude,
        lng: incident.incident_longitude,
        address: incident.incident_address,
      },
      timestamp: new Date(incident.incident_datetime),
      description: incident.incident_description,
      source: 'Crimeometer API'
    })) || [];
  }

  private static calculateSeverity(crimeType: string): 'low' | 'medium' | 'high' | 'extreme' {
    const type = crimeType.toLowerCase();
    if (type.includes('homicide') || type.includes('murder')) return 'extreme';
    if (type.includes('assault') || type.includes('robbery')) return 'high';
    if (type.includes('theft') || type.includes('burglary')) return 'medium';
    return 'low';
  }

  private static generateMockCrimeData(lat: number, lng: number): CrimeData[] {
    return [
      {
        id: 'mock-1',
        type: 'Theft',
        severity: 'medium',
        location: { lat: lat + 0.001, lng: lng + 0.001 },
        timestamp: new Date(),
        description: 'Mock theft incident for demo',
        source: 'Mock Data'
      },
      // Add more mock data as needed
    ];
  }
}
```

### Step 3: Crime Markers on Map

#### 3.1 Add Crime Layer to Map
```typescript
// Update src/components/RealTimeMap.tsx
import { CrimeService } from '@/utils/crimeService';
import { CrimeData } from '@/types/crime';

const RealTimeMap: React.FC<RealTimeMapProps> = ({ /* props */ }) => {
  const [crimeData, setCrimeData] = useState<CrimeData[]>([]);

  useEffect(() => {
    const fetchCrimeData = async () => {
      if (userLocation) {
        const crimes = await CrimeService.fetchCrimeData(
          userLocation[0], 
          userLocation[1]
        );
        setCrimeData(crimes);
      }
    };

    fetchCrimeData();
  }, [userLocation]);

  const getCrimeMarkerColor = (severity: string) => {
    switch (severity) {
      case 'extreme': return 'red';
      case 'high': return 'orange';
      case 'medium': return 'yellow';
      default: return 'blue';
    }
  };

  return (
    <MapContainer>
      <TileLayer />
      
      {/* User location marker */}
      {userLocation && (
        <Marker position={userLocation}>
          <Popup>Your current location</Popup>
        </Marker>
      )}

      {/* Crime markers */}
      {crimeData.map((crime) => (
        <Marker
          key={crime.id}
          position={[crime.location.lat, crime.location.lng]}
          icon={createCustomIcon(getCrimeMarkerColor(crime.severity))}
        >
          <Popup>
            <div>
              <h4 className="font-semibold">{crime.type}</h4>
              <p className="text-sm text-gray-600">{crime.description}</p>
              <p className="text-xs text-gray-500">
                {crime.timestamp.toLocaleDateString()}
              </p>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
};
```

## 🔒 Phase 4: Geofencing System

### Step 1: Geofencing Types

#### 1.1 Create Geofencing Types
```typescript
// src/types/geofencing.ts
import { LatLngExpression } from 'leaflet';

export interface GeofenceArea {
  id: string;
  name: string;
  description: string;
  type: 'polygon' | 'circle';
  coordinates: LatLngExpression[];
  radius?: number; // For circle type
  restrictionType: 'danger_zone' | 'private_property' | 'restricted_area';
  severity: 'low' | 'medium' | 'high' | 'extreme';
  createdAt: Date;
  createdBy: string;
  isActive: boolean;
}

export interface GeofenceEvent {
  id: string;
  userId: string;
  geofenceId: string;
  eventType: 'entry' | 'exit' | 'violation';
  timestamp: Date;
  location: LatLngExpression;
  notificationSent: boolean;
}
```

### Step 2: Geofencing Utilities

#### 2.1 Create Geofencing Utils
```typescript
// src/utils/geofencing.ts
import { LatLngExpression } from 'leaflet';

export class GeofencingUtils {
  static isPointInPolygon(point: LatLngExpression, polygon: LatLngExpression[]): boolean {
    const x = typeof point === 'object' && 'lat' in point ? point.lat : (point as number[])[0];
    const y = typeof point === 'object' && 'lng' in point ? point.lng : (point as number[])[1];
    
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = typeof polygon[i] === 'object' && 'lat' in polygon[i] 
        ? (polygon[i] as any).lat 
        : (polygon[i] as number[])[0];
      const yi = typeof polygon[i] === 'object' && 'lng' in polygon[i] 
        ? (polygon[i] as any).lng 
        : (polygon[i] as number[])[1];
      const xj = typeof polygon[j] === 'object' && 'lat' in polygon[j] 
        ? (polygon[j] as any).lat 
        : (polygon[j] as number[])[0];
      const yj = typeof polygon[j] === 'object' && 'lng' in polygon[j] 
        ? (polygon[j] as any).lng 
        : (polygon[j] as number[])[1];
      
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) {
        inside = !inside;
      }
    }
    return inside;
  }

  static isPointInCircle(point: LatLngExpression, center: LatLngExpression, radius: number): boolean {
    const distance = this.calculateDistance(point, center);
    return distance <= radius;
  }

  static calculateDistance(point1: LatLngExpression, point2: LatLngExpression): number {
    const lat1 = typeof point1 === 'object' && 'lat' in point1 ? point1.lat : (point1 as number[])[0];
    const lng1 = typeof point1 === 'object' && 'lng' in point1 ? point1.lng : (point1 as number[])[1];
    const lat2 = typeof point2 === 'object' && 'lat' in point2 ? point2.lat : (point2 as number[])[0];
    const lng2 = typeof point2 === 'object' && 'lng' in point2 ? point2.lng : (point2 as number[])[1];

    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c * 1000; // Convert to meters
  }

  static checkGeofenceViolation(
    userLocation: LatLngExpression, 
    geofences: GeofenceArea[]
  ): GeofenceArea[] {
    return geofences.filter(geofence => {
      if (!geofence.isActive) return false;

      if (geofence.type === 'polygon') {
        return this.isPointInPolygon(userLocation, geofence.coordinates);
      } else if (geofence.type === 'circle' && geofence.radius) {
        return this.isPointInCircle(userLocation, geofence.coordinates[0], geofence.radius);
      }
      
      return false;
    });
  }
}
```

### Step 3: Admin Geofencing Interface

#### 3.1 Create AdminGeofencing Component
```typescript
// src/components/AdminGeofencing.tsx
'use client';
import React, { useState, useCallback } from 'react';
import { MapContainer, TileLayer, Polygon, Circle, useMapEvents } from 'react-leaflet';
import { LatLngExpression } from 'leaflet';
import { GeofenceArea } from '@/types/geofencing';

interface AdminGeofencingProps {
  onGeofenceCreate: (geofence: Omit<GeofenceArea, 'id' | 'createdAt'>) => void;
  existingGeofences: GeofenceArea[];
}

const AdminGeofencing: React.FC<AdminGeofencingProps> = ({
  onGeofenceCreate,
  existingGeofences
}) => {
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawingType, setDrawingType] = useState<'polygon' | 'circle'>('polygon');
  const [currentPath, setCurrentPath] = useState<LatLngExpression[]>([]);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    restrictionType: 'danger_zone' as const,
    severity: 'medium' as const,
  });

  const DrawingHandler = () => {
    useMapEvents({
      click: (e) => {
        if (isDrawing) {
          if (drawingType === 'polygon') {
            setCurrentPath(prev => [...prev, [e.latlng.lat, e.latlng.lng]]);
          } else if (drawingType === 'circle' && currentPath.length === 0) {
            setCurrentPath([[e.latlng.lat, e.latlng.lng]]);
          }
        }
      },
    });
    return null;
  };

  const handleStartDrawing = (type: 'polygon' | 'circle') => {
    setDrawingType(type);
    setIsDrawing(true);
    setCurrentPath([]);
  };

  const handleCompleteDrawing = () => {
    if (currentPath.length >= 3 || (drawingType === 'circle' && currentPath.length === 1)) {
      const newGeofence: Omit<GeofenceArea, 'id' | 'createdAt'> = {
        name: formData.name,
        description: formData.description,
        type: drawingType,
        coordinates: currentPath,
        radius: drawingType === 'circle' ? 500 : undefined, // Default 500m radius
        restrictionType: formData.restrictionType,
        severity: formData.severity,
        createdBy: 'admin',
        isActive: true,
      };

      onGeofenceCreate(newGeofence);
      setIsDrawing(false);
      setCurrentPath([]);
      setFormData({
        name: '',
        description: '',
        restrictionType: 'danger_zone',
        severity: 'medium',
      });
    }
  };

  return (
    <div className="h-full flex">
      {/* Control Panel */}
      <div className="w-1/3 p-4 bg-white border-r">
        <h3 className="text-lg font-semibold mb-4">Create Geofenced Area</h3>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              className="w-full p-2 border rounded"
              placeholder="Area name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              className="w-full p-2 border rounded"
              rows={3}
              placeholder="Area description"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Restriction Type</label>
            <select
              value={formData.restrictionType}
              onChange={(e) => setFormData(prev => ({ 
                ...prev, 
                restrictionType: e.target.value as any 
              }))}
              className="w-full p-2 border rounded"
            >
              <option value="danger_zone">Danger Zone</option>
              <option value="private_property">Private Property</option>
              <option value="restricted_area">Restricted Area</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Severity</label>
            <select
              value={formData.severity}
              onChange={(e) => setFormData(prev => ({ 
                ...prev, 
                severity: e.target.value as any 
              }))}
              className="w-full p-2 border rounded"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="extreme">Extreme</option>
            </select>
          </div>

          <div className="space-y-2">
            <button
              onClick={() => handleStartDrawing('polygon')}
              disabled={isDrawing}
              className="w-full p-2 bg-blue-500 text-white rounded disabled:bg-gray-300"
            >
              {isDrawing && drawingType === 'polygon' ? 'Drawing Polygon...' : 'Draw Polygon'}
            </button>

            <button
              onClick={() => handleStartDrawing('circle')}
              disabled={isDrawing}
              className="w-full p-2 bg-green-500 text-white rounded disabled:bg-gray-300"
            >
              {isDrawing && drawingType === 'circle' ? 'Drawing Circle...' : 'Draw Circle'}
            </button>

            {isDrawing && (
              <button
                onClick={handleCompleteDrawing}
                className="w-full p-2 bg-purple-500 text-white rounded"
              >
                Complete Drawing
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Map */}
      <div className="flex-1">
        <MapContainer
          center={[28.6139, 77.2090]}
          zoom={13}
          className="w-full h-full"
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <DrawingHandler />

          {/* Current drawing */}
          {isDrawing && currentPath.length > 0 && (
            <>
              {drawingType === 'polygon' && currentPath.length >= 3 && (
                <Polygon
                  positions={currentPath}
                  pathOptions={{ color: 'blue', fillOpacity: 0.3 }}
                />
              )}
              {drawingType === 'circle' && currentPath.length === 1 && (
                <Circle
                  center={currentPath[0]}
                  radius={500}
                  pathOptions={{ color: 'green', fillOpacity: 0.3 }}
                />
              )}
            </>
          )}

          {/* Existing geofences */}
          {existingGeofences.map((geofence) => (
            <React.Fragment key={geofence.id}>
              {geofence.type === 'polygon' ? (
                <Polygon
                  positions={geofence.coordinates}
                  pathOptions={{
                    color: geofence.severity === 'extreme' ? 'red' :
                           geofence.severity === 'high' ? 'orange' :
                           geofence.severity === 'medium' ? 'yellow' : 'blue',
                    fillOpacity: 0.3
                  }}
                />
              ) : (
                <Circle
                  center={geofence.coordinates[0]}
                  radius={geofence.radius || 500}
                  pathOptions={{
                    color: geofence.severity === 'extreme' ? 'red' :
                           geofence.severity === 'high' ? 'orange' :
                           geofence.severity === 'medium' ? 'yellow' : 'blue',
                    fillOpacity: 0.3
                  }}
                />
              )}
            </React.Fragment>
          ))}
        </MapContainer>
      </div>
    </div>
  );
};

export default AdminGeofencing;
```

### Step 4: Admin Page Setup

#### 4.1 Create Admin Geofencing Page
```typescript
// src/app/admin/geofencing/page.tsx
'use client';
import React, { useState, useEffect } from 'react';
import AdminGeofencing from '@/components/AdminGeofencing';
import { GeofenceArea } from '@/types/geofencing';

export default function GeofencingAdminPage() {
  const [geofences, setGeofences] = useState<GeofenceArea[]>([]);

  useEffect(() => {
    // Load existing geofences from localStorage
    const saved = localStorage.getItem('geofences');
    if (saved) {
      setGeofences(JSON.parse(saved));
    }
  }, []);

  const handleGeofenceCreate = (newGeofence: Omit<GeofenceArea, 'id' | 'createdAt'>) => {
    const geofence: GeofenceArea = {
      ...newGeofence,
      id: `geofence_${Date.now()}`,
      createdAt: new Date(),
    };

    const updatedGeofences = [...geofences, geofence];
    setGeofences(updatedGeofences);
    
    // Save to localStorage
    localStorage.setItem('geofences', JSON.stringify(updatedGeofences));
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <h1 className="text-2xl font-bold text-gray-900">
            Geofencing Administration
          </h1>
          <p className="text-gray-600">
            Create and manage restricted areas for tourist safety
          </p>
        </div>
      </header>

      <main className="h-screen">
        <AdminGeofencing
          onGeofenceCreate={handleGeofenceCreate}
          existingGeofences={geofences}
        />
      </main>
    </div>
  );
}
```

## 🎯 Phase 5: Real-time Monitoring & Alerts

### Step 1: Violation Detection

#### 1.1 Add Real-time Monitoring to Map
```typescript
// Update src/components/RealTimeMap.tsx with geofencing
import { GeofencingUtils } from '@/utils/geofencing';

const RealTimeMap: React.FC<RealTimeMapProps> = ({ /* props */ }) => {
  const [geofences, setGeofences] = useState<GeofenceArea[]>([]);
  const [violations, setViolations] = useState<GeofenceArea[]>([]);

  useEffect(() => {
    // Load geofences
    const saved = localStorage.getItem('geofences');
    if (saved) {
      setGeofences(JSON.parse(saved));
    }
  }, []);

  useEffect(() => {
    // Check for violations when location changes
    if (userLocation && geofences.length > 0) {
      const currentViolations = GeofencingUtils.checkGeofenceViolation(
        userLocation, 
        geofences
      );
      setViolations(currentViolations);

      // Show alerts for violations
      currentViolations.forEach(violation => {
        if (violation.severity === 'extreme' || violation.severity === 'high') {
          alert(`WARNING: You are entering a ${violation.restrictionType}: ${violation.name}`);
        }
      });
    }
  }, [userLocation, geofences]);

  return (
    <div className="relative">
      <MapContainer>
        {/* ... existing content ... */}
        
        {/* Display geofences */}
        {geofences.map((geofence) => (
          <React.Fragment key={geofence.id}>
            {geofence.type === 'polygon' ? (
              <Polygon
                positions={geofence.coordinates}
                pathOptions={{
                  color: geofence.severity === 'extreme' ? 'red' : 'orange',
                  fillOpacity: 0.2
                }}
              />
            ) : (
              <Circle
                center={geofence.coordinates[0]}
                radius={geofence.radius || 500}
                pathOptions={{
                  color: geofence.severity === 'extreme' ? 'red' : 'orange',
                  fillOpacity: 0.2
                }}
              />
            )}
          </React.Fragment>
        ))}
      </MapContainer>

      {/* Violation alerts */}
      {violations.length > 0 && (
        <div className="absolute top-4 left-4 z-[1000] space-y-2">
          {violations.map((violation) => (
            <div
              key={violation.id}
              className={`p-3 rounded-lg shadow-lg ${
                violation.severity === 'extreme' ? 'bg-red-500 text-white' :
                violation.severity === 'high' ? 'bg-orange-500 text-white' :
                'bg-yellow-500 text-black'
              }`}
            >
              <p className="font-semibold">⚠️ {violation.name}</p>
              <p className="text-sm">{violation.description}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
```

## 🚀 Phase 6: Dashboard and UI Polish

### Step 1: Tourist Dashboard

#### 1.1 Create Dashboard Component
```typescript
// src/components/Dashboard.tsx
'use client';
import React, { useState, useEffect } from 'react';
import RealTimeMap from './RealTimeMap';
import WeatherWidget from './WeatherWidget';
import { MapPin, Shield, AlertTriangle, CheckCircle } from 'lucide-react';

interface DashboardProps {
  userRole: 'tourist' | 'admin';
}

const Dashboard: React.FC<DashboardProps> = ({ userRole }) => {
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);
  const [safetyScore, setSafetyScore] = useState<number>(85);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        }
      );
    }
  }, []);

  const getSafetyScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    if (score >= 40) return 'text-orange-600';
    return 'text-red-600';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {userRole === 'tourist' ? 'Tourist Safety Dashboard' : 'Admin Dashboard'}
              </h1>
              <p className="text-gray-600">Real-time safety monitoring and alerts</p>
            </div>

            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Shield className="w-5 h-5 text-blue-500" />
                <span className="text-sm font-medium">Safety Score:</span>
                <span className={`text-lg font-bold ${getSafetyScoreColor(safetyScore)}`}>
                  {safetyScore}%
                </span>
              </div>

              {userLocation && (
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <MapPin className="w-4 h-4" />
                  <span>
                    {userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Quick Stats */}
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center space-x-3">
                <CheckCircle className="w-8 h-8 text-green-500" />
                <div>
                  <p className="text-sm text-gray-600">Safe Areas</p>
                  <p className="text-2xl font-bold">15</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center space-x-3">
                <AlertTriangle className="w-8 h-8 text-yellow-500" />
                <div>
                  <p className="text-sm text-gray-600">Risk Zones</p>
                  <p className="text-2xl font-bold">3</p>
                </div>
              </div>
            </div>

            <WeatherWidget location={userLocation} />
          </div>

          {/* Map */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold mb-4">Live Safety Map</h2>
              <RealTimeMap 
                center={userLocation ? [userLocation.lat, userLocation.lng] : undefined}
                className="w-full h-[600px] rounded-lg"
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
```

## 🎉 Phase 7: Final Integration & Testing

### Step 1: Environment Setup

#### 1.1 Create Environment Template
```bash
# frontend/.env.example
NEXT_PUBLIC_RAPIDAPI_KEY=your_rapidapi_key_here
NEXT_PUBLIC_WEATHER_API_HOST=open-weather13.p.rapidapi.com
NEXT_PUBLIC_CRIMEOMETER_API_KEY=your_crimeometer_key_here
NEXT_PUBLIC_COURT_API_ENDPOINT=your_court_api_endpoint
NEXT_PUBLIC_COURT_API_KEY=your_court_api_key
```

### Step 2: Build & Deploy

#### 2.1 Build the Application
```bash
cd frontend
npm run build
```

#### 2.2 Deploy to Vercel
```bash
npm i -g vercel
vercel --prod
```

## ✅ Implementation Checklist

- [ ] **Phase 1**: Basic map setup with user location
- [ ] **Phase 2**: Weather API integration and risk assessment
- [ ] **Phase 3**: Crime data integration with visual markers
- [ ] **Phase 4**: Complete geofencing system with admin interface
- [ ] **Phase 5**: Real-time violation detection and alerts
- [ ] **Phase 6**: Dashboard UI with safety scoring
- [ ] **Phase 7**: Environment setup and deployment

## 🔧 Troubleshooting

### Common Issues
1. **Leaflet not loading**: Ensure CSS imports are correct
2. **API keys not working**: Check environment variable names
3. **Geolocation not working**: Ensure HTTPS in production
4. **Map not rendering**: Check container height and React strict mode

This comprehensive implementation guide provides everything needed to build the complete Tourist Safety Platform from scratch!