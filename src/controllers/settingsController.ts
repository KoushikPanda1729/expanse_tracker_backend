import { Response } from 'express';
import { User } from '../models';
import { AuthRequest } from '../types';
import { asyncHandler } from '../middleware';

const currencies = [
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥' }
];

const languages = [
  { code: 'EN', name: 'English' },
  { code: 'ES', name: 'Spanish' },
  { code: 'FR', name: 'French' },
  { code: 'DE', name: 'German' },
  { code: 'IT', name: 'Italian' },
  { code: 'PT', name: 'Portuguese' },
  { code: 'RU', name: 'Russian' },
  { code: 'JA', name: 'Japanese' },
  { code: 'KO', name: 'Korean' },
  { code: 'ZH', name: 'Chinese' }
];

const themes = [
  { code: 'light', name: 'Light' },
  { code: 'dark', name: 'Dark' },
  { code: 'device', name: 'Device Default' }
];

export const getCurrencies = asyncHandler(async (req: AuthRequest, res: Response) => {
  res.json({
    success: true,
    data: { currencies }
  });
});

export const getLanguages = asyncHandler(async (req: AuthRequest, res: Response) => {
  res.json({
    success: true,
    data: { languages }
  });
});

export const getThemes = asyncHandler(async (req: AuthRequest, res: Response) => {
  res.json({
    success: true,
    data: { themes }
  });
});

export const updateCurrency = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { currency } = req.body;
  const userId = req.user?.id;

  const user = await User.findById(userId);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  if (!currencies.find(c => c.code === currency)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid currency code'
    });
  }

  user.preferences.currency = currency;
  await user.save();

  res.json({
    success: true,
    message: 'Currency updated successfully',
    data: {
      currency: user.preferences.currency
    }
  });
});

export const updateLanguage = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { language } = req.body;
  const userId = req.user?.id;

  const user = await User.findById(userId);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  if (!languages.find(l => l.code === language)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid language code'
    });
  }

  user.preferences.language = language;
  await user.save();

  res.json({
    success: true,
    message: 'Language updated successfully',
    data: {
      language: user.preferences.language
    }
  });
});

export const updateTheme = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { theme } = req.body;
  const userId = req.user?.id;

  const user = await User.findById(userId);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  if (!themes.find(t => t.code === theme)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid theme'
    });
  }

  user.preferences.theme = theme as 'light' | 'dark' | 'device';
  await user.save();

  res.json({
    success: true,
    message: 'Theme updated successfully',
    data: {
      theme: user.preferences.theme
    }
  });
});

export const updateNotificationSettings = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { expenseAlert, budgetAlert, tipsTricks } = req.body;
  const userId = req.user?.id;

  const user = await User.findById(userId);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  // Update notification preferences
  if (expenseAlert !== undefined) {
    user.preferences.notifications.expenseAlert = expenseAlert;
  }
  if (budgetAlert !== undefined) {
    user.preferences.notifications.budgetAlert = budgetAlert;
  }
  if (tipsTricks !== undefined) {
    user.preferences.notifications.tipsTricks = tipsTricks;
  }

  await user.save();

  res.json({
    success: true,
    message: 'Notification settings updated successfully',
    data: {
      notifications: user.preferences.notifications
    }
  });
});

export const updateSecuritySettings = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { pinEnabled, fingerprintEnabled, faceIdEnabled } = req.body;
  const userId = req.user?.id;

  const user = await User.findById(userId);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  // Update security preferences
  if (pinEnabled !== undefined) {
    user.preferences.security.pinEnabled = pinEnabled;
  }
  if (fingerprintEnabled !== undefined) {
    user.preferences.security.fingerprintEnabled = fingerprintEnabled;
  }
  if (faceIdEnabled !== undefined) {
    user.preferences.security.faceIdEnabled = faceIdEnabled;
  }

  await user.save();

  res.json({
    success: true,
    message: 'Security settings updated successfully',
    data: {
      security: user.preferences.security
    }
  });
});

export const getAllSettings = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;

  const user = await User.findById(userId);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  res.json({
    success: true,
    data: {
      preferences: user.preferences,
      available: {
        currencies,
        languages,
        themes
      }
    }
  });
});

export const resetSettings = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;

  const user = await User.findById(userId);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  // Reset to default preferences
  user.preferences = {
    currency: 'USD',
    language: 'EN',
    theme: 'light',
    notifications: {
      expenseAlert: true,
      budgetAlert: true,
      tipsTricks: true
    },
    security: {
      pinEnabled: false,
      fingerprintEnabled: false,
      faceIdEnabled: false
    }
  };

  await user.save();

  res.json({
    success: true,
    message: 'Settings reset to defaults successfully',
    data: {
      preferences: user.preferences
    }
  });
});