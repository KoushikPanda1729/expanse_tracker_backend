import { Response } from 'express';
import { Account, Transaction } from '../models';
import { AuthRequest } from '../types';
import { asyncHandler } from '../middleware';
import { createNotification } from './notificationController';
import mongoose from 'mongoose';

export const getAccounts = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  const { isActive } = req.query;

  const filter: any = { userId };
  if (isActive !== undefined) {
    filter.isActive = isActive === 'true';
  }

  const accounts = await Account.find(filter).sort({ createdAt: -1 });

  res.json({
    success: true,
    data: {
      accounts,
      total: accounts.length
    }
  });
});

export const createAccount = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { name, type, balance, color, icon } = req.body;
  const userId = req.user?.id;

  // Check if account with same name exists
  const existingAccount = await Account.findOne({ userId, name });
  if (existingAccount) {
    return res.status(400).json({
      success: false,
      message: 'Account with this name already exists'
    });
  }

  const account = await Account.create({
    userId,
    name,
    type,
    balance: balance || 0,
    color,
    icon
  });

  // Create notification for account creation
  try {
    await createNotification(
      userId!,
      'New Account Created',
      `Your ${account.type} account "${account.name}" has been successfully created with a balance of $${account.balance.toFixed(2)}.`,
      'system',
      {
        accountId: account._id,
        accountName: account.name,
        accountType: account.type,
        initialBalance: account.balance
      }
    );
  } catch (notificationError) {
    console.error('Failed to create account notification:', notificationError);
    // Don't fail the account creation if notification fails
  }

  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    data: { account }
  });
});

export const getAccount = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;

  const account = await Account.findOne({ _id: id, userId });

  if (!account) {
    return res.status(404).json({
      success: false,
      message: 'Account not found'
    });
  }

  res.json({
    success: true,
    data: { account }
  });
});

export const updateAccount = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { name, type, balance, color, icon, isActive } = req.body;
  const userId = req.user?.id;

  const account = await Account.findOne({ _id: id, userId });

  if (!account) {
    return res.status(404).json({
      success: false,
      message: 'Account not found'
    });
  }

  // Check if account with same name exists (excluding current account)
  if (name && name !== account.name) {
    const existingAccount = await Account.findOne({ 
      userId, 
      name, 
      _id: { $ne: id } 
    });
    if (existingAccount) {
      return res.status(400).json({
        success: false,
        message: 'Account with this name already exists'
      });
    }
  }

  // Update account fields
  if (name) account.name = name;
  if (type) account.type = type;
  if (balance !== undefined) account.balance = balance;
  if (color) account.color = color;
  if (icon) account.icon = icon;
  if (isActive !== undefined) account.isActive = isActive;

  await account.save();

  res.json({
    success: true,
    message: 'Account updated successfully',
    data: { account }
  });
});

export const deleteAccount = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;

  const account = await Account.findOne({ _id: id, userId });

  if (!account) {
    return res.status(404).json({
      success: false,
      message: 'Account not found'
    });
  }

  // Check if account has any transactions
  const transactionCount = await Transaction.countDocuments({
    $or: [
      { accountId: id },
      { transferToAccountId: id }
    ]
  });

  if (transactionCount > 0) {
    return res.status(400).json({
      success: false,
      message: 'Cannot delete account with existing transactions. Please delete transactions first or deactivate the account.'
    });
  }

  await Account.findByIdAndDelete(id);

  res.json({
    success: true,
    message: 'Account deleted successfully'
  });
});

export const getAccountTransactions = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;
  const { 
    page = 1, 
    limit = 20, 
    startDate, 
    endDate, 
    type,
    sortBy = 'date',
    sortOrder = 'desc'
  } = req.query;

  // Verify account belongs to user
  const account = await Account.findOne({ _id: id, userId });
  if (!account) {
    return res.status(404).json({
      success: false,
      message: 'Account not found'
    });
  }

  // Build filter
  const filter: any = {
    $or: [
      { accountId: id },
      { transferToAccountId: id }
    ]
  };

  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = new Date(startDate as string);
    if (endDate) filter.date.$lte = new Date(endDate as string);
  }

  if (type) {
    filter.type = type;
  }

  // Build sort
  const sort: any = {};
  sort[sortBy as string] = sortOrder === 'asc' ? 1 : -1;

  // Pagination
  const pageNum = parseInt(page as string);
  const limitNum = parseInt(limit as string);
  const skip = (pageNum - 1) * limitNum;

  const [transactions, total] = await Promise.all([
    Transaction.find(filter)
      .populate('categoryId', 'name type color icon')
      .populate('accountId', 'name type')
      .populate('transferToAccountId', 'name type')
      .sort(sort)
      .skip(skip)
      .limit(limitNum),
    Transaction.countDocuments(filter)
  ]);

  res.json({
    success: true,
    data: {
      transactions,
      pagination: {
        current: pageNum,
        total: Math.ceil(total / limitNum),
        count: transactions.length,
        totalRecords: total
      }
    }
  });
});

export const getAccountBalanceHistory = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;
  const { period = '30d' } = req.query;

  // Verify account belongs to user
  const account = await Account.findOne({ _id: id, userId });
  if (!account) {
    return res.status(404).json({
      success: false,
      message: 'Account not found'
    });
  }

  // Calculate date range based on period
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

  // Get transactions for the period
  const transactions = await Transaction.find({
    $or: [
      { accountId: id },
      { transferToAccountId: id }
    ],
    date: { $gte: startDate, $lte: endDate }
  }).sort({ date: 1 });

  // Calculate balance history
  const balanceHistory: { date: string; balance: number }[] = [];
  let currentBalance = account.balance;

  // Start with current balance and work backwards
  const transactionsReversed = [...transactions].reverse();
  
  for (const transaction of transactionsReversed) {
    if (transaction.accountId.toString() === id) {
      // Transaction from this account
      if (transaction.type === 'income') {
        currentBalance -= transaction.amount;
      } else if (transaction.type === 'expense') {
        currentBalance += transaction.amount;
      } else if (transaction.type === 'transfer') {
        currentBalance += transaction.amount;
      }
    } else if (transaction.transferToAccountId?.toString() === id) {
      // Transfer to this account
      currentBalance -= transaction.amount;
    }
  }

  // Now work forward to build history
  let balance = currentBalance;
  balanceHistory.push({
    date: startDate.toISOString().split('T')[0],
    balance
  });

  for (const transaction of transactions) {
    if (transaction.accountId.toString() === id) {
      // Transaction from this account
      if (transaction.type === 'income') {
        balance += transaction.amount;
      } else if (transaction.type === 'expense') {
        balance -= transaction.amount;
      } else if (transaction.type === 'transfer') {
        balance -= transaction.amount;
      }
    } else if (transaction.transferToAccountId?.toString() === id) {
      // Transfer to this account
      balance += transaction.amount;
    }

    balanceHistory.push({
      date: transaction.date.toISOString().split('T')[0],
      balance
    });
  }

  res.json({
    success: true,
    data: {
      account: {
        id: account._id,
        name: account.name,
        currentBalance: account.balance
      },
      balanceHistory,
      period
    }
  });
});