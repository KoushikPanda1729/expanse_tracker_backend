import { body, param, query } from 'express-validator';

export const registerValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one lowercase letter, one uppercase letter, and one number'),
  body('phone')
    .optional()
    .isMobilePhone('any')
    .withMessage('Please provide a valid phone number')
];

export const verifyEmailValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('verificationCode')
    .isLength({ min: 6, max: 6 })
    .isNumeric()
    .withMessage('Verification code must be 6 digits')
];

export const loginValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
];

export const forgotPasswordValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email')
];

export const resetPasswordValidation = [
  param('token')
    .isLength({ min: 64, max: 64 })
    .withMessage('Invalid token format'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one lowercase letter, one uppercase letter, and one number')
];

export const refreshTokenValidation = [
  body('refreshToken')
    .notEmpty()
    .withMessage('Refresh token is required')
];

export const accountValidation = [
  body('name')
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Account name must be between 1 and 50 characters'),
  body('type')
    .isIn(['wallet', 'bank', 'chase', 'paypal', 'citi'])
    .withMessage('Invalid account type'),
  body('balance')
    .optional()
    .isNumeric()
    .custom(value => value >= 0)
    .withMessage('Balance must be a positive number'),
  body('color')
    .optional()
    .matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
    .withMessage('Color must be a valid hex color')
];

export const categoryValidation = [
  body('name')
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Category name must be between 1 and 50 characters'),
  body('type')
    .isIn(['income', 'expense'])
    .withMessage('Category type must be either income or expense'),
  body('color')
    .optional()
    .matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
    .withMessage('Color must be a valid hex color')
];

export const transactionValidation = [
  body('accountId')
    .isMongoId()
    .withMessage('Invalid account ID'),
  body('categoryId')
    .isMongoId()
    .withMessage('Invalid category ID'),
  body('type')
    .isIn(['income', 'expense', 'transfer'])
    .withMessage('Transaction type must be income, expense, or transfer'),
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
  body('transferToAccountId')
    .optional()
    .isMongoId()
    .withMessage('Invalid transfer account ID')
];

export const budgetValidation = [
  body('name')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Budget name must be between 1 and 100 characters'),
  body('amount')
    .isNumeric()
    .custom(value => value > 0)
    .withMessage('Budget amount must be a positive number'),
  body('period')
    .isIn(['weekly', 'monthly', 'yearly'])
    .withMessage('Budget period must be weekly, monthly, or yearly'),
  body('categories')
    .isArray()
    .withMessage('Categories must be an array')
    .custom((categories: string[]) => {
      return categories.every(id => typeof id === 'string' && id.length === 24);
    })
    .withMessage('All category IDs must be valid MongoDB ObjectIds'),
  body('startDate')
    .isISO8601()
    .withMessage('Please provide a valid start date'),
  body('endDate')
    .isISO8601()
    .withMessage('Please provide a valid end date')
    .custom((endDate: string, { req }) => {
      if (new Date(endDate) <= new Date(req.body.startDate)) {
        throw new Error('End date must be after start date');
      }
      return true;
    }),
  body('alertThreshold')
    .optional()
    .isNumeric()
    .custom(value => value >= 0 && value <= 100)
    .withMessage('Alert threshold must be between 0 and 100')
];

export const idValidation = [
  param('id')
    .isMongoId()
    .withMessage('Invalid ID format')
];

export const paginationValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('sortBy')
    .optional()
    .isString()
    .withMessage('Sort field must be a string'),
  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc')
];

export const dateRangeValidation = [
  query('startDate')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid ISO date'),
  query('endDate')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid ISO date')
    .custom((endDate: string, { req }) => {
      if (req.query?.startDate && new Date(endDate) <= new Date(req.query.startDate as string)) {
        throw new Error('End date must be after start date');
      }
      return true;
    })
];