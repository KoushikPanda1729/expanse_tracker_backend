import { Response } from 'express';
import { Transaction, Account } from '../models';
import { AuthRequest } from '../types';
import { asyncHandler } from '../middleware';
import mongoose from 'mongoose';

export const getTransfers = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  const { 
    page = 1, 
    limit = 20, 
    startDate, 
    endDate, 
    accountId,
    sortBy = 'date',
    sortOrder = 'desc'
  } = req.query;

  // Build filter
  const filter: any = { userId, type: 'transfer' };

  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = new Date(startDate as string);
    if (endDate) filter.date.$lte = new Date(endDate as string);
  }

  if (accountId) {
    filter.$or = [
      { accountId },
      { transferToAccountId: accountId }
    ];
  }

  // Build sort
  const sort: any = {};
  sort[sortBy as string] = sortOrder === 'asc' ? 1 : -1;

  // Pagination
  const pageNum = parseInt(page as string);
  const limitNum = parseInt(limit as string);
  const skip = (pageNum - 1) * limitNum;

  const [transfers, total] = await Promise.all([
    Transaction.find(filter)
      .populate('accountId', 'name type color icon')
      .populate('transferToAccountId', 'name type color icon')
      .populate('categoryId', 'name type color icon')
      .sort(sort)
      .skip(skip)
      .limit(limitNum),
    Transaction.countDocuments(filter)
  ]);

  res.json({
    success: true,
    data: {
      transfers,
      pagination: {
        current: pageNum,
        total: Math.ceil(total / limitNum),
        count: transfers.length,
        totalRecords: total
      }
    }
  });
});

export const createTransfer = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { 
    fromAccountId, 
    toAccountId, 
    amount, 
    description, 
    date,
    categoryId 
  } = req.body;
  const userId = req.user?.id;

  // Verify both accounts belong to user
  const [fromAccount, toAccount] = await Promise.all([
    Account.findOne({ _id: fromAccountId, userId }),
    Account.findOne({ _id: toAccountId, userId })
  ]);

  if (!fromAccount) {
    return res.status(404).json({
      success: false,
      message: 'Source account not found'
    });
  }

  if (!toAccount) {
    return res.status(404).json({
      success: false,
      message: 'Destination account not found'
    });
  }

  if (fromAccountId === toAccountId) {
    return res.status(400).json({
      success: false,
      message: 'Cannot transfer to the same account'
    });
  }

  // Check sufficient balance
  if (fromAccount.balance < amount) {
    return res.status(400).json({
      success: false,
      message: 'Insufficient balance in source account'
    });
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Create transfer transaction
    const transfer = await Transaction.create([{
      userId,
      accountId: fromAccountId,
      transferToAccountId: toAccountId,
      categoryId,
      type: 'transfer',
      amount,
      description,
      date: new Date(date)
    }], { session });

    // Update account balances
    fromAccount.balance -= amount;
    toAccount.balance += amount;

    await Promise.all([
      fromAccount.save({ session }),
      toAccount.save({ session })
    ]);

    await session.commitTransaction();

    // Populate the created transfer
    const populatedTransfer = await Transaction.findById(transfer[0]._id)
      .populate('accountId', 'name type color icon')
      .populate('transferToAccountId', 'name type color icon')
      .populate('categoryId', 'name type color icon');

    res.status(201).json({
      success: true,
      message: 'Transfer created successfully',
      data: { transfer: populatedTransfer }
    });

  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
});

export const getTransfer = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;

  const transfer = await Transaction.findOne({ _id: id, userId, type: 'transfer' })
    .populate('accountId', 'name type color icon')
    .populate('transferToAccountId', 'name type color icon')
    .populate('categoryId', 'name type color icon');

  if (!transfer) {
    return res.status(404).json({
      success: false,
      message: 'Transfer not found'
    });
  }

  res.json({
    success: true,
    data: { transfer }
  });
});

export const updateTransfer = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { 
    fromAccountId, 
    toAccountId, 
    amount, 
    description, 
    date,
    categoryId 
  } = req.body;
  const userId = req.user?.id;

  const transfer = await Transaction.findOne({ _id: id, userId, type: 'transfer' });
  if (!transfer) {
    return res.status(404).json({
      success: false,
      message: 'Transfer not found'
    });
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Get original accounts
    const [originalFromAccount, originalToAccount] = await Promise.all([
      Account.findById(transfer.accountId),
      Account.findById(transfer.transferToAccountId)
    ]);

    // Reverse original transfer
    if (originalFromAccount) {
      originalFromAccount.balance += transfer.amount;
      await originalFromAccount.save({ session });
    }
    if (originalToAccount) {
      originalToAccount.balance -= transfer.amount;
      await originalToAccount.save({ session });
    }

    // Verify new accounts (if changed)
    const newFromAccountId = fromAccountId || transfer.accountId;
    const newToAccountId = toAccountId || transfer.transferToAccountId;

    const [newFromAccount, newToAccount] = await Promise.all([
      Account.findOne({ _id: newFromAccountId, userId }),
      Account.findOne({ _id: newToAccountId, userId })
    ]);

    if (!newFromAccount || !newToAccount) {
      throw new Error('One or both accounts not found');
    }

    if (newFromAccountId.toString() === newToAccountId.toString()) {
      throw new Error('Cannot transfer to the same account');
    }

    const newAmount = amount || transfer.amount;

    // Check sufficient balance in new source account
    if (newFromAccount.balance < newAmount) {
      throw new Error('Insufficient balance in source account');
    }

    // Update transfer
    transfer.accountId = newFromAccountId;
    transfer.transferToAccountId = newToAccountId;
    transfer.amount = newAmount;
    if (description !== undefined) transfer.description = description;
    if (date) transfer.date = new Date(date);
    if (categoryId) transfer.categoryId = categoryId;

    await transfer.save({ session });

    // Apply new transfer
    newFromAccount.balance -= newAmount;
    newToAccount.balance += newAmount;

    await Promise.all([
      newFromAccount.save({ session }),
      newToAccount.save({ session })
    ]);

    await session.commitTransaction();

    // Populate updated transfer
    const populatedTransfer = await Transaction.findById(id)
      .populate('accountId', 'name type color icon')
      .populate('transferToAccountId', 'name type color icon')
      .populate('categoryId', 'name type color icon');

    res.json({
      success: true,
      message: 'Transfer updated successfully',
      data: { transfer: populatedTransfer }
    });

  } catch (error: any) {
    await session.abortTransaction();
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to update transfer'
    });
  } finally {
    session.endSession();
  }
});

export const deleteTransfer = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;

  const transfer = await Transaction.findOne({ _id: id, userId, type: 'transfer' });
  if (!transfer) {
    return res.status(404).json({
      success: false,
      message: 'Transfer not found'
    });
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Get accounts and reverse transfer
    const [fromAccount, toAccount] = await Promise.all([
      Account.findById(transfer.accountId),
      Account.findById(transfer.transferToAccountId)
    ]);

    if (fromAccount) {
      fromAccount.balance += transfer.amount;
      await fromAccount.save({ session });
    }
    if (toAccount) {
      toAccount.balance -= transfer.amount;
      await toAccount.save({ session });
    }

    await Transaction.findByIdAndDelete(id, { session });
    await session.commitTransaction();

    res.json({
      success: true,
      message: 'Transfer deleted successfully'
    });

  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
});