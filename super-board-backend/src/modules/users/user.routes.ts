/**
 * User Routes
 * User management API endpoints
 */

import { Router } from 'express';
import userController from './user.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { validateBody } from '../../middleware/validation.middleware';
import { uploadImage } from '../../utils/upload';
import { uploadLimiter } from '../../middleware/rateLimit.middleware';
import Joi from 'joi';
import { commonSchemas } from '../../middleware/validation.middleware';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Validation schemas
const updateProfileSchema = Joi.object({
  fullName: Joi.string().min(2).max(100).trim().optional(),
});

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: commonSchemas.password.required(),
});

const deleteAccountSchema = Joi.object({
  password: Joi.string().required(),
});

/**
 * @route   GET /api/users/me
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/me', userController.getProfile);

/**
 * @route   PUT /api/users/me
 * @desc    Update current user profile
 * @access  Private
 */
router.put('/me', validateBody(updateProfileSchema), userController.updateProfile);

/**
 * @route   POST /api/users/me/avatar
 * @desc    Upload user avatar
 * @access  Private
 */
router.post(
  '/me/avatar',
  uploadLimiter,
  uploadImage.single('avatar'),
  userController.uploadAvatar
);

/**
 * @route   PUT /api/users/me/password
 * @desc    Change user password
 * @access  Private
 */
router.put(
  '/me/password',
  validateBody(changePasswordSchema),
  userController.changePassword
);

/**
 * @route   DELETE /api/users/me
 * @desc    Delete user account
 * @access  Private
 */
router.delete('/me', validateBody(deleteAccountSchema), userController.deleteAccount);

/**
 * @route   GET /api/users/me/stats
 * @desc    Get user statistics
 * @access  Private
 */
router.get('/me/stats', userController.getStats);

export default router;
