import express from 'express';
import {
  getProfile,
  updateProfile,
  updatePreferences,
  updateSecurity,
  deleteAccount
} from '../controllers/userController';
import { uploadAvatar } from '../controllers/uploadController';
import {
  authenticate,
  validate,
  uploadSingle
} from '../middleware';
import { body } from 'express-validator';

const router = express.Router();

// Profile validation
const updateProfileValidation = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),
  body('phone')
    .optional()
    .isMobilePhone('any')
    .withMessage('Please provide a valid phone number')
];

// Preferences validation
const preferencesValidation = [
  body('currency')
    .optional()
    .isIn(['USD', 'EUR', 'GBP', 'INR', 'JPY', 'CAD', 'AUD', 'CNY'])
    .withMessage('Invalid currency'),
  body('language')
    .optional()
    .isIn(['EN', 'ES', 'FR', 'DE', 'IT', 'PT', 'RU', 'JA', 'KO', 'ZH'])
    .withMessage('Invalid language'),
  body('theme')
    .optional()
    .isIn(['light', 'dark', 'device'])
    .withMessage('Theme must be light, dark, or device'),
  body('notifications.expenseAlert')
    .optional()
    .isBoolean()
    .withMessage('Expense alert must be a boolean'),
  body('notifications.budgetAlert')
    .optional()
    .isBoolean()
    .withMessage('Budget alert must be a boolean'),
  body('notifications.tipsTricks')
    .optional()
    .isBoolean()
    .withMessage('Tips & tricks must be a boolean'),
  body('security.pinEnabled')
    .optional()
    .isBoolean()
    .withMessage('PIN enabled must be a boolean'),
  body('security.fingerprintEnabled')
    .optional()
    .isBoolean()
    .withMessage('Fingerprint enabled must be a boolean'),
  body('security.faceIdEnabled')
    .optional()
    .isBoolean()
    .withMessage('Face ID enabled must be a boolean')
];

// Security validation
const securityValidation = [
  body('currentPassword')
    .optional()
    .notEmpty()
    .withMessage('Current password is required when changing password'),
  body('newPassword')
    .optional()
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one lowercase letter, one uppercase letter, and one number'),
  body('security.pinEnabled')
    .optional()
    .isBoolean()
    .withMessage('PIN enabled must be a boolean'),
  body('security.fingerprintEnabled')
    .optional()
    .isBoolean()
    .withMessage('Fingerprint enabled must be a boolean'),
  body('security.faceIdEnabled')
    .optional()
    .isBoolean()
    .withMessage('Face ID enabled must be a boolean')
];

// Delete account validation
const deleteAccountValidation = [
  body('password')
    .notEmpty()
    .withMessage('Password is required to delete account')
];

// Apply authentication middleware to all routes
router.use(authenticate);

// User routes
router.get('/profile', getProfile);
router.put('/profile', validate(updateProfileValidation), updateProfile);
router.put('/preferences', validate(preferencesValidation), updatePreferences);
router.put('/security', validate(securityValidation), updateSecurity);
router.post('/upload-avatar', uploadSingle('avatar'), uploadAvatar);
router.delete('/account', validate(deleteAccountValidation), deleteAccount);

export default router;