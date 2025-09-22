import mongoose, { Schema, Document, Types, Model } from 'mongoose';

// Interface for planned waypoints
export interface IWaypoint {
  name: string;
  description?: string;
  latitude: number;
  longitude: number;
  plannedArrivalTime: Date;
  plannedDepartureTime?: Date;
  estimatedDuration: number; // minutes
  priority: 'must-visit' | 'recommended' | 'optional';
  category: 'attraction' | 'restaurant' | 'hotel' | 'transport' | 'shopping' | 'other';
  radius: number; // meters - acceptable deviation radius
  visitStatus: 'pending' | 'current' | 'visited' | 'skipped' | 'delayed';
  actualArrivalTime?: Date;
  actualDepartureTime?: Date;
  timeSpent?: number; // actual minutes spent
  deviationDistance?: number; // meters from planned location
  notes?: string;
}

// Interface for route segments between waypoints
export interface IRouteSegment {
  from: number; // waypoint index
  to: number; // waypoint index
  expectedTravelTime: number; // minutes
  transportMode: 'walking' | 'driving' | 'public_transport' | 'taxi' | 'other';
  distance: number; // meters
  routePoints?: {
    latitude: number;
    longitude: number;
  }[];
  actualTravelTime?: number;
  deviationFlag?: boolean;
}

// Interface for deviation alerts
export interface IDeviationAlert {
  timestamp: Date;
  alertType: 'route_deviation' | 'schedule_delay' | 'unplanned_stop' | 'extended_stay' | 'skipped_waypoint';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  location: {
    latitude: number;
    longitude: number;
  };
  relatedWaypoint?: number; // waypoint index
  deviationDistance?: number; // meters
  timeDeviation?: number; // minutes (positive = late, negative = early)
  acknowledged: boolean;
  acknowledgedAt?: Date;
  resolved: boolean;
  resolvedAt?: Date;
}

// Main trip itinerary interface
export interface ITripItinerary extends Document {
  touristId: Types.ObjectId;
  tripName: string;
  description?: string;
  startDate: Date;
  endDate: Date;
  status: 'planned' | 'active' | 'completed' | 'cancelled' | 'paused';
  
  // Itinerary details
  waypoints: IWaypoint[];
  routeSegments: IRouteSegment[];
  totalDistance: number; // meters
  estimatedDuration: number; // minutes
  
  // Progress tracking
  currentWaypointIndex: number;
  completedWaypoints: number;
  totalWaypoints: number;
  progressPercentage: number;
  
  // Deviation tracking
  allowedDeviationRadius: number; // default radius in meters
  allowedTimeDeviation: number; // default time deviation in minutes
  deviationAlerts: IDeviationAlert[];
  totalDeviations: number;
  maxDeviationDistance: number;
  
  // Smart tracking settings
  autoAdvanceWaypoints: boolean;
  alertOnDeviation: boolean;
  alertOnDelay: boolean;
  trackingMode: 'strict' | 'flexible' | 'relaxed';
  
  // Emergency and safety
  emergencyContacts: {
    name: string;
    phone: string;
    relationship: string;
  }[];
  safetyCheckpoints: number[]; // waypoint indices that require check-ins
  lastCheckIn?: Date;
  
  // Analytics
  actualStartTime?: Date;
  actualEndTime?: Date;
  actualDuration?: number;
  totalDistanceTraveled?: number;
  deviationStats: {
    avgDeviationDistance: number;
    avgTimeDeviation: number;
    totalUnplannedStops: number;
    routeEfficiency: number; // percentage
  };
  
  // Metadata
  createdAt: Date;
  updatedAt: Date;
  createdBy?: Types.ObjectId; // travel agent or tourist
  isShared: boolean;
  sharedWith: Types.ObjectId[]; // emergency contacts, family, etc.
  
  // Instance methods
  getCurrentWaypoint(): IWaypoint | null;
  getNextWaypoint(): IWaypoint | null;
}

export interface ITripItineraryModel extends Model<ITripItinerary> {
  findCurrentItinerary(touristId: string): Promise<ITripItinerary | null>;
}

// Waypoint schema
const WaypointSchema = new Schema<IWaypoint>({
  name: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  latitude: { type: Number, required: true, min: -90, max: 90 },
  longitude: { type: Number, required: true, min: -180, max: 180 },
  plannedArrivalTime: { type: Date, required: true },
  plannedDepartureTime: { type: Date },
  estimatedDuration: { type: Number, required: true, min: 0 },
  priority: { 
    type: String, 
    enum: ['must-visit', 'recommended', 'optional'], 
    default: 'recommended' 
  },
  category: { 
    type: String, 
    enum: ['attraction', 'restaurant', 'hotel', 'transport', 'shopping', 'other'], 
    default: 'attraction' 
  },
  radius: { type: Number, default: 100, min: 10, max: 5000 },
  visitStatus: { 
    type: String, 
    enum: ['pending', 'current', 'visited', 'skipped', 'delayed'], 
    default: 'pending' 
  },
  actualArrivalTime: { type: Date },
  actualDepartureTime: { type: Date },
  timeSpent: { type: Number, min: 0 },
  deviationDistance: { type: Number, min: 0 },
  notes: { type: String, trim: true }
});

