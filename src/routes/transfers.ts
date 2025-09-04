import express from 'express';
import {
  getTransfers,
  createTransfer,
  getTransfer,
  updateTransfer,
  deleteTransfer
} from '../controllers/transferController';
import {
  authenticate,
  validate
} from '../middleware';
import {
  idValidation,
  paginationValidation,
  dateRangeValidation
} from '../utils/validators';
import { body } from 'express-validator';

const router = express.Router();

// Transfer validation
const transferValidation = [
  body('fromAccountId')
    .isMongoId()
    .withMessage('Invalid source account ID'),
  body('toAccountId')
    .isMongoId()
    .withMessage('Invalid destination account ID'),
  body('amount')
    .isNumeric()
    .custom(value => value > 0)
    .withMessage('Amount must be a positive number'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('date')
    .isISO8601()
    .withMessage('Please provide a valid date'),
  body('categoryId')
    .optional()
    .isMongoId()
    .withMessage('Invalid category ID')
];

// Apply authentication middleware to all routes
router.use(authenticate);

// Transfer routes
router.get('/', validate([...paginationValidation, ...dateRangeValidation]), getTransfers);
router.post('/', validate(transferValidation), createTransfer);

router.get('/:id', validate(idValidation), getTransfer);
router.put('/:id', validate([...idValidation, ...transferValidation]), updateTransfer);
router.delete('/:id', validate(idValidation), deleteTransfer);

export default router;