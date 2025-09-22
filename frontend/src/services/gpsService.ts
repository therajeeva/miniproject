// GPS and Location Services
export interface Coordinates {
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude?: number;
  altitudeAccuracy?: number;
  heading?: number;
  speed?: number;
}

export interface LocationData {
  coordinates: Coordinates;
  timestamp: number;
  address: string;
  isAccurate: boolean;
}

export interface GeofenceZone {
  id: string;
  name: string;
  center: Coordinates;
  radius: number; // in meters
  type: 'danger' | 'safe' | 'restricted' | 'tourist-area';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  alertMessage: string;
}

export interface MovementPattern {
  averageSpeed: number;
  direction: number;
  stationaryTime: number; // in minutes
  isErratic: boolean;
  lastMovementTime: number;
}

export interface DangerAssessment {
  overallScore: number; // 0-100
  factors: {
    geofence: number;
    movement: number;
    timeOfDay: number;
    crowdDensity: number;
    weatherConditions: number;
  };
  alerts: string[];
  recommendations: string[];
}

class GPSService {
  private watchId: number | null = null;
  private lastKnownLocation: LocationData | null = null;
  private locationHistory: LocationData[] = [];
  private callbacks: ((location: LocationData) => void)[] = [];
  private errorCallbacks: ((error: GeolocationPositionError) => void)[] = [];
  private isTracking = false;

  // High-accuracy GPS options
  private readonly GPS_OPTIONS: PositionOptions = {
    enableHighAccuracy: true,
    timeout: 10000,
    maximumAge: 5000
  };

