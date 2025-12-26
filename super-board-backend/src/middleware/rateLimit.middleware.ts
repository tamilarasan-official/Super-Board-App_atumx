/**
 * Rate Limiting Middleware
 * Protect against brute force and DoS attacks
 */

import rateLimit, { RateLimitRequestHandler, Options } from 'express-rate-limit';
import { Request, Response } from 'express';
import { getRedisClient } from '../config/redis';
import { config } from '../config';
import { sendTooManyRequests } from '../utils/response';
import { logger } from '../utils/logger';

// Custom key generator - use user ID if authenticated, otherwise IP
const keyGenerator = (req: Request): string => {
  if (req.user?.id) {
    return `user:${req.user.id}`;
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
};

// Custom handler for rate limit exceeded
const rateLimitHandler = (req: Request, res: Response): void => {
  logger.warn('Rate limit exceeded', {
    ip: req.ip,
    userId: req.user?.id,
    path: req.path,
    method: req.method,
  });

  sendTooManyRequests(res, 'Too many requests, please try again later');
};

// Skip rate limiting for certain paths
const skipHandler = (req: Request): boolean => {
  const skipPaths = ['/health', '/api/health', '/docs', '/api/docs'];
  return skipPaths.some((path) => req.path.startsWith(path));
};

/**
 * Default rate limiter
 * 100 requests per 15 minutes
 */
export const defaultLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  keyGenerator,
  handler: rateLimitHandler,
  skip: skipHandler,
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many requests',
});

/**
 * Strict rate limiter for auth endpoints
 * 5 requests per 15 minutes
 */
export const authLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  keyGenerator,
  handler: rateLimitHandler,
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many authentication attempts',
});

/**
 * Login rate limiter
 * 5 attempts per 15 minutes
 */
export const loginLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  keyGenerator: (req: Request) => {
    // Key by email + IP for login attempts
    const email = req.body?.email || '';
    const ip = req.ip || '';
    return `login:${email}:${ip}`;
  },
  handler: rateLimitHandler,
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many login attempts, please try again later',
});

/**
 * Password reset rate limiter
 * 3 requests per hour
 */
export const passwordResetLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3,
  keyGenerator,
  handler: rateLimitHandler,
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many password reset attempts',
});

/**
 * API rate limiter (more permissive)
 * 1000 requests per 15 minutes
 */
export const apiLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  keyGenerator,
  handler: rateLimitHandler,
  skip: skipHandler,
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Upload rate limiter
 * 20 uploads per hour
 */
export const uploadLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20,
  keyGenerator,
  handler: rateLimitHandler,
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many uploads, please try again later',
});

/**
 * Create custom rate limiter
 */
export const createLimiter = (options: Partial<Options>): RateLimitRequestHandler => {
  return rateLimit({
    windowMs: options.windowMs || 15 * 60 * 1000,
    max: options.max || 100,
    keyGenerator,
    handler: rateLimitHandler,
    standardHeaders: true,
    legacyHeaders: false,
    ...options,
  });
};

/**
 * Redis-based rate limiter (for distributed systems)
 * Uses Redis to share rate limit counts across multiple instances
 */
export const createRedisLimiter = async (options: {
  windowMs?: number;
  max?: number;
  prefix?: string;
}): Promise<RateLimitRequestHandler> => {
  const { windowMs = 15 * 60 * 1000, max = 100, prefix = 'rl:' } = options;

  // Dynamic import for Redis store
  try {
    const RedisStore = (await import('rate-limit-redis')).default;
    const redis = getRedisClient();

    return rateLimit({
      windowMs,
      max,
      keyGenerator,
      handler: rateLimitHandler,
      standardHeaders: true,
      legacyHeaders: false,
      store: new RedisStore({
        sendCommand: (...args: string[]) => redis.call(args[0], ...args.slice(1)) as any,
        prefix,
      }),
    });
  } catch (error) {
    logger.warn('Redis rate limiter not available, falling back to memory store');
    return createLimiter({ windowMs, max });
  }
};

export default {
  defaultLimiter,
  authLimiter,
  loginLimiter,
  passwordResetLimiter,
  apiLimiter,
  uploadLimiter,
  createLimiter,
  createRedisLimiter,
};
