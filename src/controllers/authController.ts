import { Request, Response } from 'express';
import { User } from '../models';
import { asyncHandler } from '../middleware';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { AuthRequest } from '../types';
import passport from '../config/passport';

const generateVerificationCode = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const sendEmail = async (to: string, subject: string, html: string): Promise<void> => {
  const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT || '587'),
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || 'noreply@montra.com',
    to,
    subject,
    html,
  });
};

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { name, email, password, phone } = req.body;

  const existingUser = await User.findOne({
    $or: [
      { email },
      ...(phone ? [{ phone }] : [])
    ]
  });

  if (existingUser) {
    if (existingUser.email === email) {
      return res.status(400).json({
        success: false,
        message: 'Email is already registered'
      });
    }
    if (existingUser.phone === phone) {
      return res.status(400).json({
        success: false,
        message: 'Phone number is already registered'
      });
    }
  }

  const verificationCode = generateVerificationCode();

  const user = await User.create({
    name,
    email,
    password,
    phone,
    verificationCode,
    isVerified: false
  });

  try {
    await sendEmail(
      email,
      'Verify Your Email - Montra Finance',
      `
        <h2>Welcome to Montra Finance!</h2>
        <p>Hello ${name},</p>
        <p>Thank you for registering with Montra Finance. Please verify your email address to complete your registration.</p>
        <p>Your verification code is: <strong>${verificationCode}</strong></p>
        <p>This code will expire in 24 hours.</p>
        <p>If you didn't create this account, please ignore this email.</p>
        <br>
        <p>Best regards,<br>The Montra Finance Team</p>
      `
    );
  } catch (emailError) {
    console.error('Email sending failed:', emailError);
  }

  res.status(201).json({
    success: true,
    message: 'User registered successfully. Please check your email for verification code.',
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        isVerified: user.isVerified
      }
    }
  });
});

export const verifyEmail = asyncHandler(async (req: Request, res: Response) => {
  const { email, verificationCode } = req.body;

  const user = await User.findOne({ email }).select('+verificationCode');

  if (!user) {
    return res.status(400).json({
      success: false,
      message: 'User not found'
    });
  }

  if (user.isVerified) {
    return res.status(400).json({
      success: false,
      message: 'Email is already verified'
    });
  }

  if (user.verificationCode !== verificationCode) {
    return res.status(400).json({
      success: false,
      message: 'Invalid verification code'
    });
  }

  user.isVerified = true;
  user.verificationCode = undefined;
  await user.save();

  const accessToken = user.generateAccessToken();
  const refreshToken = user.generateRefreshToken();

  user.refreshToken = refreshToken;
  await user.save();

  const accessTokenCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
    maxAge: 15 * 60 * 1000 // 15 minutes
  };

  const refreshTokenCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
    maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
  };

  res.cookie('accessToken', accessToken, accessTokenCookieOptions);
  res.cookie('refreshToken', refreshToken, refreshTokenCookieOptions);

  res.json({
    success: true,
    message: 'Email verified successfully',
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        isVerified: user.isVerified,
        preferences: user.preferences
      },
      accessToken,
      refreshToken
    }
  });
});

