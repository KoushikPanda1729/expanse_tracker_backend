import mongoose, { Schema } from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { IUser } from '../types';

const userSchema = new Schema<IUser>({
  name: { 
    type: String, 
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [50, 'Name cannot exceed 50 characters']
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
    required: function(this: any) { return !this.googleId; },
    minlength: [6, 'Password must be at least 6 characters'],
    select: false
  },
  googleId: {
    type: String,
    unique: true,
    sparse: true
  },
  phone: { 
    type: String, 
    unique: true, 
    sparse: true,
    match: [/^[\+]?[1-9][\d]{0,15}$/, 'Please enter a valid phone number']
  },
  profileImage: { 
    type: String,
    default: null
  },
  isVerified: { 
    type: Boolean, 
    default: false 
  },
  verificationCode: { 
    type: String,
    select: false
  },
  resetPasswordToken: { 
    type: String,
    select: false
  },
  resetPasswordExpire: { 
    type: Date,
    select: false
  },
  fcmToken: { 
    type: String 
  },
  preferences: {
    currency: { 
      type: String, 
      default: 'USD',
      enum: ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'CAD', 'AUD', 'CNY']
    },
    language: { 
      type: String, 
      default: 'EN',
      enum: ['EN', 'ES', 'FR', 'DE', 'IT', 'PT', 'RU', 'JA', 'KO', 'ZH']
    },
    theme: { 
      type: String, 
      enum: ['light', 'dark', 'device'], 
      default: 'light' 
    },
    notifications: {
      expenseAlert: { 
        type: Boolean, 
        default: true 
      },
      budgetAlert: { 
        type: Boolean, 
        default: true 
      },
      tipsTricks: { 
        type: Boolean, 
        default: true 
      }
    },
    security: {
      pinEnabled: { 
        type: Boolean, 
        default: false 
      },
      fingerprintEnabled: { 
        type: Boolean, 
        default: false 
      },
      faceIdEnabled: { 
        type: Boolean, 
        default: false 
      }
    }
  },
  refreshToken: { 
    type: String,
    select: false
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  },
  updatedAt: { 
    type: Date, 
    default: Date.now 
  }
});

userSchema.pre('save', async function(next) {
  if (!this.isModified('password') || !this.password) {
    return next();
  }
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error: any) {
    next(error);
  }
});

userSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

userSchema.methods.comparePassword = async function(candidatePassword: string): Promise<boolean> {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.generateAccessToken = function(): string {
  const payload = { 
    id: this._id.toString(), 
    email: this.email, 
    name: this.name 
  };
  const secret = process.env.JWT_ACCESS_SECRET!;
  const options: any = { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m' };
  
  return jwt.sign(payload, secret, options);
};

userSchema.methods.generateRefreshToken = function(): string {
  const payload = { 
    id: this._id.toString() 
  };
  const secret = process.env.JWT_REFRESH_SECRET!;
  const options: any = { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' };
  
  return jwt.sign(payload, secret, options);
};

userSchema.index({ email: 1 });
userSchema.index({ phone: 1 });
userSchema.index({ createdAt: -1 });

export const User = mongoose.model<IUser>('User', userSchema);