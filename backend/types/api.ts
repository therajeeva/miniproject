// types/api.ts - Comprehensive API Type Definitions
import { Types } from 'mongoose';

// ================================
// COMMON RESPONSE TYPES
// ================================

export interface BaseApiResponse {
  success: boolean;
  message?: string;
  error?: string;
  timestamp?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  pages: number;
  hasMore: boolean;
}

export interface PaginatedResponse<T> extends BaseApiResponse {
  data: {
    items: T[];
    pagination: PaginationMeta;
  };
}

// ================================
// AUTHENTICATION TYPES
// ================================

export interface LoginRequest {
  email: string;
  password: string;
  userType: 'tourist' | 'police';
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone: string;
  userType: 'tourist' | 'police';
  emergencyContact?: {
    name: string;
    phone: string;
    relationship: string;
  };
  policeDetails?: {
    badgeNumber: string;
    rank: string;
    department: string;
    jurisdiction: string;
  };
}

export interface AuthResponse extends BaseApiResponse {
  data: {
    user: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
      userType: 'tourist' | 'police';
      role: string;
      isActive: boolean;
      createdAt: string;
    };
    token: string;
    expiresIn: string;
  };
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

// ================================
// LOCATION TYPES
// ================================

export interface LocationUpdateRequest {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number;
  speed?: number;
  heading?: number;
  timestamp?: string;
}

export interface LocationResponse extends BaseApiResponse {
  data: {
    id: string;
    touristId: string;
    location: {
      latitude: number;
      longitude: number;
      accuracy: number;
      altitude: number;
      speed: number;
      heading: number;
    };
    address?: string;
    timestamp: string;
    safetyScore?: number;
    riskLevel?: 'low' | 'medium' | 'high' | 'critical';
  };
}

export interface LocationHistoryResponse extends PaginatedResponse<LocationResponse['data']> {}

// ================================
// ALERT TYPES
// ================================

export interface TriggerAlertRequest {
  type: 'panic' | 'emergency' | 'help' | 'geofence' | 'custom';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description?: string;
  location?: {
    latitude: number;
    longitude: number;
  };
  additionalData?: any;
}

export interface AlertResponse extends BaseApiResponse {
  data: {
    id: string;
    touristId: string;
    type: string;
    severity: string;
    description: string;
    location: {
      latitude: number;
      longitude: number;
      address?: string;
    };
    status: 'active' | 'acknowledged' | 'resolved' | 'false_alarm';
    assignedOfficer?: string;
    responseTime?: number;
    createdAt: string;
    updatedAt: string;
  };
}

export interface AlertsListResponse extends PaginatedResponse<AlertResponse['data']> {}

export interface AlertStatisticsResponse extends BaseApiResponse {
  data: {
    totalAlerts: number;
    activeAlerts: number;
    resolvedAlerts: number;
    avgResponseTime: number;
    alertsByType: Record<string, number>;
    alertsBySeverity: Record<string, number>;
    trendsLast30Days: Array<{
      date: string;
      count: number;
    }>;
  };
}

// ================================
// SAFETY SCORE TYPES
// ================================

export interface SafetyScoreResponse extends BaseApiResponse {
  data: {
    touristId: string;
    currentScore: number;
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    factors: {
      locationRisk: number;
      timeOfDay: number;
      weatherConditions: number;
      crowdDensity: number;
      historicalIncidents: number;
    };
    recommendations: string[];
    lastUpdated: string;
    trend: 'improving' | 'stable' | 'declining';
    history: Array<{
      score: number;
      timestamp: string;
      reason?: string;
    }>;
  };
}

export interface SafetyScoreHistoryResponse extends PaginatedResponse<{
  score: number;
  riskLevel: string;
  timestamp: string;
  factors: Record<string, number>;
}> {}

// ================================
// DASHBOARD TYPES
// ================================

export interface DashboardOverviewResponse extends BaseApiResponse {
  data: {
    statistics: {
      totalTourists: number;
      activeTourists: number;
      totalAlerts: number;
      activeAlerts: number;
      avgSafetyScore: number;
      responseRate: number;
    };
    recentAlerts: Array<{
      id: string;
      type: string;
      severity: string;
      touristName: string;
      location: string;
      timestamp: string;
      status: string;
    }>;
    safetyTrends: Array<{
      date: string;
      avgScore: number;
      alertCount: number;
    }>;
    heatmapData: Array<{
      latitude: number;
      longitude: number;
      intensity: number;
      count: number;
    }>;
  };
}

export interface DashboardAlertsResponse extends PaginatedResponse<{
  id: string;
  tourist: {
    id: string;
    name: string;
    email: string;
  };
  type: string;
  severity: string;
  description: string;
  location: {
    latitude: number;
    longitude: number;
    address: string;
  };
  status: string;
  assignedOfficer?: {
    id: string;
    name: string;
  };
  createdAt: string;
  responseTime?: number;
}> {}