  // Start continuous GPS tracking
  startTracking(): Promise<LocationData> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser'));
        return;
      }

      // Request permission and get initial position
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const locationData = await this.processPosition(position);
          this.lastKnownLocation = locationData;
          this.locationHistory.push(locationData);
          resolve(locationData);

          // Start continuous tracking
          this.watchId = navigator.geolocation.watchPosition(
            this.handlePositionUpdate.bind(this),
            this.handlePositionError.bind(this),
            this.GPS_OPTIONS
          );
          this.isTracking = true;
        },
        (error) => {
          this.handlePositionError(error);
          reject(error);
        },
        this.GPS_OPTIONS
      );
    });
  }

  // Stop GPS tracking
  stopTracking(): void {
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
      this.isTracking = false;
    }
  }

  // Process GPS position and get address
  private async processPosition(position: GeolocationPosition): Promise<LocationData> {
    const coordinates: Coordinates = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy,
      altitude: position.coords.altitude || undefined,
      altitudeAccuracy: position.coords.altitudeAccuracy || undefined,
      heading: position.coords.heading || undefined,
      speed: position.coords.speed || undefined
    };

    // Get address from coordinates (reverse geocoding)
    const address = await this.reverseGeocode(coordinates);

    const locationData: LocationData = {
      coordinates,
      timestamp: position.timestamp,
      address,
      isAccurate: position.coords.accuracy <= 50 // Consider accurate if within 50 meters
    };

    return locationData;
  }

  // Handle position updates
  private async handlePositionUpdate(position: GeolocationPosition): Promise<void> {
    const locationData = await this.processPosition(position);
    this.lastKnownLocation = locationData;
    
    // Add to history (keep last 100 positions)
    this.locationHistory.push(locationData);
    if (this.locationHistory.length > 100) {
      this.locationHistory = this.locationHistory.slice(-100);
    }

    // Notify all callbacks
    this.callbacks.forEach(callback => callback(locationData));
  }

  // Handle GPS errors
  private handlePositionError(error: GeolocationPositionError): void {
    console.error('GPS Error:', error);
    this.errorCallbacks.forEach(callback => callback(error));
  }

  // Reverse geocoding to get address from coordinates
  private async reverseGeocode(coordinates: Coordinates): Promise<string> {
    try {
      // Using OpenStreetMap Nominatim API (free alternative to Google Maps)
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${coordinates.latitude}&lon=${coordinates.longitude}&format=json&addressdetails=1`
      );
      
      if (response.ok) {
        const data = await response.json();
        return data.display_name || `${coordinates.latitude.toFixed(4)}, ${coordinates.longitude.toFixed(4)}`;
      }
    } catch (error) {
      console.error('Reverse geocoding failed:', error);
    }
    
    // Fallback to coordinates
    return `${coordinates.latitude.toFixed(4)}, ${coordinates.longitude.toFixed(4)}`;
  }

  // Subscribe to location updates
  onLocationUpdate(callback: (location: LocationData) => void): void {
    this.callbacks.push(callback);
  }

  // Subscribe to GPS errors
  onError(callback: (error: GeolocationPositionError) => void): void {
    this.errorCallbacks.push(callback);
  }

  // Get current location
  getCurrentLocation(): LocationData | null {
    return this.lastKnownLocation;
  }

  // Get location history
  getLocationHistory(): LocationData[] {
    return [...this.locationHistory];
  }

  // Calculate distance between two coordinates (Haversine formula)
  calculateDistance(coord1: Coordinates, coord2: Coordinates): number {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = coord1.latitude * Math.PI / 180;
    const φ2 = coord2.latitude * Math.PI / 180;
    const Δφ = (coord2.latitude - coord1.latitude) * Math.PI / 180;
    const Δλ = (coord2.longitude - coord1.longitude) * Math.PI / 180;

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Distance in meters
  }

  // Calculate speed between two location points
  calculateSpeed(location1: LocationData, location2: LocationData): number {
    const distance = this.calculateDistance(location1.coordinates, location2.coordinates);
    const timeDiff = (location2.timestamp - location1.timestamp) / 1000; // in seconds
    return timeDiff > 0 ? distance / timeDiff : 0; // meters per second
  }

  // Analyze movement patterns
  analyzeMovementPattern(): MovementPattern {
    if (this.locationHistory.length < 2) {
      return {
        averageSpeed: 0,
        direction: 0,
        stationaryTime: 0,
        isErratic: false,
        lastMovementTime: Date.now()
      };
    }

    const recentHistory = this.locationHistory.slice(-10); // Last 10 positions
    let totalSpeed = 0;
    let speedCount = 0;
    let stationaryCount = 0;
    const speeds: number[] = [];

    // Calculate speeds and directions
    for (let i = 1; i < recentHistory.length; i++) {
      const speed = this.calculateSpeed(recentHistory[i - 1], recentHistory[i]);
      speeds.push(speed);
      totalSpeed += speed;
      speedCount++;

      if (speed < 0.5) { // Less than 0.5 m/s considered stationary
        stationaryCount++;
      }
    }

    const averageSpeed = speedCount > 0 ? totalSpeed / speedCount : 0;
    
    // Calculate direction (bearing from first to last point)
    const firstPoint = recentHistory[0].coordinates;
    const lastPoint = recentHistory[recentHistory.length - 1].coordinates;
    const direction = this.calculateBearing(firstPoint, lastPoint);

    // Detect erratic movement (high speed variance)
    const speedVariance = speeds.length > 1 ? this.calculateVariance(speeds) : 0;
    const isErratic = speedVariance > 2 || speeds.some(s => s > 15); // High variance or very high speed

    // Calculate stationary time
    const stationaryTime = (stationaryCount / speedCount) * 10; // Approximate minutes

    return {
      averageSpeed,
      direction,
      stationaryTime,
      isErratic,
      lastMovementTime: this.lastKnownLocation?.timestamp || Date.now()
    };
  }

  // Calculate bearing between two coordinates
  private calculateBearing(coord1: Coordinates, coord2: Coordinates): number {
    const φ1 = coord1.latitude * Math.PI / 180;
    const φ2 = coord2.latitude * Math.PI / 180;
    const Δλ = (coord2.longitude - coord1.longitude) * Math.PI / 180;

    const y = Math.sin(Δλ) * Math.cos(φ2);
    const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);

    const θ = Math.atan2(y, x);
    return (θ * 180 / Math.PI + 360) % 360; // Convert to degrees
  }

  // Calculate variance of an array
  private calculateVariance(numbers: number[]): number {
    const mean = numbers.reduce((sum, val) => sum + val, 0) / numbers.length;
    const squaredDiffs = numbers.map(val => Math.pow(val - mean, 2));
    return squaredDiffs.reduce((sum, val) => sum + val, 0) / numbers.length;
  }

  // Check tracking status
  isCurrentlyTracking(): boolean {
    return this.isTracking;
  }

  // Get GPS accuracy status
  getAccuracyStatus(): 'excellent' | 'good' | 'fair' | 'poor' | 'unknown' {
    if (!this.lastKnownLocation) return 'unknown';
    
    const accuracy = this.lastKnownLocation.coordinates.accuracy;
    if (accuracy <= 5) return 'excellent';
    if (accuracy <= 15) return 'good';
    if (accuracy <= 50) return 'fair';
    return 'poor';
  }
}

// Export singleton instance
export const gpsService = new GPSService();

// Predefined danger zones for major Indian tourist cities (reduced radius to avoid false positives)
export const PREDEFINED_DANGER_ZONES: GeofenceZone[] = [
  {
    id: 'delhi-paharganj',
    name: 'Paharganj Market Area',
    center: { latitude: 28.6433, longitude: 77.2194, accuracy: 10 },
    radius: 200, // Reduced from 500 to 200 meters
    type: 'danger',
    severity: 'medium', // Reduced from high to medium
    description: 'High pickpocketing and scam reports',
    alertMessage: 'You are entering Paharganj area. Stay alert for pickpockets and avoid displaying valuables.'
  },
  {
    id: 'mumbai-crawford-market',
    name: 'Crawford Market Area',
    center: { latitude: 18.9467, longitude: 72.8342, accuracy: 10 },
    radius: 300, // Reduced from 600 to 300 meters
    type: 'danger',
    severity: 'low', // Reduced from medium to low
    description: 'Busy market with pickpocket incidents',
    alertMessage: 'Entering Crawford Market. Be aware of pickpockets in crowded areas.'
  },
  {
    id: 'goa-anjuna-beach-night',
    name: 'Anjuna Beach (Night)',
    center: { latitude: 15.5732, longitude: 73.7364, accuracy: 10 },
    radius: 500, // Reduced from 1000 to 500 meters
    type: 'danger',
    severity: 'medium', // Reduced from high to medium
    description: 'Drug-related incidents and unsafe for solo travelers at night',
    alertMessage: 'Anjuna Beach area at night. Avoid isolated areas and stay with trusted companions.'
  },
  // Added safe zones for educational institutions
  {
    id: 'educational-safe-zone',
    name: 'Educational Institution',
    center: { latitude: 0, longitude: 0, accuracy: 10 }, // Default coordinates (will be dynamically set)
    radius: 1000,
    type: 'safe',
    severity: 'low',
    description: 'Educational institutions are generally safe areas',
    alertMessage: 'You are in an educational institution area - generally a safe zone.'
  },
  {
    id: 'delhi-connaught-place-safe',
    name: 'Connaught Place',
    center: { latitude: 28.6315, longitude: 77.2167, accuracy: 10 },
    radius: 400,
    type: 'safe',
    severity: 'low',
    description: 'Well-patrolled tourist area with good security',
    alertMessage: 'You are in Connaught Place - a safe, well-monitored tourist area.'
  },
  {
    id: 'mumbai-gateway-of-india-safe',
    name: 'Gateway of India',
    center: { latitude: 18.9220, longitude: 72.8347, accuracy: 10 },
    radius: 300,
    type: 'safe',
    severity: 'low',
    description: 'Major tourist attraction with good security',
    alertMessage: 'Welcome to Gateway of India - a safe and monitored tourist destination.'
  }
];

export default gpsService;