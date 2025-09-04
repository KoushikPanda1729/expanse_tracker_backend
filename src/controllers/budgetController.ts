import { Response } from 'express';
import { Budget, Category, Transaction, Notification } from '../models';
import { AuthRequest } from '../types';
import { asyncHandler } from '../middleware';
import mongoose from 'mongoose';

export const getBudgets = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  const { isActive, period } = req.query;

  const filter: any = { userId };
  if (isActive !== undefined) {
    filter.isActive = isActive === 'true';
  }
  if (period) {
    filter.period = period;
  }

  const budgets = await Budget.find(filter)
    .populate('categories', 'name type color icon')
    .sort({ createdAt: -1 });

  // Calculate spent amount for each budget
  const budgetsWithSpent = await Promise.all(
    budgets.map(async (budget) => {
      const spentAmount = await calculateBudgetSpent(budget);
      budget.spent = spentAmount;
      await budget.save();
      
      return {
        ...budget.toObject(),
        spentPercentage: budget.amount > 0 ? (spentAmount / budget.amount) * 100 : 0,
        remainingAmount: Math.max(0, budget.amount - spentAmount),
        isOverBudget: spentAmount > budget.amount,
        shouldAlert: (spentAmount / budget.amount) * 100 >= budget.alertThreshold
      };
    })
  );

  res.json({
    success: true,
    data: {
      budgets: budgetsWithSpent,
      total: budgetsWithSpent.length
    }
  });
});

export const createBudget = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { name, amount, period, categories, alertThreshold, startDate, endDate } = req.body;
  const userId = req.user?.id;

  // Check if budget with same name exists
  const existingBudget = await Budget.findOne({ userId, name });
  if (existingBudget) {
    return res.status(400).json({
      success: false,
      message: 'Budget with this name already exists'
    });
  }

  // Verify categories belong to user and are expense categories
  if (categories && categories.length > 0) {
    const categoryDocs = await Category.find({ 
      _id: { $in: categories }, 
      userId,
      type: 'expense' 
    });
    
    if (categoryDocs.length !== categories.length) {
      return res.status(400).json({
        success: false,
        message: 'One or more categories not found or not expense categories'
      });
    }
  }

  const budget = await Budget.create({
    userId,
    name,
    amount,
    period,
    categories: categories || [],
    alertThreshold: alertThreshold || 80,
    startDate: new Date(startDate),
    endDate: new Date(endDate)
  });

  const populatedBudget = await Budget.findById(budget._id)
    .populate('categories', 'name type color icon');

  res.status(201).json({
    success: true,
    message: 'Budget created successfully',
    data: { budget: populatedBudget }
  });
});

export const getBudget = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;

  const budget = await Budget.findOne({ _id: id, userId })
    .populate('categories', 'name type color icon');

  if (!budget) {
    return res.status(404).json({
      success: false,
      message: 'Budget not found'
    });
  }

  // Calculate current spent amount
  const spentAmount = await calculateBudgetSpent(budget);
  budget.spent = spentAmount;
  await budget.save();

  const budgetData = {
    ...budget.toObject(),
    spentPercentage: budget.amount > 0 ? (spentAmount / budget.amount) * 100 : 0,
    remainingAmount: Math.max(0, budget.amount - spentAmount),
    isOverBudget: spentAmount > budget.amount,
    shouldAlert: (spentAmount / budget.amount) * 100 >= budget.alertThreshold
  };

  res.json({
    success: true,
    data: { budget: budgetData }
  });
});

export const updateBudget = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { name, amount, period, categories, alertThreshold, startDate, endDate, isActive } = req.body;
  const userId = req.user?.id;

  const budget = await Budget.findOne({ _id: id, userId });

  if (!budget) {
    return res.status(404).json({
      success: false,
      message: 'Budget not found'
    });
  }

  // Check if budget with same name exists (excluding current budget)
  if (name && name !== budget.name) {
    const existingBudget = await Budget.findOne({ 
      userId, 
      name, 
      _id: { $ne: id } 
    });
    if (existingBudget) {
      return res.status(400).json({
        success: false,
        message: 'Budget with this name already exists'
      });
    }
  }

  // Verify categories belong to user and are expense categories
  if (categories && categories.length > 0) {
    const categoryDocs = await Category.find({ 
      _id: { $in: categories }, 
      userId,
      type: 'expense' 
    });
    
    if (categoryDocs.length !== categories.length) {
      return res.status(400).json({
        success: false,
        message: 'One or more categories not found or not expense categories'
      });
    }
  }

  // Update budget fields
  if (name) budget.name = name;
  if (amount) budget.amount = amount;
  if (period) budget.period = period;
  if (categories) budget.categories = categories;
  if (alertThreshold !== undefined) budget.alertThreshold = alertThreshold;
  if (startDate) budget.startDate = new Date(startDate);
  if (endDate) budget.endDate = new Date(endDate);
  if (isActive !== undefined) budget.isActive = isActive;

  await budget.save();

  const populatedBudget = await Budget.findById(id)
    .populate('categories', 'name type color icon');

  res.json({
    success: true,
    message: 'Budget updated successfully',
    data: { budget: populatedBudget }
  });
});