export interface DashboardTouristsResponse extends PaginatedResponse<{
  id: string;
  name: string;
  email: string;
  phone: string;
  safetyScore: number;
  riskLevel: string;
  lastLocation: {
    latitude: number;
    longitude: number;
    address: string;
    timestamp: string;
  };
  status: 'active' | 'inactive' | 'at_risk';
  activeAlerts: number;
}> {}

// ================================
// ITINERARY TYPES
// ================================

export interface CreateItineraryRequest {
  title: string;
  description?: string;
  startDate: string;
  endDate: string;
  waypoints: Array<{
    name: string;
    description?: string;
    location: {
      latitude: number;
      longitude: number;
    };
    expectedArrival: string;
    expectedDeparture?: string;
    priority: 'low' | 'medium' | 'high';
  }>;
  preferences?: {
    notificationRadius: number;
    allowDeviations: boolean;
    emergencyContacts: string[];
  };
}

export interface ItineraryResponse extends BaseApiResponse {
  data: {
    id: string;
    tourist: string;
    title: string;
    description: string;
    startDate: string;
    endDate: string;
    status: 'planning' | 'active' | 'completed' | 'cancelled';
    waypoints: Array<{
      id: string;
      name: string;
      description: string;
      location: {
        latitude: number;
        longitude: number;
        address?: string;
      };
      expectedArrival: string;
      expectedDeparture: string;
      actualArrival?: string;
      actualDeparture?: string;
      status: 'pending' | 'en_route' | 'arrived' | 'departed' | 'skipped';
      priority: string;
    }>;
    currentWaypointIndex: number;
    progress: number;
    deviationAlerts: Array<{
      type: string;
      severity: string;
      description: string;
      timestamp: string;
    }>;
    estimatedEndTime?: string;
    actualEndTime?: string;
    createdAt: string;
    updatedAt: string;
  };
}

export interface ItineraryListResponse extends PaginatedResponse<ItineraryResponse['data']> {}

// ================================
// DIGITAL ID TYPES
// ================================

export interface CreateDigitalIDRequest {
  name: string;
  idType: 'aadhaar' | 'passport' | 'driver_license' | 'other';
  idNumber: string;
  issueCountry: string;
  expiryDate?: string;
  destination: string;
  purpose: 'tourism' | 'business' | 'education' | 'medical' | 'family' | 'transit' | 'other';
  duration: number;
  startDate: string;
  endDate: string;
  tripId?: string;
  consentGiven: boolean;
  canShare?: boolean;
}

export interface DigitalIDResponse extends BaseApiResponse {
  data: {
    id: string;
    hashValue: string;
    publicHash: string;
    metadata: {
      name: string;
      idType: string;
      idNumber: string;
      issueCountry: string;
      verificationStatus: 'pending' | 'verified' | 'rejected';
    };
    tripInfo: {
      destination: string;
      purpose: string;
      duration: number;
      startDate: string;
      endDate: string;
    };
    verification: {
      isVerified: boolean;
      trustScore: number;
      verificationDate?: string;
      verifiedBy?: string;
    };
    blockchain: {
      isOnChain: boolean;
      chainNetwork?: string;
      transactionId?: string;
    };
    qrCodeData?: string;
    createdAt: string;
  };
}

export interface DigitalIDListResponse extends PaginatedResponse<DigitalIDResponse['data']> {}

export interface DigitalIDValidationRequest {
  hashValue: string;
  touristData: {
    name: string;
    idType: string;
    issueCountry: string;
    [key: string]: any;
  };
}

export interface DigitalIDValidationResponse extends BaseApiResponse {
  data: {
    isValid: boolean;
    confidence: number;
    matchDetails: {
      hashMatch: boolean;
      metadataMatch: boolean;
      timestampValid: boolean;
    };
    tourist?: {
      id: string;
      name: string;
      email: string;
    };
    verification?: {
      trustScore: number;
      verificationStatus: string;
    };
  };
}

export interface DigitalIDStatisticsResponse extends BaseApiResponse {
  data: {
    totalIds: number;
    verifiedIds: number;
    onChainIds: number;
    verificationRate: number;
    blockchainAdoptionRate: number;
    avgTrustScore: number;
    countByType: Record<string, number>;
    countByCountry: Record<string, number>;
    trendsLast30Days: Array<{
      date: string;
      created: number;
      verified: number;
    }>;
  };
}

// ================================
// REAL-TIME EVENT TYPES
// ================================

export interface SocketEventData {
  eventType: string;
  timestamp: string;
  broadcastedAt: string;
}

export interface PanicAlertEvent extends SocketEventData {
  alertId: string;
  touristId: string;
  touristName: string;
  location: {
    latitude: number;
    longitude: number;
    address: string;
  };
  severity: 'critical';
  priority: 'CRITICAL';
  requiresImmediate: boolean;
  emergencyContacts: Array<{
    name: string;
    phone: string;
    relationship: string;
  }>;
  metadata: {
    batteryLevel?: number;
    networkSignal?: number;
    lastKnownSafeLocation?: {
      latitude: number;
      longitude: number;
      timestamp: string;
    };
  };
}

