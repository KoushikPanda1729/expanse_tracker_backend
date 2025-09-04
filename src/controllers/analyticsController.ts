import { Response } from 'express';
import { Transaction, Account, Category, Budget } from '../models';
import { AuthRequest } from '../types';
import { asyncHandler } from '../middleware';
import mongoose from 'mongoose';

export const getDashboard = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  const { period = '30d' } = req.query;

  // Calculate date range
  const endDate = new Date();
  const startDate = new Date();
  
  switch (period) {
    case '7d':
      startDate.setDate(endDate.getDate() - 7);
      break;
    case '30d':
      startDate.setDate(endDate.getDate() - 30);
      break;
    case '90d':
      startDate.setDate(endDate.getDate() - 90);
      break;
    case '1y':
      startDate.setFullYear(endDate.getFullYear() - 1);
      break;
    default:
      startDate.setDate(endDate.getDate() - 30);
  }

  // Get all user data in parallel
  const [
    accounts,
    totalIncomeResult,
    totalExpenseResult,
    recentTransactions,
    categoryBreakdown,
    budgetProgress
  ] = await Promise.all([
    // Total balance across all accounts
    Account.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId), isActive: true } },
      { $group: { _id: null, totalBalance: { $sum: '$balance' }, accountCount: { $sum: 1 } } }
    ]),
    
    // Total income for period
    Transaction.aggregate([
      { 
        $match: { 
          userId: new mongoose.Types.ObjectId(userId),
          type: 'income',
          date: { $gte: startDate, $lte: endDate }
        } 
      },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
    ]),
    
    // Total expenses for period
    Transaction.aggregate([
      { 
        $match: { 
          userId: new mongoose.Types.ObjectId(userId),
          type: 'expense',
          date: { $gte: startDate, $lte: endDate }
        } 
      },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
    ]),
    
    // Recent transactions
    Transaction.find({ userId, date: { $gte: startDate, $lte: endDate } })
      .populate('accountId', 'name type color')
      .populate('categoryId', 'name type color icon')
      .sort({ date: -1 })
      .limit(10),
      
    // Category breakdown for expenses
    Transaction.aggregate([
      { 
        $match: { 
          userId: new mongoose.Types.ObjectId(userId),
          type: 'expense',
          date: { $gte: startDate, $lte: endDate }
        } 
      },
      { 
        $group: { 
          _id: '$categoryId', 
          total: { $sum: '$amount' }, 
          count: { $sum: 1 } 
        } 
      },
      { $sort: { total: -1 } },
      { $limit: 10 },
      { 
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'category'
        }
      }
    ]),
    
    // Budget progress
    Budget.find({ userId, isActive: true })
      .populate('categories', 'name color')
  ]);

  const totalBalance = accounts[0]?.totalBalance || 0;
  const accountCount = accounts[0]?.accountCount || 0;
  const totalIncome = totalIncomeResult[0]?.total || 0;
  const totalExpenses = totalExpenseResult[0]?.total || 0;
  const netSavings = totalIncome - totalExpenses;
  const savingsRate = totalIncome > 0 ? (netSavings / totalIncome) * 100 : 0;

  // Format category breakdown
  const formattedCategoryBreakdown = categoryBreakdown.map((item: any) => ({
    category: item.category[0],
    amount: item.total,
    count: item.count,
    percentage: totalExpenses > 0 ? (item.total / totalExpenses) * 100 : 0
  }));

  // Calculate budget progress
  const budgetData = await Promise.all(
    budgetProgress.map(async (budget: any) => {
      const spent = await Transaction.aggregate([
        {
          $match: {
            userId: new mongoose.Types.ObjectId(userId),
            type: 'expense',
            categoryId: { $in: budget.categories.length > 0 ? budget.categories.map((c: any) => c._id) : [] },
            date: { $gte: budget.startDate, $lte: budget.endDate }
          }
        },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]);
      
      const spentAmount = spent[0]?.total || 0;
      return {
        id: budget._id,
        name: budget.name,
        amount: budget.amount,
        spent: spentAmount,
        percentage: budget.amount > 0 ? (spentAmount / budget.amount) * 100 : 0,
        isOverBudget: spentAmount > budget.amount
      };
    })
  );

  res.json({
    success: true,
    data: {
      overview: {
        totalBalance,
        accountCount,
        totalIncome,
        totalExpenses,
        netSavings,
        savingsRate
      },
      categoryBreakdown: formattedCategoryBreakdown,
      recentTransactions,
      budgetProgress: budgetData,
      period,
      dateRange: {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString()
      }
    }
  });
});

