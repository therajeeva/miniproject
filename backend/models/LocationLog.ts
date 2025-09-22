import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ILocationLog extends Document {
  touristId: mongoose.Types.ObjectId;
  timestamp: Date;
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number;
  speed?: number;
  heading?: number;
  address?: string;
  createdAt: Date;
}

export interface ILocationLogModel extends Model<ILocationLog> {
  getRecentLocations(touristId: string, limit?: number): Promise<ILocationLog[]>;
}

const LocationLogSchema: Schema = new Schema({
  touristId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Tourist ID is required'],
    index: true
  },
  timestamp: {
    type: Date,
    required: [true, 'Timestamp is required'],
    index: true
  },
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
  accuracy: {
    type: Number,
    min: [0, 'Accuracy cannot be negative']
  },
  altitude: {
    type: Number
  },
  speed: {
    type: Number,
    min: [0, 'Speed cannot be negative']
  },
  heading: {
    type: Number,
    min: [0, 'Heading must be between 0 and 360'],
    max: [360, 'Heading must be between 0 and 360']
  },
  address: {
    type: String,
    trim: true
  }
}, {
  timestamps: { createdAt: true, updatedAt: false }, // Only track creation time
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound indexes for efficient queries
LocationLogSchema.index({ touristId: 1, timestamp: -1 });
LocationLogSchema.index({ timestamp: -1 });
LocationLogSchema.index({ touristId: 1, timestamp: 1, latitude: 1, longitude: 1 });

// GeoJSON point for geospatial queries
LocationLogSchema.index({ location: '2dsphere' });

// Virtual for GeoJSON point
LocationLogSchema.virtual('location').get(function() {
  return {
    type: 'Point',
    coordinates: [this.longitude, this.latitude]
  };
});

// Virtual for coordinate pair
LocationLogSchema.virtual('coordinates').get(function() {
  return [this.latitude, this.longitude];
});

// Static method to get recent locations for a tourist
LocationLogSchema.statics.getRecentLocations = function(touristId: string, limit: number = 10) {
  return this.find({ touristId })
    .sort({ timestamp: -1 })
    .limit(limit)
    .populate('touristId', 'name email');
};

// Static method to get locations within a time range
LocationLogSchema.statics.getLocationsByTimeRange = function(
  touristId: string, 
  startTime: Date, 
  endTime: Date
) {
  return this.find({
    touristId,
    timestamp: { $gte: startTime, $lte: endTime }
  }).sort({ timestamp: 1 });
};

export default mongoose.model<ILocationLog, ILocationLogModel>('LocationLog', LocationLogSchema);