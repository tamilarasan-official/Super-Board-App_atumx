/**
 * Validation Middleware
 * Request validation using Joi
 */

import { Request, Response, NextFunction } from 'express';
import Joi, { Schema, ValidationOptions } from 'joi';
import { sendValidationError } from '../utils/response';

// Validation options
const defaultOptions: ValidationOptions = {
  abortEarly: false, // Return all errors, not just the first
  stripUnknown: true, // Remove unknown keys
  convert: true, // Type coercion
};

// Validation target
type ValidationTarget = 'body' | 'query' | 'params';

/**
 * Create validation middleware for request body
 */
export const validateBody = (schema: Schema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.body, defaultOptions);

    if (error) {
      const details = error.details.map((d) => ({
        field: d.path.join('.'),
        message: d.message.replace(/"/g, ''),
      }));
      sendValidationError(res, details);
      return;
    }

    req.body = value;
    next();
  };
};

/**
 * Create validation middleware for query parameters
 */
export const validateQuery = (schema: Schema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.query, defaultOptions);

    if (error) {
      const details = error.details.map((d) => ({
        field: d.path.join('.'),
        message: d.message.replace(/"/g, ''),
      }));
      sendValidationError(res, details);
      return;
    }

    req.query = value;
    next();
  };
};

/**
 * Create validation middleware for route parameters
 */
export const validateParams = (schema: Schema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.params, defaultOptions);

    if (error) {
      const details = error.details.map((d) => ({
        field: d.path.join('.'),
        message: d.message.replace(/"/g, ''),
      }));
      sendValidationError(res, details);
      return;
    }

    req.params = value;
    next();
  };
};

/**
 * Create validation middleware for multiple targets
 */
export const validate = (schemas: {
  body?: Schema;
  query?: Schema;
  params?: Schema;
}) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const errors: { field: string; message: string }[] = [];

    // Validate body
    if (schemas.body) {
      const { error, value } = schemas.body.validate(req.body, defaultOptions);
      if (error) {
        errors.push(
          ...error.details.map((d) => ({
            field: `body.${d.path.join('.')}`,
            message: d.message.replace(/"/g, ''),
          }))
        );
      } else {
        req.body = value;
      }
    }

    // Validate query
    if (schemas.query) {
      const { error, value } = schemas.query.validate(req.query, defaultOptions);
      if (error) {
        errors.push(
          ...error.details.map((d) => ({
            field: `query.${d.path.join('.')}`,
            message: d.message.replace(/"/g, ''),
          }))
        );
      } else {
        req.query = value;
      }
    }

    // Validate params
    if (schemas.params) {
      const { error, value } = schemas.params.validate(req.params, defaultOptions);
      if (error) {
        errors.push(
          ...error.details.map((d) => ({
            field: `params.${d.path.join('.')}`,
            message: d.message.replace(/"/g, ''),
          }))
        );
      } else {
        req.params = value;
      }
    }

    if (errors.length > 0) {
      sendValidationError(res, errors);
      return;
    }

    next();
  };
};

// Common validation schemas
export const commonSchemas = {
  // UUID validation
  uuid: Joi.string().uuid({ version: 'uuidv4' }),

  // Email validation
  email: Joi.string().email().lowercase().trim(),

  // Password validation
  password: Joi.string()
    .min(8)
    .max(72)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>])/)
    .messages({
      'string.pattern.base':
        'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
      'string.min': 'Password must be at least 8 characters long',
    }),

  // Pagination
  pagination: {
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    sort: Joi.string().valid('createdAt', 'updatedAt', 'title', 'name').default('createdAt'),
    order: Joi.string().valid('asc', 'desc').default('desc'),
  },

  // ID parameter
  idParam: Joi.object({
    id: Joi.string().uuid({ version: 'uuidv4' }).required(),
  }),

  // Search query
  search: Joi.string().trim().max(100),

  // Boolean string
  booleanString: Joi.string().valid('true', 'false').default('false'),

  // Date range
  dateRange: {
    startDate: Joi.date().iso(),
    endDate: Joi.date().iso().greater(Joi.ref('startDate')),
  },
};

// Pagination query schema
export const paginationSchema = Joi.object({
  page: commonSchemas.pagination.page,
  limit: commonSchemas.pagination.limit,
  sort: commonSchemas.pagination.sort,
  order: commonSchemas.pagination.order,
});

export default {
  validateBody,
  validateQuery,
  validateParams,
  validate,
  commonSchemas,
  paginationSchema,
};
