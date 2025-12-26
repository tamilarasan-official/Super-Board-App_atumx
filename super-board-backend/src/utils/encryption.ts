/**
 * Encryption Utility
 * Password hashing and verification using bcrypt
 */

import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { config } from '../config';
import { logger } from './logger';

/**
 * Hash a password
 */
export const hashPassword = async (password: string): Promise<string> => {
  try {
    const salt = await bcrypt.genSalt(config.security.bcryptRounds);
    const hash = await bcrypt.hash(password, salt);
    return hash;
  } catch (error) {
    logger.error('Password hashing error:', error);
    throw new Error('Failed to hash password');
  }
};

/**
 * Compare password with hash
 */
export const comparePassword = async (
  password: string,
  hash: string
): Promise<boolean> => {
  try {
    return await bcrypt.compare(password, hash);
  } catch (error) {
    logger.error('Password comparison error:', error);
    return false;
  }
};

/**
 * Generate random token
 */
export const generateToken = (length: number = 32): string => {
  return crypto.randomBytes(length).toString('hex');
};

/**
 * Generate random numeric code (for OTP)
 */
export const generateNumericCode = (length: number = 6): string => {
  const min = Math.pow(10, length - 1);
  const max = Math.pow(10, length) - 1;
  return Math.floor(min + Math.random() * (max - min + 1)).toString();
};

/**
 * Hash a token (for storing in database)
 */
export const hashToken = (token: string): string => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

/**
 * Generate secure random string (URL-safe)
 */
export const generateSecureString = (length: number = 32): string => {
  return crypto.randomBytes(length).toString('base64url');
};

/**
 * Encrypt data using AES-256-GCM
 */
export const encryptData = (
  data: string,
  key: string = config.jwt.secret
): string => {
  try {
    const iv = crypto.randomBytes(16);
    const keyBuffer = crypto.scryptSync(key, 'salt', 32);
    const cipher = crypto.createCipheriv('aes-256-gcm', keyBuffer, iv);

    let encrypted = cipher.update(data, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    const authTag = cipher.getAuthTag();

    // Return IV + AuthTag + Encrypted data
    return iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted;
  } catch (error) {
    logger.error('Encryption error:', error);
    throw new Error('Failed to encrypt data');
  }
};

/**
 * Decrypt data using AES-256-GCM
 */
export const decryptData = (
  encryptedData: string,
  key: string = config.jwt.secret
): string => {
  try {
    const parts = encryptedData.split(':');
    if (parts.length !== 3) {
      throw new Error('Invalid encrypted data format');
    }

    const iv = Buffer.from(parts[0], 'hex');
    const authTag = Buffer.from(parts[1], 'hex');
    const encrypted = parts[2];

    const keyBuffer = crypto.scryptSync(key, 'salt', 32);
    const decipher = crypto.createDecipheriv('aes-256-gcm', keyBuffer, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  } catch (error) {
    logger.error('Decryption error:', error);
    throw new Error('Failed to decrypt data');
  }
};

/**
 * Generate password reset token with expiry
 */
export const generatePasswordResetToken = (): {
  token: string;
  hashedToken: string;
  expiresAt: Date;
} => {
  const token = generateToken(32);
  const hashedToken = hashToken(token);
  const expiresAt = new Date(Date.now() + 3600000); // 1 hour

  return { token, hashedToken, expiresAt };
};

/**
 * Generate email verification token with expiry
 */
export const generateEmailVerificationToken = (): {
  token: string;
  hashedToken: string;
  expiresAt: Date;
} => {
  const token = generateToken(32);
  const hashedToken = hashToken(token);
  const expiresAt = new Date(Date.now() + 86400000); // 24 hours

  return { token, hashedToken, expiresAt };
};

/**
 * Validate password strength
 */
export const validatePasswordStrength = (password: string): {
  isValid: boolean;
  errors: string[];
} => {
  const errors: string[] = [];

  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }

  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }

  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }

  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number');
  }

  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push('Password must contain at least one special character');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

export default {
  hashPassword,
  comparePassword,
  generateToken,
  generateNumericCode,
  hashToken,
  generateSecureString,
  encryptData,
  decryptData,
  generatePasswordResetToken,
  generateEmailVerificationToken,
  validatePasswordStrength,
};
