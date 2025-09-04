import { Response } from 'express';
import { Category, Transaction } from '../models';
import { AuthRequest } from '../types';
import { asyncHandler } from '../middleware';

const defaultCategories = [
  // Income categories
  { name: 'Salary', type: 'income', color: '#4CAF50', icon: '💼', isDefault: true },
  { name: 'Freelance', type: 'income', color: '#2196F3', icon: '💻', isDefault: true },
  { name: 'Investment', type: 'income', color: '#FF9800', icon: '📈', isDefault: true },
  { name: 'Gift', type: 'income', color: '#E91E63', icon: '🎁', isDefault: true },
  { name: 'Other Income', type: 'income', color: '#9C27B0', icon: '💰', isDefault: true },
  
  // Expense categories
  { name: 'Food & Dining', type: 'expense', color: '#FF5722', icon: '🍽️', isDefault: true },
  { name: 'Transportation', type: 'expense', color: '#607D8B', icon: '🚗', isDefault: true },
  { name: 'Shopping', type: 'expense', color: '#E91E63', icon: '🛍️', isDefault: true },
  { name: 'Entertainment', type: 'expense', color: '#9C27B0', icon: '🎬', isDefault: true },
  { name: 'Bills & Utilities', type: 'expense', color: '#795548', icon: '💡', isDefault: true },
  { name: 'Healthcare', type: 'expense', color: '#F44336', icon: '🏥', isDefault: true },
  { name: 'Education', type: 'expense', color: '#2196F3', icon: '📚', isDefault: true },
  { name: 'Travel', type: 'expense', color: '#00BCD4', icon: '✈️', isDefault: true },
  { name: 'Home & Garden', type: 'expense', color: '#4CAF50', icon: '🏠', isDefault: true },
  { name: 'Insurance', type: 'expense', color: '#FF9800', icon: '🛡️', isDefault: true },
  { name: 'Other Expenses', type: 'expense', color: '#9E9E9E', icon: '📝', isDefault: true }
];

export const getCategories = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  const { type } = req.query;

  const filter: any = { userId };
  if (type) {
    filter.type = type;
  }

  const categories = await Category.find(filter).sort({ isDefault: -1, createdAt: 1 });

  res.json({
    success: true,
    data: {
      categories,
      total: categories.length
    }
  });
});

export const createCategory = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { name, type, color, icon } = req.body;
  const userId = req.user?.id;

  // Check if category with same name and type exists
  const existingCategory = await Category.findOne({ userId, name, type });
  if (existingCategory) {
    return res.status(400).json({
      success: false,
      message: 'Category with this name and type already exists'
    });
  }

  const category = await Category.create({
    userId,
    name,
    type,
    color,
    icon,
    isDefault: false
  });

  res.status(201).json({
    success: true,
    message: 'Category created successfully',
    data: { category }
  });
});

export const getCategory = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;

  const category = await Category.findOne({ _id: id, userId });

  if (!category) {
    return res.status(404).json({
      success: false,
      message: 'Category not found'
    });
  }

  res.json({
    success: true,
    data: { category }
  });
});

export const updateCategory = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { name, type, color, icon } = req.body;
  const userId = req.user?.id;

  const category = await Category.findOne({ _id: id, userId });

  if (!category) {
    return res.status(404).json({
      success: false,
      message: 'Category not found'
    });
  }

  // Don't allow updating default categories
  if (category.isDefault) {
    return res.status(403).json({
      success: false,
      message: 'Default categories cannot be updated'
    });
  }

  // Check if category with same name and type exists (excluding current category)
  if (name || type) {
    const newName = name || category.name;
    const newType = type || category.type;
    
    const existingCategory = await Category.findOne({ 
      userId, 
      name: newName, 
      type: newType,
      _id: { $ne: id } 
    });
    
    if (existingCategory) {
      return res.status(400).json({
        success: false,
        message: 'Category with this name and type already exists'
      });
    }
  }

  // Update category fields
  if (name) category.name = name;
  if (type) category.type = type;
  if (color) category.color = color;
  if (icon) category.icon = icon;

  await category.save();

  res.json({
    success: true,
    message: 'Category updated successfully',
    data: { category }
  });
});

export const deleteCategory = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;

  const category = await Category.findOne({ _id: id, userId });

  if (!category) {
    return res.status(404).json({
      success: false,
      message: 'Category not found'
    });
  }

  // Don't allow deleting default categories
  if (category.isDefault) {
    return res.status(403).json({
      success: false,
      message: 'Default categories cannot be deleted'
    });
  }

  // Check if category has any transactions
  const transactionCount = await Transaction.countDocuments({ categoryId: id });
  if (transactionCount > 0) {
    return res.status(400).json({
      success: false,
      message: 'Cannot delete category with existing transactions. Please reassign transactions to another category first.'
    });
  }

  await Category.findByIdAndDelete(id);

  res.json({
    success: true,
    message: 'Category deleted successfully'
  });
});

export const getDefaultCategories = asyncHandler(async (req: AuthRequest, res: Response) => {
  res.json({
    success: true,
    data: {
      categories: defaultCategories,
      total: defaultCategories.length
    }
  });
});

export const bulkCreateCategories = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { categories } = req.body;
  const userId = req.user?.id;

  if (!Array.isArray(categories) || categories.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Categories array is required and cannot be empty'
    });
  }

  if (categories.length > 50) {
    return res.status(400).json({
      success: false,
      message: 'Cannot create more than 50 categories at once'
    });
  }

  try {
    const createdCategories = [];
    const existingCategories = await Category.find({ userId });
    
    for (const catData of categories) {
      const { name, type } = catData;
      
      // Check if category already exists
      const exists = existingCategories.some(
        cat => cat.name.toLowerCase() === name.toLowerCase() && cat.type === type
      );
      
      if (!exists) {
        const category = await Category.create({
          ...catData,
          userId,
          isDefault: false
        });
        createdCategories.push(category);
      }
    }

    res.status(201).json({
      success: true,
      message: `${createdCategories.length} categories created successfully`,
      data: {
        categories: createdCategories,
        created: createdCategories.length,
        skipped: categories.length - createdCategories.length
      }
    });

  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to create categories'
    });
  }
});

export const createDefaultCategories = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;

  try {
    const existingCategories = await Category.find({ userId });
    const createdCategories = [];
    
    for (const defaultCat of defaultCategories) {
      // Check if default category already exists
      const exists = existingCategories.some(
        cat => cat.name.toLowerCase() === defaultCat.name.toLowerCase() && 
              cat.type === defaultCat.type
      );
      
      if (!exists) {
        const category = await Category.create({
          ...defaultCat,
          userId
        });
        createdCategories.push(category);
      }
    }

    res.status(201).json({
      success: true,
      message: `${createdCategories.length} default categories created successfully`,
      data: {
        categories: createdCategories,
        created: createdCategories.length,
        skipped: defaultCategories.length - createdCategories.length
      }
    });

  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to create default categories'
    });
  }
});