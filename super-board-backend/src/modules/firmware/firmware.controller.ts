/**
 * Firmware Controller
 * Handle firmware HTTP requests
 */

import { Request, Response } from 'express';
import firmwareService from './firmware.service';
import { asyncHandler } from '../../middleware/error.middleware';
import { sendSuccess, sendCreated } from '../../utils/response';

/**
 * Get latest firmware version
 * GET /api/firmware/latest
 */
export const getLatestVersion = asyncHandler(async (req: Request, res: Response) => {
  const stableOnly = req.query.stable !== 'false';
  const firmware = await firmwareService.getLatestVersion(stableOnly);
  sendSuccess(res, { firmware });
});

/**
 * Get all firmware versions
 * GET /api/firmware/versions
 */
export const getAllVersions = asyncHandler(async (req: Request, res: Response) => {
  const versions = await firmwareService.getAllVersions();
  sendSuccess(res, { versions });
});

/**
 * Check for firmware update
 * POST /api/firmware/check-update
 */
export const checkForUpdate = asyncHandler(async (req: Request, res: Response) => {
  const { currentVersion } = req.body;
  const result = await firmwareService.checkForUpdate(currentVersion);
  sendSuccess(res, result);
});

/**
 * Get firmware download URL
 * GET /api/firmware/:version
 */
export const getDownloadUrl = asyncHandler(async (req: Request, res: Response) => {
  const { version } = req.params;
  const downloadUrl = await firmwareService.getDownloadUrl(version);
  sendSuccess(res, { downloadUrl });
});

/**
 * Upload new firmware version (admin only)
 * POST /api/firmware/upload
 */
export const uploadFirmware = asyncHandler(async (req: Request, res: Response) => {
  const { version, releaseNotes, isStable } = req.body;

  if (!req.file) {
    return sendSuccess(res, null, 'No firmware file uploaded');
  }

  const firmware = await firmwareService.uploadFirmware(
    { version, releaseNotes, isStable: isStable === 'true' },
    req.file
  );

  sendCreated(res, { firmware }, 'Firmware uploaded successfully');
});

export default {
  getLatestVersion,
  getAllVersions,
  checkForUpdate,
  getDownloadUrl,
  uploadFirmware,
};