export const getSpendingSummary = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  const { period = '30d', groupBy = 'day' } = req.query;

  // Calculate date range
  const endDate = new Date();
  const startDate = new Date();
  
  switch (period) {
    case '7d':
      startDate.setDate(endDate.getDate() - 7);
      break;
    case '30d':
      startDate.setDate(endDate.getDate() - 30);
      break;
    case '90d':
      startDate.setDate(endDate.getDate() - 90);
      break;
    case '1y':
      startDate.setFullYear(endDate.getFullYear() - 1);
      break;
    default:
      startDate.setDate(endDate.getDate() - 30);
  }

  // Group by format based on period
  let dateFormat;
  switch (groupBy) {
    case 'day':
      dateFormat = '%Y-%m-%d';
      break;
    case 'week':
      dateFormat = '%Y-%U';
      break;
    case 'month':
      dateFormat = '%Y-%m';
      break;
    case 'year':
      dateFormat = '%Y';
      break;
    default:
      dateFormat = '%Y-%m-%d';
  }

  const spendingData = await Transaction.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
        type: 'expense',
        date: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: { $dateToString: { format: dateFormat, date: '$date' } },
        amount: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    },
    { $sort: { '_id': 1 } }
  ]);

  const totalSpent = spendingData.reduce((sum, item) => sum + item.amount, 0);
  const avgDailySpending = spendingData.length > 0 ? totalSpent / spendingData.length : 0;

  res.json({
    success: true,
    data: {
      spendingData: spendingData.map(item => ({
        date: item._id,
        amount: item.amount,
        count: item.count
      })),
      summary: {
        totalSpent,
        avgDailySpending,
        dataPoints: spendingData.length
      },
      period,
      groupBy
    }
  });
});

export const getIncomeSummary = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  const { period = '30d', groupBy = 'day' } = req.query;

  // Calculate date range
  const endDate = new Date();
  const startDate = new Date();
  
  switch (period) {
    case '7d':
      startDate.setDate(endDate.getDate() - 7);
      break;
    case '30d':
      startDate.setDate(endDate.getDate() - 30);
      break;
    case '90d':
      startDate.setDate(endDate.getDate() - 90);
      break;
    case '1y':
      startDate.setFullYear(endDate.getFullYear() - 1);
      break;
    default:
      startDate.setDate(endDate.getDate() - 30);
  }

  // Group by format based on period
  let dateFormat;
  switch (groupBy) {
    case 'day':
      dateFormat = '%Y-%m-%d';
      break;
    case 'week':
      dateFormat = '%Y-%U';
      break;
    case 'month':
      dateFormat = '%Y-%m';
      break;
    case 'year':
      dateFormat = '%Y';
      break;
    default:
      dateFormat = '%Y-%m-%d';
  }

  const incomeData = await Transaction.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
        type: 'income',
        date: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: { $dateToString: { format: dateFormat, date: '$date' } },
        amount: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    },
    { $sort: { '_id': 1 } }
  ]);

  const totalIncome = incomeData.reduce((sum, item) => sum + item.amount, 0);
  const avgDailyIncome = incomeData.length > 0 ? totalIncome / incomeData.length : 0;

  res.json({
    success: true,
    data: {
      incomeData: incomeData.map(item => ({
        date: item._id,
        amount: item.amount,
        count: item.count
      })),
      summary: {
        totalIncome,
        avgDailyIncome,
        dataPoints: incomeData.length
      },
      period,
      groupBy
    }
  });
});

