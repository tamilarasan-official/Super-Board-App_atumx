/**
 * Board Controller
 * Handle board HTTP requests
 */

import { Request, Response } from 'express';
import boardService from './board.service';
import { asyncHandler } from '../../middleware/error.middleware';
import { sendSuccess, sendCreated, sendNoContent } from '../../utils/response';

/**
 * Register new board
 * POST /api/boards/register
 */
export const registerBoard = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { boardName, boardId, macAddress, firmwareVersion } = req.body;

  const board = await boardService.registerBoard(userId, {
    boardName,
    boardId,
    macAddress,
    firmwareVersion,
  });

  sendCreated(res, { board }, 'Board registered successfully');
});

/**
 * Get user's boards
 * GET /api/boards
 */
export const getBoards = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const boards = await boardService.getUserBoards(userId);
  sendSuccess(res, { boards });
});

/**
 * Get board by ID
 * GET /api/boards/:id
 */
export const getBoard = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const board = await boardService.getBoardById(id, userId);
  sendSuccess(res, { board });
});

/**
 * Update board
 * PUT /api/boards/:id
 */
export const updateBoard = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;
  const { boardName, firmwareVersion } = req.body;

  const board = await boardService.updateBoard(id, userId, {
    boardName,
    firmwareVersion,
  });

  sendSuccess(res, { board }, 'Board updated successfully');
});

/**
 * Delete/unregister board
 * DELETE /api/boards/:id
 */
export const deleteBoard = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  await boardService.deleteBoard(id, userId);
  sendNoContent(res);
});

/**
 * Deploy project to board
 * POST /api/boards/:id/deploy
 */
export const deployProject = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { projectId } = req.body;
  const userId = req.user!.id;

  const deployment = await boardService.deployProject(id, projectId, userId);
  sendSuccess(res, { deployment }, 'Project deployed successfully');
});

/**
 * Get board status
 * GET /api/boards/:id/status
 */
export const getBoardStatus = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  // First verify access
  await boardService.getBoardById(id, userId);

  // Get status
  const board = await boardService.getBoardById(id, userId);
  sendSuccess(res, {
    status: board.status,
    lastSeen: board.lastSeen,
  });
});

export default {
  registerBoard,
  getBoards,
  getBoard,
  updateBoard,
  deleteBoard,
  deployProject,
  getBoardStatus,
};
