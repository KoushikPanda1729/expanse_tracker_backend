import express from 'express';
import {
  exportData,
  importData,
  getExportStatus,
  getTemplates
} from '../controllers/dataController';
import {
  authenticate,
  validate
} from '../middleware';
import { body, param } from 'express-validator';

const router = express.Router();

// Export validation
const exportValidation = [
  body('format')
    .optional()
    .isIn(['json', 'csv'])
    .withMessage('Format must be json or csv'),
  body('dataTypes')
    .optional()
    .isArray()
    .withMessage('Data types must be an array'),
  body('dataTypes.*')
    .optional()
    .isIn(['accounts', 'categories', 'transactions', 'budgets', 'notifications'])
    .withMessage('Invalid data type')
];

// Import validation
const importValidation = [
  body('data')
    .notEmpty()
    .withMessage('Import data is required'),
  body('options.overwrite')
    .optional()
    .isBoolean()
    .withMessage('Overwrite option must be a boolean'),
  body('options.includeDefaults')
    .optional()
    .isBoolean()
    .withMessage('Include defaults option must be a boolean')
];

// Export status validation
const exportStatusValidation = [
  param('id')
    .notEmpty()
    .withMessage('Export ID is required')
];

// Apply authentication middleware to all routes
router.use(authenticate);

// Data routes
router.post('/export', validate(exportValidation), exportData);
router.post('/import', validate(importValidation), importData);
router.get('/export-status/:id', validate(exportStatusValidation), getExportStatus);
router.get('/templates', getTemplates);

export default router;