import express from 'express';
import {
  uploadReceipt,
  uploadAvatar,
  deleteFile,
  getFileInfo,
  downloadFile,
  getUploadStats
} from '../controllers/uploadController';
import {
  authenticate,
  uploadSingle,
  uploadLimiter
} from '../middleware';

const router = express.Router();

// Apply authentication middleware to all routes
router.use(authenticate);

// Upload routes
router.post('/receipt', uploadLimiter, uploadSingle.single('receipt'), uploadReceipt);
router.post('/avatar', uploadLimiter, uploadSingle.single('avatar'), uploadAvatar);

// File management routes
router.get('/stats', getUploadStats);
router.get('/:id', getFileInfo);
router.get('/:id/download', downloadFile);
router.delete('/:id', deleteFile);

export default router;