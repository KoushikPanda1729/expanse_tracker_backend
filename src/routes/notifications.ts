import express from 'express';
import {
  getNotifications,
  getUnreadNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  updateFCMToken,
  sendBudgetAlert,
  sendExpenseAlert,
  sendTip
} from '../controllers/notificationController';
import {
  authenticate,
  validate
} from '../middleware';
import {
  idValidation,
  paginationValidation
} from '../utils/validators';
import { body, query } from 'express-validator';

const router = express.Router();

// Query validation for filtering
const queryValidation = [
  query('type')
    .optional()
    .isIn(['budget_alert', 'expense_alert', 'tip', 'system'])
    .withMessage('Invalid notification type'),
  query('isRead')
    .optional()
    .isBoolean()
    .withMessage('isRead must be a boolean')
];

// FCM token validation
const fcmTokenValidation = [
  body('fcmToken')
    .notEmpty()
    .withMessage('FCM token is required')
];

// Alert validation
const budgetAlertValidation = [
  body('budgetId')
    .isMongoId()
    .withMessage('Invalid budget ID'),
  body('message')
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('Message must be between 1 and 1000 characters'),
  body('spentAmount')
    .isNumeric()
    .withMessage('Spent amount must be a number'),
  body('budgetAmount')
    .isNumeric()
    .withMessage('Budget amount must be a number')
];

const expenseAlertValidation = [
  body('categoryId')
    .isMongoId()
    .withMessage('Invalid category ID'),
  body('message')
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('Message must be between 1 and 1000 characters'),
  body('amount')
    .isNumeric()
    .withMessage('Amount must be a number')
];

const tipValidation = [
  body('title')
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Title must be between 1 and 200 characters'),
  body('message')
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('Message must be between 1 and 1000 characters')
];

// Apply authentication middleware to all routes
router.use(authenticate);

// Notification routes
router.get('/', validate([...paginationValidation, ...queryValidation]), getNotifications);
router.get('/unread', getUnreadNotifications);
router.put('/mark-all-read', markAllAsRead);
router.put('/:id/read', validate(idValidation), markAsRead);
router.delete('/:id', validate(idValidation), deleteNotification);

// FCM and alerts
router.post('/fcm-token', validate(fcmTokenValidation), updateFCMToken);
router.post('/budget-alert', validate(budgetAlertValidation), sendBudgetAlert);
router.post('/expense-alert', validate(expenseAlertValidation), sendExpenseAlert);
router.post('/tip', validate(tipValidation), sendTip);

export default router;