import mongoose, { Schema, Document } from 'mongoose';

export interface ISafetyScore extends Document {
  touristId: mongoose.Types.ObjectId;
  timestamp: Date;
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
  recommendations?: string[];
  riskTrends?: {
    next1Hour: number;
    next6Hours: number;
    next24Hours: number;
    confidence: number;
    trendDirection: string;
    keyRiskFactors: string[];
  };
  aimlOutput?: {
    anomalyProbability: number;
    riskPrediction: number;
    behaviorClassification: 'normal' | 'unusual' | 'concerning' | 'critical';
    confidenceScore: number;
    features: {
      movementPattern: number;
      locationSequence: number;
      timePattern: number;
      socialBehavior: number;
    };
  };
  metadata?: {
    algorithmVersion: string;
    dataSource: string[];
    confidence: number;
    analysisTimeframe: string;
    locationDataPoints: number;
    alertCount: number;
    lastUpdated: Date;
  };
  createdAt: Date;
}

const SafetyScoreSchema: Schema = new Schema({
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
  numericScore: {
    type: Number,
    required: [true, 'Numeric score is required'],
    min: [0, 'Score cannot be negative'],
    max: [100, 'Score cannot exceed 100'],
    index: true
  },
  riskLevel: {
    type: String,
    enum: {
      values: ['green', 'yellow', 'red'],
      message: 'Risk level must be green, yellow, or red'
    },
    required: [true, 'Risk level is required'],
    index: true
  },
  riskCategory: {
    type: String,
    enum: {
      values: ['very_low', 'low', 'moderate', 'elevated', 'high', 'critical'],
      message: 'Risk category must be very_low, low, moderate, elevated, high, or critical'
    },
    required: [true, 'Risk category is required']
  },
  anomalyFlag: {
    type: Boolean,
    default: false,
    index: true
  },
  factors: {
    locationRisk: {
      type: Number,
      min: [0, 'Location risk score cannot be negative'],
      max: [100, 'Location risk score cannot exceed 100'],
      default: 50
    },
    timeOfDay: {
      type: Number,
      min: [0, 'Time of day score cannot be negative'],
      max: [100, 'Time of day score cannot exceed 100'],
      default: 50
    },
    crowdDensity: {
      type: Number,
      min: [0, 'Crowd density score cannot be negative'],
      max: [100, 'Crowd density score cannot exceed 100'],
      default: 50
    },
    weatherConditions: {
      type: Number,
      min: [0, 'Weather conditions score cannot be negative'],
      max: [100, 'Weather conditions score cannot exceed 100'],
      default: 50
    },
    historicalIncidents: {
      type: Number,
      min: [0, 'Historical incidents score cannot be negative'],
      max: [100, 'Historical incidents score cannot exceed 100'],
      default: 50
    },
    behaviorPattern: {
      type: Number,
      min: [0, 'Behavior pattern score cannot be negative'],
      max: [100, 'Behavior pattern score cannot exceed 100'],
      default: 50
    },
    itineraryDeviation: {
      type: Number,
      min: [0, 'Itinerary deviation score cannot be negative'],
      max: [100, 'Itinerary deviation score cannot exceed 100'],
      default: 70
    },
    panicAlertHistory: {
      type: Number,
      min: [0, 'Panic alert history score cannot be negative'],
      max: [100, 'Panic alert history score cannot exceed 100'],
      default: 80
    },
    inactivityRisk: {
      type: Number,
      min: [0, 'Inactivity risk score cannot be negative'],
      max: [100, 'Inactivity risk score cannot exceed 100'],
      default: 70
    },
    aiAnomalyScore: {
      type: Number,
      min: [0, 'AI anomaly score cannot be negative'],
      max: [100, 'AI anomaly score cannot exceed 100'],
      default: 70
    }
  },
  recommendations: [{
    type: String,
    trim: true,
    maxlength: [200, 'Each recommendation cannot exceed 200 characters']
  }],
  riskTrends: {
    next1Hour: {
      type: Number,
      min: [0, 'Risk trend cannot be negative'],
      max: [100, 'Risk trend cannot exceed 100']
    },
    next6Hours: {
      type: Number,
      min: [0, 'Risk trend cannot be negative'],
      max: [100, 'Risk trend cannot exceed 100']
    },
    next24Hours: {
      type: Number,
      min: [0, 'Risk trend cannot be negative'],
      max: [100, 'Risk trend cannot exceed 100']
    },
    confidence: {
      type: Number,
      min: [0, 'Confidence cannot be negative'],
      max: [1, 'Confidence cannot exceed 1']
    },
    trendDirection: {
      type: String,
      enum: ['improving', 'stable', 'deteriorating']
    },
    keyRiskFactors: [{
      type: String,
      trim: true
    }]
  },
  aimlOutput: {
    anomalyProbability: {
      type: Number,
      min: [0, 'Anomaly probability cannot be negative'],
      max: [1, 'Anomaly probability cannot exceed 1']
    },
    riskPrediction: {
      type: Number,
      min: [0, 'Risk prediction cannot be negative'],
      max: [1, 'Risk prediction cannot exceed 1']
    },
    behaviorClassification: {
      type: String,
      enum: {
        values: ['normal', 'unusual', 'concerning', 'critical'],
        message: 'Behavior classification must be normal, unusual, concerning, or critical'
      }
    },
    confidenceScore: {
      type: Number,
      min: [0, 'Confidence score cannot be negative'],
      max: [1, 'Confidence score cannot exceed 1']
    },
    features: {
      movementPattern: {
        type: Number,
        min: [0, 'Movement pattern feature cannot be negative'],
        max: [1, 'Movement pattern feature cannot exceed 1']
      },
      locationSequence: {
        type: Number,
        min: [0, 'Location sequence feature cannot be negative'],
        max: [1, 'Location sequence feature cannot exceed 1']
      },
      timePattern: {
        type: Number,
        min: [0, 'Time pattern feature cannot be negative'],
        max: [1, 'Time pattern feature cannot exceed 1']
      },
      socialBehavior: {
        type: Number,
        min: [0, 'Social behavior feature cannot be negative'],
        max: [1, 'Social behavior feature cannot exceed 1']
      }
    }
  },
  metadata: {
    algorithmVersion: {
      type: String,
      default: '2.0.0',
      trim: true
    },
    dataSource: [{
      type: String,
      trim: true
    }],
    confidence: {
      type: Number,
      min: [0, 'Confidence cannot be negative'],
      max: [1, 'Confidence cannot exceed 1'],
      default: 0.8
    },
    analysisTimeframe: {
      type: String,
      default: '24_hours',
      trim: true
    },
    locationDataPoints: {
      type: Number,
      min: [0, 'Location data points cannot be negative'],
      default: 0
    },
    alertCount: {
      type: Number,
      min: [0, 'Alert count cannot be negative'],
      default: 0
    },
    lastUpdated: {
      type: Date,
      default: Date.now
    }
  }
}, {
  timestamps: { createdAt: true, updatedAt: false }, // Only track creation time
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound indexes for efficient queries
SafetyScoreSchema.index({ touristId: 1, timestamp: -1 });
SafetyScoreSchema.index({ riskLevel: 1, timestamp: -1 });
SafetyScoreSchema.index({ anomalyFlag: 1, timestamp: -1 });
SafetyScoreSchema.index({ numericScore: -1, timestamp: -1 });

// Virtual for risk category description
SafetyScoreSchema.virtual('riskDescription').get(function() {
  switch (this.riskLevel) {
    case 'green':
      return 'Low Risk - Safe conditions';
    case 'yellow':
      return 'Medium Risk - Exercise caution';
    case 'red':
      return 'High Risk - Take immediate precautions';
    default:
      return 'Unknown Risk Level';
  }
});

// Virtual for overall risk assessment
SafetyScoreSchema.virtual('overallAssessment').get(function(this: ISafetyScore) {
  return {
    score: this.numericScore,
    level: this.riskLevel,
    description: this.riskCategory,
    hasAnomaly: this.anomalyFlag,
    confidence: this.metadata?.confidence || 0
  };
});

// Static method to get latest safety score for a tourist
SafetyScoreSchema.statics.getLatestScore = function(touristId: string) {
  return this.findOne({ touristId })
    .sort({ timestamp: -1 })
    .populate('touristId', 'name email');
};

// Static method to get safety scores in a time range
SafetyScoreSchema.statics.getScoresByTimeRange = function(
  touristId: string,
  startTime: Date,
  endTime: Date
) {
  return this.find({
    touristId,
    timestamp: { $gte: startTime, $lte: endTime }
  }).sort({ timestamp: 1 });
};

// Static method to get tourists with anomalies
SafetyScoreSchema.statics.getTouristsWithAnomalies = function() {
  return this.aggregate([
    { $match: { anomalyFlag: true } },
    { $sort: { timestamp: -1 } },
    {
      $group: {
        _id: '$touristId',
        latestScore: { $first: '$$ROOT' }
      }
    },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'tourist'
      }
    },
    { $unwind: '$tourist' }
  ]);
};

// Static method to get risk level distribution
SafetyScoreSchema.statics.getRiskLevelDistribution = function(timeFrame?: Date) {
  const matchStage: any = {};
  if (timeFrame) {
    matchStage.timestamp = { $gte: timeFrame };
  }

  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$riskLevel',
        count: { $sum: 1 },
        avgScore: { $avg: '$numericScore' }
      }
    },
    { $sort: { _id: 1 } }
  ]);
};

// Pre-save middleware to determine risk level based on numeric score
SafetyScoreSchema.pre('save', function(this: ISafetyScore, next) {
  if (this.numericScore >= 80) {
    this.riskLevel = 'green';
  } else if (this.numericScore >= 50) {
    this.riskLevel = 'yellow';
  } else {
    this.riskLevel = 'red';
  }
  next();
});

export default mongoose.model<ISafetyScore>('SafetyScore', SafetyScoreSchema);