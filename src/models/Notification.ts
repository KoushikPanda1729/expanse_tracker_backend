import mongoose, { Schema } from 'mongoose';
import { INotification } from '../types';

const notificationSchema = new Schema<INotification>({
  userId: { 
    type: Schema.Types.ObjectId, 
    ref: 'User', 
    required: [true, 'User ID is required'],
    index: true
  },
  title: { 
    type: String, 
    required: [true, 'Notification title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  message: { 
    type: String, 
    required: [true, 'Notification message is required'],
    trim: true,
    maxlength: [1000, 'Message cannot exceed 1000 characters']
  },
  type: { 
    type: String, 
    enum: {
      values: ['budget_alert', 'expense_alert', 'tip', 'system'],
      message: 'Invalid notification type'
    }, 
    required: [true, 'Notification type is required'],
    index: true
  },
  isRead: { 
    type: Boolean, 
    default: false,
    index: true
  },
  data: { 
    type: Schema.Types.Mixed 
  },
  createdAt: { 
    type: Date, 
    default: Date.now,
    index: true
  }
});

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, type: 1, createdAt: -1 });
notificationSchema.index({ createdAt: -1 });

export const Notification = mongoose.model<INotification>('Notification', notificationSchema);