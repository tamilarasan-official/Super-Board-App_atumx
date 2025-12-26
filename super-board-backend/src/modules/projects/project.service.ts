/**
 * Project Service
 * Business logic for project management
 */

import { getPrismaClient } from '../../config/database';
import { cache } from '../../config/redis';
import { logger } from '../../utils/logger';
import { NotFoundError, ForbiddenError } from '../../middleware/error.middleware';
import { Prisma } from '@prisma/client';

interface CreateProjectInput {
  title: string;
  description?: string;
  blocksJson: Prisma.InputJsonValue;
  isPublic?: boolean;
}

interface UpdateProjectInput {
  title?: string;
  description?: string;
  blocksJson?: Prisma.InputJsonValue;
  isPublic?: boolean;
  thumbnailUrl?: string;
}

interface ProjectListQuery {
  page: number;
  limit: number;
  sort: string;
  order: 'asc' | 'desc';
  search?: string;
}

class ProjectService {
  private prisma = getPrismaClient();
  private readonly CACHE_TTL = 300; // 5 minutes

  /**
   * Create a new project
   */
  async createProject(userId: string, input: CreateProjectInput) {
    const project = await this.prisma.project.create({
      data: {
        userId,
        title: input.title,
        description: input.description,
        blocksJson: input.blocksJson,
        isPublic: input.isPublic || false,
      },
      include: {
        user: {
          select: { id: true, fullName: true, avatarUrl: true },
        },
      },
    });

    // Create initial version
    await this.prisma.projectVersion.create({
      data: {
        projectId: project.id,
        blocksJson: input.blocksJson,
        versionNumber: 1,
      },
    });

    logger.info(`Project created: ${project.id} by user ${userId}`);
    return project;
  }

  /**
   * Get user's projects with pagination
   */
  async getUserProjects(userId: string, query: ProjectListQuery) {
    const { page, limit, sort, order, search } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.ProjectWhereInput = {
      userId,
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [projects, total] = await Promise.all([
      this.prisma.project.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sort]: order },
        select: {
          id: true,
          title: true,
          description: true,
          thumbnailUrl: true,
          isPublic: true,
          likesCount: true,
          viewsCount: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      this.prisma.project.count({ where }),
    ]);

    return {
      projects,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get project by ID
   */
  async getProjectById(projectId: string, userId?: string) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      include: {
        user: {
          select: { id: true, fullName: true, avatarUrl: true },
        },
        _count: {
          select: { versions: true },
        },
      },
    });

    if (!project) {
      throw new NotFoundError('Project not found');
    }

    // Check access for private projects
    if (!project.isPublic && project.userId !== userId) {
      throw new ForbiddenError('You do not have access to this project');
    }

    // Increment view count for public projects
    if (project.isPublic && project.userId !== userId) {
      await this.prisma.project.update({
        where: { id: projectId },
        data: { viewsCount: { increment: 1 } },
      });
    }

    return project;
  }

  /**
   * Update project
   */
  async updateProject(projectId: string, userId: string, input: UpdateProjectInput) {
    // Verify ownership
    const existing = await this.prisma.project.findUnique({
      where: { id: projectId },
      select: { userId: true, blocksJson: true },
    });

    if (!existing) {
      throw new NotFoundError('Project not found');
    }

    if (existing.userId !== userId) {
      throw new ForbiddenError('You do not have permission to update this project');
    }

    // Create version if blocks changed
    if (input.blocksJson) {
      const versionCount = await this.prisma.projectVersion.count({
        where: { projectId },
      });

      await this.prisma.projectVersion.create({
        data: {
          projectId,
          blocksJson: input.blocksJson,
          versionNumber: versionCount + 1,
        },
      });
    }

    const project = await this.prisma.project.update({
      where: { id: projectId },
      data: {
        title: input.title,
        description: input.description,
        blocksJson: input.blocksJson,
        isPublic: input.isPublic,
        thumbnailUrl: input.thumbnailUrl,
      },
    });

    // Invalidate cache
    await cache.del(`project:${projectId}`);

    return project;
  }

  /**
   * Delete project
   */
  async deleteProject(projectId: string, userId: string) {
    // Verify ownership
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      select: { userId: true },
    });

    if (!project) {
      throw new NotFoundError('Project not found');
    }

    if (project.userId !== userId) {
      throw new ForbiddenError('You do not have permission to delete this project');
    }

    await this.prisma.project.delete({
      where: { id: projectId },
    });

    // Invalidate cache
    await cache.del(`project:${projectId}`);

    logger.info(`Project deleted: ${projectId} by user ${userId}`);
  }

  /**
   * Duplicate project
   */
  async duplicateProject(projectId: string, userId: string) {
    const original = await this.prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!original) {
      throw new NotFoundError('Project not found');
    }

    // Check access
    if (!original.isPublic && original.userId !== userId) {
      throw new ForbiddenError('You do not have access to this project');
    }

    const duplicate = await this.prisma.project.create({
      data: {
        userId,
        title: `${original.title} (Copy)`,
        description: original.description,
        blocksJson: original.blocksJson,
        isPublic: false,
      },
    });

    logger.info(`Project duplicated: ${projectId} -> ${duplicate.id}`);
    return duplicate;
  }

  /**
   * Get project versions (history)
   */
  async getProjectVersions(projectId: string, userId: string) {
    // Verify access
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      select: { userId: true, isPublic: true },
    });

    if (!project) {
      throw new NotFoundError('Project not found');
    }

    if (!project.isPublic && project.userId !== userId) {
      throw new ForbiddenError('You do not have access to this project');
    }

    const versions = await this.prisma.projectVersion.findMany({
      where: { projectId },
      orderBy: { versionNumber: 'desc' },
      take: 50,
    });

    return versions;
  }

  /**
   * Get public projects (browse)
   */
  async getPublicProjects(query: ProjectListQuery) {
    const { page, limit, sort, order, search } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.ProjectWhereInput = {
      isPublic: true,
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [projects, total] = await Promise.all([
      this.prisma.project.findMany({
        where,
        skip,
        take: limit,
        orderBy: sort === 'popular'
          ? { likesCount: 'desc' }
          : { [sort]: order },
        include: {
          user: {
            select: { id: true, fullName: true, avatarUrl: true },
          },
        },
      }),
      this.prisma.project.count({ where }),
    ]);

    return {
      projects,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Like/unlike a project
   */
  async toggleLike(projectId: string, userId: string) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      select: { isPublic: true },
    });

    if (!project) {
      throw new NotFoundError('Project not found');
    }

    if (!project.isPublic) {
      throw new ForbiddenError('Cannot like private projects');
    }

    // Check if already liked
    const existingLike = await this.prisma.projectLike.findUnique({
      where: {
        projectId_likedBy: {
          projectId,
          likedBy: userId,
        },
      },
    });

    if (existingLike) {
      // Unlike
      await this.prisma.projectLike.delete({
        where: { id: existingLike.id },
      });

      await this.prisma.project.update({
        where: { id: projectId },
        data: { likesCount: { decrement: 1 } },
      });

      return { liked: false };
    } else {
      // Like
      await this.prisma.projectLike.create({
        data: {
          projectId,
          likedBy: userId,
        },
      });

      await this.prisma.project.update({
        where: { id: projectId },
        data: { likesCount: { increment: 1 } },
      });

      return { liked: true };
    }
  }
}

export default new ProjectService();
