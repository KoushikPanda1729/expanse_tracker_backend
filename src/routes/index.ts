import express from 'express';
import authRoutes from './auth';
import userRoutes from './users';
import accountRoutes from './accounts';
import transactionRoutes from './transactions';
import categoryRoutes from './categories';
import budgetRoutes from './budgets';
import analyticsRoutes from './analytics';
import transferRoutes from './transfers';
import notificationRoutes from './notifications';
import settingsRoutes from './settings';
import uploadRoutes from './upload';
import dataRoutes from './data';

const router = express.Router();

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Montra Finance API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// API Routes
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/accounts', accountRoutes);
router.use('/transactions', transactionRoutes);
router.use('/categories', categoryRoutes);
router.use('/budgets', budgetRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/transfers', transferRoutes);
router.use('/notifications', notificationRoutes);
router.use('/settings', settingsRoutes);
router.use('/upload', uploadRoutes);
router.use('/data', dataRoutes);

export default router;