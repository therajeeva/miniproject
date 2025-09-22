'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap, useMapEvents, Polygon } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import io, { Socket } from 'socket.io-client';
import { GeofenceArea } from '../types/geofencing';

// Fix default marker icons for Leaflet
delete (L.Icon.Default.prototype as L.Icon.Default & { _getIconUrl?: () => string })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface RiskZone {
  id: string;
  type: 'crime' | 'natural-disaster' | 'restricted' | 'dangerous-terrain' | 'bad-weather';
  severity: 'low' | 'medium' | 'high' | 'critical';
  center: [number, number];
  radius: number;
  title: string;
  description: string;
  crimeType?: string;
  lastIncident?: string;
  reportCount?: number;
  weatherType?: 'storm' | 'heavy-rain' | 'snow' | 'extreme-heat' | 'fog' | 'high-wind';
  temperature?: number;
  windSpeed?: number;
  visibility?: number;
  crimeCategory?: 'violent' | 'property' | 'drug' | 'theft' | 'assault' | 'robbery' | 'burglary';
  crimeRate?: number;
  incidentDate?: string;
  safetyScore?: number;
}

interface CrimeData {
  incident_id: string;
  incident_date: string;
  incident_time: string;
  incident_type_primary: string;
  incident_type_secondary?: string;
  latitude: number;
  longitude: number;
  address: string;
  city: string;
  state: string;
  district?: string;
  beat?: string;
  ward?: string;
  neighborhood?: string;
  location_description?: string;
  domestic?: boolean;
  arrest?: boolean;
  updated_on?: string;
}

interface CrimeApiResponse {
  status: string;
  message?: string;
  data?: {
    incidents: CrimeData[];
    total_incidents: number;
    date_range: {
      start_date: string;
      end_date: string;
    };
    coordinates: {
      latitude: number;
      longitude: number;
      radius_miles: number;
    };
  };
  error?: string;
}

interface CrimeStatistics {
  totalIncidents: number;
  crimeTypes: { [key: string]: number };
  severityDistribution: { [key: string]: number };
  recentIncidents: CrimeData[];
  averageSafetyScore: number;
  trendDirection: 'increasing' | 'decreasing' | 'stable';
}

interface CourtCase {
  case_id: string;
  case_number: string;
  filing_date: string;
  case_type: string;
  case_status: 'pending' | 'disposed' | 'under_trial' | 'judgment_reserved';
  crime_category: string;
  incident_location?: {
    latitude: number;
    longitude: number;
    address: string;
    district: string;
    state: string;
  };
  parties: {
    complainant: string;
    accused: string;
  };
  court_name: string;
  judge_name?: string;
  next_hearing_date?: string;
  case_summary?: string;
  severity_level: 'low' | 'medium' | 'high' | 'critical';
  conviction_status?: 'convicted' | 'acquitted' | 'pending';
}

interface CourtCaseApiResponse {
  status: string;
  message?: string;
  data?: {
    cases: CourtCase[];
    total_cases: number;
    date_range: {
      start_date: string;
      end_date: string;
    };
    location_filter?: {
      latitude: number;
      longitude: number;
      radius_km: number;
    };
  };
  error?: string;
}

interface ZoneStabilityConfig {
  minZoomLevel: number;
  maxZoomLevel: number;
  zoneRetentionTime: number; // milliseconds
  stabilityRadius: number; // meters
}

interface WeatherData {
  cod: string;
  message: number;
  cnt: number;
  list: WeatherForecast[];
  city: {
    id: number;
    name: string;
    coord: {
      lat: number;
      lon: number;
    };
    country: string;
    population: number;
    timezone: number;
    sunrise: number;
    sunset: number;
  };
}

interface WeatherForecast {
  dt: number;
  main: {
    temp: number;
    feels_like: number;
    temp_min: number;
    temp_max: number;
    pressure: number;
    sea_level: number;
    grnd_level: number;
    humidity: number;
    temp_kf: number;
  };
  weather: Array<{
    id: number;
    main: string;
    description: string;
    icon: string;
  }>;
  clouds: {
    all: number;
  };
  wind: {
    speed: number;
    deg: number;
    gust?: number;
  };
  visibility: number;
  pop: number;
  rain?: {
    '3h': number;
  };
  snow?: {
    '3h': number;
  };
  sys: {
    pod: string;
  };
  dt_txt: string;
}

interface UserLocation {
  lat: number;
  lng: number;
  accuracy: number;
  timestamp: number;
}

interface MapProps {
  userType: 'tourist' | 'police';
  onLocationUpdate?: (location: UserLocation) => void;
  onRiskZoneEnter?: (zone: RiskZone) => void;
}

// Custom hook to handle map updates
const MapUpdater: React.FC<{ center: [number, number]; zoom: number }> = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    if (map && map.getContainer()) {
      try {
        map.setView(center, zoom);
      } catch (error) {
        console.warn('Map setView error:', error);
      }
    }
  }, [map, center, zoom]);
  return null;
};

