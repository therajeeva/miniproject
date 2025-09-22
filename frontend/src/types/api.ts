// types/api.ts - API Types for Frontend
export interface User {
  _id: string;
  name: string;
  email: string;
  role?: 'tourist' | 'police';
  isActive: boolean;
  emergencyContacts?: EmergencyContact[];
  createdAt: string;
}

export interface EmergencyContact {
  name: string;
  phoneNumber: string;
  relationship: string;
  email?: string;
}

export interface LocationLog {
  _id: string;
  touristId: string;
  timestamp: string;
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number;
  speed?: number;
  heading?: number;
  address?: string;
}

export interface Alert {
  _id: string;
  touristId: string;
  type: 'panic' | 'geo-fence' | 'anomaly';
  timestamp: string;
  location: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  status: 'active' | 'acknowledged' | 'resolved' | 'false-alarm';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description?: string;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  resolvedBy?: string;
  resolvedAt?: string;
  notes?: string;
}

export interface SafetyScore {
  _id: string;
  touristId: string;
  timestamp: string;
  numericScore: number;
  riskLevel: 'green' | 'yellow' | 'red';
  riskCategory: string;
  anomalyFlag: boolean;
  factors: {
    locationRisk: number;
    timeOfDay: number;
    crowdDensity: number;
    weatherConditions: number;
    historicalIncidents: number;
    behaviorPattern: number;
    itineraryDeviation: number;
    panicAlertHistory: number;
    inactivityRisk: number;
    aiAnomalyScore: number;
  };
}

export interface TripItinerary {
  _id: string;
  touristId: string;
  tripName: string;
  startDate: string;
  endDate: string;
  status: 'planning' | 'active' | 'completed' | 'cancelled';
  destinations: Destination[];
}

export interface Destination {
  name: string;
  latitude: number;
  longitude: number;
  arrivalTime: string;
  departureTime?: string;
}

export interface DigitalID {
  _id: string;
  userId: string;
  hash: string;
  metadata: {
    name: string;
    documentType: 'passport' | 'aadhaar';
    issueDate: string;
    expiryDate: string;
  };
  verificationStatus: 'pending' | 'verified' | 'rejected';
  createdAt: string;
}

// Real-time event types
export interface RealTimeEvent {
  type: 'alert' | 'location_update' | 'safety_score_update' | 'user_status_change';
  data: any;
  timestamp: string;
}

export interface AlertEvent extends RealTimeEvent {
  type: 'alert';
  data: Alert;
}

export interface LocationUpdateEvent extends RealTimeEvent {
  type: 'location_update';
  data: LocationLog;
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface DashboardStats {
  totalTourists: number;
  activeTourists: number;
  totalAlerts: number;
  activeAlerts: number;
  averageSafetyScore: number;
  criticalAlerts: number;
}

export interface HeatmapData {
  latitude: number;
  longitude: number;
  intensity: number;
  alertCount: number;
  safetyScore: number;
}