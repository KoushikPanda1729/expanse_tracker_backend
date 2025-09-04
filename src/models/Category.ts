import mongoose, { Schema } from 'mongoose';
import { ICategory } from '../types';

const categorySchema = new Schema<ICategory>({
  userId: { 
    type: Schema.Types.ObjectId, 
    ref: 'User', 
    required: [true, 'User ID is required'],
    index: true
  },
  name: { 
    type: String, 
    required: [true, 'Category name is required'],
    trim: true,
    maxlength: [50, 'Category name cannot exceed 50 characters']
  },
  type: { 
    type: String, 
    enum: {
      values: ['income', 'expense'],
      message: 'Category type must be either income or expense'
    }, 
    required: [true, 'Category type is required']
  },
  color: { 
    type: String,
    match: [/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, 'Color must be a valid hex color']
  },
  icon: { 
    type: String,
    maxlength: [100, 'Icon name cannot exceed 100 characters']
  },
  isDefault: { 
    type: Boolean, 
    default: false 
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

categorySchema.index({ userId: 1, name: 1, type: 1 }, { unique: true });
categorySchema.index({ userId: 1, type: 1 });
categorySchema.index({ userId: 1, isDefault: 1 });
categorySchema.index({ createdAt: -1 });

export const Category = mongoose.model<ICategory>('Category', categorySchema);