import { Response } from 'express';
import { Transaction, Account, Category } from '../models';
import { AuthRequest } from '../types';
import { asyncHandler } from '../middleware';
import { uploadToCloudinary, validateFileType } from '../utils/cloudinary';
import mongoose from 'mongoose';

export const getTransactions = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  const { 
    page = 1, 
    limit = 20, 
    startDate, 
    endDate, 
    type,
    accountId,
    categoryId,
    isRecurring,
    sortBy = 'date',
    sortOrder = 'desc'
  } = req.query;

  // Build filter
  const filter: any = { userId };

  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = new Date(startDate as string);
    if (endDate) filter.date.$lte = new Date(endDate as string);
  }

  if (type) filter.type = type;
  if (accountId) filter.accountId = accountId;
  if (categoryId) filter.categoryId = categoryId;
  if (isRecurring !== undefined) filter.isRecurring = isRecurring === 'true';

  // Build sort
  const sort: any = {};
  sort[sortBy as string] = sortOrder === 'asc' ? 1 : -1;

  // Pagination
  const pageNum = parseInt(page as string);
  const limitNum = parseInt(limit as string);
  const skip = (pageNum - 1) * limitNum;

  const [transactions, total] = await Promise.all([
    Transaction.find(filter)
      .populate('accountId', 'name type color icon')
      .populate('categoryId', 'name type color icon')
      .populate('transferToAccountId', 'name type color icon')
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

export const createTransaction = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { 
    accountId, 
    categoryId, 
    type, 
    amount, 
    description, 
    date, 
    attachments,
    isRecurring,
    recurringConfig,
    transferToAccountId 
  } = req.body;
  const userId = req.user?.id;

  // Verify account belongs to user
  const account = await Account.findOne({ _id: accountId, userId });
  if (!account) {
    return res.status(404).json({
      success: false,
      message: 'Account not found'
    });
  }

  // Verify category belongs to user and matches transaction type
  const category = await Category.findOne({ _id: categoryId, userId });
  if (!category) {
    return res.status(404).json({
      success: false,
      message: 'Category not found'
    });
  }

  if (type !== 'transfer' && category.type !== type) {
    return res.status(400).json({
      success: false,
      message: `Category type '${category.type}' does not match transaction type '${type}'`
    });
  }

  // For transfers, verify destination account
  if (type === 'transfer') {
    if (!transferToAccountId) {
      return res.status(400).json({
        success: false,
        message: 'Transfer destination account is required'
      });
    }

    const transferAccount = await Account.findOne({ _id: transferToAccountId, userId });
    if (!transferAccount) {
      return res.status(404).json({
        success: false,
        message: 'Transfer destination account not found'
      });
    }

    if (accountId === transferToAccountId) {
      return res.status(400).json({
        success: false,
        message: 'Cannot transfer to the same account'
      });
    }
  }

  // Check account balance for expenses and transfers
  if (type === 'expense' || type === 'transfer') {
    if (account.balance < amount) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient account balance'
      });
    }
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Create transaction
    const transaction = await Transaction.create([{
      userId,
      accountId,
      categoryId,
      type,
      amount,
      description,
      date: new Date(date),
      attachments: attachments || [],
      isRecurring: isRecurring || false,
      recurringConfig,
      transferToAccountId
    }], { session });

    // Update account balance
    if (type === 'income') {
      account.balance += amount;
    } else if (type === 'expense') {
      account.balance -= amount;
    } else if (type === 'transfer') {
      account.balance -= amount;
      
      // Update destination account balance
      const transferAccount = await Account.findById(transferToAccountId);
      if (transferAccount) {
        transferAccount.balance += amount;
        await transferAccount.save({ session });
      }
    }

    await account.save({ session });
    await session.commitTransaction();

    // Populate the created transaction
    const populatedTransaction = await Transaction.findById(transaction[0]._id)
      .populate('accountId', 'name type color icon')
      .populate('categoryId', 'name type color icon')
      .populate('transferToAccountId', 'name type color icon');

    res.status(201).json({
      success: true,
      message: 'Transaction created successfully',
      data: { transaction: populatedTransaction }
    });

  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
});

