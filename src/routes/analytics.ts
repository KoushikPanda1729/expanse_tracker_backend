import express from 'express';
import {
  getDashboard,
  getSpendingSummary,
  getIncomeSummary,
  getCategoryBreakdown,
  getTrends,
  getFinancialHealth,
  getCashFlow
} from '../controllers/analyticsController';
import {
  authenticate,
  validate
} from '../middleware';
import { query } from 'express-validator';

const router = express.Router();

// Query validation
const analyticsQueryValidation = [
  query('period')
    .optional()
    .isIn(['7d', '30d', '90d', '6m', '1y'])
    .withMessage('Period must be 7d, 30d, 90d, 6m, or 1y'),
  query('groupBy')
    .optional()
    .isIn(['day', 'week', 'month', 'year'])
    .withMessage('GroupBy must be day, week, month, or year'),
  query('type')
    .optional()
    .isIn(['income', 'expense'])
    .withMessage('Type must be income or expense')
];

// Apply authentication middleware to all routes
router.use(authenticate);

// Analytics routes
router.get('/dashboard', validate(analyticsQueryValidation), getDashboard);
router.get('/spending-summary', validate(analyticsQueryValidation), getSpendingSummary);
router.get('/income-summary', validate(analyticsQueryValidation), getIncomeSummary);
router.get('/category-breakdown', validate(analyticsQueryValidation), getCategoryBreakdown);
router.get('/trends', validate(analyticsQueryValidation), getTrends);
router.get('/financial-health', getFinancialHealth);
router.get('/cash-flow', validate(analyticsQueryValidation), getCashFlow);

export default router;