// Route segment schema
const RouteSegmentSchema = new Schema<IRouteSegment>({
  from: { type: Number, required: true, min: 0 },
  to: { type: Number, required: true, min: 0 },
  expectedTravelTime: { type: Number, required: true, min: 0 },
  transportMode: { 
    type: String, 
    enum: ['walking', 'driving', 'public_transport', 'taxi', 'other'], 
    default: 'walking' 
  },
  distance: { type: Number, required: true, min: 0 },
  routePoints: [{
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true }
  }],
  actualTravelTime: { type: Number, min: 0 },
  deviationFlag: { type: Boolean, default: false }
});

// Deviation alert schema
const DeviationAlertSchema = new Schema<IDeviationAlert>({
  timestamp: { type: Date, required: true, default: Date.now },
  alertType: { 
    type: String, 
    enum: ['route_deviation', 'schedule_delay', 'unplanned_stop', 'extended_stay', 'skipped_waypoint'], 
    required: true 
  },
  severity: { 
    type: String, 
    enum: ['low', 'medium', 'high', 'critical'], 
    default: 'medium' 
  },
  description: { type: String, required: true, trim: true },
  location: {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true }
  },
  relatedWaypoint: { type: Number, min: 0 },
  deviationDistance: { type: Number, min: 0 },
  timeDeviation: { type: Number }, // can be negative
  acknowledged: { type: Boolean, default: false },
  acknowledgedAt: { type: Date },
  resolved: { type: Boolean, default: false },
  resolvedAt: { type: Date }
});

// Main trip itinerary schema
const TripItinerarySchema = new Schema<ITripItinerary>({
  touristId: { 
    type: Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true
  },
  tripName: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  status: { 
    type: String, 
    enum: ['planned', 'active', 'completed', 'cancelled', 'paused'], 
    default: 'planned',
    index: true
  },
  
  // Itinerary details
  waypoints: [WaypointSchema],
  routeSegments: [RouteSegmentSchema],
  totalDistance: { type: Number, default: 0, min: 0 },
  estimatedDuration: { type: Number, default: 0, min: 0 },
  
  // Progress tracking
  currentWaypointIndex: { type: Number, default: 0, min: 0 },
  completedWaypoints: { type: Number, default: 0, min: 0 },
  totalWaypoints: { type: Number, default: 0, min: 0 },
  progressPercentage: { type: Number, default: 0, min: 0, max: 100 },
  
  // Deviation tracking
  allowedDeviationRadius: { type: Number, default: 200, min: 50, max: 2000 },
  allowedTimeDeviation: { type: Number, default: 30, min: 5, max: 180 },
  deviationAlerts: [DeviationAlertSchema],
  totalDeviations: { type: Number, default: 0, min: 0 },
  maxDeviationDistance: { type: Number, default: 0, min: 0 },
  
  // Smart tracking settings
  autoAdvanceWaypoints: { type: Boolean, default: true },
  alertOnDeviation: { type: Boolean, default: true },
  alertOnDelay: { type: Boolean, default: true },
  trackingMode: { 
    type: String, 
    enum: ['strict', 'flexible', 'relaxed'], 
    default: 'flexible' 
  },
  
  // Emergency and safety
  emergencyContacts: [{
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    relationship: { type: String, required: true, trim: true }
  }],
  safetyCheckpoints: [{ type: Number, min: 0 }],
  lastCheckIn: { type: Date },
  
  // Analytics
  actualStartTime: { type: Date },
  actualEndTime: { type: Date },
  actualDuration: { type: Number, min: 0 },
  totalDistanceTraveled: { type: Number, min: 0 },
  deviationStats: {
    avgDeviationDistance: { type: Number, default: 0, min: 0 },
    avgTimeDeviation: { type: Number, default: 0 },
    totalUnplannedStops: { type: Number, default: 0, min: 0 },
    routeEfficiency: { type: Number, default: 100, min: 0, max: 100 }
  },
  
  // Metadata
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  isShared: { type: Boolean, default: false },
  sharedWith: [{ type: Schema.Types.ObjectId, ref: 'User' }]
}, {
  timestamps: true
});

// Indexes for performance
TripItinerarySchema.index({ touristId: 1, status: 1 });
TripItinerarySchema.index({ startDate: 1, endDate: 1 });
TripItinerarySchema.index({ 'waypoints.plannedArrivalTime': 1 });
TripItinerarySchema.index({ createdAt: -1 });

