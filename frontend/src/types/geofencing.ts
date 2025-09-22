// Geofencing interfaces and types

export interface GeofenceArea {
  id: string;
  name: string;
  description: string;
  type: 'restricted' | 'warning' | 'safe' | 'emergency';
  severity: 'low' | 'medium' | 'high' | 'critical';
  coordinates: [number, number][]; // Array of lat/lng points defining the polygon
  center: [number, number]; // Center point for display
  radius?: number; // For circular geofences
  createdBy: string; // Admin ID who created it
  createdAt: string; // ISO date string
  isActive: boolean;
  alertMessage: string;
  entryRestriction: boolean; // Whether entry is restricted
  exitRestriction: boolean; // Whether exit is restricted
  timeRestrictions?: {
    startTime: string; // HH:MM format
    endTime: string; // HH:MM format
    days: number[]; // 0-6 (Sunday to Saturday)
  };
  emergencyContacts?: {
    police: string;
    medical: string;
    fire: string;
  };
}

export interface GeofenceEvent {
  id: string;
  userId: string;
  userType: 'tourist' | 'police';
  geofenceId: string;
  eventType: 'entry' | 'exit' | 'breach';
  timestamp: string;
  location: [number, number];
  notificationSent: boolean;
}

export interface GeofenceConfig {
  enableNotifications: boolean;
  alertRadius: number; // Distance before geofence to show warning
  autoAlertAuthorities: boolean;
  logAllEvents: boolean;
}

export interface GeofenceDrawing {
  isDrawing: boolean;
  currentPath: [number, number][];
  drawingMode: 'polygon' | 'circle';
  tempGeofence?: Partial<GeofenceArea>;
}

export interface GeofenceContextType {
  geofences: GeofenceArea[];
  activeDrawing: GeofenceDrawing;
  config: GeofenceConfig;
  addGeofence: (geofence: Omit<GeofenceArea, 'id' | 'createdAt'>) => void;
  updateGeofence: (id: string, updates: Partial<GeofenceArea>) => void;
  deleteGeofence: (id: string) => void;
  startDrawing: (mode: 'polygon' | 'circle') => void;
  stopDrawing: () => void;
  checkGeofenceEntry: (userId: string, location: [number, number]) => GeofenceEvent[];
}