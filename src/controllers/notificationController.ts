import { Response } from 'express';
import { Notification, User } from '../models';
import { AuthRequest } from '../types';
import { asyncHandler } from '../middleware';

export const getNotifications = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  const { 
    page = 1, 
    limit = 20, 
    type, 
    isRead,
    sortBy = 'createdAt',
    sortOrder = 'desc'
  } = req.query;

  // Build filter
  const filter: any = { userId };
  if (type) filter.type = type;
  if (isRead !== undefined) filter.isRead = isRead === 'true';

  // Build sort
  const sort: any = {};
  sort[sortBy as string] = sortOrder === 'asc' ? 1 : -1;

  // Pagination
  const pageNum = parseInt(page as string);
  const limitNum = parseInt(limit as string);
  const skip = (pageNum - 1) * limitNum;

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limitNum),
    Notification.countDocuments(filter),
    Notification.countDocuments({ userId, isRead: false })
  ]);

  res.json({
    success: true,
    data: {
      notifications,
      pagination: {
        current: pageNum,
        total: Math.ceil(total / limitNum),
        count: notifications.length,
        totalRecords: total
      },
      unreadCount
    }
  });
});

export const getUnreadNotifications = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  const { limit = 10 } = req.query;

  const notifications = await Notification.find({ userId, isRead: false })
    .sort({ createdAt: -1 })
    .limit(parseInt(limit as string));

  const unreadCount = await Notification.countDocuments({ userId, isRead: false });

  res.json({
    success: true,
    data: {
      notifications,
      unreadCount
    }
  });
});

export const markAsRead = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;

  const notification = await Notification.findOne({ _id: id, userId });

  if (!notification) {
    return res.status(404).json({
      success: false,
      message: 'Notification not found'
    });
  }

  notification.isRead = true;
  await notification.save();

  res.json({
    success: true,
    message: 'Notification marked as read',
    data: { notification }
  });
});

export const markAllAsRead = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;

  const result = await Notification.updateMany(
    { userId, isRead: false },
    { isRead: true }
  );

  res.json({
    success: true,
    message: 'All notifications marked as read',
    data: { 
      modifiedCount: result.modifiedCount 
    }
  });
});

export const deleteNotification = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;

  const notification = await Notification.findOne({ _id: id, userId });

  if (!notification) {
    return res.status(404).json({
      success: false,
      message: 'Notification not found'
    });
  }

  await Notification.findByIdAndDelete(id);

  res.json({
    success: true,
    message: 'Notification deleted successfully'
  });
});

export const updateFCMToken = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { fcmToken } = req.body;
  const userId = req.user?.id;

  const user = await User.findById(userId);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  user.fcmToken = fcmToken;
  await user.save();

  res.json({
    success: true,
    message: 'FCM token updated successfully'
  });
});

export const createNotification = async (
  userId: string,
  title: string,
  message: string,
  type: 'budget_alert' | 'expense_alert' | 'tip' | 'system',
  data?: any
): Promise<any> => {
  try {
    const notification = await Notification.create({
      userId,
      title,
      message,
      type,
      data
    });

    // Here you could integrate with FCM to send push notifications
    // const user = await User.findById(userId);
    // if (user?.fcmToken) {
    //   await sendPushNotification(user.fcmToken, title, message, data);
    // }

    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
    throw error;
  }
};

export const sendBudgetAlert = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { budgetId, message, spentAmount, budgetAmount } = req.body;
  const userId = req.user?.id;

  const notification = await createNotification(
    userId!,
    'Budget Alert',
    message,
    'budget_alert',
    {
      budgetId,
      spentAmount,
      budgetAmount,
      percentage: budgetAmount > 0 ? (spentAmount / budgetAmount) * 100 : 0
    }
  );

  res.json({
    success: true,
    message: 'Budget alert sent successfully',
    data: { notification }
  });
});

export const sendExpenseAlert = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { categoryId, message, amount } = req.body;
  const userId = req.user?.id;

  const notification = await createNotification(
    userId!,
    'Expense Alert',
    message,
    'expense_alert',
    {
      categoryId,
      amount
    }
  );

  res.json({
    success: true,
    message: 'Expense alert sent successfully',
    data: { notification }
  });
});

export const sendTip = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { title, message } = req.body;
  const userId = req.user?.id;

  const notification = await createNotification(
    userId!,
    title,
    message,
    'tip'
  );

  res.json({
    success: true,
    message: 'Tip sent successfully',
    data: { notification }
  });
});