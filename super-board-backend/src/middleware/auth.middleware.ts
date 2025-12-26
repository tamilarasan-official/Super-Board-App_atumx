/**
 * Authentication Middleware
 * JWT token verification and user attachment
 */

import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, DecodedToken } from '../config/jwt';
import { getPrismaClient } from '../config/database';
import { sendUnauthorized, sendForbidden } from '../utils/response';
import { logger } from '../utils/logger';

// Extend Express Request to include user
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
      };
      token?: string;
    }
  }
}

/**
 * Extract token from request headers
 */
const extractToken = (req: Request): string | null => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return null;
  }

  // Support "Bearer <token>" format
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }

  return authHeader;
};

/**
 * Authentication middleware - requires valid JWT
 */
export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = extractToken(req);

    if (!token) {
      sendUnauthorized(res, 'No authentication token provided');
      return;
    }

    // Verify token
    const decoded = verifyAccessToken(token);

    if (!decoded) {
      sendUnauthorized(res, 'Invalid or expired token');
      return;
    }

    // Verify user exists in database
    const prisma = getPrismaClient();
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, email: true },
    });

    if (!user) {
      sendUnauthorized(res, 'User not found');
      return;
    }

    // Attach user to request
    req.user = {
      id: user.id,
      email: user.email,
    };
    req.token = token;

    next();
  } catch (error) {
    logger.error('Authentication error:', error);
    sendUnauthorized(res, 'Authentication failed');
  }
};

/**
 * Optional authentication - attaches user if token is valid, continues otherwise
 */
export const optionalAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = extractToken(req);

    if (!token) {
      next();
      return;
    }

    const decoded = verifyAccessToken(token);

    if (decoded) {
      const prisma = getPrismaClient();
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, email: true },
      });

      if (user) {
        req.user = {
          id: user.id,
          email: user.email,
        };
        req.token = token;
      }
    }

    next();
  } catch (error) {
    // Continue without user on error
    logger.debug('Optional auth failed:', error);
    next();
  }
};

/**
 * Check if user owns the resource
 */
export const requireOwnership = (
  getOwnerId: (req: Request) => Promise<string | null>
) => {
  return async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user) {
        sendUnauthorized(res, 'Authentication required');
        return;
      }

      const ownerId = await getOwnerId(req);

      if (!ownerId) {
        sendForbidden(res, 'Resource not found');
        return;
      }

      if (ownerId !== req.user.id) {
        sendForbidden(res, 'You do not have permission to access this resource');
        return;
      }

      next();
    } catch (error) {
      logger.error('Ownership check error:', error);
      sendForbidden(res, 'Permission check failed');
    }
  };
};

/**
 * Require email verification
 */
export const requireVerifiedEmail = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      sendUnauthorized(res, 'Authentication required');
      return;
    }

    const prisma = getPrismaClient();
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { emailVerified: true },
    });

    if (!user?.emailVerified) {
      sendForbidden(res, 'Email verification required');
      return;
    }

    next();
  } catch (error) {
    logger.error('Email verification check error:', error);
    sendForbidden(res, 'Verification check failed');
  }
};

export default {
  authenticate,
  optionalAuth,
  requireOwnership,
  requireVerifiedEmail,
};
