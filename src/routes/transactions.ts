import express from 'express';
import {
  getTransactions,
  createTransaction,
  createTransactionWithAttachment,
  getTransaction,
  updateTransaction,
  deleteTransaction,
  bulkCreateTransactions,
  searchTransactions,
  getRecurringTransactions
} from '../controllers/transactionController';
import { uploadReceipt } from '../controllers/uploadController';
import {
  authenticate,
  validate,
  uploadSingle,
  uploadLimiter
} from '../middleware';
import {
  transactionValidation,
  idValidation,
  paginationValidation,
  dateRangeValidation
} from '../utils/validators';
import { body, query } from 'express-validator';

const router = express.Router();

// Custom validation for bulk create
const bulkTransactionValidation = [
  body('transactions')
    .isArray({ min: 1, max: 100 })
    .withMessage('Transactions must be an array with 1-100 items'),
  body('transactions.*.accountId')
    .isMongoId()
    .withMessage('Invalid account ID'),
  body('transactions.*.categoryId')
    .isMongoId()
    .withMessage('Invalid category ID'),
  body('transactions.*.type')
    .isIn(['income', 'expense', 'transfer'])
    .withMessage('Transaction type must be income, expense, or transfer'),
  body('transactions.*.amount')
    .isNumeric()
    .custom(value => value > 0)
    .withMessage('Amount must be a positive number'),
  body('transactions.*.date')
    .isISO8601()
    .withMessage('Please provide a valid date')
];

const searchValidation = [
  query('query')
    .trim()
    .isLength({ min: 1 })
    .withMessage('Search query is required'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50')
];

// Apply authentication middleware to all routes
router.use(authenticate);

// Transaction routes
router.get('/', validate([...paginationValidation, ...dateRangeValidation]), getTransactions);
router.post('/', validate(transactionValidation), createTransaction);
router.post('/with-attachment', uploadSingle('attachment'), createTransactionWithAttachment);
router.get('/search', validate(searchValidation), searchTransactions);
router.get('/recurring', getRecurringTransactions);
router.post('/bulk', validate(bulkTransactionValidation), bulkCreateTransactions);
router.post('/upload-receipt', uploadLimiter, uploadSingle('receipt'), uploadReceipt);

router.get('/:id', validate(idValidation), getTransaction);
router.put('/:id', validate([...idValidation, ...transactionValidation]), updateTransaction);
router.delete('/:id', validate(idValidation), deleteTransaction);

export default router;