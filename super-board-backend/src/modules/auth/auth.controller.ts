/**
 * Auth Controller
 * Handle authentication HTTP requests
 */

import { Request, Response } from 'express';
import authService from './auth.service';
import { asyncHandler } from '../../middleware/error.middleware';
import {
  sendSuccess,
  sendCreated,
  sendNoContent,
} from '../../utils/response';
import { logger } from '../../utils/logger';

/**
 * Register new user
 * POST /api/auth/register
 */
export const register = asyncHandler(async (req: Request, res: Response) => {
  const { email, password, fullName } = req.body;

  const result = await authService.register({ email, password, fullName });

  logger.info(`User registered: ${result.user.email}`);

  sendCreated(res, {
    user: result.user,
    tokens: result.tokens,
  }, 'Registration successful. Please verify your email.');
});

/**
 * Login user
 * POST /api/auth/login
 */
export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  const result = await authService.login({ email, password });

  logger.info(`User logged in: ${result.user.email}`);

  sendSuccess(res, {
    user: result.user,
    tokens: result.tokens,
  }, 'Login successful');
});

/**
 * Logout user
 * POST /api/auth/logout
 */
export const logout = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = req.body;
  const userId = req.user!.id;

  if (refreshToken) {
    await authService.logout(userId, refreshToken);
  }

  logger.info(`User logged out: ${userId}`);

  sendSuccess(res, null, 'Logout successful');
});

/**
 * Refresh access token
 * POST /api/auth/refresh
 */
export const refreshToken = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = req.body;

  const tokens = await authService.refreshAccessToken(refreshToken);

  sendSuccess(res, { tokens }, 'Token refreshed successfully');
});

/**
 * Request password reset
 * POST /api/auth/forgot-password
 */
export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.body;

  await authService.forgotPassword(email);

  // Always return success to prevent email enumeration
  sendSuccess(
    res,
    null,
    'If an account with that email exists, a password reset link has been sent.'
  );
});

/**
 * Reset password with token
 * POST /api/auth/reset-password
 */
export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const { token, password } = req.body;

  await authService.resetPassword(token, password);

  sendSuccess(res, null, 'Password reset successful. Please login with your new password.');
});

/**
 * Verify email address
 * GET /api/auth/verify-email
 */
export const verifyEmail = asyncHandler(async (req: Request, res: Response) => {
  const { token } = req.query as { token: string };

  await authService.verifyEmail(token);

  sendSuccess(res, null, 'Email verified successfully');
});

/**
 * Resend verification email
 * POST /api/auth/resend-verification
 */
export const resendVerification = asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.body;

  await authService.resendVerificationEmail(email);

  sendSuccess(res, null, 'Verification email sent');
});

/**
 * Get current user (test auth)
 * GET /api/auth/me
 */
export const getCurrentUser = asyncHandler(async (req: Request, res: Response) => {
  sendSuccess(res, { user: req.user }, 'User retrieved successfully');
});

export default {
  register,
  login,
  logout,
  refreshToken,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerification,
  getCurrentUser,
};
