import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IGeoFenceZone extends Document {
  zoneId: string;
  name: string;
  description?: string;
  coordinates: {
    type: 'Polygon';
    coordinates: number[][][];
  };
  riskLevel: 'low' | 'medium' | 'high';
  isActive: boolean;
  metadata: {
    category: 'tourist-area' | 'restricted' | 'emergency' | 'transport-hub' | 'commercial' | 'residential';
    alertThreshold: number;
    allowedHours?: {
      start: string;
      end: string;
    };
    specialInstructions?: string;
  };
  alertSettings: {
    entryAlert: boolean;
    exitAlert: boolean;
    dwellTimeAlert: boolean;
    maxDwellTime?: number; // in minutes
  };
  statistics: {
    totalEntries: number;
    totalExits: number;
    averageDwellTime: number;
    lastActivity?: Date;
  };
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
  
  // Instance methods
  containsPoint(longitude: number, latitude: number): Promise<boolean>;
  recordEntry(): Promise<IGeoFenceZone>;
  recordExit(dwellTime?: number): Promise<IGeoFenceZone>;
}

export interface IGeoFenceZoneModel extends Model<IGeoFenceZone> {
  findZonesContainingPoint(longitude: number, latitude: number): Promise<IGeoFenceZone[]>;
  findZonesByRiskLevel(riskLevel: string): Promise<IGeoFenceZone[]>;
  findZonesByCategory(category: string): Promise<IGeoFenceZone[]>;
}

