/**
 * Logger Middleware
 * HTTP request logging with Morgan
 */

import morgan, { StreamOptions } from 'morgan';
import { Request, Response } from 'express';
import { logger, morganStream } from '../utils/logger';
import { config } from '../config';

// Custom token for user ID
morgan.token('user-id', (req: Request) => {
  return req.user?.id || 'anonymous';
});

// Custom token for response time in ms
morgan.token('response-time-ms', (req: Request, res: Response) => {
  const startTime = (req as any)._startTime;
  if (!startTime) return '-';
  const diff = process.hrtime(startTime);
  const time = diff[0] * 1e3 + diff[1] * 1e-6;
  return time.toFixed(2);
});

// Custom token for request body (for debugging)
morgan.token('body', (req: Request) => {
  if (config.isDevelopment && req.body && Object.keys(req.body).length > 0) {
    // Redact sensitive fields
    const sanitizedBody = { ...req.body };
    const sensitiveFields = ['password', 'passwordHash', 'token', 'refreshToken'];
    sensitiveFields.forEach((field) => {
      if (sanitizedBody[field]) {
        sanitizedBody[field] = '[REDACTED]';
      }
    });
    return JSON.stringify(sanitizedBody);
  }
  return '';
});

// Development format - verbose
const developmentFormat = ':method :url :status :response-time-ms ms - :res[content-length] - :user-id :body';

// Production format - compact
const productionFormat = ':remote-addr - :user-id [:date[clf]] ":method :url HTTP/:http-version" :status :res[content-length] ":referrer" ":user-agent" :response-time-ms ms';

// Stream for Morgan
const stream: StreamOptions = {
  write: (message: string) => morganStream.write(message),
};

// Skip logging for certain paths
const skip = (req: Request, res: Response): boolean => {
  // Skip health check endpoints
  if (req.path === '/health' || req.path === '/api/health') {
    return true;
  }

  // Skip static assets in production
  if (config.isProduction && req.path.startsWith('/static')) {
    return true;
  }

  return false;
};

// Request start time middleware
export const requestTimer = (req: Request, res: Response, next: Function) => {
  (req as any)._startTime = process.hrtime();
  next();
};

// Development logger
export const developmentLogger = morgan(developmentFormat, {
  stream,
  skip,
});

// Production logger
export const productionLogger = morgan(productionFormat, {
  stream,
  skip,
});

// Get appropriate logger based on environment
export const httpLogger = config.isProduction ? productionLogger : developmentLogger;

// Request ID middleware
export const requestId = (req: Request, res: Response, next: Function) => {
  const id = req.headers['x-request-id'] as string ||
             `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  (req as any).requestId = id;
  res.setHeader('X-Request-ID', id);

  next();
};

// Log slow requests
export const slowRequestLogger = (threshold: number = 1000) => {
  return (req: Request, res: Response, next: Function) => {
    const startTime = Date.now();

    res.on('finish', () => {
      const duration = Date.now() - startTime;
      if (duration > threshold) {
        logger.warn('Slow request detected', {
          method: req.method,
          path: req.path,
          duration,
          userId: req.user?.id,
          statusCode: res.statusCode,
        });
      }
    });

    next();
  };
};

export default {
  httpLogger,
  requestTimer,
  requestId,
  slowRequestLogger,
  developmentLogger,
  productionLogger,
};
