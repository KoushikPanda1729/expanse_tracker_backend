import { Response } from 'express';
import { User } from '../models';
import { AuthRequest } from '../types';
import { asyncHandler } from '../middleware';
import path from 'path';
import fs from 'fs';

export const getProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = await User.findById(req.user?.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  res.json({
    success: true,
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        profileImage: user.profileImage,
        preferences: user.preferences,
        isVerified: user.isVerified,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      }
    }
  });
});

export const updateProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { name, phone } = req.body;
  const userId = req.user?.id;

  const user = await User.findById(userId);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  // Check if phone number is already taken by another user
  if (phone && phone !== user.phone) {
    const existingUser = await User.findOne({ phone, _id: { $ne: userId } });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Phone number is already registered'
      });
    }
  }

  user.name = name || user.name;
  user.phone = phone || user.phone;

  await user.save();

  res.json({
    success: true,
    message: 'Profile updated successfully',
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        profileImage: user.profileImage,
        preferences: user.preferences,
        isVerified: user.isVerified,
        updatedAt: user.updatedAt
      }
    }
  });
});

export const updatePreferences = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { currency, language, theme, notifications, security } = req.body;
  const userId = req.user?.id;

  const user = await User.findById(userId);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  // Update preferences
  if (currency) user.preferences.currency = currency;
  if (language) user.preferences.language = language;
  if (theme) user.preferences.theme = theme;
  
  if (notifications) {
    user.preferences.notifications = {
      ...user.preferences.notifications,
      ...notifications
    };
  }

  if (security) {
    user.preferences.security = {
      ...user.preferences.security,
      ...security
    };
  }

  await user.save();

  res.json({
    success: true,
    message: 'Preferences updated successfully',
    data: {
      preferences: user.preferences
    }
  });
});

export const updateSecurity = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { currentPassword, newPassword, security } = req.body;
  const userId = req.user?.id;

  const user = await User.findById(userId).select('+password');

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  // If changing password, verify current password
  if (newPassword) {
    if (!currentPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password is required to change password'
      });
    }

    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    user.password = newPassword;
    // Clear all refresh tokens for security
    user.refreshToken = undefined;
  }

  // Update security preferences
  if (security) {
    user.preferences.security = {
      ...user.preferences.security,
      ...security
    };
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

export const uploadAvatar = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;

  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'No file uploaded'
    });
  }

  const user = await User.findById(userId);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  // Delete old profile image if exists
  if (user.profileImage) {
    const oldImagePath = path.join(process.cwd(), user.profileImage);
    if (fs.existsSync(oldImagePath)) {
      fs.unlinkSync(oldImagePath);
    }
  }

  // Store relative path
  const relativePath = path.relative(process.cwd(), req.file.path).replace(/\\/g, '/');
  user.profileImage = relativePath;

  await user.save();

  res.json({
    success: true,
    message: 'Avatar uploaded successfully',
    data: {
      profileImage: user.profileImage
    }
  });
});

export const deleteAccount = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { password } = req.body;
  const userId = req.user?.id;

  const user = await User.findById(userId).select('+password');

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    return res.status(400).json({
      success: false,
      message: 'Password is incorrect'
    });
  }

  // Delete profile image if exists
  if (user.profileImage) {
    const imagePath = path.join(process.cwd(), user.profileImage);
    if (fs.existsSync(imagePath)) {
      fs.unlinkSync(imagePath);
    }
  }

  // In a real application, you might want to soft delete or archive the data
  // For now, we'll just delete the user (cascade delete should handle related data)
  await User.findByIdAndDelete(userId);

  res.json({
    success: true,
    message: 'Account deleted successfully'
  });
});