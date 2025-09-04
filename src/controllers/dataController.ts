import { Response } from 'express';
import { User, Account, Category, Transaction, Budget, Notification } from '../models';
import { AuthRequest } from '../types';
import { asyncHandler } from '../middleware';
import fs from 'fs';
import path from 'path';
import { Parser } from 'json2csv';

export const exportData = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { format = 'json', dataTypes } = req.body;
  const userId = req.user?.id;

  if (!['json', 'csv'].includes(format)) {
    return res.status(400).json({
      success: false,
      message: 'Supported formats: json, csv'
    });
  }

  const exportData: any = {
    exportDate: new Date().toISOString(),
    userId
  };

  // Get user profile
  const user = await User.findById(userId);
  if (user) {
    exportData.user = {
      name: user.name,
      email: user.email,
      phone: user.phone,
      preferences: user.preferences,
      createdAt: user.createdAt
    };
  }

  // Export accounts if requested
  if (!dataTypes || dataTypes.includes('accounts')) {
    exportData.accounts = await Account.find({ userId }).lean();
  }

  // Export categories if requested
  if (!dataTypes || dataTypes.includes('categories')) {
    exportData.categories = await Category.find({ userId }).lean();
  }

  // Export transactions if requested
  if (!dataTypes || dataTypes.includes('transactions')) {
    exportData.transactions = await Transaction.find({ userId })
      .populate('accountId', 'name type')
      .populate('categoryId', 'name type')
      .populate('transferToAccountId', 'name type')
      .lean();
  }

  // Export budgets if requested
  if (!dataTypes || dataTypes.includes('budgets')) {
    exportData.budgets = await Budget.find({ userId })
      .populate('categories', 'name type')
      .lean();
  }

  // Export notifications if requested
  if (!dataTypes || dataTypes.includes('notifications')) {
    exportData.notifications = await Notification.find({ userId }).lean();
  }

  if (format === 'json') {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="montra-export-${Date.now()}.json"`);
    res.json(exportData);
  } else if (format === 'csv') {
    // For CSV, we'll export each data type as a separate file in a ZIP
    // For now, let's just export transactions as CSV (most common use case)
    if (exportData.transactions && exportData.transactions.length > 0) {
      const fields = [
        'date',
        'type',
        'amount',
        'description',
        'account.name',
        'category.name',
        'transferToAccount.name'
      ];

      const opts = { fields };
      const parser = new Parser(opts);
      const csv = parser.parse(exportData.transactions.map((tx: any) => ({
        ...tx,
        account: tx.accountId,
        category: tx.categoryId,
        transferToAccount: tx.transferToAccountId
      })));

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="montra-transactions-${Date.now()}.csv"`);
      res.send(csv);
    } else {
      return res.status(400).json({
        success: false,
        message: 'No transaction data to export as CSV'
      });
    }
  }
});

