/**
 * Project Controller
 * Handle project HTTP requests
 */

import { Request, Response } from 'express';
import projectService from './project.service';
import { asyncHandler } from '../../middleware/error.middleware';
import { sendSuccess, sendCreated, sendNoContent } from '../../utils/response';

/**
 * Create new project
 * POST /api/projects
 */
export const createProject = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { title, description, blocksJson, isPublic } = req.body;

  const project = await projectService.createProject(userId, {
    title,
    description,
    blocksJson,
    isPublic,
  });

  sendCreated(res, { project }, 'Project created successfully');
});

/**
 * Get user's projects
 * GET /api/projects
 */
export const getProjects = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { page = 1, limit = 20, sort = 'createdAt', order = 'desc', search } = req.query;

  const result = await projectService.getUserProjects(userId, {
    page: Number(page),
    limit: Number(limit),
    sort: String(sort),
    order: order as 'asc' | 'desc',
    search: search as string,
  });

  sendSuccess(res, result);
});

/**
 * Get project by ID
 * GET /api/projects/:id
 */
export const getProject = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;

  const project = await projectService.getProjectById(id, userId);
  sendSuccess(res, { project });
});

/**
 * Update project
 * PUT /api/projects/:id
 */
export const updateProject = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;
  const { title, description, blocksJson, isPublic, thumbnailUrl } = req.body;

  const project = await projectService.updateProject(id, userId, {
    title,
    description,
    blocksJson,
    isPublic,
    thumbnailUrl,
  });

  sendSuccess(res, { project }, 'Project updated successfully');
});

/**
 * Delete project
 * DELETE /api/projects/:id
 */
export const deleteProject = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  await projectService.deleteProject(id, userId);
  sendNoContent(res);
});

/**
 * Duplicate project
 * POST /api/projects/:id/duplicate
 */
export const duplicateProject = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const project = await projectService.duplicateProject(id, userId);
  sendCreated(res, { project }, 'Project duplicated successfully');
});

/**
 * Get project versions
 * GET /api/projects/:id/versions
 */
export const getVersions = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const versions = await projectService.getProjectVersions(id, userId);
  sendSuccess(res, { versions });
});

/**
 * Get public projects (browse)
 * GET /api/projects/public
 */
export const getPublicProjects = asyncHandler(async (req: Request, res: Response) => {
  const { page = 1, limit = 20, sort = 'createdAt', order = 'desc', search } = req.query;

  const result = await projectService.getPublicProjects({
    page: Number(page),
    limit: Number(limit),
    sort: String(sort),
    order: order as 'asc' | 'desc',
    search: search as string,
  });

  sendSuccess(res, result);
});

/**
 * Like/unlike project
 * POST /api/projects/:id/like
 */
export const toggleLike = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const result = await projectService.toggleLike(id, userId);
  sendSuccess(res, result, result.liked ? 'Project liked' : 'Project unliked');
});

export default {
  createProject,
  getProjects,
  getProject,
  updateProject,
  deleteProject,
  duplicateProject,
  getVersions,
  getPublicProjects,
  toggleLike,
};