export const getCategoryBreakdown = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  const { period = '30d', type = 'expense' } = req.query;

  // Calculate date range
  const endDate = new Date();
  const startDate = new Date();
  
  switch (period) {
    case '7d':
      startDate.setDate(endDate.getDate() - 7);
      break;
    case '30d':
      startDate.setDate(endDate.getDate() - 30);
      break;
    case '90d':
      startDate.setDate(endDate.getDate() - 90);
      break;
    case '1y':
      startDate.setFullYear(endDate.getFullYear() - 1);
      break;
    default:
      startDate.setDate(endDate.getDate() - 30);
  }

  const categoryData = await Transaction.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
        type: type,
        date: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: '$categoryId',
        amount: { $sum: '$amount' },
        count: { $sum: 1 },
        avgAmount: { $avg: '$amount' }
      }
    },
    { $sort: { amount: -1 } },
    {
      $lookup: {
        from: 'categories',
        localField: '_id',
        foreignField: '_id',
        as: 'category'
      }
    },
    { $unwind: '$category' }
  ]);

  const totalAmount = categoryData.reduce((sum, item) => sum + item.amount, 0);

  const formattedData = categoryData.map((item: any) => ({
    category: {
      id: item.category._id,
      name: item.category.name,
      color: item.category.color,
      icon: item.category.icon
    },
    amount: item.amount,
    count: item.count,
    avgAmount: item.avgAmount,
    percentage: totalAmount > 0 ? (item.amount / totalAmount) * 100 : 0
  }));

  res.json({
    success: true,
    data: {
      categories: formattedData,
      summary: {
        totalAmount,
        categoryCount: formattedData.length,
        topCategory: formattedData[0]?.category?.name || null
      },
      period,
      type
    }
  });
});

export const getTrends = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  const { period = '90d' } = req.query;

  // Calculate date range
  const endDate = new Date();
  const startDate = new Date();
  
  switch (period) {
    case '30d':
      startDate.setDate(endDate.getDate() - 30);
      break;
    case '90d':
      startDate.setDate(endDate.getDate() - 90);
      break;
    case '6m':
      startDate.setMonth(endDate.getMonth() - 6);
      break;
    case '1y':
      startDate.setFullYear(endDate.getFullYear() - 1);
      break;
    default:
      startDate.setDate(endDate.getDate() - 90);
  }

  // Monthly trends
  const monthlyTrends = await Transaction.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
        date: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: {
          month: { $dateToString: { format: '%Y-%m', date: '$date' } },
          type: '$type'
        },
        amount: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    },
    { $sort: { '_id.month': 1 } }
  ]);

  // Process trends data
  const trendsMap = new Map();
  monthlyTrends.forEach((item: any) => {
    const month = item._id.month;
    if (!trendsMap.has(month)) {
      trendsMap.set(month, { month, income: 0, expense: 0 });
    }
    const monthData = trendsMap.get(month);
    if (item._id.type === 'income') {
      monthData.income = item.amount;
    } else if (item._id.type === 'expense') {
      monthData.expense = item.amount;
    }
  });

  const trends = Array.from(trendsMap.values()).map((item: any) => ({
    ...item,
    netSavings: item.income - item.expense,
    savingsRate: item.income > 0 ? ((item.income - item.expense) / item.income) * 100 : 0
  }));

  // Calculate growth rates
  const growthRates = {
    income: calculateGrowthRate(trends.map(t => t.income)),
    expense: calculateGrowthRate(trends.map(t => t.expense)),
    netSavings: calculateGrowthRate(trends.map(t => t.netSavings))
  };

  res.json({
    success: true,
    data: {
      trends,
      growthRates,
      period,
      totalMonths: trends.length
    }
  });
});

