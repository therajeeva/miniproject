// models/DigitalID.ts - Blockchain Digital ID Model
import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IDigitalID extends Document {
  _id: Types.ObjectId;
  tourist: Types.ObjectId;
  hashValue: string;
  hashAlgorithm: string;
  salt: string;
  originalDataHash: string; // Hash of the original data structure for verification
  metadata: {
    name: string;
    idType: 'aadhaar' | 'passport' | 'driver_license' | 'other';
    idNumber: string; // Last 4 digits only for privacy
    issueCountry: string;
    expiryDate?: Date;
    verificationStatus: 'pending' | 'verified' | 'rejected';
    lastUpdated: Date;
  };
  tripInfo: {
    tripId?: Types.ObjectId;
    destination: string;
    purpose: string;
    duration: number; // days
    startDate: Date;
    endDate: Date;
  };
  blockchain: {
    blockHash?: string;
    transactionId?: string;
    blockNumber?: number;
    isOnChain: boolean;
    chainNetwork?: string;
  };
  security: {
    encryptionLevel: string;
    keyDerivation: string;
    hashIterations: number;
    createdAt: Date;
    lastAccessed: Date;
    accessCount: number;
  };
  verification: {
    isVerified: boolean;
    verifiedBy?: Types.ObjectId; // Police/authority who verified
    verificationDate?: Date;
    verificationNotes?: string;
    trustScore: number; // 0-100
  };
  privacy: {
    dataMinimization: boolean;
    consentGiven: boolean;
    consentDate: Date;
    dataRetentionDays: number;
    canShare: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const DigitalIDSchema = new Schema<IDigitalID>({
  tourist: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  hashValue: {
    type: String,
    required: true,
    unique: true,
    index: true,
    minlength: 64,
    maxlength: 128
  },
  hashAlgorithm: {
    type: String,
    required: true,
    enum: ['SHA-256', 'SHA-512', 'BLAKE2b'],
    default: 'SHA-256'
  },
  salt: {
    type: String,
    required: true,
    minlength: 16
  },
  originalDataHash: {
    type: String,
    required: true,
    index: true
  },
  metadata: {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    idType: {
      type: String,
      required: true,
      enum: ['aadhaar', 'passport', 'driver_license', 'other'],
      index: true
    },
    idNumber: {
      type: String,
      required: true,
      maxlength: 4, // Only last 4 digits for privacy
      validate: {
        validator: function(v: string) {
          return /^\d{4}$/.test(v);
        },
        message: 'ID number must be exactly 4 digits (last 4 digits only)'
      }
    },
    issueCountry: {
      type: String,
      required: true,
      uppercase: true,
      minlength: 2,
      maxlength: 3
    },
    expiryDate: {
      type: Date,
      validate: {
        validator: function(v: Date) {
          return !v || v > new Date();
        },
        message: 'Expiry date must be in the future'
      }
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
      index: true
    },
    lastUpdated: {
      type: Date,
      default: Date.now
    }
  },
  tripInfo: {
    tripId: {
      type: Schema.Types.ObjectId,
      ref: 'TripItinerary'
    },
    destination: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    purpose: {
      type: String,
      required: true,
      enum: ['tourism', 'business', 'education', 'medical', 'family', 'transit', 'other'],
      index: true
    },
    duration: {
      type: Number,
      required: true,
      min: 1,
      max: 365
    },
    startDate: {
      type: Date,
      required: true,
      index: true
    },
    endDate: {
      type: Date,
      required: true,
      validate: {
        validator: function(this: IDigitalID, v: Date) {
          return v > this.tripInfo.startDate;
        },
        message: 'End date must be after start date'
      }
    }
  },
  blockchain: {
    blockHash: {
      type: String,
      sparse: true,
      index: true
    },
    transactionId: {
      type: String,
      sparse: true,
      unique: true
    },
    blockNumber: {
      type: Number,
      sparse: true,
      index: true
    },
    isOnChain: {
      type: Boolean,
      default: false,
      index: true
    },
    chainNetwork: {
      type: String,
      enum: ['ethereum', 'polygon', 'binance', 'private', 'testnet'],
      sparse: true
    }
  },
  security: {
    encryptionLevel: {
      type: String,
      required: true,
      enum: ['AES-256', 'AES-512', 'ChaCha20'],
      default: 'AES-256'
    },
    keyDerivation: {
      type: String,
      required: true,
      enum: ['PBKDF2', 'scrypt', 'Argon2'],
      default: 'PBKDF2'
    },
    hashIterations: {
      type: Number,
      required: true,
      min: 10000,
      default: 100000
    },
    createdAt: {
      type: Date,
      default: Date.now,
      immutable: true
    },
    lastAccessed: {
      type: Date,
      default: Date.now
    },
    accessCount: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  verification: {
    isVerified: {
      type: Boolean,
      default: false,
      index: true
    },
    verifiedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      sparse: true
    },
    verificationDate: {
      type: Date,
      sparse: true
    },
    verificationNotes: {
      type: String,
      maxlength: 500
    },
    trustScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 50
    }
  },
  privacy: {
    dataMinimization: {
      type: Boolean,
      default: true
    },
    consentGiven: {
      type: Boolean,
      required: true,
      default: false
    },
    consentDate: {
      type: Date,
      required: true,
      default: Date.now
    },
    dataRetentionDays: {
      type: Number,
      required: true,
      min: 30,
      max: 2555, // ~7 years
      default: 365
    },
    canShare: {
      type: Boolean,
      default: false
    }
  }
}, {
  timestamps: true,
  collection: 'digitalids'
});

// Indexes for performance
DigitalIDSchema.index({ tourist: 1, 'metadata.verificationStatus': 1 });
DigitalIDSchema.index({ 'tripInfo.startDate': 1, 'tripInfo.endDate': 1 });
DigitalIDSchema.index({ 'blockchain.isOnChain': 1, 'verification.isVerified': 1 });
DigitalIDSchema.index({ 'security.createdAt': 1 });
DigitalIDSchema.index({ 'metadata.idType': 1, 'metadata.issueCountry': 1 });

// Compound index for efficient queries
DigitalIDSchema.index({ 
  tourist: 1, 
  'metadata.verificationStatus': 1, 
  'verification.isVerified': 1 
});

// Pre-save middleware
DigitalIDSchema.pre('save', function(next) {
  // Update metadata.lastUpdated when document is modified
  if (this.isModified() && !this.isNew) {
    this.metadata.lastUpdated = new Date();
  }
  
  // Validate trip duration matches start/end dates
  const tripDuration = Math.ceil(
    (this.tripInfo.endDate.getTime() - this.tripInfo.startDate.getTime()) / (1000 * 60 * 60 * 24)
  );
  
  if (Math.abs(tripDuration - this.tripInfo.duration) > 1) {
    return next(new Error('Trip duration does not match start and end dates'));
  }
  
  next();
});

// Instance Methods
DigitalIDSchema.methods.updateAccessTime = function() {
  this.security.lastAccessed = new Date();
  this.security.accessCount += 1;
  return this.save();
};

DigitalIDSchema.methods.verify = function(verifiedBy: Types.ObjectId, notes?: string) {
  this.verification.isVerified = true;
  this.verification.verifiedBy = verifiedBy;
  this.verification.verificationDate = new Date();
  this.verification.verificationNotes = notes;
  this.verification.trustScore = Math.min(100, this.verification.trustScore + 25);
  this.metadata.verificationStatus = 'verified';
  return this.save();
};

DigitalIDSchema.methods.reject = function(rejectedBy: Types.ObjectId, reason?: string) {
  this.verification.isVerified = false;
  this.verification.verifiedBy = rejectedBy;
  this.verification.verificationDate = new Date();
  this.verification.verificationNotes = reason;
  this.verification.trustScore = Math.max(0, this.verification.trustScore - 30);
  this.metadata.verificationStatus = 'rejected';
  return this.save();
};

DigitalIDSchema.methods.addToBlockchain = function(blockHash: string, transactionId: string, blockNumber: number, network: string) {
  this.blockchain.blockHash = blockHash;
  this.blockchain.transactionId = transactionId;
  this.blockchain.blockNumber = blockNumber;
  this.blockchain.isOnChain = true;
  this.blockchain.chainNetwork = network;
  return this.save();
};

DigitalIDSchema.methods.toPublicJSON = function() {
  return {
    id: this._id,
    hashValue: this.hashValue,
    hashAlgorithm: this.hashAlgorithm,
    metadata: {
      name: this.metadata.name,
      idType: this.metadata.idType,
      idNumber: this.metadata.idNumber,
      issueCountry: this.metadata.issueCountry,
      verificationStatus: this.metadata.verificationStatus
    },
    tripInfo: {
      destination: this.tripInfo.destination,
      purpose: this.tripInfo.purpose,
      duration: this.tripInfo.duration,
      startDate: this.tripInfo.startDate,
      endDate: this.tripInfo.endDate
    },
    blockchain: {
      isOnChain: this.blockchain.isOnChain,
      chainNetwork: this.blockchain.chainNetwork
    },
    verification: {
      isVerified: this.verification.isVerified,
      trustScore: this.verification.trustScore,
      verificationDate: this.verification.verificationDate
    },
    createdAt: this.createdAt,
    updatedAt: this.updatedAt
  };
};

// Static Methods
DigitalIDSchema.statics.findByTourist = function(touristId: Types.ObjectId) {
  return this.findOne({ tourist: touristId }).populate('tourist', 'firstName lastName email');
};

DigitalIDSchema.statics.findVerified = function() {
  return this.find({ 
    'verification.isVerified': true,
    'metadata.verificationStatus': 'verified'
  }).populate('tourist', 'firstName lastName email');
};

DigitalIDSchema.statics.findByCountry = function(country: string) {
  return this.find({ 'metadata.issueCountry': country.toUpperCase() })
    .populate('tourist', 'firstName lastName email');
};

DigitalIDSchema.statics.findExpiringSoon = function(days: number = 30) {
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + days);
  
  return this.find({
    'tripInfo.endDate': { $lte: futureDate, $gte: new Date() }
  }).populate('tourist', 'firstName lastName email');
};

