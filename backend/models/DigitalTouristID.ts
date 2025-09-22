import mongoose, { Document, Schema } from 'mongoose';
import crypto from 'crypto';

export interface IDigitalTouristID extends Document {
  touristId: string;
  blockchainHash: string;
  aadhaarNumber?: string;
  passportNumber?: string;
  name: string;
  nationality: string;
  phoneNumber: string;
  email: string;
  emergencyContacts: {
    name: string;
    relationship: string;
    phoneNumber: string;
  }[];
  tripItinerary: {
    destination: string;
    checkInDate: Date;
    checkOutDate: Date;
    accommodationDetails: string;
  }[];
  entryPoint: string;
  entryDate: Date;
  validUntil: Date;
  kycVerificationStatus: 'pending' | 'verified' | 'rejected';
  biometricHash?: string;
  isActive: boolean;
  safetyScore: number;
  riskLevel: 'low' | 'medium' | 'high';
  currentLocation?: {
    latitude: number;
    longitude: number;
    lastUpdated: Date;
  };
  travelHistory: {
    location: string;
    timestamp: Date;
    riskScore: number;
  }[];
  alertHistory: {
    alertType: string;
    location: string;
    timestamp: Date;
    resolved: boolean;
  }[];
  createdAt: Date;
  updatedAt: Date;
  
  // Instance methods
  generateBlockchainHash(): string;
  calculateSafetyScore(): void;
  updateLocation(latitude: number, longitude: number, locationName?: string): void;
  calculateLocationRiskScore(latitude: number, longitude: number): number;
}

