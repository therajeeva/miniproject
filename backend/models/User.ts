import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  name: string;
  aadhaarOrPassport: string;
  email: string;
  password: string;
  role: 'tourist' | 'admin';
  tripItinerary: {
    destination: string;
    startDate: Date;
    endDate: Date;
    activities: string[];
    accommodations: string;
  }[];
  emergencyContacts: {
    name: string;
    phoneNumber: string;
    relationship: string;
    email?: string;
  }[];
  profilePicture?: string;
  language: string;
  blockchainId?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema: Schema = new Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  aadhaarOrPassport: {
    type: String,
    required: [true, 'Aadhaar or Passport number is required'],
    unique: true,
    trim: true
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
    minlength: [6, 'Password must be at least 6 characters']
  },
  role: {
    type: String,
    enum: ['tourist', 'admin'],
    default: 'tourist'
  },
  tripItinerary: [{
    destination: {
      type: String,
      required: true,
      trim: true
    },
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true
    },
    activities: [{
      type: String,
      trim: true
    }],
    accommodations: {
      type: String,
      trim: true
    }
  }],
  emergencyContacts: [{
    name: {
      type: String,
      required: true,
      trim: true
    },
    phoneNumber: {
      type: String,
      required: true,
      trim: true
    },
    relationship: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
    }
  }],
  profilePicture: {
    type: String,
    trim: true
  },
  language: {
    type: String,
    required: [true, 'Language preference is required'],
    default: 'en',
    trim: true
  },
  blockchainId: {
    type: String,
    trim: true,
    sparse: true // Allows multiple null values but ensures uniqueness for non-null values
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Index for faster queries
UserSchema.index({ email: 1 });
UserSchema.index({ aadhaarOrPassport: 1 });
UserSchema.index({ isActive: 1 });

// Virtual for full emergency contact count
UserSchema.virtual('emergencyContactCount').get(function(this: IUser) {
  return this.emergencyContacts?.length || 0;
});

// Pre-save middleware to hash password will be added in auth middleware

export default mongoose.model<IUser>('User', UserSchema);