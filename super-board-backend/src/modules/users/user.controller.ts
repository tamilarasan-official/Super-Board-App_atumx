/**
 * User Controller
 * Handle user HTTP requests
 */

import { Request, Response } from 'express';
import userService from './user.service';
import { asyncHandler } from '../../middleware/error.middleware';
import { sendSuccess, sendNoContent } from '../../utils/response';

/**
 * Get current user profile
 * GET /api/users/me
 */
export const getProfile = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const user = await userService.getUserById(userId);
  sendSuccess(res, { user });
});

/**
 * Update current user profile
 * PUT /api/users/me
 */
export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { fullName } = req.body;

  const user = await userService.updateProfile(userId, { fullName });
  sendSuccess(res, { user }, 'Profile updated successfully');
});

/**
 * Upload user avatar
 * POST /api/users/me/avatar
 */
export const uploadAvatar = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  if (!req.file) {
    return sendSuccess(res, null, 'No file uploaded');
  }

  const avatarUrl = await userService.uploadAvatar(userId, req.file);
  sendSuccess(res, { avatarUrl }, 'Avatar uploaded successfully');
});

/**
 * Change password
 * PUT /api/users/me/password
 */
export const changePassword = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { currentPassword, newPassword } = req.body;

  await userService.changePassword(userId, currentPassword, newPassword);
  sendSuccess(res, null, 'Password changed successfully');
});

/**
 * Delete account
 * DELETE /api/users/me
 */
export const deleteAccount = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { password } = req.body;

  await userService.deleteAccount(userId, password);
  sendNoContent(res);
});

/**
 * Get user statistics
 * GET /api/users/me/stats
 */
export const getStats = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const stats = await userService.getUserStats(userId);
  sendSuccess(res, { stats });
});

export default {
  getProfile,
  updateProfile,
  uploadAvatar,
  changePassword,
  deleteAccount,
  getStats,
};