export const getTransaction = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;

  const transaction = await Transaction.findOne({ _id: id, userId })
    .populate('accountId', 'name type color icon')
    .populate('categoryId', 'name type color icon')
    .populate('transferToAccountId', 'name type color icon');

  if (!transaction) {
    return res.status(404).json({
      success: false,
      message: 'Transaction not found'
    });
  }

  res.json({
    success: true,
    data: { transaction }
  });
});

export const updateTransaction = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { 
    accountId, 
    categoryId, 
    type, 
    amount, 
    description, 
    date, 
    attachments,
    transferToAccountId 
  } = req.body;
  const userId = req.user?.id;

  const transaction = await Transaction.findOne({ _id: id, userId });
  if (!transaction) {
    return res.status(404).json({
      success: false,
      message: 'Transaction not found'
    });
  }

  // Get original account and amounts for balance reversal
  const originalAccount = await Account.findById(transaction.accountId);
  const originalTransferAccount = transaction.transferToAccountId ? 
    await Account.findById(transaction.transferToAccountId) : null;

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Reverse original transaction effect on balance
    if (originalAccount) {
      if (transaction.type === 'income') {
        originalAccount.balance -= transaction.amount;
      } else if (transaction.type === 'expense') {
        originalAccount.balance += transaction.amount;
      } else if (transaction.type === 'transfer') {
        originalAccount.balance += transaction.amount;
        if (originalTransferAccount) {
          originalTransferAccount.balance -= transaction.amount;
          await originalTransferAccount.save({ session });
        }
      }
      await originalAccount.save({ session });
    }

    // Verify new account belongs to user (if changed)
    let newAccount = originalAccount;
    if (accountId && accountId !== transaction.accountId.toString()) {
      newAccount = await Account.findOne({ _id: accountId, userId });
      if (!newAccount) {
        throw new Error('New account not found');
      }
    }

    // Verify new category belongs to user (if changed)
    if (categoryId && categoryId !== transaction.categoryId.toString()) {
      const category = await Category.findOne({ _id: categoryId, userId });
      if (!category) {
        throw new Error('New category not found');
      }
      
      if (type !== 'transfer' && category.type !== type) {
        throw new Error(`Category type '${category.type}' does not match transaction type '${type}'`);
      }
    }

    // Verify transfer account (if transfer)
    let newTransferAccount = null;
    if (type === 'transfer') {
      if (!transferToAccountId) {
        throw new Error('Transfer destination account is required');
      }
      
      newTransferAccount = await Account.findOne({ _id: transferToAccountId, userId });
      if (!newTransferAccount) {
        throw new Error('Transfer destination account not found');
      }
      
      if (accountId === transferToAccountId) {
        throw new Error('Cannot transfer to the same account');
      }
    }

    // Check balance for expenses and transfers
    const newAmount = amount || transaction.amount;
    if ((type === 'expense' || type === 'transfer') && newAccount) {
      if (newAccount.balance < newAmount) {
        throw new Error('Insufficient account balance');
      }
    }

    // Update transaction
    if (accountId) transaction.accountId = accountId;
    if (categoryId) transaction.categoryId = categoryId;
    if (type) transaction.type = type;
    if (amount) transaction.amount = amount;
    if (description !== undefined) transaction.description = description;
    if (date) transaction.date = new Date(date);
    if (attachments) transaction.attachments = attachments;
    if (transferToAccountId !== undefined) transaction.transferToAccountId = transferToAccountId;

    await transaction.save({ session });

    // Apply new transaction effect on balance
    if (newAccount) {
      if (transaction.type === 'income') {
        newAccount.balance += transaction.amount;
      } else if (transaction.type === 'expense') {
        newAccount.balance -= transaction.amount;
      } else if (transaction.type === 'transfer') {
        newAccount.balance -= transaction.amount;
        if (newTransferAccount) {
          newTransferAccount.balance += transaction.amount;
          await newTransferAccount.save({ session });
        }
      }
      await newAccount.save({ session });
    }

    await session.commitTransaction();

    // Populate the updated transaction
    const populatedTransaction = await Transaction.findById(id)
      .populate('accountId', 'name type color icon')
      .populate('categoryId', 'name type color icon')
      .populate('transferToAccountId', 'name type color icon');

    res.json({
      success: true,
      message: 'Transaction updated successfully',
      data: { transaction: populatedTransaction }
    });

  } catch (error: any) {
    await session.abortTransaction();
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to update transaction'
    });
  } finally {
    session.endSession();
  }
});

