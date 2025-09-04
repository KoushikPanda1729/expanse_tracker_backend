import express from 'express';
import {
  getCurrencies,
  getLanguages,
  getThemes,
  updateCurrency,
  updateLanguage,
  updateTheme,
  updateNotificationSettings,
  updateSecuritySettings,
  getAllSettings,
  resetSettings
} from '../controllers/settingsController';
import {
  authenticate,
  validate
} from '../middleware';
import { body } from 'express-validator';

const router = express.Router();

// Validation rules
const currencyValidation = [
  body('currency')
    .isIn(['USD', 'EUR', 'GBP', 'INR', 'JPY', 'CAD', 'AUD', 'CNY'])
    .withMessage('Invalid currency code')
];

const languageValidation = [
  body('language')
    .isIn(['EN', 'ES', 'FR', 'DE', 'IT', 'PT', 'RU', 'JA', 'KO', 'ZH'])
    .withMessage('Invalid language code')
];

const themeValidation = [
  body('theme')
    .isIn(['light', 'dark', 'device'])
    .withMessage('Theme must be light, dark, or device')
];

const notificationValidation = [
  body('expenseAlert')
    .optional()
    .isBoolean()
    .withMessage('Expense alert must be a boolean'),
  body('budgetAlert')
    .optional()
    .isBoolean()
    .withMessage('Budget alert must be a boolean'),
  body('tipsTricks')
    .optional()
    .isBoolean()
    .withMessage('Tips & tricks must be a boolean')
];

const securityValidation = [
  body('pinEnabled')
    .optional()
    .isBoolean()
    .withMessage('PIN enabled must be a boolean'),
  body('fingerprintEnabled')
    .optional()
    .isBoolean()
    .withMessage('Fingerprint enabled must be a boolean'),
  body('faceIdEnabled')
    .optional()
    .isBoolean()
    .withMessage('Face ID enabled must be a boolean')
];

// Apply authentication middleware to all routes
router.use(authenticate);

// Settings routes
router.get('/', getAllSettings);
router.post('/reset', resetSettings);

// Get available options
router.get('/currencies', getCurrencies);
router.get('/languages', getLanguages);
router.get('/themes', getThemes);

// Update specific settings
router.put('/currency', validate(currencyValidation), updateCurrency);
router.put('/language', validate(languageValidation), updateLanguage);
router.put('/theme', validate(themeValidation), updateTheme);
router.put('/notifications', validate(notificationValidation), updateNotificationSettings);
router.put('/security', validate(securityValidation), updateSecuritySettings);

export default router;