import mongoose, { Schema } from 'mongoose';
import { IAccount } from '../types';

const accountSchema = new Schema<IAccount>({
  userId: { 
    type: Schema.Types.ObjectId, 
    ref: 'User', 
    required: [true, 'User ID is required'],
    index: true
  },
  name: { 
    type: String, 
    required: [true, 'Account name is required'],
    trim: true,
    maxlength: [50, 'Account name cannot exceed 50 characters']
  },
  type: { 
    type: String, 
    enum: {
      values: ['wallet', 'bank', 'chase', 'paypal', 'citi'],
      message: 'Invalid account type'
    }, 
    required: [true, 'Account type is required']
  },
  balance: { 
    type: Number, 
    default: 0,
    min: [0, 'Balance cannot be negative']
  },
  color: { 
    type: String,
    match: [/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, 'Color must be a valid hex color']
  },
  icon: { 
    type: String,
    maxlength: [100, 'Icon name cannot exceed 100 characters']
  },
  isActive: { 
    type: Boolean, 
    default: true 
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

accountSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

accountSchema.index({ userId: 1, name: 1 }, { unique: true });
accountSchema.index({ userId: 1, isActive: 1 });
accountSchema.index({ createdAt: -1 });

export const Account = mongoose.model<IAccount>('Account', accountSchema);