export const deleteTransaction = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;

  const transaction = await Transaction.findOne({ _id: id, userId });
  if (!transaction) {
    return res.status(404).json({
      success: false,
      message: 'Transaction not found'
    });
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Reverse transaction effect on account balance
    const account = await Account.findById(transaction.accountId);
    if (account) {
      if (transaction.type === 'income') {
        account.balance -= transaction.amount;
      } else if (transaction.type === 'expense') {
        account.balance += transaction.amount;
      } else if (transaction.type === 'transfer') {
        account.balance += transaction.amount;
        
        // Reverse effect on destination account
        const transferAccount = await Account.findById(transaction.transferToAccountId);
        if (transferAccount) {
          transferAccount.balance -= transaction.amount;
          await transferAccount.save({ session });
        }
      }
      await account.save({ session });
    }

    await Transaction.findByIdAndDelete(id, { session });
    await session.commitTransaction();

    res.json({
      success: true,
      message: 'Transaction deleted successfully'
    });

  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
});

export const bulkCreateTransactions = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { transactions } = req.body;
  const userId = req.user?.id;

  if (!Array.isArray(transactions) || transactions.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Transactions array is required and cannot be empty'
    });
  }

  if (transactions.length > 100) {
    return res.status(400).json({
      success: false,
      message: 'Cannot create more than 100 transactions at once'
    });
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const createdTransactions = [];
    const accountBalanceChanges = new Map();

    // Validate and process each transaction
    for (const txData of transactions) {
      const { accountId, categoryId, type, amount, transferToAccountId } = txData;

      // Verify account belongs to user
      const account = await Account.findOne({ _id: accountId, userId });
      if (!account) {
        throw new Error(`Account not found for transaction with accountId: ${accountId}`);
      }

      // Verify category belongs to user
      const category = await Category.findOne({ _id: categoryId, userId });
      if (!category) {
        throw new Error(`Category not found for transaction with categoryId: ${categoryId}`);
      }

      if (type !== 'transfer' && category.type !== type) {
        throw new Error(`Category type mismatch for categoryId: ${categoryId}`);
      }

      // For transfers, verify destination account
      if (type === 'transfer') {
        if (!transferToAccountId) {
          throw new Error('Transfer destination account is required');
        }

        const transferAccount = await Account.findOne({ _id: transferToAccountId, userId });
        if (!transferAccount) {
          throw new Error(`Transfer destination account not found: ${transferToAccountId}`);
        }
      }

      // Track balance changes
      const accountIdStr = accountId.toString();
      const currentChange = accountBalanceChanges.get(accountIdStr) || 0;

      if (type === 'income') {
        accountBalanceChanges.set(accountIdStr, currentChange + amount);
      } else if (type === 'expense' || type === 'transfer') {
        accountBalanceChanges.set(accountIdStr, currentChange - amount);
      }

      if (type === 'transfer' && transferToAccountId) {
        const transferAccountIdStr = transferToAccountId.toString();
        const transferCurrentChange = accountBalanceChanges.get(transferAccountIdStr) || 0;
        accountBalanceChanges.set(transferAccountIdStr, transferCurrentChange + amount);
      }
    }

    // Check if all accounts have sufficient balance
    for (const [accountIdStr, balanceChange] of accountBalanceChanges) {
      const account = await Account.findById(accountIdStr);
      if (account && (account.balance + balanceChange) < 0) {
        throw new Error(`Insufficient balance for account: ${account.name}`);
      }
    }

    // Create all transactions
    const transactionDocs = transactions.map(txData => ({
      ...txData,
      userId,
      date: new Date(txData.date),
      attachments: txData.attachments || [],
      isRecurring: txData.isRecurring || false
    }));

    const createdDocs = await Transaction.create(transactionDocs, { session });
    createdTransactions.push(...createdDocs);

    // Update account balances
    for (const [accountIdStr, balanceChange] of accountBalanceChanges) {
      await Account.findByIdAndUpdate(
        accountIdStr,
        { $inc: { balance: balanceChange } },
        { session }
      );
    }

    await session.commitTransaction();

    res.status(201).json({
      success: true,
      message: `${createdTransactions.length} transactions created successfully`,
      data: {
        transactions: createdTransactions,
        count: createdTransactions.length
      }
    });

  } catch (error: any) {
    await session.abortTransaction();
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to create transactions'
    });
  } finally {
    session.endSession();
  }
});

