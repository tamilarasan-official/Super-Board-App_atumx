/**
 * Board Service
 * Business logic for board management
 */

import { getPrismaClient } from '../../config/database';
import { cache } from '../../config/redis';
import { logger } from '../../utils/logger';
import { NotFoundError, ForbiddenError, ConflictError } from '../../middleware/error.middleware';
import { BoardStatus } from '@prisma/client';

interface RegisterBoardInput {
  boardName: string;
  boardId: string;
  macAddress?: string;
  firmwareVersion?: string;
}

interface UpdateBoardInput {
  boardName?: string;
  firmwareVersion?: string;
}

class BoardService {
  private prisma = getPrismaClient();
  private readonly CACHE_TTL = 60; // 1 minute

  /**
   * Register a new board
   */
  async registerBoard(userId: string, input: RegisterBoardInput) {
    // Check if board ID already exists
    const existingBoard = await this.prisma.board.findUnique({
      where: { boardId: input.boardId },
    });

    if (existingBoard) {
      if (existingBoard.userId === userId) {
        throw new ConflictError('You have already registered this board');
      }
      throw new ConflictError('This board is already registered to another user');
    }

    // Check MAC address if provided
    if (input.macAddress) {
      const existingMac = await this.prisma.board.findUnique({
        where: { macAddress: input.macAddress },
      });

      if (existingMac) {
        throw new ConflictError('A board with this MAC address is already registered');
      }
    }

    const board = await this.prisma.board.create({
      data: {
        userId,
        boardName: input.boardName,
        boardId: input.boardId,
        macAddress: input.macAddress,
        firmwareVersion: input.firmwareVersion,
        status: BoardStatus.OFFLINE,
      },
    });

    logger.info(`Board registered: ${board.boardId} by user ${userId}`);
    return board;
  }

  /**
   * Get user's boards
   */
  async getUserBoards(userId: string) {
    const boards = await this.prisma.board.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { boardProjects: true },
        },
      },
    });

    return boards;
  }

  /**
   * Get board by ID
   */
  async getBoardById(boardId: string, userId: string) {
    const board = await this.prisma.board.findUnique({
      where: { id: boardId },
      include: {
        boardProjects: {
          where: { isActive: true },
          include: {
            project: {
              select: { id: true, title: true, thumbnailUrl: true },
            },
          },
        },
      },
    });

    if (!board) {
      throw new NotFoundError('Board not found');
    }

    if (board.userId !== userId) {
      throw new ForbiddenError('You do not have access to this board');
    }

    return board;
  }

  /**
   * Update board
   */
  async updateBoard(boardId: string, userId: string, input: UpdateBoardInput) {
    const board = await this.prisma.board.findUnique({
      where: { id: boardId },
      select: { userId: true },
    });

    if (!board) {
      throw new NotFoundError('Board not found');
    }

    if (board.userId !== userId) {
      throw new ForbiddenError('You do not have permission to update this board');
    }

    const updatedBoard = await this.prisma.board.update({
      where: { id: boardId },
      data: input,
    });

    // Invalidate cache
    await cache.del(`board:${boardId}`);

    return updatedBoard;
  }

  /**
   * Delete/unregister board
   */
  async deleteBoard(boardId: string, userId: string) {
    const board = await this.prisma.board.findUnique({
      where: { id: boardId },
      select: { userId: true, boardId: true },
    });

    if (!board) {
      throw new NotFoundError('Board not found');
    }

    if (board.userId !== userId) {
      throw new ForbiddenError('You do not have permission to delete this board');
    }

    await this.prisma.board.delete({
      where: { id: boardId },
    });

    // Invalidate cache
    await cache.del(`board:${boardId}`);

    logger.info(`Board unregistered: ${board.boardId} by user ${userId}`);
  }

  /**
   * Update board status (called by WebSocket)
   */
  async updateBoardStatus(boardId: string, status: BoardStatus) {
    const board = await this.prisma.board.update({
      where: { boardId },
      data: {
        status,
        lastSeen: status === BoardStatus.ONLINE ? new Date() : undefined,
      },
    });

    // Update cache
    await cache.set(`board:status:${boardId}`, status, this.CACHE_TTL);

    return board;
  }

  /**
   * Deploy project to board
   */
  async deployProject(boardId: string, projectId: string, userId: string) {
    // Verify board ownership
    const board = await this.prisma.board.findUnique({
      where: { id: boardId },
      select: { userId: true, status: true },
    });

    if (!board) {
      throw new NotFoundError('Board not found');
    }

    if (board.userId !== userId) {
      throw new ForbiddenError('You do not have permission to deploy to this board');
    }

    // Verify project access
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

    // Deactivate any existing deployments for this board
    await this.prisma.boardProject.updateMany({
      where: { boardId, isActive: true },
      data: { isActive: false },
    });

    // Create new deployment
    const deployment = await this.prisma.boardProject.create({
      data: {
        boardId,
        projectId,
        isActive: true,
      },
      include: {
        project: {
          select: { id: true, title: true, blocksJson: true },
        },
      },
    });

    logger.info(`Project ${projectId} deployed to board ${boardId}`);
    return deployment;
  }

  /**
   * Get board status from cache or database
   */
  async getBoardStatus(boardId: string): Promise<BoardStatus> {
    // Check cache first
    const cached = await cache.get<BoardStatus>(`board:status:${boardId}`);
    if (cached) return cached;

    const board = await this.prisma.board.findUnique({
      where: { boardId },
      select: { status: true },
    });

    if (!board) {
      throw new NotFoundError('Board not found');
    }

    return board.status;
  }

  /**
   * Find board by board ID (SSID)
   */
  async findByBoardId(boardId: string) {
    return this.prisma.board.findUnique({
      where: { boardId },
    });
  }
}

export default new BoardService();
