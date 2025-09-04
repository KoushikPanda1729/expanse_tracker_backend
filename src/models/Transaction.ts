import mongoose, { Schema } from 'mongoose';
import { ITransaction } from '../types';

const transactionSchema = new Schema<ITransaction>({
  userId: { 
    type: Schema.Types.ObjectId, 
    ref: 'User', 
    required: [true, 'User ID is required'],
    index: true
  },
  accountId: { 
    type: Schema.Types.ObjectId, 
    ref: 'Account', 
    required: [true, 'Account ID is required'],
    index: true
  },
  categoryId: { 
    type: Schema.Types.ObjectId, 
    ref: 'Category', 
    required: [true, 'Category ID is required'],
    index: true
  },
  type: { 
    type: String, 
    enum: {
      values: ['income', 'expense', 'transfer'],
      message: 'Transaction type must be income, expense, or transfer'
    }, 
    required: [true, 'Transaction type is required']
  },
  amount: { 
    type: Number, 
    required: [true, 'Transaction amount is required'],
    min: [0.01, 'Amount must be greater than 0']
  },
  description: { 
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  date: { 
    type: Date, 
    required: [true, 'Transaction date is required'],
    index: true
  },
  attachments: [{
    public_id: { type: String },
    secure_url: { type: String },
    resource_type: { type: String },
    format: { type: String },
    bytes: { type: Number },
    file_type: { type: String, enum: ['image', 'document'] },
    original_name: { type: String },
    uploaded_at: { type: Date, default: Date.now }
  }],
  isRecurring: { 
    type: Boolean, 
    default: false 
  },
  recurringConfig: {
    frequency: { 
      type: String, 
      enum: ['daily', 'weekly', 'monthly', 'yearly'],
      required: function(this: ITransaction) {
        return this.isRecurring;
      }
    },
    interval: { 
      type: Number,
      min: [1, 'Interval must be at least 1'],
      required: function(this: ITransaction) {
        return this.isRecurring;
      }
    },
    endDate: { 
      type: Date 
    }
  },
  transferToAccountId: { 
    type: Schema.Types.ObjectId, 
    ref: 'Account',
    required: function(this: ITransaction) {
      return this.type === 'transfer';
    }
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

transactionSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

transactionSchema.pre('save', function(next) {
  if (this.type === 'transfer' && !this.transferToAccountId) {
    return next(new Error('Transfer transactions must have a destination account'));
  }
  
  if (this.type === 'transfer' && this.accountId.toString() === this.transferToAccountId?.toString()) {
    return next(new Error('Cannot transfer to the same account'));
  }
  
  next();
});

transactionSchema.index({ userId: 1, date: -1 });
transactionSchema.index({ userId: 1, type: 1, date: -1 });
transactionSchema.index({ userId: 1, accountId: 1, date: -1 });
transactionSchema.index({ userId: 1, categoryId: 1, date: -1 });
transactionSchema.index({ userId: 1, isRecurring: 1 });
transactionSchema.index({ createdAt: -1 });

export const Transaction = mongoose.model<ITransaction>('Transaction', transactionSchema);