export const RealTimeMap: React.FC<MapProps> = ({ 
  userType, 
  onLocationUpdate, 
  onRiskZoneEnter 
}) => {
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [riskZones, setRiskZones] = useState<RiskZone[]>([]);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([28.6139, 77.2090]); // Default to Delhi
  const [mapZoom, setMapZoom] = useState(13);
  const [stableZones, setStableZones] = useState<Map<string, { zone: RiskZone; timestamp: number }>>(new Map());
  const [geofences, setGeofences] = useState<GeofenceArea[]>([]);
  const [geofenceAlerts, setGeofenceAlerts] = useState<string[]>([]);
  const watchIdRef = useRef<number | null>(null);
  const lastZoomRef = useRef<number>(13);
  const zoneStabilityTimer = useRef<NodeJS.Timeout | null>(null);

  // Zone stability configuration
  const zoneConfig: ZoneStabilityConfig = {
    minZoomLevel: 10,
    maxZoomLevel: 18,
    zoneRetentionTime: 30000, // 30 seconds
    stabilityRadius: 500 // 500 meters
  };

  // API configurations
  const RAPIDAPI_KEY = 'YOUR_RAPIDAPI_KEY_HERE'; // Replace with your actual key
  const WEATHER_API_HOST = 'open-weather13.p.rapidapi.com';
  const CRIME_API_KEY = 'k3RAzKN1Ag14xTPlculT39RZb38LGgsG8n27ZycG';
  const CRIME_API_HOST = 'crimeometer.p.rapidapi.com';

  // Generate mock court case data for demo
  const generateMockCourtCaseData = useCallback((lat: number, lng: number) => {
    const mockCases: CourtCase[] = [];
    const crimeCategories = ['Theft', 'Fraud', 'Assault', 'Property Dispute', 'Domestic Violence'];
    const statuses = ['pending', 'under_trial', 'disposed'] as const;
    
    // Generate 5-8 mock cases
    const numCases = 5 + Math.floor(Math.random() * 4);
    
    for (let i = 0; i < numCases; i++) {
      const randomCrime = crimeCategories[Math.floor(Math.random() * crimeCategories.length)];
      const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
      
      mockCases.push({
        case_id: `CASE_${Date.now()}_${i}`,
        case_number: `CR/${2024}/${1000 + i}`,
        filing_date: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString(),
        case_type: 'Criminal',
        case_status: randomStatus,
        crime_category: randomCrime,
        incident_location: {
          latitude: lat + (Math.random() - 0.5) * 0.01,
          longitude: lng + (Math.random() - 0.5) * 0.01,
          address: `Mock Address ${i + 1}`,
          district: 'Mock District',
          state: 'Mock State'
        },
        parties: {
          complainant: `Complainant ${i + 1}`,
          accused: `Accused ${i + 1}`
        },
        court_name: 'District Court',
        severity_level: randomCrime === 'Assault' ? 'high' : 'medium'
      });
    }

    // Mock court case data generated (state setter removed to avoid unused variable)
  }, []);

  // Process court case data to create risk zones
  const processCourtCaseData = useCallback((cases: CourtCase[]): RiskZone[] => {
    const courtZones: RiskZone[] = [];
    
    // Group cases by location
    const locationClusters = new Map<string, CourtCase[]>();
    
    cases.forEach(courtCase => {
      if (!courtCase.incident_location) return;
      
      const { latitude, longitude } = courtCase.incident_location;
      const latKey = Math.round(latitude * 1000) / 1000;
      const lngKey = Math.round(longitude * 1000) / 1000;
      const locationKey = `${latKey},${lngKey}`;
      
      if (!locationClusters.has(locationKey)) {
        locationClusters.set(locationKey, []);
      }
      locationClusters.get(locationKey)!.push(courtCase);
    });

    // Create risk zones from case clusters
    locationClusters.forEach((casesCluster, locationKey) => {
      if (casesCluster.length === 0) return;

      const [lat, lng] = locationKey.split(',').map(Number);
      const recentCase = casesCluster.sort((a, b) => 
        new Date(b.filing_date).getTime() - new Date(a.filing_date).getTime()
      )[0];

      // Determine severity based on case types and status
      const severeCases = casesCluster.filter(c => 
        ['murder', 'rape', 'robbery', 'kidnapping', 'terrorism'].some(crime => 
          c.crime_category.toLowerCase().includes(crime)
        )
      );

      const pendingCases = casesCluster.filter(c => c.case_status === 'pending' || c.case_status === 'under_trial');

      let severity: 'low' | 'medium' | 'high' | 'critical' = 'low';
      let radius = 300;

      if (severeCases.length > 0) {
        severity = 'critical';
        radius = 600;
      } else if (pendingCases.length >= 3) {
        severity = 'high';
        radius = 500;
      } else if (casesCluster.length >= 3) {
        severity = 'medium';
        radius = 400;
      }

      courtZones.push({
        id: `court-case-${Date.now()}-${locationKey}`,
        type: 'crime',
        severity,
        center: [lat, lng],
        radius,
        title: `Legal Cases: ${recentCase.crime_category}`,
        description: `${casesCluster.length} court case${casesCluster.length > 1 ? 's' : ''} registered in this area. ${pendingCases.length} pending.`,
        crimeType: recentCase.crime_category,
        lastIncident: formatTimeAgo(recentCase.filing_date),
        reportCount: casesCluster.length,
        incidentDate: recentCase.filing_date,
        safetyScore: Math.max(20, 100 - (casesCluster.length * 10) - (severeCases.length * 20))
      });
    });

    return courtZones;
  }, []);

  // Zone stability management
  const mergeZonesWithStability = useCallback((newZones: RiskZone[], zoneType: string) => {
    const currentTime = Date.now();
    
    // Clear expired stable zones
    const updatedStableZones = new Map(stableZones);
    updatedStableZones.forEach((value, key) => {
      if (currentTime - value.timestamp > zoneConfig.zoneRetentionTime) {
        updatedStableZones.delete(key);
      }
    });

    // Add new zones to stable zones
    newZones.forEach(zone => {
      const stableKey = `${zoneType}-${zone.center[0].toFixed(3)}-${zone.center[1].toFixed(3)}`;
      updatedStableZones.set(stableKey, { zone, timestamp: currentTime });
    });

    setStableZones(updatedStableZones);

    // Update risk zones with stable zones
    const allStableZones = Array.from(updatedStableZones.values()).map(item => item.zone);
    setRiskZones(prev => [
      ...prev.filter(zone => !zone.id.startsWith(zoneType)),
      ...allStableZones.filter(zone => zone.id.includes(zoneType))
    ]);
  }, [stableZones, zoneConfig.zoneRetentionTime]);

  // Improved zone stability on zoom changes with proper function reference
  const handleMapZoomChange = (newZoom: number) => {
    const zoomDifference = Math.abs(newZoom - lastZoomRef.current);
    
    // Only update zones if zoom change is significant
    if (zoomDifference > 1) {
      lastZoomRef.current = newZoom;
      
      // Clear the existing timer
      if (zoneStabilityTimer.current) {
        clearTimeout(zoneStabilityTimer.current);
      }

      // Set a new timer to prevent rapid zone updates
      zoneStabilityTimer.current = setTimeout(() => {
        if (userLocation) {
          // Re-fetch data with debouncing - using direct function calls
          fetchWeatherData(userLocation.lat, userLocation.lng);
          fetchCrimeData(userLocation.lat, userLocation.lng);
          fetchCourtCaseDataWithDeps(userLocation.lat, userLocation.lng);
        }
      }, 1500); // 1.5 second debounce for better stability
    }
    
    setMapZoom(newZoom);
  };

  // Map event handlers for stability
  const MapEventHandler: React.FC = () => {
    const map = useMapEvents({
      zoomend: () => {
        const newZoom = map.getZoom();
        handleMapZoomChange(newZoom);
      },
      moveend: () => {
        // Debounce map movement to prevent excessive API calls
        if (zoneStabilityTimer.current) {
          clearTimeout(zoneStabilityTimer.current);
        }
        
        zoneStabilityTimer.current = setTimeout(() => {
          const center = map.getCenter();
          if (userLocation) {
            const distance = calculateDistance(
              userLocation.lat,
              userLocation.lng,
              center.lat,
              center.lng
            );
            
            // Only fetch new data if moved significantly (more than 2km)
            if (distance > 2000) {
              fetchWeatherData(center.lat, center.lng);
              fetchCrimeData(center.lat, center.lng);
              fetchCourtCaseDataWithDeps(center.lat, center.lng);
            }
          }
        }, 2000); // 2 second debounce for map movement
      }
    });

    return null;
  };

  // Fetch geofences from API or localStorage
  const fetchGeofences = useCallback(async () => {
    try {
      // Try to fetch from API first
      const response = await fetch('/api/geofences');
      if (response.ok) {
        const data = await response.json();
        setGeofences(data.geofences || []);
      } else {
        // Fallback to localStorage
        const savedGeofences = localStorage.getItem('adminGeofences');
        if (savedGeofences) {
          setGeofences(JSON.parse(savedGeofences));
        }
      }
    } catch (error) {
      console.error('Failed to fetch geofences:', error);
      // Fallback to localStorage
      const savedGeofences = localStorage.getItem('adminGeofences');
      if (savedGeofences) {
        setGeofences(JSON.parse(savedGeofences));
      }
    }
  }, []);

  // Check if point is inside polygon geofence
  const isPointInPolygon = useCallback((point: [number, number], polygon: [number, number][]): boolean => {
    const [lat, lng] = point;
    let inside = false;
    
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const [latI, lngI] = polygon[i];
      const [latJ, lngJ] = polygon[j];
      
      if (((lngI > lng) !== (lngJ > lng)) &&
          (lat < (latJ - latI) * (lng - lngI) / (lngJ - lngI) + latI)) {
        inside = !inside;
      }
    }
    
    return inside;
  }, []);

  // Check if point is inside circular geofence
  const isPointInCircle = useCallback((point: [number, number], center: [number, number], radius: number): boolean => {
    const distance = calculateDistance(point[0], point[1], center[0], center[1]);
    return distance <= radius;
  }, []);

  // Check geofence violations
  const checkGeofenceViolations = useCallback((location: UserLocation) => {
    const currentPoint: [number, number] = [location.lat, location.lng];
    const violations: GeofenceArea[] = [];
    
    geofences.forEach(geofence => {
      if (!geofence.isActive) return;
      
      const isInside = geofence.radius 
        ? isPointInCircle(currentPoint, geofence.center, geofence.radius)
        : isPointInPolygon(currentPoint, geofence.coordinates);
      
      if (isInside && geofence.entryRestriction) {
        violations.push(geofence);
      }
    });
    
    if (violations.length > 0) {
      const alertMessages = violations.map(v => v.alertMessage || `Restricted area: ${v.name}`);
      setGeofenceAlerts(alertMessages);
      
      // Show notification
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Geofence Alert', {
          body: alertMessages[0],
          icon: '/icon-warning.png'
        });
      }
      
      // Emit to server for logging
      if (socket) {
        socket.emit('geofence-violation', {
          userId: localStorage.getItem('userId') || 'tourist',
          geofences: violations.map(v => v.id),
          location: currentPoint,
          timestamp: new Date().toISOString()
        });
      }
    } else {
      setGeofenceAlerts([]);
    }
  }, [geofences, socket, isPointInCircle, isPointInPolygon]);

  // Get geofence color
  const getGeofenceColor = (geofence: GeofenceArea) => {
    const colors = {
      restricted: '#dc2626', // Red
      warning: '#f59e0b',    // Amber
      safe: '#16a34a',       // Green
      emergency: '#7c2d12'   // Dark red
    };
    return colors[geofence.type];
  };

  // Get geofence opacity based on severity
  const getGeofenceOpacity = (severity: GeofenceArea['severity']) => {
    const opacities = {
      low: 0.2,
      medium: 0.3,
      high: 0.4,
      critical: 0.5
    };
    return opacities[severity];
  };

  // Update fetch functions with dependencies
  const fetchCourtCaseDataWithDeps = useCallback(async (lat: number, lng: number, courtApiEndpoint?: string, courtApiKey?: string) => {
    try {
      if (!courtApiEndpoint || !courtApiKey) {
        console.log('Court API not configured, generating mock data');
        generateMockCourtCaseData(lat, lng);
        return;
      }

      const response = await fetch(
        `${courtApiEndpoint}?lat=${lat}&lon=${lng}&radius=5km&status=all&date_from=2023-01-01&date_to=2024-12-31`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${courtApiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (!response.ok) {
        throw new Error(`Court API error: ${response.status}`);
      }

      const data: CourtCaseApiResponse = await response.json();
      
      if (data.status === 'success' && data.data?.cases) {
        // Court case data received (state setter removed to avoid unused variable)
        
        // Process court case data to create risk zones
        const courtRiskZones = processCourtCaseData(data.data.cases);
        
        // Merge with existing zones using stability logic
        mergeZonesWithStability(courtRiskZones, 'court-case');

      } else {
        console.warn('No court case data available for this location');
        generateMockCourtCaseData(lat, lng);
      }

    } catch (error) {
      console.error('Failed to fetch court case data:', error);
      generateMockCourtCaseData(lat, lng);
    }
  }, [generateMockCourtCaseData, processCourtCaseData, mergeZonesWithStability]);



  // Fetch crime data for current location
  const fetchCrimeData = async (lat: number, lng: number) => {
    try {
      // Note: Crimeometer API endpoint may vary - using raw-data endpoint from your curl
      const response = await fetch(
        `https://${CRIME_API_HOST}/raw-data?lat=${lat}&lon=${lng}&distance=2mi&datetime_ini=2024-01-01&datetime_end=2024-12-31`,
        {
          method: 'GET',
          headers: {
            'x-api-key': CRIME_API_KEY,
            'x-rapidapi-host': CRIME_API_HOST,
            'x-rapidapi-key': CRIME_API_KEY
          }
        }
      );

      if (!response.ok) {
        throw new Error(`Crime API error: ${response.status}`);
      }

      const data: CrimeApiResponse = await response.json();
      
      if (data.status === 'success' && data.data?.incidents) {
        // Crime data received (state setter removed to avoid unused variable)
        
        // Process crime data to create risk zones
        const crimeRiskZones = processCrimeData(data.data.incidents);
        setRiskZones(prev => [
          ...prev.filter(zone => zone.type !== 'crime'),
          ...crimeRiskZones
        ]);

        // Generate crime statistics
        // Crime stats generated (state setter removed to avoid unused variable)
        generateCrimeStatistics(data.data.incidents);

      } else {
        console.warn('No crime data available for this location');
        generateMockCrimeData(lat, lng);
      }

    } catch (error) {
      console.error('Failed to fetch crime data:', error);
      // Fallback to mock crime data for demo
      generateMockCrimeData(lat, lng);
    }
  };

  // Process crime data to create risk zones
  const processCrimeData = useCallback((incidents: CrimeData[]): RiskZone[] => {
    const crimeZones: RiskZone[] = [];
    
    // Group incidents by location clusters
    const locationClusters = new Map<string, CrimeData[]>();
    
    incidents.forEach(incident => {
      // Create location key with reduced precision to cluster nearby incidents
      const latKey = Math.round(incident.latitude * 1000) / 1000;
      const lngKey = Math.round(incident.longitude * 1000) / 1000;
      const locationKey = `${latKey},${lngKey}`;
      
      if (!locationClusters.has(locationKey)) {
        locationClusters.set(locationKey, []);
      }
      locationClusters.get(locationKey)!.push(incident);
    });

    // Create risk zones from clusters
    locationClusters.forEach((clusterIncidents, locationKey) => {
      if (clusterIncidents.length === 0) return;

      const [lat, lng] = locationKey.split(',').map(Number);
      const recentIncident = clusterIncidents.sort((a, b) => 
        new Date(b.incident_date).getTime() - new Date(a.incident_date).getTime()
      )[0];

      // Determine severity based on crime types and frequency
      const violentCrimes = clusterIncidents.filter(incident => 
        ['HOMICIDE', 'ASSAULT', 'BATTERY', 'ROBBERY', 'SEXUAL ASSAULT'].some(type => 
          incident.incident_type_primary.toUpperCase().includes(type)
        )
      );

      let severity: 'low' | 'medium' | 'high' | 'critical' = 'low';
      let radius = 200;

      if (violentCrimes.length > 0) {
        severity = 'critical';
        radius = 500;
      } else if (clusterIncidents.length >= 5) {
        severity = 'high';
        radius = 400;
      } else if (clusterIncidents.length >= 3) {
        severity = 'medium';
        radius = 300;
      }

      // Calculate safety score (0-100, lower is more dangerous)
      const safetyScore = Math.max(10, 100 - (clusterIncidents.length * 15) - (violentCrimes.length * 25));

      crimeZones.push({
        id: `crime-cluster-${Date.now()}-${locationKey}`,
        type: 'crime',
        severity,
        center: [lat, lng],
        radius,
        title: `Crime Alert: ${recentIncident.incident_type_primary}`,
        description: `${clusterIncidents.length} reported incident${clusterIncidents.length > 1 ? 's' : ''} in this area. Exercise caution.`,
        crimeType: recentIncident.incident_type_primary,
        lastIncident: formatTimeAgo(recentIncident.incident_date),
        reportCount: clusterIncidents.length,
        incidentDate: recentIncident.incident_date,
        safetyScore
      });
    });

    return crimeZones;
  }, []);

  // Generate crime statistics
  const generateCrimeStatistics = useCallback((incidents: CrimeData[]): CrimeStatistics => {
    const crimeTypes: { [key: string]: number } = {};
    const severityDistribution = { low: 0, medium: 0, high: 0, critical: 0 };

    incidents.forEach(incident => {
      const crimeType = incident.incident_type_primary;
      crimeTypes[crimeType] = (crimeTypes[crimeType] || 0) + 1;

      // Categorize severity
      if (['HOMICIDE', 'SEXUAL ASSAULT'].includes(crimeType.toUpperCase())) {
        severityDistribution.critical++;
      } else if (['ROBBERY', 'ASSAULT', 'BURGLARY'].includes(crimeType.toUpperCase())) {
        severityDistribution.high++;
      } else if (['THEFT', 'BATTERY', 'MOTOR VEHICLE THEFT'].includes(crimeType.toUpperCase())) {
        severityDistribution.medium++;
      } else {
        severityDistribution.low++;
      }
    });

    // Calculate average safety score
    const totalIncidents = incidents.length;
    const averageSafetyScore = Math.max(10, 100 - (totalIncidents * 2));

    // Determine trend (simplified calculation)
    const recentIncidents = incidents.filter(incident => {
      const incidentDate = new Date(incident.incident_date);
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      return incidentDate >= thirtyDaysAgo;
    });

    const trendDirection: 'increasing' | 'decreasing' | 'stable' = 
      recentIncidents.length > totalIncidents * 0.4 ? 'increasing' :
      recentIncidents.length < totalIncidents * 0.2 ? 'decreasing' : 'stable';

    return {
      totalIncidents,
      crimeTypes,
      severityDistribution,
      recentIncidents: incidents.slice(0, 10), // Most recent 10
      averageSafetyScore,
      trendDirection
    };
  }, []);

  // Helper function to format time ago
  const formatTimeAgo = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 24) {
      return `${diffInHours} hours ago`;
    } else if (diffInHours < 168) {
      return `${Math.floor(diffInHours / 24)} days ago`;
    } else {
      return `${Math.floor(diffInHours / 168)} weeks ago`;
    }
  };

  // Fallback mock crime data for demo
  const generateMockCrimeData = (lat: number, lng: number) => {
    const mockCrimeZones: RiskZone[] = [];
    const crimeTypes = ['Theft', 'Burglary', 'Assault', 'Drug Activity', 'Vandalism'];
    
    // Generate 3-5 random crime zones around the location
    const numZones = 3 + Math.floor(Math.random() * 3);
    
    for (let i = 0; i < numZones; i++) {
      const randomCrime = crimeTypes[Math.floor(Math.random() * crimeTypes.length)];
      const severity = randomCrime === 'Assault' ? 'high' : 
                     randomCrime === 'Burglary' ? 'medium' : 'low';
      
      mockCrimeZones.push({
        id: `mock-crime-${Date.now()}-${i}`,
        type: 'crime',
        severity: severity as 'low' | 'medium' | 'high',
        center: [
          lat + (Math.random() - 0.5) * 0.01,
          lng + (Math.random() - 0.5) * 0.01
        ],
        radius: severity === 'high' ? 400 : 250,
        title: `Crime Alert: ${randomCrime}`,
        description: `Reported ${randomCrime.toLowerCase()} incidents in this area. Stay alert.`,
        crimeType: randomCrime,
        lastIncident: `${1 + Math.floor(Math.random() * 7)} days ago`,
        reportCount: 1 + Math.floor(Math.random() * 4),
        safetyScore: 30 + Math.floor(Math.random() * 50)
      });
    }

    setRiskZones(prev => [
      ...prev.filter(zone => zone.type !== 'crime'),
      ...mockCrimeZones
    ]);
  };

  // Fetch weather data for current location
  const fetchWeatherData = useCallback(async (lat: number, lng: number) => {
    try {
      const response = await fetch(
        `https://${WEATHER_API_HOST}/fivedaysforcast?latitude=${lat}&longitude=${lng}&lang=EN`,
        {
          method: 'GET',
          headers: {
            'x-rapidapi-host': WEATHER_API_HOST,
            'x-rapidapi-key': RAPIDAPI_KEY
          }
        }
      );

      if (!response.ok) {
        throw new Error(`Weather API error: ${response.status}`);
      }

      const data: WeatherData = await response.json();
      // Weather data received (state setter removed to avoid unused variable)
      
      // Process weather data to create risk zones for bad weather
      const weatherRiskZones = processWeatherRisks(data, lat, lng);
      setRiskZones(prev => [
        ...prev.filter(zone => zone.type !== 'bad-weather'),
        ...weatherRiskZones
      ]);

    } catch (error) {
      console.error('Failed to fetch weather data:', error);
      // Fallback to mock weather data for demo
      generateMockWeatherRisks(lat, lng);
    }
  }, [RAPIDAPI_KEY, WEATHER_API_HOST]);

  // Process weather data to identify dangerous conditions
  const processWeatherRisks = (data: WeatherData, lat: number, lng: number): RiskZone[] => {
    const weatherRisks: RiskZone[] = [];
    const currentWeather = data.list[0]; // Current weather condition

    if (!currentWeather) return weatherRisks;

    // Check for dangerous weather conditions
    const { main, weather, wind, visibility } = currentWeather;
    const weatherCondition = weather[0];

    // Severe storm warning
    if (weatherCondition.main === 'Thunderstorm' || wind.speed > 15) {
      weatherRisks.push({
        id: `weather-storm-${Date.now()}`,
        type: 'bad-weather',
        severity: 'critical',
        center: [lat, lng],
        radius: 5000,
        title: 'Severe Storm Warning',
        description: `Thunderstorm with ${wind.speed.toFixed(1)} m/s winds. Seek shelter immediately!`,
        weatherType: 'storm',
        temperature: main.temp,
        windSpeed: wind.speed,
        visibility: visibility
      });
    }

    // Heavy rain/flood risk
    if (weatherCondition.main === 'Rain' && currentWeather.rain?.['3h'] && currentWeather.rain['3h'] > 10) {
      weatherRisks.push({
        id: `weather-rain-${Date.now()}`,
        type: 'bad-weather',
        severity: 'high',
        center: [lat, lng],
        radius: 3000,
        title: 'Heavy Rain Alert',
        description: `Heavy rainfall (${currentWeather.rain['3h']}mm). Risk of flooding and poor visibility.`,
        weatherType: 'heavy-rain',
        temperature: main.temp,
        windSpeed: wind.speed,
        visibility: visibility
      });
    }

    // Snow conditions
    if (weatherCondition.main === 'Snow') {
      weatherRisks.push({
        id: `weather-snow-${Date.now()}`,
        type: 'bad-weather',
        severity: 'high',
        center: [lat, lng],
        radius: 2000,
        title: 'Snow Warning',
        description: 'Snow conditions causing slippery roads and reduced visibility.',
        weatherType: 'snow',
        temperature: main.temp,
        windSpeed: wind.speed,
        visibility: visibility
      });
    }

    // Extreme temperature
    if (main.temp > 40 || main.temp < -10) {
      const isHot = main.temp > 40;
      weatherRisks.push({
        id: `weather-temp-${Date.now()}`,
        type: 'bad-weather',
        severity: isHot ? 'high' : 'critical',
        center: [lat, lng],
        radius: 1000,
        title: isHot ? 'Extreme Heat Warning' : 'Extreme Cold Warning',
        description: `${isHot ? 'Very high' : 'Dangerously low'} temperature: ${main.temp.toFixed(1)}°C`,
        weatherType: 'extreme-heat',
        temperature: main.temp,
        windSpeed: wind.speed,
        visibility: visibility
      });
    }

    // Poor visibility
    if (visibility < 1000) {
      weatherRisks.push({
        id: `weather-fog-${Date.now()}`,
        type: 'bad-weather',
        severity: 'medium',
        center: [lat, lng],
        radius: 2000,
        title: 'Poor Visibility Warning',
        description: `Low visibility: ${visibility}m. Exercise caution while traveling.`,
        weatherType: 'fog',
        temperature: main.temp,
        windSpeed: wind.speed,
        visibility: visibility
      });
    }

    // High wind warning
    if (wind.speed > 10 && wind.speed <= 15) {
      weatherRisks.push({
        id: `weather-wind-${Date.now()}`,
        type: 'bad-weather',
        severity: 'medium',
        center: [lat, lng],
        radius: 3000,
        title: 'High Wind Advisory',
        description: `Strong winds: ${wind.speed.toFixed(1)} m/s. Be cautious of falling objects.`,
        weatherType: 'high-wind',
        temperature: main.temp,
        windSpeed: wind.speed,
        visibility: visibility
      });
    }

    return weatherRisks;
  };

  // Fallback mock weather risks for demo purposes
  const generateMockWeatherRisks = (lat: number, lng: number) => {
    const mockWeatherRisks: RiskZone[] = [];
    
    // Simulate various weather conditions for demo
    const conditions = ['storm', 'heavy-rain', 'high-wind', 'fog'];
    const randomCondition = conditions[Math.floor(Math.random() * conditions.length)];
    
    if (Math.random() > 0.7) { // 30% chance of bad weather
      mockWeatherRisks.push({
        id: `weather-mock-${Date.now()}`,
        type: 'bad-weather',
        severity: randomCondition === 'storm' ? 'critical' : 'high',
        center: [lat + (Math.random() - 0.5) * 0.01, lng + (Math.random() - 0.5) * 0.01],
        radius: randomCondition === 'storm' ? 5000 : 3000,
        title: `${randomCondition === 'storm' ? 'Storm' : randomCondition === 'heavy-rain' ? 'Heavy Rain' : randomCondition === 'high-wind' ? 'High Wind' : 'Fog'} Alert`,
        description: `Simulated ${randomCondition} conditions in the area. Take necessary precautions.`,
        weatherType: randomCondition as 'storm' | 'heavy-rain' | 'high-wind' | 'fog',
        temperature: 25 + (Math.random() - 0.5) * 20,
        windSpeed: randomCondition === 'storm' ? 20 + Math.random() * 10 : 5 + Math.random() * 10,
        visibility: randomCondition === 'fog' ? 200 + Math.random() * 800 : 5000 + Math.random() * 5000
      });
    }

    setRiskZones(prev => [
      ...prev.filter(zone => zone.type !== 'bad-weather'),
      ...mockWeatherRisks
    ]);
  };

  // Initialize Socket.IO connection and geofences
  useEffect(() => {
    // Fetch geofences
    fetchGeofences();
    
    const newSocket = io('http://localhost:3001', {
      transports: ['websocket']
    });

    newSocket.on('connect', () => {
      console.log('Connected to real-time server');
    });

    newSocket.on('crime-alert', (data: RiskZone) => {
      setRiskZones(prev => [...prev, data]);
    });

    newSocket.on('emergency-alert', (data: { type: string; message: string; location: { lat: number; lng: number } }) => {
      console.log('Emergency alert received:', data);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [fetchGeofences]);

  // Start GPS tracking
  useEffect(() => {
    if (!navigator.geolocation) {
      console.error('Geolocation is not supported by this browser');
      return;
    }

    const options = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 60000
    };

    const updateLocation = (position: GeolocationPosition) => {
      const newLocation: UserLocation = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: position.coords.accuracy,
        timestamp: Date.now()
      };

      setUserLocation(newLocation);
      setMapCenter([newLocation.lat, newLocation.lng]);
      
      // Emit location to server for real-time tracking
      if (socket) {
        socket.emit('location-update', {
          userId: localStorage.getItem('userId') || 'guest',
          userType,
          location: newLocation
        });
      }

      // Check for risk zone entries
      checkRiskZoneProximity(newLocation);

      // Check geofence violations
      checkGeofenceViolations(newLocation);

      if (onLocationUpdate) {
        onLocationUpdate(newLocation);
      }

      // Fetch weather data for current location
      fetchWeatherData(newLocation.lat, newLocation.lng);

      // Fetch crime data for current location
      fetchCrimeData(newLocation.lat, newLocation.lng);

      // Fetch court case data for current location
      fetchCourtCaseDataWithDeps(newLocation.lat, newLocation.lng);

      // Fetch dynamic risk zones based on current location
      fetchNearbyRiskZones(newLocation.lat, newLocation.lng);
    };

    const handleError = (error: GeolocationPositionError) => {
      console.error('GPS Error:', error.message);
    };

    // Get initial position
    navigator.geolocation.getCurrentPosition(updateLocation, handleError, options);

    // Start watching position
    watchIdRef.current = navigator.geolocation.watchPosition(updateLocation, handleError, options);

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, userType, onLocationUpdate]);

  // Helper functions for realistic data simulation
  const checkIfUrbanArea = async (): Promise<boolean> => {
    // Would use real geographic APIs
    return Math.random() > 0.3; // 70% chance of urban area
  };

  // Simulate realistic risk zone data based on location
  const simulateRiskZoneData = useCallback(async (lat: number, lng: number): Promise<RiskZone[]> => {
    // This would integrate with:
    // - Police crime databases
    // - Natural disaster monitoring systems
    // - Restricted area databases (military, protected areas)
    // - Geographic information systems

    const zones: RiskZone[] = [];

    // Simulate crime hotspots based on area characteristics
    const isUrbanArea = await checkIfUrbanArea();

    if (isUrbanArea) {
      // Add crime-based risk zones for urban areas
      zones.push({
        id: `crime-${Date.now()}-1`,
        type: 'crime',
        severity: 'medium',
        center: [lat + 0.005, lng + 0.005],
        radius: 300,
        title: 'Reported Theft Area',
        description: 'Recent theft incidents reported in this area',
        crimeType: 'theft',
        lastIncident: '2 days ago',
        reportCount: 3
      });
    }

    // Check for restricted areas (army bases, airports, etc.)
    const restrictedAreas = await checkRestrictedAreas(lat, lng);
    restrictedAreas.forEach(area => zones.push(area));

    // Check for natural hazards (cliffs, flood zones, etc.)
    const naturalHazards = await checkNaturalHazards(lat, lng);
    naturalHazards.forEach(hazard => zones.push(hazard));

    return zones;
  }, []);

  // Fetch nearby risk zones based on real data
  const fetchNearbyRiskZones = useCallback(async (lat: number, lng: number) => {
    try {
      // This would connect to real crime APIs, government databases, etc.
      // For now, we'll simulate with realistic data based on location
      const zones = await simulateRiskZoneData(lat, lng);
      setRiskZones(zones);
    } catch (error) {
      console.error('Failed to fetch risk zones:', error);
    }
  }, [simulateRiskZoneData]);

  const checkRestrictedAreas = async (lat: number, lng: number): Promise<RiskZone[]> => {
    const zones: RiskZone[] = [];
    
    // Simulate army base detection
    if (Math.random() > 0.8) {
      zones.push({
        id: `restricted-${Date.now()}`,
        type: 'restricted',
        severity: 'critical',
        center: [lat + 0.01, lng - 0.01],
        radius: 1000,
        title: 'Military Installation',
        description: 'Restricted military area - entry prohibited'
      });
    }

    return zones;
  };

  const checkNaturalHazards = async (lat: number, lng: number): Promise<RiskZone[]> => {
    const zones: RiskZone[] = [];
    
    // Simulate cliff/dangerous terrain detection
    if (Math.random() > 0.7) {
      zones.push({
        id: `terrain-${Date.now()}`,
        type: 'dangerous-terrain',
        severity: 'high',
        center: [lat - 0.008, lng + 0.012],
        radius: 200,
        title: 'Steep Cliff Area',
        description: 'Dangerous cliff area - exercise extreme caution'
      });
    }

    return zones;
  };

  const checkRiskZoneProximity = (location: UserLocation) => {
    riskZones.forEach(zone => {
      const distance = calculateDistance(
        location.lat, location.lng,
        zone.center[0], zone.center[1]
      );

      if (distance <= zone.radius && onRiskZoneEnter) {
        onRiskZoneEnter(zone);
      }
    });
  };

  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lng2 - lng1) * Math.PI / 180;

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  };

  const getRiskZoneColor = (zone: RiskZone): string => {
    // Weather zones get special colors
    if (zone.type === 'bad-weather') {
      const weatherColors = {
        'storm': '#6366f1', // Indigo for storms
        'heavy-rain': '#3b82f6', // Blue for rain
        'snow': '#e5e7eb', // Light gray for snow
        'extreme-heat': '#f59e0b', // Amber for heat
        'fog': '#9ca3af', // Gray for fog
        'high-wind': '#8b5cf6' // Purple for wind
      };
      
      if (zone.weatherType && weatherColors[zone.weatherType]) {
        return weatherColors[zone.weatherType];
      }
      
      // Fallback to severity colors for weather
      const weatherSeverityColors = {
        'low': '#06b6d4', // Cyan
        'medium': '#3b82f6', // Blue
        'high': '#6366f1', // Indigo
        'critical': '#8b5cf6' // Purple
      };
      return weatherSeverityColors[zone.severity];
    }

    // Regular risk zone colors
    const colors = {
      'low': '#22c55e',
      'medium': '#f59e0b',
      'high': '#ef4444',
      'critical': '#dc2626'
    };
    return colors[zone.severity];
  };

  const getRiskZoneOpacity = (zone: RiskZone): number => {
    const opacities = {
      'low': 0.2,
      'medium': 0.3,
      'high': 0.4,
      'critical': 0.5
    };
    return opacities[zone.severity];
  };

  if (!userLocation) {
    return (
      <div className="flex items-center justify-center h-96 bg-gray-900 rounded-lg">
        <div className="text-white text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p>Getting your location...</p>
          <p className="text-sm text-gray-400 mt-2">Please allow location access</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-96 w-full rounded-lg overflow-hidden">
      <MapContainer
        center={mapCenter}
        zoom={mapZoom}
        className="h-full w-full"
        zoomControl={true}
      >
        <MapUpdater center={mapCenter} zoom={mapZoom} />
        <MapEventHandler />
        
        {/* Base map tiles */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* User location marker */}
        <Marker position={[userLocation.lat, userLocation.lng]}>
          <Popup>
            <div className="text-center">
              <h3 className="font-bold">Your Location</h3>
              <p>Accuracy: ±{Math.round(userLocation.accuracy)}m</p>
              <p className="text-xs text-gray-600">
                {new Date(userLocation.timestamp).toLocaleTimeString()}
              </p>
            </div>
          </Popup>
        </Marker>

        {/* User location accuracy circle */}
        <Circle
          center={[userLocation.lat, userLocation.lng]}
          radius={userLocation.accuracy}
          pathOptions={{
            color: '#3b82f6',
            fillColor: '#3b82f6',
            fillOpacity: 0.1,
            weight: 2
          }}
        />

        {/* Risk zones */}
        {riskZones.map(zone => (
          <Circle
            key={zone.id}
            center={zone.center}
            radius={zone.radius}
            pathOptions={{
              color: getRiskZoneColor(zone),
              fillColor: getRiskZoneColor(zone),
              fillOpacity: getRiskZoneOpacity(zone),
              weight: 2
            }}
          >
            <Popup>
              <div className="text-center max-w-xs">
                <h3 className="font-bold text-lg">{zone.title}</h3>
                <p className={`text-sm font-semibold ${
                  zone.severity === 'critical' ? 'text-red-600' :
                  zone.severity === 'high' ? 'text-orange-600' :
                  zone.severity === 'medium' ? 'text-yellow-600' :
                  'text-green-600'
                }`}>
                  {zone.severity.toUpperCase()} RISK
                </p>
                
                {/* Crime zone specific information */}
                {zone.type === 'crime' && (
                  <div className="mt-2 p-2 bg-red-50 rounded-lg border border-red-200">
                    <h4 className="font-semibold text-red-800 text-sm">Crime Alert</h4>
                    {zone.crimeCategory && (
                      <p className="text-xs text-red-700 capitalize">
                        <strong>Category:</strong> {zone.crimeCategory}
                      </p>
                    )}
                    {zone.safetyScore && (
                      <p className="text-xs text-red-700">
                        <strong>Safety Score:</strong> {zone.safetyScore}/100
                      </p>
                    )}
                    {zone.reportCount && (
                      <p className="text-xs text-red-700">
                        <strong>Recent Reports:</strong> {zone.reportCount} incident{zone.reportCount > 1 ? 's' : ''}
                      </p>
                    )}
                    {zone.lastIncident && (
                      <p className="text-xs text-red-700">
                        <strong>Last Incident:</strong> {zone.lastIncident}
                      </p>
                    )}
                  </div>
                )}

                {/* Weather zone specific information */}
                {zone.type === 'bad-weather' && (
                  <div className="mt-2 p-2 bg-blue-50 rounded-lg border border-blue-200">
                    <h4 className="font-semibold text-blue-800 text-sm">Weather Alert</h4>
                    {zone.weatherType && (
                      <p className="text-xs text-blue-700 capitalize">
                        <strong>Type:</strong> {zone.weatherType.replace('-', ' ')}
                      </p>
                    )}
                    {zone.temperature && (
                      <p className="text-xs text-blue-700">
                        <strong>Temperature:</strong> {zone.temperature.toFixed(1)}°C
                      </p>
                    )}
                    {zone.windSpeed && (
                      <p className="text-xs text-blue-700">
                        <strong>Wind Speed:</strong> {zone.windSpeed.toFixed(1)} m/s
                      </p>
                    )}
                    {zone.visibility && (
                      <p className="text-xs text-blue-700">
                        <strong>Visibility:</strong> {zone.visibility}m
                      </p>
                    )}
                  </div>
                )}

                {/* Court case zone specific information */}
                {zone.id.includes('court-case') && (
                  <div className="mt-2 p-2 bg-purple-50 rounded-lg border border-purple-200">
                    <h4 className="font-semibold text-purple-800 text-sm">Legal Cases</h4>
                    {zone.crimeType && (
                      <p className="text-xs text-purple-700 capitalize">
                        <strong>Category:</strong> {zone.crimeType}
                      </p>
                    )}
                    {zone.safetyScore && (
                      <p className="text-xs text-purple-700">
                        <strong>Safety Score:</strong> {zone.safetyScore}/100
                      </p>
                    )}
                    {zone.reportCount && (
                      <p className="text-xs text-purple-700">
                        <strong>Registered Cases:</strong> {zone.reportCount} case{zone.reportCount > 1 ? 's' : ''}
                      </p>
                    )}
                    {zone.lastIncident && (
                      <p className="text-xs text-purple-700">
                        <strong>Last Filing:</strong> {zone.lastIncident}
                      </p>
                    )}
                  </div>
                )}

                <p className="text-sm mt-2">{zone.description}</p>
                
                {/* Crime zone specific information */}
                {zone.crimeType && (
                  <div className="mt-2 text-xs">
                    <p><strong>Type:</strong> {zone.crimeType}</p>
                    <p><strong>Last Incident:</strong> {zone.lastIncident}</p>
                    <p><strong>Reports:</strong> {zone.reportCount}</p>
                  </div>
                )}
              </div>
            </Popup>
          </Circle>
        ))}

        {/* Geofenced areas */}
        {geofences.map(geofence => (
          <React.Fragment key={geofence.id}>
            {geofence.radius ? (
              <Circle
                center={geofence.center}
                radius={geofence.radius}
                pathOptions={{
                  color: getGeofenceColor(geofence),
                  fillColor: getGeofenceColor(geofence),
                  fillOpacity: getGeofenceOpacity(geofence.severity),
                  weight: 3,
                  dashArray: geofence.type === 'restricted' ? '10, 5' : undefined
                }}
              >
                <Popup>
                  <div className="text-center max-w-xs">
                    <h3 className="font-bold text-lg">{geofence.name}</h3>
                    <p className={`text-sm font-semibold capitalize ${
                      geofence.type === 'restricted' ? 'text-red-600' :
                      geofence.type === 'warning' ? 'text-amber-600' :
                      geofence.type === 'emergency' ? 'text-red-800' :
                      'text-green-600'
                    }`}>
                      {geofence.type} - {geofence.severity}
                    </p>
                    
                    <div className="mt-2 p-2 bg-gray-50 rounded-lg border">
                      <h4 className="font-semibold text-gray-800 text-sm">Geofenced Area</h4>
                      <p className="text-xs text-gray-700 mt-1">{geofence.description}</p>
                      
                      {geofence.alertMessage && (
                        <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded">
                          <p className="text-xs text-yellow-800">
                            <strong>Alert:</strong> {geofence.alertMessage}
                          </p>
                        </div>
                      )}
                      
                      <div className="mt-2 text-xs text-gray-600">
                        {geofence.entryRestriction && (
                          <p className="text-red-600">⛔ Entry Restricted</p>
                        )}
                        {geofence.exitRestriction && (
                          <p className="text-red-600">⛔ Exit Restricted</p>
                        )}
                      </div>
                    </div>
                  </div>
                </Popup>
              </Circle>
            ) : (
              <Polygon
                positions={geofence.coordinates}
                pathOptions={{
                  color: getGeofenceColor(geofence),
                  fillColor: getGeofenceColor(geofence),
                  fillOpacity: getGeofenceOpacity(geofence.severity),
                  weight: 3,
                  dashArray: geofence.type === 'restricted' ? '10, 5' : undefined
                }}
              >
                <Popup>
                  <div className="text-center max-w-xs">
                    <h3 className="font-bold text-lg">{geofence.name}</h3>
                    <p className={`text-sm font-semibold capitalize ${
                      geofence.type === 'restricted' ? 'text-red-600' :
                      geofence.type === 'warning' ? 'text-amber-600' :
                      geofence.type === 'emergency' ? 'text-red-800' :
                      'text-green-600'
                    }`}>
                      {geofence.type} - {geofence.severity}
                    </p>
                    
                    <div className="mt-2 p-2 bg-gray-50 rounded-lg border">
                      <h4 className="font-semibold text-gray-800 text-sm">Geofenced Area</h4>
                      <p className="text-xs text-gray-700 mt-1">{geofence.description}</p>
                      
                      {geofence.alertMessage && (
                        <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded">
                          <p className="text-xs text-yellow-800">
                            <strong>Alert:</strong> {geofence.alertMessage}
                          </p>
                        </div>
                      )}
                      
                      <div className="mt-2 text-xs text-gray-600">
                        {geofence.entryRestriction && (
                          <p className="text-red-600">⛔ Entry Restricted</p>
                        )}
                        {geofence.exitRestriction && (
                          <p className="text-red-600">⛔ Exit Restricted</p>
                        )}
                      </div>
                    </div>
                  </div>
                </Popup>
              </Polygon>
            )}
          </React.Fragment>
        ))}
      </MapContainer>

      {/* Real-time status indicator */}
      <div className="absolute top-4 right-4 bg-black/80 text-white px-3 py-2 rounded-lg text-sm">
        <div className="flex items-center space-x-2">
          <div className={`w-2 h-2 rounded-full ${socket?.connected ? 'bg-green-500' : 'bg-red-500'}`}></div>
          <span>{socket?.connected ? 'Live' : 'Offline'}</span>
        </div>
      </div>

      {/* Geofence alerts */}
      {geofenceAlerts.length > 0 && (
        <div className="absolute top-4 left-4 bg-red-600 text-white px-4 py-3 rounded-lg text-sm max-w-xs z-50">
          <div className="flex items-center space-x-2 mb-2">
            <div className="w-3 h-3 rounded-full bg-white animate-pulse"></div>
            <span className="font-bold">⚠️ GEOFENCE ALERT</span>
          </div>
          {geofenceAlerts.map((alert, index) => (
            <p key={index} className="text-xs mb-1">{alert}</p>
          ))}
          <button
            onClick={() => setGeofenceAlerts([])}
            className="mt-2 px-2 py-1 bg-white text-red-600 rounded text-xs hover:bg-gray-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Risk zone legend */}
      <div className="absolute bottom-4 left-4 bg-black/80 text-white p-3 rounded-lg text-xs max-w-xs">
        <h4 className="font-bold mb-2">Risk Zones</h4>
        <div className="space-y-1 mb-3">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
            <span>Low Risk</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
            <span>Medium Risk</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-orange-500"></div>
            <span>High Risk</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-red-500"></div>
            <span>Critical Risk</span>
          </div>
        </div>
        
        <h4 className="font-bold mb-2 text-blue-300">Weather Zones</h4>
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-indigo-500"></div>
            <span>Storm</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-blue-500"></div>
            <span>Heavy Rain</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-gray-400"></div>
            <span>Snow/Fog</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-purple-500"></div>
            <span>High Wind</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-amber-500"></div>
            <span>Extreme Heat</span>
          </div>
        </div>
        
        <h4 className="font-bold mb-2 text-purple-300 mt-3">Court Cases</h4>
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-purple-600"></div>
            <span>Legal Cases</span>
          </div>
        </div>
        
        <h4 className="font-bold mb-2 text-gray-300 mt-3">Geofenced Areas</h4>
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-red-600" style={{ borderRadius: '2px', border: '1px dashed white' }}></div>
            <span>Restricted</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-sm bg-amber-500"></div>
            <span>Warning</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-sm bg-green-500"></div>
            <span>Safe Zone</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-sm bg-red-800"></div>
            <span>Emergency</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RealTimeMap;