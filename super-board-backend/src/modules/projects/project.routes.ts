/**
 * Project Routes
 * Project management API endpoints
 */

import { Router } from 'express';
import projectController from './project.controller';
import { authenticate, optionalAuth } from '../../middleware/auth.middleware';
import { validateBody, validateQuery, validateParams, paginationSchema } from '../../middleware/validation.middleware';
import Joi from 'joi';

const router = Router();

// Validation schemas
const createProjectSchema = Joi.object({
  title: Joi.string().min(1).max(255).required(),
  description: Joi.string().max(1000).optional().allow(''),
  blocksJson: Joi.object().required(),
  isPublic: Joi.boolean().default(false),
});

const updateProjectSchema = Joi.object({
  title: Joi.string().min(1).max(255).optional(),
  description: Joi.string().max(1000).optional().allow(''),
  blocksJson: Joi.object().optional(),
  isPublic: Joi.boolean().optional(),
  thumbnailUrl: Joi.string().uri().optional().allow(''),
});

const idParamSchema = Joi.object({
  id: Joi.string().uuid().required(),
});

/**
 * @route   GET /api/projects/public
 * @desc    Browse public projects
 * @access  Public
 */
router.get(
  '/public',
  optionalAuth,
  validateQuery(paginationSchema),
  projectController.getPublicProjects
);

/**
 * @route   GET /api/projects
 * @desc    Get user's projects
 * @access  Private
 */
router.get(
  '/',
  authenticate,
  validateQuery(paginationSchema),
  projectController.getProjects
);

/**
 * @route   POST /api/projects
 * @desc    Create a new project
 * @access  Private
 */
router.post(
  '/',
  authenticate,
  validateBody(createProjectSchema),
  projectController.createProject
);

/**
 * @route   GET /api/projects/:id
 * @desc    Get project by ID
 * @access  Private/Public (depending on project visibility)
 */
router.get(
  '/:id',
  optionalAuth,
  validateParams(idParamSchema),
  projectController.getProject
);

/**
 * @route   PUT /api/projects/:id
 * @desc    Update project
 * @access  Private (owner only)
 */
router.put(
  '/:id',
  authenticate,
  validateParams(idParamSchema),
  validateBody(updateProjectSchema),
  projectController.updateProject
);

/**
 * @route   DELETE /api/projects/:id
 * @desc    Delete project
 * @access  Private (owner only)
 */
router.delete(
  '/:id',
  authenticate,
  validateParams(idParamSchema),
  projectController.deleteProject
);

/**
 * @route   POST /api/projects/:id/duplicate
 * @desc    Duplicate a project
 * @access  Private
 */
router.post(
  '/:id/duplicate',
  authenticate,
  validateParams(idParamSchema),
  projectController.duplicateProject
);

/**
 * @route   GET /api/projects/:id/versions
 * @desc    Get project version history
 * @access  Private
 */
router.get(
  '/:id/versions',
  authenticate,
  validateParams(idParamSchema),
  projectController.getVersions
);

/**
 * @route   POST /api/projects/:id/like
 * @desc    Like or unlike a project
 * @access  Private
 */
router.post(
  '/:id/like',
  authenticate,
  validateParams(idParamSchema),
  projectController.toggleLike
);

export default router;