export interface GeofenceAlertEvent extends SocketEventData {
  alertId: string;
  touristId: string;
  touristName: string;
  type: 'geofence_entry' | 'geofence_exit';
  zoneName: string;
  zoneType: 'safe' | 'restricted' | 'dangerous' | 'tourist_zone';
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  location: {
    latitude: number;
    longitude: number;
  };
  severity: string;
  autoNotifyPolice: boolean;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
}

export interface AnomalyAlertEvent extends SocketEventData {
  alertId: string;
  touristId: string;
  touristName: string;
  anomalyType: 'movement_pattern' | 'location_anomaly' | 'behavior_anomaly' | 'route_deviation' | 'schedule_deviation';
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  location: {
    latitude: number;
    longitude: number;
  };
  confidence: number;
  mlModelVersion: string;
  suggestedActions: string[];
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  aiInsights: {
    confidence: string;
    modelVersion: string;
    recommendedActions: string[];
    requiresHumanReview: boolean;
  };
  relatedData: {
    safetyScore: number;
    deviationDistance?: number;
    timeDeviation?: number;
    riskFactors: string[];
  };
}

export interface LiveMapUpdateEvent extends SocketEventData {
  updateType: 'tourist_location' | 'police_location' | 'incident_marker' | 'geofence_update' | 'heatmap_update';
  data: {
    tourists?: Array<{
      touristId: string;
      touristName: string;
      location: {
        latitude: number;
        longitude: number;
        timestamp: string;
        accuracy: number;
        speed: number;
        heading: number;
      };
      safetyScore: {
        score: number;
        riskLevel: string;
        anomalyFlag: boolean;
      };
      contact: {
        phone: string;
        email: string;
      };
    }>;
    heatmapData?: Array<{
      latitude: number;
      longitude: number;
      intensity: number;
      count: number;
      uniqueTourists: number;
      lastActivity: string;
    }>;
    totalCount?: number;
    lastUpdate?: string;
  };
}

// ================================
// ERROR TYPES
// ================================

export interface ApiError {
  success: false;
  error: string;
  message: string;
  code?: string;
  details?: any;
  timestamp: string;
}

export interface ValidationError extends ApiError {
  errors: Array<{
    field: string;
    message: string;
    value?: any;
  }>;
}

// ================================
// REQUEST CONTEXT TYPES
// ================================

export interface AuthenticatedUser {
  userId: string;
  userType: 'tourist' | 'police';
  email: string;
  role?: string;
  userData?: any;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

// ================================
// UTILITY TYPES
// ================================

export type ApiEndpoint = 
  | '/api/auth/login'
  | '/api/auth/register'
  | '/api/auth/refresh'
  | '/api/location/update'
  | '/api/location/history'
  | '/api/alerts/trigger'
  | '/api/alerts'
  | '/api/alerts/statistics'
  | '/api/safety-score'
  | '/api/safety-score/history'
  | '/api/dashboard/overview'
  | '/api/dashboard/alerts'
  | '/api/dashboard/tourists'
  | '/api/tourist/itinerary'
  | '/api/digital-id-hash'
  | '/api/digital-id-hash/validate'
  | '/api/digital-id-hash/all'
  | '/api/digital-id-hash/statistics';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

export interface EndpointDefinition {
  method: HttpMethod;
  path: ApiEndpoint;
  requestType?: any;
  responseType: any;
  requiresAuth: boolean;
  roles?: ('tourist' | 'police' | 'admin')[];
  description: string;
}

// ================================
// SAMPLE DATA TYPES
// ================================

export interface SampleUserData {
  name: string;
  aadhaarOrPassport: string;
  email: string;
  password: string;
  phone?: string;
  role: 'tourist' | 'police';
  emergencyContact?: {
    name: string;
    phoneNumber: string;
    relationship: string;
  };
  policeDetails?: {
    badgeNumber: string;
    rank: string;
    department: string;
    jurisdiction: string;
  };
}

export interface SampleLocationData {
  touristId: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: Date;
  address?: string;
}

export interface SampleAlertData {
  touristId: string;
  type: string;
  severity: string;
  description: string;
  location: {
    latitude: number;
    longitude: number;
  };
}

export interface SampleItineraryData {
  tourist: string;
  title: string;
  description: string;
  startDate: Date;
  endDate: Date;
  waypoints: Array<{
    name: string;
    description: string;
    location: {
      latitude: number;
      longitude: number;
    };
    expectedArrival: Date;
    expectedDeparture: Date;
    priority: 'low' | 'medium' | 'high';
  }>;
}

export interface SampleDigitalIDData {
  tourist: string;
  name: string;
  idType: 'aadhaar' | 'passport' | 'driver_license' | 'other';
  idNumber: string;
  issueCountry: string;
  destination: string;
  purpose: string;
  duration: number;
  startDate: Date;
  endDate: Date;
}