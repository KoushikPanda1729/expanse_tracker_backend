import express from 'express';
import {
  getBudgets,
  createBudget,
  getBudget,
  updateBudget,
  deleteBudget,
  getBudgetProgress,
  getBudgetAlerts,
  resetBudget
} from '../controllers/budgetController';
import {
  authenticate,
  validate
} from '../middleware';
import {
  budgetValidation,
  idValidation
} from '../utils/validators';
import { query } from 'express-validator';

const router = express.Router();

// Query validation for filtering
const queryValidation = [
  query('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean'),
  query('period')
    .optional()
    .isIn(['weekly', 'monthly', 'yearly'])
    .withMessage('Period must be weekly, monthly, or yearly')
];

// Apply authentication middleware to all routes
router.use(authenticate);

// Budget routes
router.get('/', validate(queryValidation), getBudgets);
router.post('/', validate(budgetValidation), createBudget);
router.get('/alerts', getBudgetAlerts);

router.get('/:id', validate(idValidation), getBudget);
router.put('/:id', validate([...idValidation, ...budgetValidation]), updateBudget);
router.delete('/:id', validate(idValidation), deleteBudget);
router.get('/:id/progress', validate(idValidation), getBudgetProgress);
router.post('/:id/reset', validate(idValidation), resetBudget);

export default router;