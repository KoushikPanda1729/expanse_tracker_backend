import { Request } from 'express';
import { Document, ObjectId } from 'mongoose';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    name: string;
  };
}

export interface IUser extends Document {
  _id: ObjectId;
  name: string;
  email: string;
  password?: string;
  googleId?: string;
  phone?: string;
  profileImage?: string;
  isVerified: boolean;
  verificationCode?: string;
  resetPasswordToken?: string;
  resetPasswordExpire?: Date;
  fcmToken?: string;
  preferences: {
    currency: string;
    language: string;
    theme: 'light' | 'dark' | 'device';
    notifications: {
      expenseAlert: boolean;
      budgetAlert: boolean;
      tipsTricks: boolean;
    };
    security: {
      pinEnabled: boolean;
      fingerprintEnabled: boolean;
      faceIdEnabled: boolean;
    };
  };
  refreshToken?: string;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
  generateAccessToken(): string;
  generateRefreshToken(): string;
}

export interface IAccount extends Document {
  _id: ObjectId;
  userId: ObjectId;
  name: string;
  type: 'wallet' | 'bank' | 'chase' | 'paypal' | 'citi';
  balance: number;
  color?: string;
  icon?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICategory extends Document {
  _id: ObjectId;
  userId: ObjectId;
  name: string;
  type: 'income' | 'expense';
  color?: string;
  icon?: string;
  isDefault: boolean;
  createdAt: Date;
}

export interface ITransaction extends Document {
  _id: ObjectId;
  userId: ObjectId;
  accountId: ObjectId;
  categoryId: ObjectId;
  type: 'income' | 'expense' | 'transfer';
  amount: number;
  description?: string;
  date: Date;
  attachments: string[];
  isRecurring: boolean;
  recurringConfig?: {
    frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
    interval: number;
    endDate?: Date;
  };
  transferToAccountId?: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IBudget extends Document {
  _id: ObjectId;
  userId: ObjectId;
  name: string;
  amount: number;
  spent: number;
  period: 'weekly' | 'monthly' | 'yearly';
  categories: ObjectId[];
  alertThreshold: number;
  isActive: boolean;
  startDate: Date;
  endDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface INotification extends Document {
  _id: ObjectId;
  userId: ObjectId;
  title: string;
  message: string;
  type: 'budget_alert' | 'expense_alert' | 'tip' | 'system';
  isRead: boolean;
  data?: any;
  createdAt: Date;
}