DigitalIDSchema.statics.getStatistics = function() {
  return this.aggregate([
    {
      $group: {
        _id: null,
        totalIds: { $sum: 1 },
        verifiedIds: {
          $sum: { $cond: [{ $eq: ['$verification.isVerified', true] }, 1, 0] }
        },
        onChainIds: {
          $sum: { $cond: [{ $eq: ['$blockchain.isOnChain', true] }, 1, 0] }
        },
        avgTrustScore: { $avg: '$verification.trustScore' },
        countByType: {
          $push: '$metadata.idType'
        },
        countByCountry: {
          $push: '$metadata.issueCountry'
        }
      }
    },
    {
      $project: {
        _id: 0,
        totalIds: 1,
        verifiedIds: 1,
        onChainIds: 1,
        verificationRate: {
          $round: [{ $multiply: [{ $divide: ['$verifiedIds', '$totalIds'] }, 100] }, 2]
        },
        blockchainAdoptionRate: {
          $round: [{ $multiply: [{ $divide: ['$onChainIds', '$totalIds'] }, 100] }, 2]
        },
        avgTrustScore: { $round: ['$avgTrustScore', 2] }
      }
    }
  ]);
};

export const DigitalID = mongoose.model<IDigitalID>('DigitalID', DigitalIDSchema);
export default DigitalID;