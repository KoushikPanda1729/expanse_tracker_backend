import express from 'express';
import {
  uploadReceipt,
  uploadAvatar,
  uploadSingleFile,
  uploadMultipleFiles,
  uploadMixedFiles,
  deleteFile,
  getUploadStats
} from '../controllers/uploadController';
import {
  authenticate,
  uploadSingle,
  uploadMultiple,
  uploadFields,
  uploadLimiter
} from '../middleware';

const router = express.Router();

// Apply authentication middleware to all routes
router.use(authenticate);

// Legacy upload routes (existing functionality)
router.post('/receipt', uploadLimiter, uploadSingle('receipt'), uploadReceipt);
router.post('/avatar', uploadLimiter, uploadSingle('avatar'), uploadAvatar);

// New Cloudinary upload routes
router.post('/single', uploadLimiter, uploadSingle('file'), uploadSingleFile);
router.post('/multiple', uploadLimiter, uploadMultiple('files', 10), uploadMultipleFiles);
router.post('/mixed', uploadLimiter, uploadFields([
  { name: 'images', maxCount: 5 },
  { name: 'documents', maxCount: 5 },
  { name: 'receipts', maxCount: 3 },
  { name: 'attachments', maxCount: 2 }
]), uploadMixedFiles);

// File management routes
router.get('/stats', getUploadStats);
router.delete('/:public_id', deleteFile);

export default router;