export const getFinancialHealth = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  
  // Get data for the last 30 days and previous 30 days for comparison
  const currentEndDate = new Date();
  const currentStartDate = new Date();
  currentStartDate.setDate(currentEndDate.getDate() - 30);
  
  const previousEndDate = new Date(currentStartDate);
  const previousStartDate = new Date();
  previousStartDate.setDate(previousEndDate.getDate() - 30);

  const [currentData, previousData, accounts, budgets] = await Promise.all([
    // Current period data
    Transaction.aggregate([
      {
        $match: {
          userId: new mongoose.Types.ObjectId(userId),
          date: { $gte: currentStartDate, $lte: currentEndDate }
        }
      },
      {
        $group: {
          _id: '$type',
          amount: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]),
    
    // Previous period data for comparison
    Transaction.aggregate([
      {
        $match: {
          userId: new mongoose.Types.ObjectId(userId),
          date: { $gte: previousStartDate, $lte: previousEndDate }
        }
      },
      {
        $group: {
          _id: '$type',
          amount: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]),
    
    // Account balances
    Account.find({ userId, isActive: true }),
    
    // Budget performance
    Budget.find({ userId, isActive: true })
  ]);

  // Process current and previous data
  const current = { income: 0, expense: 0 };
  const previous = { income: 0, expense: 0 };

  currentData.forEach((item: any) => {
    if (item._id === 'income') current.income = item.amount;
    if (item._id === 'expense') current.expense = item.amount;
  });

  previousData.forEach((item: any) => {
    if (item._id === 'income') previous.income = item.amount;
    if (item._id === 'expense') previous.expense = item.amount;
  });

  // Calculate metrics
  const totalBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);
  const currentNetSavings = current.income - current.expense;
  const currentSavingsRate = current.income > 0 ? (currentNetSavings / current.income) * 100 : 0;
  
  // Calculate changes
  const incomeChange = previous.income > 0 ? ((current.income - previous.income) / previous.income) * 100 : 0;
  const expenseChange = previous.expense > 0 ? ((current.expense - previous.expense) / previous.expense) * 100 : 0;
  const netSavingsChange = previous.income - previous.expense !== 0 ? 
    ((currentNetSavings - (previous.income - previous.expense)) / Math.abs(previous.income - previous.expense)) * 100 : 0;

  // Budget performance
  const budgetPerformance = budgets.map(budget => ({
    name: budget.name,
    amount: budget.amount,
    spent: budget.spent,
    percentage: budget.amount > 0 ? (budget.spent / budget.amount) * 100 : 0,
    status: budget.spent > budget.amount ? 'over' : budget.spent > budget.amount * 0.8 ? 'warning' : 'good'
  }));

  // Calculate health score (0-100)
  let healthScore = 50; // Base score
  
  // Positive factors
  if (currentSavingsRate > 20) healthScore += 20;
  else if (currentSavingsRate > 10) healthScore += 10;
  else if (currentSavingsRate > 0) healthScore += 5;
  
  if (totalBalance > current.expense * 3) healthScore += 15; // 3 months emergency fund
  else if (totalBalance > current.expense) healthScore += 10;
  
  if (incomeChange > 0) healthScore += 10;
  if (expenseChange < 0) healthScore += 10;
  
  // Budget adherence
  const overBudgetCount = budgetPerformance.filter(b => b.status === 'over').length;
  if (overBudgetCount === 0) healthScore += 10;
  else healthScore -= overBudgetCount * 5;
  
  // Negative factors
  if (currentSavingsRate < 0) healthScore -= 20;
  if (expenseChange > 20) healthScore -= 10;
  
  healthScore = Math.max(0, Math.min(100, healthScore));

  res.json({
    success: true,
    data: {
      healthScore,
      currentPeriod: {
        income: current.income,
        expense: current.expense,
        netSavings: currentNetSavings,
        savingsRate: currentSavingsRate
      },
      changes: {
        income: incomeChange,
        expense: expenseChange,
        netSavings: netSavingsChange
      },
      balances: {
        total: totalBalance,
        accounts: accounts.map(acc => ({
          name: acc.name,
          type: acc.type,
          balance: acc.balance
        }))
      },
      budgetPerformance,
      recommendations: generateRecommendations(healthScore, currentSavingsRate, overBudgetCount)
    }
  });
});

export const getCashFlow = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  const { period = '90d', groupBy = 'week' } = req.query;

  // Calculate date range
  const endDate = new Date();
  const startDate = new Date();
  
  switch (period) {
    case '30d':
      startDate.setDate(endDate.getDate() - 30);
      break;
    case '90d':
      startDate.setDate(endDate.getDate() - 90);
      break;
    case '6m':
      startDate.setMonth(endDate.getMonth() - 6);
      break;
    case '1y':
      startDate.setFullYear(endDate.getFullYear() - 1);
      break;
    default:
      startDate.setDate(endDate.getDate() - 90);
  }

  // Group by format
  let dateFormat;
  switch (groupBy) {
    case 'day':
      dateFormat = '%Y-%m-%d';
      break;
    case 'week':
      dateFormat = '%Y-%U';
      break;
    case 'month':
      dateFormat = '%Y-%m';
      break;
    default:
      dateFormat = '%Y-%U';
  }

  const cashFlowData = await Transaction.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
        date: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: {
          period: { $dateToString: { format: dateFormat, date: '$date' } },
          type: '$type'
        },
        amount: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    },
    { $sort: { '_id.period': 1 } }
  ]);

  // Process cash flow data
  const cashFlowMap = new Map();
  cashFlowData.forEach((item: any) => {
    const period = item._id.period;
    if (!cashFlowMap.has(period)) {
      cashFlowMap.set(period, { period, income: 0, expense: 0, transfer: 0 });
    }
    const periodData = cashFlowMap.get(period);
    periodData[item._id.type] = item.amount;
  });

  let runningBalance = 0;
  const cashFlow = Array.from(cashFlowMap.values()).map((item: any) => {
    const netFlow = item.income - item.expense;
    runningBalance += netFlow;
    
    return {
      ...item,
      netFlow,
      runningBalance
    };
  });

  res.json({
    success: true,
    data: {
      cashFlow,
      summary: {
        totalInflow: cashFlow.reduce((sum, item) => sum + item.income, 0),
        totalOutflow: cashFlow.reduce((sum, item) => sum + item.expense, 0),
        netCashFlow: runningBalance,
        periods: cashFlow.length
      },
      period,
      groupBy
    }
  });
});

// Helper functions
const calculateGrowthRate = (values: number[]): number => {
  if (values.length < 2) return 0;
  const firstValue = values[0] || 0;
  const lastValue = values[values.length - 1] || 0;
  return firstValue !== 0 ? ((lastValue - firstValue) / Math.abs(firstValue)) * 100 : 0;
};

const generateRecommendations = (healthScore: number, savingsRate: number, overBudgetCount: number): string[] => {
  const recommendations = [];
  
  if (healthScore < 50) {
    recommendations.push('Your financial health needs attention. Focus on improving your savings rate and budget adherence.');
  }
  
  if (savingsRate < 10) {
    recommendations.push('Try to save at least 10-20% of your income. Consider reducing unnecessary expenses.');
  }
  
  if (overBudgetCount > 0) {
    recommendations.push('You\'re over budget in some categories. Review and adjust your spending habits.');
  }
  
  if (savingsRate > 20) {
    recommendations.push('Great job on saving! Consider investing your surplus for long-term growth.');
  }
  
  if (recommendations.length === 0) {
    recommendations.push('Your financial health looks good! Keep up the good work.');
  }
  
  return recommendations;
};