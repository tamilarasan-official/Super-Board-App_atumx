/**
 * Upload Utility
 * File upload handling with multer and S3
 */

import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { Request } from 'express';
import { logger } from './logger';

// Allowed file types
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const ALLOWED_FIRMWARE_TYPES = ['application/octet-stream', 'application/x-binary'];
const ALLOWED_PROJECT_TYPES = ['application/json'];

// File size limits (in bytes)
const FILE_SIZE_LIMITS = {
  image: 5 * 1024 * 1024, // 5MB
  firmware: 16 * 1024 * 1024, // 16MB
  project: 2 * 1024 * 1024, // 2MB
};

// Storage configuration for local uploads (development)
const localStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

// Memory storage for S3 uploads
const memoryStorage = multer.memoryStorage();

// File filter for images
const imageFileFilter = (
  req: Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Invalid file type. Allowed types: ${ALLOWED_IMAGE_TYPES.join(', ')}`));
  }
};

// File filter for firmware
const firmwareFileFilter = (
  req: Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ext === '.bin' || ALLOWED_FIRMWARE_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only .bin files are allowed for firmware.'));
  }
};

// File filter for project JSON
const projectFileFilter = (
  req: Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  if (ALLOWED_PROJECT_TYPES.includes(file.mimetype) ||
      path.extname(file.originalname).toLowerCase() === '.json') {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JSON files are allowed for projects.'));
  }
};

// Multer configurations
export const uploadImage = multer({
  storage: memoryStorage,
  limits: { fileSize: FILE_SIZE_LIMITS.image },
  fileFilter: imageFileFilter,
});

export const uploadFirmware = multer({
  storage: memoryStorage,
  limits: { fileSize: FILE_SIZE_LIMITS.firmware },
  fileFilter: firmwareFileFilter,
});

export const uploadProject = multer({
  storage: memoryStorage,
  limits: { fileSize: FILE_SIZE_LIMITS.project },
  fileFilter: projectFileFilter,
});

// Local upload for development
export const uploadLocal = multer({
  storage: localStorage,
  limits: { fileSize: FILE_SIZE_LIMITS.image },
  fileFilter: imageFileFilter,
});

/**
 * Generate unique filename
 */
export const generateFileName = (originalName: string): string => {
  const ext = path.extname(originalName);
  return `${uuidv4()}${ext}`;
};

/**
 * Generate file path for S3
 */
export const generateFilePath = (
  folder: string,
  userId: string,
  fileName: string
): string => {
  return `${folder}/${userId}/${fileName}`;
};

/**
 * Get file extension from mimetype
 */
export const getExtensionFromMimetype = (mimetype: string): string => {
  const mimeToExt: Record<string, string> = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/gif': '.gif',
    'image/webp': '.webp',
    'application/json': '.json',
    'application/octet-stream': '.bin',
  };

  return mimeToExt[mimetype] || '';
};

/**
 * Validate file size
 */
export const validateFileSize = (
  size: number,
  type: 'image' | 'firmware' | 'project'
): boolean => {
  return size <= FILE_SIZE_LIMITS[type];
};

/**
 * Parse file size to human readable format
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

/**
 * Clean up temporary files
 */
export const cleanupTempFile = async (filePath: string): Promise<void> => {
  try {
    const fs = await import('fs/promises');
    await fs.unlink(filePath);
    logger.debug(`Cleaned up temp file: ${filePath}`);
  } catch (error) {
    logger.error(`Failed to cleanup temp file: ${filePath}`, error);
  }
};

export default {
  uploadImage,
  uploadFirmware,
  uploadProject,
  uploadLocal,
  generateFileName,
  generateFilePath,
  getExtensionFromMimetype,
  validateFileSize,
  formatFileSize,
  cleanupTempFile,
};
