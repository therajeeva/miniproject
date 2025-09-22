import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IPoliceUser extends Document {
  name: string;
  email: string;
  password: string;
  role: 'officer' | 'supervisor' | 'commander' | 'admin';
  assignedRegion: {
    name: string;
    boundaries: {
      type: 'Polygon';
      coordinates: number[][][];
    };
    districts: string[];
    emergencyContacts: {
      phone: string;
      radio: string;
    };
  };
  badgeNumber?: string;
  department: string;
  rank?: string;
  isActive: boolean;
  lastLogin?: Date;
  permissions: string[];
  createdAt: Date;
  updatedAt: Date;
  
  // Instance methods
  coversLocation(latitude: number, longitude: number): boolean;
  updateLastLogin(): Promise<IPoliceUser>;
  hasPermission(permission: string): boolean;
}

export interface IPoliceUserModel extends Model<IPoliceUser> {
  findByRegion(regionName: string): Promise<IPoliceUser[]>;
  findOfficersForLocation(latitude: number, longitude: number): Promise<IPoliceUser[]>;
}

const PoliceUserSchema: Schema = new Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters']
  },
  role: {
    type: String,
    enum: {
      values: ['officer', 'supervisor', 'commander', 'admin'],
      message: 'Role must be officer, supervisor, commander, or admin'
    },
    required: [true, 'Role is required'],
    index: true
  },
  assignedRegion: {
    name: {
      type: String,
      required: [true, 'Region name is required'],
      trim: true
    },
    boundaries: {
      type: {
        type: String,
        enum: ['Polygon'],
        required: true
      },
      coordinates: {
        type: [[[Number]]], // GeoJSON Polygon format
        required: true
      }
    },
    districts: [{
      type: String,
      trim: true
    }],
    emergencyContacts: {
      phone: {
        type: String,
        required: true,
        trim: true
      },
      radio: {
        type: String,
        trim: true
      }
    }
  },
  badgeNumber: {
    type: String,
    unique: true,
    sparse: true,
    trim: true
  },
  department: {
    type: String,
    required: [true, 'Department is required'],
    trim: true
  },
  rank: {
    type: String,
    trim: true
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  lastLogin: {
    type: Date
  },
  permissions: [{
    type: String,
    enum: [
      'view_alerts',
      'manage_alerts',
      'view_tourists',
      'manage_tourists',
      'view_reports',
      'generate_reports',
      'manage_geofences',
      'view_analytics',
      'manage_users',
      'system_admin'
    ]
  }]
}, {
  timestamps: true,
  toJSON: { 
    virtuals: true,
    transform: function(doc, ret) {
      delete (ret as any).password; // Never return password in JSON
      return ret;
    }
  },
  toObject: { virtuals: true }
});

// Indexes for efficient queries
PoliceUserSchema.index({ email: 1 });
PoliceUserSchema.index({ role: 1, isActive: 1 });
PoliceUserSchema.index({ 'assignedRegion.name': 1 });
PoliceUserSchema.index({ department: 1 });
PoliceUserSchema.index({ 'assignedRegion.boundaries': '2dsphere' });

// Virtual for full name with rank
PoliceUserSchema.virtual('displayName').get(function() {
  return this.rank ? `${this.rank} ${this.name}` : this.name;
});

// Virtual to check if user has specific permission
PoliceUserSchema.methods.hasPermission = function(permission: string) {
  return this.permissions.includes(permission) || this.permissions.includes('system_admin');
};

// Static method to find officers by region
PoliceUserSchema.statics.findByRegion = function(regionName: string) {
  return this.find({ 
    'assignedRegion.name': regionName,
    isActive: true 
  }).select('-password');
};

// Static method to find officers who can handle a specific location
PoliceUserSchema.statics.findOfficersForLocation = function(latitude: number, longitude: number) {
  return this.find({
    isActive: true,
    'assignedRegion.boundaries': {
      $geoIntersects: {
        $geometry: {
          type: 'Point',
          coordinates: [longitude, latitude]
        }
      }
    }
  }).select('-password');
};

// Instance method to check if officer covers a location
PoliceUserSchema.methods.coversLocation = function(latitude: number, longitude: number) {
  // This would need to be implemented with proper geospatial logic
  // For now, returning true as a placeholder
  return true;
};

// Instance method to update last login
PoliceUserSchema.methods.updateLastLogin = function() {
  this.lastLogin = new Date();
  return this.save();
};

// Pre-save middleware to set default permissions based on role
PoliceUserSchema.pre('save', function(next) {
  if (this.isNew || this.isModified('role')) {
    switch (this.role) {
      case 'officer':
        this.permissions = ['view_alerts', 'view_tourists', 'view_reports'];
        break;
      case 'supervisor':
        this.permissions = ['view_alerts', 'manage_alerts', 'view_tourists', 'view_reports', 'view_analytics'];
        break;
      case 'commander':
        this.permissions = ['view_alerts', 'manage_alerts', 'view_tourists', 'manage_tourists', 'view_reports', 'generate_reports', 'view_analytics', 'manage_geofences'];
        break;
      case 'admin':
        this.permissions = ['system_admin']; // Admin has all permissions
        break;
    }
  }
  next();
});

export default mongoose.model<IPoliceUser, IPoliceUserModel>('PoliceUser', PoliceUserSchema);