// Pre-save middleware to calculate totals
TripItinerarySchema.pre('save', function(next) {
  // Update total waypoints
  this.totalWaypoints = this.waypoints.length;
  
  // Update completed waypoints
  this.completedWaypoints = this.waypoints.filter(w => w.visitStatus === 'visited').length;
  
  // Update progress percentage
  if (this.totalWaypoints > 0) {
    this.progressPercentage = Math.round((this.completedWaypoints / this.totalWaypoints) * 100);
  }
  
  // Update total deviations
  this.totalDeviations = this.deviationAlerts.length;
  
  // Update max deviation distance
  if (this.deviationAlerts.length > 0) {
    this.maxDeviationDistance = Math.max(...this.deviationAlerts
      .filter(alert => alert.deviationDistance)
      .map(alert => alert.deviationDistance || 0));
  }
  
  // Calculate deviation stats
  if (this.deviationAlerts.length > 0) {
    const distanceDeviations = this.deviationAlerts
      .filter(alert => alert.deviationDistance)
      .map(alert => alert.deviationDistance || 0);
    
    const timeDeviations = this.deviationAlerts
      .filter(alert => alert.timeDeviation)
      .map(alert => alert.timeDeviation || 0);
    
    if (distanceDeviations.length > 0) {
      this.deviationStats.avgDeviationDistance = 
        distanceDeviations.reduce((sum, dist) => sum + dist, 0) / distanceDeviations.length;
    }
    
    if (timeDeviations.length > 0) {
      this.deviationStats.avgTimeDeviation = 
        timeDeviations.reduce((sum, time) => sum + time, 0) / timeDeviations.length;
    }
    
    this.deviationStats.totalUnplannedStops = this.deviationAlerts
      .filter(alert => alert.alertType === 'unplanned_stop').length;
  }
  
  next();
});

// Instance methods
TripItinerarySchema.methods.getCurrentWaypoint = function() {
  return this.waypoints[this.currentWaypointIndex] || null;
};

TripItinerarySchema.methods.getNextWaypoint = function() {
  return this.waypoints[this.currentWaypointIndex + 1] || null;
};

TripItinerarySchema.methods.advanceToNextWaypoint = function() {
  if (this.currentWaypointIndex < this.waypoints.length - 1) {
    this.currentWaypointIndex++;
    return true;
  }
  return false;
};

TripItinerarySchema.methods.addDeviationAlert = function(alert: Partial<IDeviationAlert>) {
  this.deviationAlerts.push({
    timestamp: new Date(),
    acknowledged: false,
    resolved: false,
    ...alert
  } as IDeviationAlert);
};

TripItinerarySchema.methods.markWaypointVisited = function(waypointIndex: number, arrivalTime?: Date, departureTime?: Date) {
  if (waypointIndex >= 0 && waypointIndex < this.waypoints.length) {
    const waypoint = this.waypoints[waypointIndex]; 
    waypoint.visitStatus = 'visited';
    waypoint.actualArrivalTime = arrivalTime || new Date();
    waypoint.actualDepartureTime = departureTime;
    
    if (waypoint.actualArrivalTime && waypoint.actualDepartureTime) {
      waypoint.timeSpent = Math.round(
        (waypoint.actualDepartureTime.getTime() - waypoint.actualArrivalTime.getTime()) / (1000 * 60)
      );
    }
    
    return true;
  }
  return false;
};

// Instance methods
TripItinerarySchema.methods.getCurrentWaypoint = function(): IWaypoint | null {
  if (this.currentWaypointIndex >= 0 && this.currentWaypointIndex < this.waypoints.length) {
    return this.waypoints[this.currentWaypointIndex];
  }
  return null;
};

TripItinerarySchema.methods.getNextWaypoint = function(): IWaypoint | null {
  const nextIndex = this.currentWaypointIndex + 1;
  if (nextIndex < this.waypoints.length) {
    return this.waypoints[nextIndex];
  }
  return null;
};

// Static methods
TripItinerarySchema.statics.findActiveItineraries = function() {
  return this.find({ status: 'active' }).populate('touristId', 'name email phone');
};

TripItinerarySchema.statics.findByTourist = function(touristId: Types.ObjectId) {
  return this.find({ touristId }).sort({ createdAt: -1 });
};

TripItinerarySchema.statics.findCurrentItinerary = function(touristId: Types.ObjectId) {
  return this.findOne({ 
    touristId, 
    status: 'active',
    startDate: { $lte: new Date() },
    endDate: { $gte: new Date() }
  });
};

export default mongoose.model<ITripItinerary, ITripItineraryModel>('TripItinerary', TripItinerarySchema);