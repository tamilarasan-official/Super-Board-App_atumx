/**
 * JWT Configuration
 * Token generation and verification utilities
 */

import jwt, { SignOptions, JwtPayload } from 'jsonwebtoken';
import { config } from './index';
import { logger } from '../utils/logger';

// Token payload interface
export interface TokenPayload {
  userId: string;
  email: string;
  type: 'access' | 'refresh';
}

// Decoded token interface
export interface DecodedToken extends JwtPayload {
  userId: string;
  email: string;
  type: 'access' | 'refresh';
}

/**
 * Generate access token
 */
export const generateAccessToken = (payload: Omit<TokenPayload, 'type'>): string => {
  const tokenPayload: TokenPayload = {
    ...payload,
    type: 'access',
  };

  const options: SignOptions = {
    expiresIn: config.jwt.expiry,
    issuer: 'superboard-api',
    audience: 'superboard-app',
  };

  return jwt.sign(tokenPayload, config.jwt.secret, options);
};

/**
 * Generate refresh token
 */
export const generateRefreshToken = (payload: Omit<TokenPayload, 'type'>): string => {
  const tokenPayload: TokenPayload = {
    ...payload,
    type: 'refresh',
  };

  const options: SignOptions = {
    expiresIn: config.jwt.refreshExpiry,
    issuer: 'superboard-api',
    audience: 'superboard-app',
  };

  return jwt.sign(tokenPayload, config.jwt.refreshSecret, options);
};

/**
 * Verify access token
 */
export const verifyAccessToken = (token: string): DecodedToken | null => {
  try {
    const decoded = jwt.verify(token, config.jwt.secret, {
      issuer: 'superboard-api',
      audience: 'superboard-app',
    }) as DecodedToken;

    if (decoded.type !== 'access') {
      logger.warn('Invalid token type: expected access token');
      return null;
    }

    return decoded;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      logger.debug('Access token expired');
    } else if (error instanceof jwt.JsonWebTokenError) {
      logger.debug('Invalid access token:', error.message);
    } else {
      logger.error('Access token verification error:', error);
    }
    return null;
  }
};

/**
 * Verify refresh token
 */
export const verifyRefreshToken = (token: string): DecodedToken | null => {
  try {
    const decoded = jwt.verify(token, config.jwt.refreshSecret, {
      issuer: 'superboard-api',
      audience: 'superboard-app',
    }) as DecodedToken;

    if (decoded.type !== 'refresh') {
      logger.warn('Invalid token type: expected refresh token');
      return null;
    }

    return decoded;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      logger.debug('Refresh token expired');
    } else if (error instanceof jwt.JsonWebTokenError) {
      logger.debug('Invalid refresh token:', error.message);
    } else {
      logger.error('Refresh token verification error:', error);
    }
    return null;
  }
};

/**
 * Generate token pair (access + refresh)
 */
export const generateTokenPair = (
  payload: Omit<TokenPayload, 'type'>
): { accessToken: string; refreshToken: string } => {
  return {
    accessToken: generateAccessToken(payload),
    refreshToken: generateRefreshToken(payload),
  };
};

/**
 * Decode token without verification (for debugging)
 */
export const decodeToken = (token: string): DecodedToken | null => {
  try {
    return jwt.decode(token) as DecodedToken;
  } catch (error) {
    logger.error('Token decode error:', error);
    return null;
  }
};

/**
 * Get token expiry time
 */
export const getTokenExpiry = (token: string): Date | null => {
  const decoded = decodeToken(token);
  if (decoded && decoded.exp) {
    return new Date(decoded.exp * 1000);
  }
  return null;
};

/**
 * Check if token is expired
 */
export const isTokenExpired = (token: string): boolean => {
  const expiry = getTokenExpiry(token);
  if (!expiry) return true;
  return expiry.getTime() < Date.now();
};

export default {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  generateTokenPair,
  decodeToken,
  getTokenExpiry,
  isTokenExpired,
};
