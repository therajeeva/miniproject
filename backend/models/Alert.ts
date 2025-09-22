import mongoose, { Schema, Document } from 'mongoose';

export interface IAlert extends Document {
  touristId: mongoose.Types.ObjectId;
  type: 'panic' | 'geo-fence' | 'anomaly';
  timestamp: Date;
  location: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  status: 'active' | 'acknowledged' | 'resolved' | 'false-alarm';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description?: string;
  metadata?: {
    geoFenceZoneId?: mongoose.Types.ObjectId;
    anomalyType?: string;
    triggerReason?: string;
    deviceInfo?: string;
  };
  acknowledgedBy?: mongoose.Types.ObjectId;
  acknowledgedAt?: Date;
  resolvedBy?: mongoose.Types.ObjectId;
  resolvedAt?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const AlertSchema: Schema = new Schema({
  touristId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Tourist ID is required'],
    index: true
  },
  type: {
    type: String,
    enum: {
      values: ['panic', 'geo-fence', 'anomaly'],
      message: 'Type must be panic, geo-fence, or anomaly'
    },
    required: [true, 'Alert type is required'],
    index: true
  },
  timestamp: {
    type: Date,
    required: [true, 'Timestamp is required'],
    index: true
  },
  location: {
    latitude: {
      type: Number,
      required: [true, 'Latitude is required'],
      min: [-90, 'Latitude must be between -90 and 90'],
      max: [90, 'Latitude must be between -90 and 90']
    },
    longitude: {
      type: Number,
      required: [true, 'Longitude is required'],
      min: [-180, 'Longitude must be between -180 and 180'],
      max: [180, 'Longitude must be between -180 and 180']
    },
    address: {
      type: String,
      trim: true
    }
  },
  status: {
    type: String,
    enum: {
      values: ['active', 'acknowledged', 'resolved', 'false-alarm'],
      message: 'Status must be active, acknowledged, resolved, or false-alarm'
    },
    default: 'active',
    index: true
  },
  severity: {
    type: String,
    enum: {
      values: ['low', 'medium', 'high', 'critical'],
      message: 'Severity must be low, medium, high, or critical'
    },
    default: 'medium',
    index: true
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  metadata: {
    geoFenceZoneId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'GeoFenceZone'
    },
    anomalyType: {
      type: String,
      trim: true
    },
    triggerReason: {
      type: String,
      trim: true
    },
    deviceInfo: {
      type: String,
      trim: true
    }
  },
  acknowledgedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PoliceUser'
  },
  acknowledgedAt: {
    type: Date
  },
  resolvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PoliceUser'
  },
  resolvedAt: {
    type: Date
  },
  notes: {
    type: String,
    trim: true,
    maxlength: [1000, 'Notes cannot exceed 1000 characters']
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound indexes for efficient queries
AlertSchema.index({ touristId: 1, timestamp: -1 });
AlertSchema.index({ status: 1, timestamp: -1 });
AlertSchema.index({ type: 1, status: 1 });
AlertSchema.index({ severity: 1, status: 1 });
AlertSchema.index({ timestamp: -1 });

// GeoJSON point for geospatial queries
AlertSchema.index({ 'location.coordinates': '2dsphere' });

// Virtual for GeoJSON point
AlertSchema.virtual('geoLocation').get(function(this: IAlert) {
  return {
    type: 'Point',
    coordinates: [this.location.longitude, this.location.latitude]
  };
});

// Virtual for response time (time between creation and acknowledgment)
AlertSchema.virtual('responseTime').get(function(this: IAlert) {
  if (this.acknowledgedAt) {
    return this.acknowledgedAt.getTime() - this.createdAt.getTime();
  }
  return null;
});

// Virtual for resolution time (time between creation and resolution)
AlertSchema.virtual('resolutionTime').get(function(this: IAlert) {
  if (this.resolvedAt) {
    return this.resolvedAt.getTime() - this.createdAt.getTime();
  }
  return null;
});

// Static method to get active alerts
AlertSchema.statics.getActiveAlerts = function() {
  return this.find({ status: 'active' })
    .sort({ severity: -1, timestamp: -1 })
    .populate('touristId', 'name email profilePicture')
    .populate('acknowledgedBy', 'name')
    .populate('resolvedBy', 'name');
};

// Static method to get alerts by severity
AlertSchema.statics.getAlertsBySeverity = function(severity: string) {
  return this.find({ severity, status: { $ne: 'resolved' } })
    .sort({ timestamp: -1 })
    .populate('touristId', 'name email');
};

// Instance method to acknowledge alert
AlertSchema.methods.acknowledge = function(policeUserId: string) {
  this.status = 'acknowledged';
  this.acknowledgedBy = policeUserId;
  this.acknowledgedAt = new Date();
  return this.save();
};

// Instance method to resolve alert
AlertSchema.methods.resolve = function(policeUserId: string, notes?: string) {
  this.status = 'resolved';
  this.resolvedBy = policeUserId;
  this.resolvedAt = new Date();
  if (notes) {
    this.notes = notes;
  }
  return this.save();
};

export default mongoose.model<IAlert>('Alert', AlertSchema);