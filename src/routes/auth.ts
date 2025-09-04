import express from 'express';
import {
  register,
  verifyEmail,
  resendVerification,
  login,
  forgotPassword,
  resetPassword,
  logout,
  me,
  googleAuth,
  googleCallback
} from '../controllers/authController';
import {
  authenticate,
  validate,
  authLimiter,
  refreshToken as refreshTokenHandler
} from '../middleware';
import {
  registerValidation,
  verifyEmailValidation,
  loginValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
  refreshTokenValidation
} from '../utils/validators';

const router = express.Router();

// Auth routes
router.post('/register', authLimiter, validate(registerValidation), register);
router.post('/verify-email', authLimiter, validate(verifyEmailValidation), verifyEmail);
router.post('/resend-verification', authLimiter, validate(forgotPasswordValidation), resendVerification);
router.post('/login', authLimiter, validate(loginValidation), login);
router.post('/forgot-password', authLimiter, validate(forgotPasswordValidation), forgotPassword);
router.post('/reset-password/:token', authLimiter, validate(resetPasswordValidation), resetPassword);
router.post('/refresh-token', validate(refreshTokenValidation), refreshTokenHandler);
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, me);

// Google OAuth routes
router.get('/google', googleAuth);
router.get('/google/callback', googleCallback);

export default router;