/**
 * Error Handling Middleware
 * Global error handler for Express
 */

import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';
import { sendError, sendValidationError, sendInternalError } from '../utils/response';
import { Prisma } from '@prisma/client';

// Custom error class
export class AppError extends Error {
  public statusCode: number;
  public code: string;
  public isOperational: boolean;
  public details?: unknown;

  constructor(
    message: string,
    statusCode: number = 500,
    code: string = 'INTERNAL_ERROR',
    details?: unknown
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
    this.details = details;

    Error.captureStackTrace(this, this.constructor);
  }
}

// Common error types
export class BadRequestError extends AppError {
  constructor(message: string = 'Bad request', details?: unknown) {
    super(message, 400, 'BAD_REQUEST', details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized') {
    super(message, 401, 'UNAUTHORIZED');
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = 'Forbidden') {
    super(message, 403, 'FORBIDDEN');
  }
}

export class NotFoundError extends AppError {
  constructor(message: string = 'Resource not found') {
    super(message, 404, 'NOT_FOUND');
  }
}

export class ConflictError extends AppError {
  constructor(message: string = 'Resource already exists') {
    super(message, 409, 'CONFLICT');
  }
}

export class ValidationError extends AppError {
  constructor(message: string = 'Validation failed', details?: unknown) {
    super(message, 422, 'VALIDATION_ERROR', details);
  }
}

/**
 * Handle Prisma errors
 */
const handlePrismaError = (error: Prisma.PrismaClientKnownRequestError): AppError => {
  switch (error.code) {
    case 'P2002':
      // Unique constraint violation
      const target = error.meta?.target as string[] | undefined;
      const field = target?.[0] || 'field';
      return new ConflictError(`${field} already exists`);

    case 'P2025':
      // Record not found
      return new NotFoundError('Record not found');

    case 'P2003':
      // Foreign key constraint
      return new BadRequestError('Invalid reference to related record');

    case 'P2014':
      // Required relation violation
      return new BadRequestError('Required relation is missing');

    default:
      logger.error('Unhandled Prisma error:', { code: error.code, meta: error.meta });
      return new AppError('Database error', 500, 'DATABASE_ERROR');
  }
};

/**
 * Handle validation errors from Joi
 */
const handleValidationError = (error: any): AppError => {
  if (error.isJoi) {
    const details = error.details.map((d: any) => ({
      field: d.path.join('.'),
      message: d.message,
    }));
    return new ValidationError('Validation failed', details);
  }
  return new BadRequestError(error.message);
};

/**
 * Handle multer file upload errors
 */
const handleMulterError = (error: any): AppError => {
  if (error.code === 'LIMIT_FILE_SIZE') {
    return new BadRequestError('File too large');
  }
  if (error.code === 'LIMIT_UNEXPECTED_FILE') {
    return new BadRequestError('Unexpected file field');
  }
  return new BadRequestError(error.message || 'File upload error');
};

/**
 * Global error handler middleware
 */
export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // Log error
  logger.error('Error:', {
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    body: req.body,
    params: req.params,
    query: req.query,
    user: req.user?.id,
  });

  // Handle specific error types
  let appError: AppError;

  if (err instanceof AppError) {
    appError = err;
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    appError = handlePrismaError(err);
  } else if (err instanceof Prisma.PrismaClientValidationError) {
    appError = new BadRequestError('Invalid data provided');
  } else if ((err as any).isJoi) {
    appError = handleValidationError(err);
  } else if ((err as any).code?.startsWith('LIMIT_')) {
    appError = handleMulterError(err);
  } else if (err.name === 'SyntaxError' && (err as any).body) {
    appError = new BadRequestError('Invalid JSON in request body');
  } else {
    // Unknown error
    appError = new AppError(
      process.env.NODE_ENV === 'production'
        ? 'Internal server error'
        : err.message,
      500,
      'INTERNAL_ERROR'
    );
  }

  // Send response
  if (appError.code === 'VALIDATION_ERROR') {
    sendValidationError(res, appError.details, appError.message);
  } else {
    sendError(res, appError.code, appError.message, appError.statusCode, appError.details);
  }
};

/**
 * Not found handler for undefined routes
 */
export const notFoundHandler = (req: Request, res: Response): void => {
  logger.warn(`Route not found: ${req.method} ${req.path}`);
  sendError(res, 'NOT_FOUND', `Route ${req.method} ${req.path} not found`, 404);
};

/**
 * Async handler wrapper to catch async errors
 */
export const asyncHandler = (
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

export default {
  errorHandler,
  notFoundHandler,
  asyncHandler,
  AppError,
  BadRequestError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  ValidationError,
};