const DigitalTouristIDSchema: Schema = new Schema({
  touristId: {
    type: String,
    required: true,
    unique: true,
    default: () => `TID_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  },
  blockchainHash: {
    type: String,
    required: true,
    unique: true
  },
  aadhaarNumber: {
    type: String,
    sparse: true,
    validate: {
      validator: function(v: string) {
        return !v || /^[0-9]{12}$/.test(v);
      },
      message: 'Aadhaar number must be 12 digits'
    }
  },
  passportNumber: {
    type: String,
    sparse: true,
    validate: {
      validator: function(v: string) {
        return !v || /^[A-Z]{1}[0-9]{7}$/.test(v);
      },
      message: 'Invalid passport number format'
    }
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  nationality: {
    type: String,
    required: true
  },
  phoneNumber: {
    type: String,
    required: true,
    validate: {
      validator: function(v: string) {
        return /^[+]?[1-9]\d{1,14}$/.test(v);
      },
      message: 'Invalid phone number format'
    }
  },
  email: {
    type: String,
    required: true,
    validate: {
      validator: function(v: string) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
      },
      message: 'Invalid email format'
    }
  },
  emergencyContacts: [{
    name: {
      type: String,
      required: true
    },
    relationship: {
      type: String,
      required: true
    },
    phoneNumber: {
      type: String,
      required: true
    }
  }],
  tripItinerary: [{
    destination: {
      type: String,
      required: true
    },
    checkInDate: {
      type: Date,
      required: true
    },
    checkOutDate: {
      type: Date,
      required: true
    },
    accommodationDetails: {
      type: String,
      required: true
    }
  }],
  entryPoint: {
    type: String,
    required: true
  },
  entryDate: {
    type: Date,
    required: true,
    default: Date.now
  },
  validUntil: {
    type: Date,
    required: true
  },
  kycVerificationStatus: {
    type: String,
    enum: ['pending', 'verified', 'rejected'],
    default: 'pending'
  },
  biometricHash: {
    type: String
  },
  isActive: {
    type: Boolean,
    default: true
  },
  safetyScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 50
  },
  riskLevel: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },
  currentLocation: {
    latitude: {
      type: Number,
      min: -90,
      max: 90
    },
    longitude: {
      type: Number,
      min: -180,
      max: 180
    },
    lastUpdated: {
      type: Date,
      default: Date.now
    }
  },
  travelHistory: [{
    location: {
      type: String,
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    riskScore: {
      type: Number,
      min: 0,
      max: 100
    }
  }],
  alertHistory: [{
    alertType: {
      type: String,
      required: true
    },
    location: {
      type: String,
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    resolved: {
      type: Boolean,
      default: false
    }
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Middleware to update updatedAt field
DigitalTouristIDSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Method to generate blockchain hash
DigitalTouristIDSchema.methods.generateBlockchainHash = function(): string {
  const data = {
    touristId: this.touristId,
    name: this.name,
    nationality: this.nationality,
    idNumber: this.aadhaarNumber || this.passportNumber,
    timestamp: new Date().toISOString()
  };
  
  return crypto.createHash('sha256')
    .update(JSON.stringify(data))
    .digest('hex');
};

// Method to generate blockchain hash
DigitalTouristIDSchema.methods.generateBlockchainHash = function() {
  const data = `${this.touristId}-${this.name}-${this.nationality}-${this.phoneNumber}-${this.entryDate}`;
  return crypto.createHash('sha256').update(data).digest('hex');
};

// Method to calculate safety score
DigitalTouristIDSchema.methods.calculateSafetyScore = function() {
  let score = 50; // Base score
  
  // KYC verification bonus
  if (this.kycVerificationStatus === 'verified') {
    score += 20;
  }
  
  // Emergency contacts bonus
  score += Math.min(this.emergencyContacts.length * 5, 15);
  
  // Travel history factor
  if (this.travelHistory.length > 0) {
    const avgRiskScore = this.travelHistory.reduce((sum: number, travel: any) => sum + travel.riskScore, 0) / this.travelHistory.length;
    score = score + (50 - avgRiskScore) * 0.3;
  }
  
  // Alert history penalty
  const unresolvedAlerts = this.alertHistory.filter((alert: any) => !alert.resolved).length;
  score -= unresolvedAlerts * 10;
  
  // Ensure score is within bounds
  this.safetyScore = Math.max(0, Math.min(100, Math.round(score)));
  
  // Update risk level
  if (this.safetyScore >= 70) {
    this.riskLevel = 'low';
  } else if (this.safetyScore >= 40) {
    this.riskLevel = 'medium';
  } else {
    this.riskLevel = 'high';
  }
  
  return this.safetyScore;
};

// Method to update location
DigitalTouristIDSchema.methods.updateLocation = function(latitude: number, longitude: number, locationName?: string) {
  this.currentLocation = {
    latitude,
    longitude,
    lastUpdated: new Date()
  };
  
  if (locationName) {
    this.travelHistory.push({
      location: locationName,
      timestamp: new Date(),
      riskScore: this.calculateLocationRiskScore(latitude, longitude)
    });
  }
  
  this.calculateSafetyScore();
};

// Method to calculate location risk score
DigitalTouristIDSchema.methods.calculateLocationRiskScore = function(latitude: number, longitude: number) {
  // Simplified risk calculation - can be enhanced with real data
  // Higher risk for remote areas, border regions, etc.
  const remotenessFactor = Math.random() * 30; // Placeholder
  const securityFactor = Math.random() * 30; // Placeholder
  const weatherFactor = Math.random() * 20; // Placeholder
  const crowdFactor = Math.random() * 20; // Placeholder
  
  return Math.round(remotenessFactor + securityFactor + weatherFactor + crowdFactor);
};

// Index for efficient queries
DigitalTouristIDSchema.index({ touristId: 1 });
DigitalTouristIDSchema.index({ blockchainHash: 1 });
DigitalTouristIDSchema.index({ kycVerificationStatus: 1 });
DigitalTouristIDSchema.index({ isActive: 1 });
DigitalTouristIDSchema.index({ safetyScore: 1 });
DigitalTouristIDSchema.index({ 'currentLocation.latitude': 1, 'currentLocation.longitude': 1 });

export default mongoose.model<IDigitalTouristID>('DigitalTouristID', DigitalTouristIDSchema);