export const importData = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { data, options = {} } = req.body;
  const userId = req.user?.id;

  if (!data) {
    return res.status(400).json({
      success: false,
      message: 'Import data is required'
    });
  }

  const importResults = {
    accounts: { imported: 0, skipped: 0, errors: 0 },
    categories: { imported: 0, skipped: 0, errors: 0 },
    transactions: { imported: 0, skipped: 0, errors: 0 },
    budgets: { imported: 0, skipped: 0, errors: 0 }
  };

  try {
    // Import accounts
    if (data.accounts && Array.isArray(data.accounts)) {
      for (const accountData of data.accounts) {
        try {
          // Check if account already exists
          const existingAccount = await Account.findOne({
            userId,
            name: accountData.name,
            type: accountData.type
          });

          if (existingAccount && !options.overwrite) {
            importResults.accounts.skipped++;
            continue;
          }

          if (existingAccount && options.overwrite) {
            await Account.findByIdAndUpdate(existingAccount._id, {
              ...accountData,
              userId,
              _id: existingAccount._id
            });
          } else {
            await Account.create({
              ...accountData,
              userId,
              _id: undefined // Remove old _id
            });
          }

          importResults.accounts.imported++;
        } catch (error) {
          importResults.accounts.errors++;
          console.error('Error importing account:', error);
        }
      }
    }

    // Import categories
    if (data.categories && Array.isArray(data.categories)) {
      for (const categoryData of data.categories) {
        try {
          // Skip default categories unless specifically requested
          if (categoryData.isDefault && !options.includeDefaults) {
            importResults.categories.skipped++;
            continue;
          }

          const existingCategory = await Category.findOne({
            userId,
            name: categoryData.name,
            type: categoryData.type
          });

          if (existingCategory && !options.overwrite) {
            importResults.categories.skipped++;
            continue;
          }

          if (existingCategory && options.overwrite) {
            await Category.findByIdAndUpdate(existingCategory._id, {
              ...categoryData,
              userId,
              _id: existingCategory._id
            });
          } else {
            await Category.create({
              ...categoryData,
              userId,
              _id: undefined,
              isDefault: false // Reset default flag for imported categories
            });
          }

          importResults.categories.imported++;
        } catch (error) {
          importResults.categories.errors++;
          console.error('Error importing category:', error);
        }
      }
    }

    // Import transactions (requires accounts and categories to be imported first)
    if (data.transactions && Array.isArray(data.transactions)) {
      for (const transactionData of data.transactions) {
        try {
          // Find matching account and category by name
          const account = await Account.findOne({
            userId,
            name: transactionData.accountId?.name || transactionData.account?.name
          });

          const category = await Category.findOne({
            userId,
            name: transactionData.categoryId?.name || transactionData.category?.name
          });

          if (!account || !category) {
            importResults.transactions.errors++;
            continue;
          }

          // Handle transfer accounts
          let transferToAccountId;
          if (transactionData.type === 'transfer' && transactionData.transferToAccountId?.name) {
            const transferAccount = await Account.findOne({
              userId,
              name: transactionData.transferToAccountId.name
            });
            transferToAccountId = transferAccount?._id;
          }

          await Transaction.create({
            ...transactionData,
            userId,
            accountId: account._id,
            categoryId: category._id,
            transferToAccountId,
            _id: undefined
          });

          importResults.transactions.imported++;
        } catch (error) {
          importResults.transactions.errors++;
          console.error('Error importing transaction:', error);
        }
      }
    }

    // Import budgets
    if (data.budgets && Array.isArray(data.budgets)) {
      for (const budgetData of data.budgets) {
        try {
          const existingBudget = await Budget.findOne({
            userId,
            name: budgetData.name
          });

          if (existingBudget && !options.overwrite) {
            importResults.budgets.skipped++;
            continue;
          }

          // Map category names to IDs
          const categoryIds = [];
          if (budgetData.categories && Array.isArray(budgetData.categories)) {
            for (const cat of budgetData.categories) {
              const categoryName = cat.name || cat;
              const category = await Category.findOne({ userId, name: categoryName });
              if (category) {
                categoryIds.push(category._id);
              }
            }
          }

          if (existingBudget && options.overwrite) {
            await Budget.findByIdAndUpdate(existingBudget._id, {
              ...budgetData,
              userId,
              categories: categoryIds,
              _id: existingBudget._id
            });
          } else {
            await Budget.create({
              ...budgetData,
              userId,
              categories: categoryIds,
              _id: undefined
            });
          }

          importResults.budgets.imported++;
        } catch (error) {
          importResults.budgets.errors++;
          console.error('Error importing budget:', error);
        }
      }
    }

    res.json({
      success: true,
      message: 'Data imported successfully',
      data: importResults
    });

  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Import failed',
      error: error.message,
      data: importResults
    });
  }
});

export const getExportStatus = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  
  // This would typically check the status of a background export job
  // For now, we'll just return a simple response
  res.json({
    success: true,
    data: {
      id,
      status: 'completed',
      progress: 100,
      downloadUrl: `/api/data/download/${id}`
    }
  });
});

export const getTemplates = asyncHandler(async (req: AuthRequest, res: Response) => {
  const templates = {
    transaction: {
      date: '2024-01-01T00:00:00Z',
      type: 'expense',
      amount: 0,
      description: 'Sample transaction',
      account: 'Account Name',
      category: 'Category Name',
      transferToAccount: 'Transfer Account Name (for transfers only)'
    },
    account: {
      name: 'Account Name',
      type: 'wallet',
      balance: 0,
      color: '#4CAF50',
      icon: '💼'
    },
    category: {
      name: 'Category Name',
      type: 'expense',
      color: '#FF5722',
      icon: '🛍️'
    },
    budget: {
      name: 'Budget Name',
      amount: 1000,
      period: 'monthly',
      categories: ['Category Name 1', 'Category Name 2'],
      alertThreshold: 80,
      startDate: '2024-01-01T00:00:00Z',
      endDate: '2024-01-31T23:59:59Z'
    }
  };

  res.json({
    success: true,
    data: {
      templates,
      instructions: {
        csv: 'For CSV import, use the transaction template format with column headers',
        json: 'For JSON import, structure your data with arrays of objects matching the templates',
        required: 'Required fields are: date, type, amount for transactions; name, type for accounts/categories'
      }
    }
  });
});