/**
 * Firmware Routes
 * Firmware management API endpoints
 */

import { Router } from 'express';
import firmwareController from './firmware.controller';
import { authenticate, optionalAuth } from '../../middleware/auth.middleware';
import { validateBody, validateParams } from '../../middleware/validation.middleware';
import { uploadFirmware } from '../../utils/upload';
import Joi from 'joi';

const router = Router();

// Validation schemas
const checkUpdateSchema = Joi.object({
  currentVersion: Joi.string().required(),
});

const versionParamSchema = Joi.object({
  version: Joi.string().required(),
});

/**
 * @route   GET /api/firmware/latest
 * @desc    Get latest firmware version
 * @access  Public
 */
router.get('/latest', firmwareController.getLatestVersion);

/**
 * @route   GET /api/firmware/versions
 * @desc    Get all firmware versions
 * @access  Public
 */
router.get('/versions', firmwareController.getAllVersions);

/**
 * @route   POST /api/firmware/check-update
 * @desc    Check if firmware update is available
 * @access  Public
 */
router.post(
  '/check-update',
  validateBody(checkUpdateSchema),
  firmwareController.checkForUpdate
);

/**
 * @route   GET /api/firmware/:version
 * @desc    Get download URL for specific version
 * @access  Private
 */
router.get(
  '/:version',
  authenticate,
  validateParams(versionParamSchema),
  firmwareController.getDownloadUrl
);

/**
 * @route   POST /api/firmware/upload
 * @desc    Upload new firmware version (admin only)
 * @access  Private (Admin)
 */
router.post(
  '/upload',
  authenticate,
  // TODO: Add admin middleware
  uploadFirmware.single('firmware'),
  firmwareController.uploadFirmware
);

export default router;