const GeoFenceZoneSchema: Schema = new Schema({
  zoneId: {
    type: String,
    required: [true, 'Zone ID is required'],
    unique: true,
    trim: true,
    uppercase: true
  },
  name: {
    type: String,
    required: [true, 'Zone name is required'],
    trim: true,
    maxlength: [100, 'Zone name cannot exceed 100 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  coordinates: {
    type: {
      type: String,
      enum: ['Polygon'],
      required: true
    },
    coordinates: {
      type: [[[Number]]], // GeoJSON Polygon format: [[[lng, lat], [lng, lat], ...]]
      required: [true, 'Polygon coordinates are required'],
      validate: {
        validator: function(coords: number[][][]) {
          // Basic validation: must have at least 4 points and be closed
          if (!coords[0] || coords[0].length < 4) return false;
          const first = coords[0][0];
          const last = coords[0][coords[0].length - 1];
          return first[0] === last[0] && first[1] === last[1];
        },
        message: 'Polygon must have at least 4 points and be closed (first and last points must be the same)'
      }
    }
  },
  riskLevel: {
    type: String,
    enum: {
      values: ['low', 'medium', 'high'],
      message: 'Risk level must be low, medium, or high'
    },
    required: [true, 'Risk level is required'],
    index: true
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  metadata: {
    category: {
      type: String,
      enum: {
        values: ['tourist-area', 'restricted', 'emergency', 'transport-hub', 'commercial', 'residential'],
        message: 'Category must be one of: tourist-area, restricted, emergency, transport-hub, commercial, residential'
      },
      required: [true, 'Category is required'],
      index: true
    },
    alertThreshold: {
      type: Number,
      min: [1, 'Alert threshold must be at least 1'],
      max: [100, 'Alert threshold cannot exceed 100'],
      default: 10
    },
    allowedHours: {
      start: {
        type: String,
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Start time must be in HH:MM format']
      },
      end: {
        type: String,
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'End time must be in HH:MM format']
      }
    },
    specialInstructions: {
      type: String,
      trim: true,
      maxlength: [1000, 'Special instructions cannot exceed 1000 characters']
    }
  },
  alertSettings: {
    entryAlert: {
      type: Boolean,
      default: true
    },
    exitAlert: {
      type: Boolean,
      default: false
    },
    dwellTimeAlert: {
      type: Boolean,
      default: false
    },
    maxDwellTime: {
      type: Number,
      min: [1, 'Max dwell time must be at least 1 minute'],
      max: [1440, 'Max dwell time cannot exceed 24 hours (1440 minutes)']
    }
  },
  statistics: {
    totalEntries: {
      type: Number,
      default: 0,
      min: [0, 'Total entries cannot be negative']
    },
    totalExits: {
      type: Number,
      default: 0,
      min: [0, 'Total exits cannot be negative']
    },
    averageDwellTime: {
      type: Number,
      default: 0,
      min: [0, 'Average dwell time cannot be negative']
    },
    lastActivity: {
      type: Date
    }
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PoliceUser',
    required: [true, 'Creator is required']
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Geospatial index for polygon queries
GeoFenceZoneSchema.index({ coordinates: '2dsphere' });

// Compound indexes for efficient queries
GeoFenceZoneSchema.index({ riskLevel: 1, isActive: 1 });
GeoFenceZoneSchema.index({ 'metadata.category': 1, isActive: 1 });
GeoFenceZoneSchema.index({ zoneId: 1, isActive: 1 });

// Virtual for risk description
GeoFenceZoneSchema.virtual('riskDescription').get(function() {
  switch (this.riskLevel) {
    case 'low':
      return 'Low Risk Zone - Generally safe area';
    case 'medium':
      return 'Medium Risk Zone - Exercise caution';
    case 'high':
      return 'High Risk Zone - Avoid or take extra precautions';
    default:
      return 'Unknown Risk Level';
  }
});

// Virtual for zone area calculation (approximate)
GeoFenceZoneSchema.virtual('approximateArea').get(function() {
  // This would calculate the area of the polygon
  // For now, returning null as it requires complex geospatial calculations
  return null;
});

// Virtual for alert summary
GeoFenceZoneSchema.virtual('alertSummary').get(function(this: IGeoFenceZone) {
  return {
    entry: this.alertSettings?.entryAlert || false,
    exit: this.alertSettings?.exitAlert || false,
    dwellTime: this.alertSettings?.dwellTimeAlert || false,
    maxDwellTime: this.alertSettings?.maxDwellTime || 0
  };
});

// Static method to find zones containing a point
GeoFenceZoneSchema.statics.findZonesContainingPoint = function(longitude: number, latitude: number): Promise<IGeoFenceZone[]> {
  return this.find({
    isActive: true,
    coordinates: {
      $geoIntersects: {
        $geometry: {
          type: 'Point',
          coordinates: [longitude, latitude]
        }
      }
    }
  }).populate('createdBy', 'name email');
};

// Static method to find zones by risk level
GeoFenceZoneSchema.statics.findZonesByRiskLevel = function(riskLevel: string): Promise<IGeoFenceZone[]> {
  return this.find({ 
    riskLevel, 
    isActive: true 
  }).sort({ name: 1 });
};

// Static method to find zones by category
GeoFenceZoneSchema.statics.findZonesByCategory = function(category: string): Promise<IGeoFenceZone[]> {
  return this.find({ 
    'metadata.category': category, 
    isActive: true 
  }).sort({ name: 1 });
};

// Instance method to check if a point is inside this zone
GeoFenceZoneSchema.methods.containsPoint = function(this: IGeoFenceZone, longitude: number, latitude: number): Promise<boolean> {
  const GeoFenceZoneModel = this.constructor as IGeoFenceZoneModel;
  return GeoFenceZoneModel.findZonesContainingPoint(longitude, latitude)
    .then((zones: IGeoFenceZone[]) => {
      return zones.some(zone => (zone._id as any).equals(this._id));
    });
};

// Instance method to update statistics
GeoFenceZoneSchema.methods.recordEntry = function(this: IGeoFenceZone): Promise<IGeoFenceZone> {
  this.statistics.totalEntries += 1;
  this.statistics.lastActivity = new Date();
  return this.save();
};

GeoFenceZoneSchema.methods.recordExit = function(this: IGeoFenceZone, dwellTime?: number): Promise<IGeoFenceZone> {
  this.statistics.totalExits += 1;
  if (dwellTime && dwellTime > 0) {
    const totalDwellTime = this.statistics.averageDwellTime * (this.statistics.totalExits - 1) + dwellTime;
    this.statistics.averageDwellTime = totalDwellTime / this.statistics.totalExits;
  }
  this.statistics.lastActivity = new Date();
  return this.save();
};

// Pre-save middleware to generate zoneId if not provided
GeoFenceZoneSchema.pre('save', function(next) {
  if (this.isNew && !this.zoneId) {
    const category = (this.metadata as any).category.toUpperCase().substring(0, 3);
    const timestamp = Date.now().toString().slice(-6);
    this.zoneId = `${category}_${timestamp}`;
  }
  next();
});

export default mongoose.model<IGeoFenceZone>('GeoFenceZone', GeoFenceZoneSchema);