export const resendVerification = asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.body;

  const user = await User.findOne({ email });

  if (!user) {
    return res.status(400).json({
      success: false,
      message: 'User not found'
    });
  }

  if (user.isVerified) {
    return res.status(400).json({
      success: false,
      message: 'Email is already verified'
    });
  }

  const verificationCode = generateVerificationCode();
  user.verificationCode = verificationCode;
  await user.save();

  try {
    await sendEmail(
      email,
      'Verify Your Email - Montra Finance',
      `
        <h2>Email Verification</h2>
        <p>Hello ${user.name},</p>
        <p>Your new verification code is: <strong>${verificationCode}</strong></p>
        <p>This code will expire in 24 hours.</p>
        <br>
        <p>Best regards,<br>The Montra Finance Team</p>
      `
    );
  } catch (emailError) {
    console.error('Email sending failed:', emailError);
    return res.status(500).json({
      success: false,
      message: 'Failed to send verification email'
    });
  }

  res.json({
    success: true,
    message: 'Verification code sent successfully'
  });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password'
    });
  }

  if (!user.isVerified) {
    return res.status(401).json({
      success: false,
      message: 'Please verify your email before logging in'
    });
  }

  const accessToken = user.generateAccessToken();
  const refreshToken = user.generateRefreshToken();

  user.refreshToken = refreshToken;
  await user.save();

  const accessTokenCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
    maxAge: 15 * 60 * 1000 // 15 minutes
  };

  const refreshTokenCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
    maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
  };

  res.cookie('accessToken', accessToken, accessTokenCookieOptions);
  res.cookie('refreshToken', refreshToken, refreshTokenCookieOptions);

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        profileImage: user.profileImage,
        preferences: user.preferences
      },
      accessToken,
      refreshToken
    }
  });
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.body;

  const user = await User.findOne({ email });

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found with this email'
    });
  }

  const resetToken = crypto.randomBytes(32).toString('hex');
  user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
  user.resetPasswordExpire = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  await user.save();

  const resetUrl = `${req.protocol}://${req.get('host')}/api/auth/reset-password/${resetToken}`;

  try {
    await sendEmail(
      email,
      'Password Reset - Montra Finance',
      `
        <h2>Password Reset Request</h2>
        <p>Hello ${user.name},</p>
        <p>You have requested a password reset. Please click the link below to reset your password:</p>
        <a href="${resetUrl}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Reset Password</a>
        <p>If the button doesn't work, copy and paste this URL into your browser:</p>
        <p>${resetUrl}</p>
        <p>This link will expire in 10 minutes.</p>
        <p>If you didn't request this password reset, please ignore this email.</p>
        <br>
        <p>Best regards,<br>The Montra Finance Team</p>
      `
    );

    res.json({
      success: true,
      message: 'Password reset email sent'
    });
  } catch (emailError) {
    console.error('Email sending failed:', emailError);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    res.status(500).json({
      success: false,
      message: 'Failed to send password reset email'
    });
  }
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const { token } = req.params;
  const { password } = req.body;

  const resetPasswordToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    resetPasswordToken,
    resetPasswordExpire: { $gt: Date.now() }
  });

  if (!user) {
    return res.status(400).json({
      success: false,
      message: 'Invalid or expired password reset token'
    });
  }

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  user.refreshToken = undefined; // Clear refresh token for security

  await user.save();

  const accessToken = user.generateAccessToken();
  const refreshToken = user.generateRefreshToken();

  user.refreshToken = refreshToken;
  await user.save();

  const accessTokenCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
    maxAge: 15 * 60 * 1000 // 15 minutes
  };

  const refreshTokenCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
    maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
  };

  res.cookie('accessToken', accessToken, accessTokenCookieOptions);
  res.cookie('refreshToken', refreshToken, refreshTokenCookieOptions);

  res.json({
    success: true,
    message: 'Password reset successful',
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        profileImage: user.profileImage,
        preferences: user.preferences
      },
      accessToken,
      refreshToken
    }
  });
});

export const logout = asyncHandler(async (req: AuthRequest, res: Response) => {
  let refreshToken = req.body.refreshToken;
  
  // If not found in body, try to get from cookies
  if (!refreshToken && req.cookies?.refreshToken) {
    refreshToken = req.cookies.refreshToken;
  }

  const userId = req.user?.id;

  if (refreshToken && userId) {
    const user = await User.findById(userId);
    if (user && user.refreshToken === refreshToken) {
      user.refreshToken = undefined;
      await user.save();
    }
  }

  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');

  res.json({
    success: true,
    message: 'Logout successful'
  });
});

export const me = asyncHandler(async (req: AuthRequest, res: Response) => {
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
        createdAt: user.createdAt
      }
    }
  });
});

export const googleAuth = passport.authenticate('google', {
  scope: ['profile', 'email']
});

export const googleCallback = asyncHandler(async (req: Request, res: Response) => {
  passport.authenticate('google', { session: false }, async (err: any, user: any) => {
    if (err) {
      return res.redirect(`${process.env.CLIENT_URL || 'http://localhost:3000'}/login?error=auth_failed`);
    }

    if (!user) {
      return res.redirect(`${process.env.CLIENT_URL || 'http://localhost:3000'}/login?error=auth_failed`);
    }

    try {
      const accessToken = user.generateAccessToken();
      const refreshToken = user.generateRefreshToken();

      user.refreshToken = refreshToken;
      await user.save();

      const accessTokenCookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict' as const,
        maxAge: 15 * 60 * 1000
      };

      const refreshTokenCookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict' as const,
        maxAge: 30 * 24 * 60 * 60 * 1000
      };

      res.cookie('accessToken', accessToken, accessTokenCookieOptions);
      res.cookie('refreshToken', refreshToken, refreshTokenCookieOptions);

      res.redirect(`${process.env.CLIENT_URL || 'http://localhost:3000'}/dashboard?auth=success`);
    } catch (error) {
      console.error('Google auth callback error:', error);
      res.redirect(`${process.env.CLIENT_URL || 'http://localhost:3000'}/login?error=auth_failed`);
    }
  })(req, res);
});