export const deleteBudget = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;

  const budget = await Budget.findOne({ _id: id, userId });

  if (!budget) {
    return res.status(404).json({
      success: false,
      message: 'Budget not found'
    });
  }

  await Budget.findByIdAndDelete(id);

  res.json({
    success: true,
    message: 'Budget deleted successfully'
  });
});

export const getBudgetProgress = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;

  const budget = await Budget.findOne({ _id: id, userId })
    .populate('categories', 'name type color icon');

  if (!budget) {
    return res.status(404).json({
      success: false,
      message: 'Budget not found'
    });
  }

  // Get transactions for this budget period and categories
  const transactions = await Transaction.find({
    userId,
    type: 'expense',
    categoryId: { $in: budget.categories.length > 0 ? budget.categories : [] },
    date: { $gte: budget.startDate, $lte: budget.endDate }
  })
  .populate('categoryId', 'name color icon')
  .populate('accountId', 'name type')
  .sort({ date: -1 });

  const totalSpent = transactions.reduce((sum, tx) => sum + tx.amount, 0);
  
  // Group spending by category
  const categorySpending = budget.categories.map((category: any) => {
    const categoryTransactions = transactions.filter(
      tx => (tx.categoryId as any)._id.toString() === category._id.toString()
    );
    const spent = categoryTransactions.reduce((sum, tx) => sum + tx.amount, 0);
    
    return {
      category: {
        id: category._id.toString(),
        name: category.name,
        color: category.color,
        icon: category.icon
      },
      spent,
      transactionCount: categoryTransactions.length,
      transactions: categoryTransactions.slice(0, 5) // Recent 5 transactions
    };
  });

  // Group spending by day for chart data
  const dailySpending = transactions.reduce((acc: any, tx) => {
    const date = tx.date.toISOString().split('T')[0];
    acc[date] = (acc[date] || 0) + tx.amount;
    return acc;
  }, {});

  const dailyData = Object.entries(dailySpending).map(([date, amount]) => ({
    date,
    amount
  })).sort((a, b) => a.date.localeCompare(b.date));

  // Update budget spent amount
  budget.spent = totalSpent;
  await budget.save();

  const progressData = {
    budget: {
      id: budget._id,
      name: budget.name,
      amount: budget.amount,
      spent: totalSpent,
      remaining: Math.max(0, budget.amount - totalSpent),
      spentPercentage: budget.amount > 0 ? (totalSpent / budget.amount) * 100 : 0,
      period: budget.period,
      startDate: budget.startDate,
      endDate: budget.endDate,
      alertThreshold: budget.alertThreshold,
      isOverBudget: totalSpent > budget.amount,
      shouldAlert: (totalSpent / budget.amount) * 100 >= budget.alertThreshold
    },
    categorySpending,
    dailySpending: dailyData,
    recentTransactions: transactions.slice(0, 10),
    totalTransactions: transactions.length
  };

  res.json({
    success: true,
    data: progressData
  });
});

export const getBudgetAlerts = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;

  const activeBudgets = await Budget.find({ userId, isActive: true })
    .populate('categories', 'name type color icon');

  const alerts = [];

  for (const budget of activeBudgets) {
    const spentAmount = await calculateBudgetSpent(budget);
    const spentPercentage = budget.amount > 0 ? (spentAmount / budget.amount) * 100 : 0;

    if (spentPercentage >= budget.alertThreshold) {
      alerts.push({
        budget: {
          id: budget._id,
          name: budget.name,
          amount: budget.amount,
          spent: spentAmount,
          spentPercentage,
          alertThreshold: budget.alertThreshold,
          isOverBudget: spentAmount > budget.amount
        },
        severity: spentAmount > budget.amount ? 'critical' : 'warning',
        message: spentAmount > budget.amount 
          ? `Budget "${budget.name}" is over budget by $${(spentAmount - budget.amount).toFixed(2)}`
          : `Budget "${budget.name}" is ${spentPercentage.toFixed(1)}% used`
      });
    }
  }

  res.json({
    success: true,
    data: {
      alerts,
      count: alerts.length
    }
  });
});

export const resetBudget = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;

  const budget = await Budget.findOne({ _id: id, userId });

  if (!budget) {
    return res.status(404).json({
      success: false,
      message: 'Budget not found'
    });
  }

  budget.spent = 0;
  await budget.save();

  res.json({
    success: true,
    message: 'Budget reset successfully',
    data: { budget }
  });
});

// Helper function to calculate budget spent amount
const calculateBudgetSpent = async (budget: any): Promise<number> => {
  const filter: any = {
    userId: budget.userId,
    type: 'expense',
    date: { $gte: budget.startDate, $lte: budget.endDate }
  };

  // If budget has specific categories, filter by them
  if (budget.categories.length > 0) {
    filter.categoryId = { $in: budget.categories };
  }

  const transactions = await Transaction.find(filter);
  return transactions.reduce((total, tx) => total + tx.amount, 0);
};