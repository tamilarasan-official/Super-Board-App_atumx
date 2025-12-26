/**
 * Auth Validation Schemas
 * Joi schemas for authentication endpoints
 */

import Joi from 'joi';
import { commonSchemas } from '../../middleware/validation.middleware';

/**
 * Register validation schema
 */
export const registerSchema = Joi.object({
  email: commonSchemas.email.required().messages({
    'any.required': 'Email is required',
    'string.email': 'Please provide a valid email address',
  }),
  password: commonSchemas.password.required().messages({
    'any.required': 'Password is required',
  }),
  fullName: Joi.string().min(2).max(100).trim().optional().messages({
    'string.min': 'Full name must be at least 2 characters',
    'string.max': 'Full name cannot exceed 100 characters',
  }),
});

/**
 * Login validation schema
 */
export const loginSchema = Joi.object({
  email: commonSchemas.email.required().messages({
    'any.required': 'Email is required',
    'string.email': 'Please provide a valid email address',
  }),
  password: Joi.string().required().messages({
    'any.required': 'Password is required',
  }),
});

/**
 * Refresh token validation schema
 */
export const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string().required().messages({
    'any.required': 'Refresh token is required',
  }),
});

/**
 * Forgot password validation schema
 */
export const forgotPasswordSchema = Joi.object({
  email: commonSchemas.email.required().messages({
    'any.required': 'Email is required',
    'string.email': 'Please provide a valid email address',
  }),
});

/**
 * Reset password validation schema
 */
export const resetPasswordSchema = Joi.object({
  token: Joi.string().required().messages({
    'any.required': 'Reset token is required',
  }),
  password: commonSchemas.password.required().messages({
    'any.required': 'New password is required',
  }),
});

/**
 * Change password validation schema
 */
export const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required().messages({
    'any.required': 'Current password is required',
  }),
  newPassword: commonSchemas.password.required().messages({
    'any.required': 'New password is required',
  }),
});

/**
 * Verify email validation schema
 */
export const verifyEmailSchema = Joi.object({
  token: Joi.string().required().messages({
    'any.required': 'Verification token is required',
  }),
});

/**
 * Resend verification email schema
 */
export const resendVerificationSchema = Joi.object({
  email: commonSchemas.email.required().messages({
    'any.required': 'Email is required',
    'string.email': 'Please provide a valid email address',
  }),
});

export default {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  verifyEmailSchema,
  resendVerificationSchema,
};
