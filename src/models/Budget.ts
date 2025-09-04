import mongoose, { Schema } from 'mongoose';
import { IBudget } from '../types';

const budgetSchema = new Schema<IBudget>({
  userId: { 
    type: Schema.Types.ObjectId, 
    ref: 'User', 
    required: [true, 'User ID is required'],
    index: true
  },
  name: { 
    type: String, 
    required: [true, 'Budget name is required'],
    trim: true,
    maxlength: [100, 'Budget name cannot exceed 100 characters']
  },
  amount: { 
    type: Number, 
    required: [true, 'Budget amount is required'],
    min: [0.01, 'Budget amount must be greater than 0']
  },
  spent: { 
    type: Number, 
    default: 0,
    min: [0, 'Spent amount cannot be negative']
  },
  period: { 
    type: String, 
    enum: {
      values: ['weekly', 'monthly', 'yearly'],
      message: 'Budget period must be weekly, monthly, or yearly'
    }, 
    required: [true, 'Budget period is required']
  },
  categories: [{ 
    type: Schema.Types.ObjectId, 
    ref: 'Category'
  }],
  alertThreshold: { 
    type: Number, 
    default: 80,
    min: [0, 'Alert threshold cannot be negative'],
    max: [100, 'Alert threshold cannot exceed 100%']
  },
  isActive: { 
    type: Boolean, 
    default: true 
  },
  startDate: { 
    type: Date, 
    required: [true, 'Start date is required'],
    index: true
  },
  endDate: { 
    type: Date, 
    required: [true, 'End date is required'],
    index: true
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

budgetSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

budgetSchema.pre('save', function(next) {
  if (this.endDate <= this.startDate) {
    return next(new Error('End date must be after start date'));
  }
  next();
});

budgetSchema.methods.getSpentPercentage = function(): number {
  return this.amount > 0 ? (this.spent / this.amount) * 100 : 0;
};

budgetSchema.methods.isOverBudget = function(): boolean {
  return this.spent > this.amount;
};

budgetSchema.methods.shouldAlert = function(): boolean {
  const percentage = this.getSpentPercentage();
  return percentage >= this.alertThreshold;
};

budgetSchema.index({ userId: 1, name: 1 }, { unique: true });
budgetSchema.index({ userId: 1, isActive: 1 });
budgetSchema.index({ userId: 1, startDate: 1, endDate: 1 });
budgetSchema.index({ createdAt: -1 });

export const Budget = mongoose.model<IBudget>('Budget', budgetSchema);