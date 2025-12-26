/**
 * Response Utility
 * Standardized API response helpers
 */

import { Response } from 'express';

// Standard response interface
export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

// Pagination meta interface
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/**
 * Send success response
 */
export const sendSuccess = <T>(
  res: Response,
  data: T,
  message?: string,
  statusCode: number = 200
): Response => {
  const response: ApiResponse<T> = {
    success: true,
    message,
    data,
  };

  return res.status(statusCode).json(response);
};

/**
 * Send success response with pagination
 */
export const sendSuccessWithPagination = <T>(
  res: Response,
  data: T,
  pagination: PaginationMeta,
  message?: string
): Response => {
  const response: ApiResponse<T> = {
    success: true,
    message,
    data,
    meta: pagination,
  };

  return res.status(200).json(response);
};

/**
 * Send created response (201)
 */
export const sendCreated = <T>(
  res: Response,
  data: T,
  message: string = 'Resource created successfully'
): Response => {
  return sendSuccess(res, data, message, 201);
};

/**
 * Send no content response (204)
 */
export const sendNoContent = (res: Response): Response => {
  return res.status(204).send();
};

/**
 * Send error response
 */
export const sendError = (
  res: Response,
  code: string,
  message: string,
  statusCode: number = 500,
  details?: unknown
): Response => {
  const response: ApiResponse = {
    success: false,
    error: {
      code,
      message,
      details,
    },
  };

  return res.status(statusCode).json(response);
};

/**
 * Send bad request error (400)
 */
export const sendBadRequest = (
  res: Response,
  message: string = 'Bad request',
  details?: unknown
): Response => {
  return sendError(res, 'BAD_REQUEST', message, 400, details);
};

/**
 * Send unauthorized error (401)
 */
export const sendUnauthorized = (
  res: Response,
  message: string = 'Unauthorized'
): Response => {
  return sendError(res, 'UNAUTHORIZED', message, 401);
};

/**
 * Send forbidden error (403)
 */
export const sendForbidden = (
  res: Response,
  message: string = 'Forbidden'
): Response => {
  return sendError(res, 'FORBIDDEN', message, 403);
};

/**
 * Send not found error (404)
 */
export const sendNotFound = (
  res: Response,
  message: string = 'Resource not found'
): Response => {
  return sendError(res, 'NOT_FOUND', message, 404);
};

/**
 * Send conflict error (409)
 */
export const sendConflict = (
  res: Response,
  message: string = 'Resource already exists'
): Response => {
  return sendError(res, 'CONFLICT', message, 409);
};

/**
 * Send validation error (422)
 */
export const sendValidationError = (
  res: Response,
  details: unknown,
  message: string = 'Validation failed'
): Response => {
  return sendError(res, 'VALIDATION_ERROR', message, 422, details);
};

/**
 * Send too many requests error (429)
 */
export const sendTooManyRequests = (
  res: Response,
  message: string = 'Too many requests'
): Response => {
  return sendError(res, 'TOO_MANY_REQUESTS', message, 429);
};

/**
 * Send internal server error (500)
 */
export const sendInternalError = (
  res: Response,
  message: string = 'Internal server error'
): Response => {
  return sendError(res, 'INTERNAL_ERROR', message, 500);
};

/**
 * Calculate pagination values
 */
export const calculatePagination = (
  page: number,
  limit: number,
  total: number
): PaginationMeta => {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
};

export default {
  sendSuccess,
  sendSuccessWithPagination,
  sendCreated,
  sendNoContent,
  sendError,
  sendBadRequest,
  sendUnauthorized,
  sendForbidden,
  sendNotFound,
  sendConflict,
  sendValidationError,
  sendTooManyRequests,
  sendInternalError,
  calculatePagination,
};