export const searchTransactions = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  const { query, limit = 10 } = req.query;

  if (!query) {
    return res.status(400).json({
      success: false,
      message: 'Search query is required'
    });
  }

  const searchRegex = new RegExp(query as string, 'i');

  const transactions = await Transaction.find({
    userId,
    $or: [
      { description: searchRegex },
      // Add more fields to search if needed
    ]
  })
  .populate('accountId', 'name type')
  .populate('categoryId', 'name type')
  .limit(parseInt(limit as string))
  .sort({ date: -1 });

  res.json({
    success: true,
    data: {
      transactions,
      count: transactions.length,
      query
    }
  });
});

export const createTransactionWithAttachment = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  const { accountId, categoryId, type, amount, description, date, transferToAccountId } = req.body;
  const file = req.file;

  // Validate required fields
  if (!accountId || !categoryId || !type || !amount || !date) {
    return res.status(400).json({
      success: false,
      message: 'Missing required fields: accountId, categoryId, type, amount, date'
    });
  }

  // Validate account exists and belongs to user
  const account = await Account.findOne({ _id: accountId, userId });
  if (!account) {
    return res.status(404).json({
      success: false,
      message: 'Account not found'
    });
  }

  // Validate category exists and belongs to user
  const category = await Category.findOne({ _id: categoryId, userId });
  if (!category) {
    return res.status(404).json({
      success: false,
      message: 'Category not found'
    });
  }

  // Handle file upload if provided
  let attachmentData = null;
  if (file) {
    try {
      const fileType = validateFileType(file.mimetype);
      const folder = type === 'expense' ? 'receipts' : fileType === 'image' ? 'images' : 'documents';

      const uploadResult = await uploadToCloudinary(file.buffer, {
        folder: `${process.env.CLOUDINARY_FOLDER}/${folder}`,
        resource_type: fileType === 'image' ? 'image' : 'raw',
      });

      attachmentData = {
        public_id: uploadResult.public_id,
        secure_url: uploadResult.secure_url,
        resource_type: uploadResult.resource_type,
        format: uploadResult.format,
        bytes: uploadResult.bytes,
        file_type: fileType,
        original_name: file.originalname,
      };
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'Failed to upload attachment',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  // Create transaction
  const transactionData: any = {
    userId,
    accountId,
    categoryId,
    type,
    amount: parseFloat(amount),
    description,
    date: new Date(date),
  };

  if (attachmentData) {
    transactionData.attachments = [attachmentData];
  }

  if (type === 'transfer' && transferToAccountId) {
    const transferToAccount = await Account.findOne({ _id: transferToAccountId, userId });
    if (!transferToAccount) {
      return res.status(404).json({
        success: false,
        message: 'Transfer destination account not found'
      });
    }
    transactionData.transferToAccountId = transferToAccountId;
  }

  const transaction = new Transaction(transactionData);
  await transaction.save();

  // Update account balances
  if (type === 'expense') {
    account.balance -= parseFloat(amount);
  } else if (type === 'income') {
    account.balance += parseFloat(amount);
  } else if (type === 'transfer' && transferToAccountId) {
    const transferToAccount = await Account.findById(transferToAccountId);
    if (transferToAccount) {
      account.balance -= parseFloat(amount);
      transferToAccount.balance += parseFloat(amount);
      await transferToAccount.save();
    }
  }

  await account.save();

  // Populate transaction details for response
  await transaction.populate([
    { path: 'accountId', select: 'name type color' },
    { path: 'categoryId', select: 'name type color icon' },
    { path: 'transferToAccountId', select: 'name type color' }
  ]);

  res.status(201).json({
    success: true,
    message: 'Transaction created successfully',
    data: {
      transaction,
      attachment: attachmentData
    }
  });
});

export const getRecurringTransactions = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;

  const recurringTransactions = await Transaction.find({
    userId,
    isRecurring: true
  })
  .populate('accountId', 'name type color icon')
  .populate('categoryId', 'name type color icon')
  .populate('transferToAccountId', 'name type color icon')
  .sort({ createdAt: -1 });

  res.json({
    success: true,
    data: {
      transactions: recurringTransactions,
      count: recurringTransactions.length
    }
  });
});