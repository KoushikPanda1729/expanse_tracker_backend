import express from 'express';
import {
  getCategories,
  createCategory,
  getCategory,
  updateCategory,
  deleteCategory,
  getDefaultCategories,
  bulkCreateCategories,
  createDefaultCategories
} from '../controllers/categoryController';
import {
  authenticate,
  validate
} from '../middleware';
import {
  categoryValidation,
  idValidation
} from '../utils/validators';
import { body, query } from 'express-validator';

const router = express.Router();

// Custom validation for bulk create
const bulkCategoryValidation = [
  body('categories')
    .isArray({ min: 1, max: 50 })
    .withMessage('Categories must be an array with 1-50 items'),
  body('categories.*.name')
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Category name must be between 1 and 50 characters'),
  body('categories.*.type')
    .isIn(['income', 'expense'])
    .withMessage('Category type must be either income or expense'),
  body('categories.*.color')
    .optional()
    .matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
    .withMessage('Color must be a valid hex color')
];

// Query validation for filtering
const queryValidation = [
  query('type')
    .optional()
    .isIn(['income', 'expense'])
    .withMessage('Type must be either income or expense')
];

// Apply authentication middleware to all routes
router.use(authenticate);

// Category routes
router.get('/', validate(queryValidation), getCategories);
router.post('/', validate(categoryValidation), createCategory);
router.get('/default', getDefaultCategories);
router.post('/default', createDefaultCategories);
router.post('/bulk-create', validate(bulkCategoryValidation), bulkCreateCategories);

router.get('/:id', validate(idValidation), getCategory);
router.put('/:id', validate([...idValidation, ...categoryValidation]), updateCategory);
router.delete('/:id', validate(idValidation), deleteCategory);

export default router;