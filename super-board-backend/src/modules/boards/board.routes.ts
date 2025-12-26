/**
 * Board Routes
 * Board management API endpoints
 */

import { Router } from 'express';
import boardController from './board.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { validateBody, validateParams } from '../../middleware/validation.middleware';
import Joi from 'joi';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Validation schemas
const registerBoardSchema = Joi.object({
  boardName: Joi.string().min(1).max(100).required(),
  boardId: Joi.string().min(1).max(50).required(), // e.g., "SuperBoard_001"
  macAddress: Joi.string().regex(/^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/).optional(),
  firmwareVersion: Joi.string().max(20).optional(),
});

const updateBoardSchema = Joi.object({
  boardName: Joi.string().min(1).max(100).optional(),
  firmwareVersion: Joi.string().max(20).optional(),
});

const deployProjectSchema = Joi.object({
  projectId: Joi.string().uuid().required(),
});

const idParamSchema = Joi.object({
  id: Joi.string().uuid().required(),
});

/**
 * @route   GET /api/boards
 * @desc    Get user's boards
 * @access  Private
 */
router.get('/', boardController.getBoards);

/**
 * @route   POST /api/boards/register
 * @desc    Register a new board
 * @access  Private
 */
router.post(
  '/register',
  validateBody(registerBoardSchema),
  boardController.registerBoard
);

/**
 * @route   GET /api/boards/:id
 * @desc    Get board by ID
 * @access  Private
 */
router.get(
  '/:id',
  validateParams(idParamSchema),
  boardController.getBoard
);

/**
 * @route   PUT /api/boards/:id
 * @desc    Update board
 * @access  Private
 */
router.put(
  '/:id',
  validateParams(idParamSchema),
  validateBody(updateBoardSchema),
  boardController.updateBoard
);

/**
 * @route   DELETE /api/boards/:id
 * @desc    Delete/unregister board
 * @access  Private
 */
router.delete(
  '/:id',
  validateParams(idParamSchema),
  boardController.deleteBoard
);

/**
 * @route   POST /api/boards/:id/deploy
 * @desc    Deploy project to board
 * @access  Private
 */
router.post(
  '/:id/deploy',
  validateParams(idParamSchema),
  validateBody(deployProjectSchema),
  boardController.deployProject
);

/**
 * @route   GET /api/boards/:id/status
 * @desc    Get board status
 * @access  Private
 */
router.get(
  '/:id/status',
  validateParams(idParamSchema),
  boardController.getBoardStatus
);

export default router;
