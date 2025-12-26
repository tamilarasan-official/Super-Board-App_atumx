/**
 * Board WebSocket Handler
 * Handle real-time board communication
 */

import { Server, Socket } from 'socket.io';
import { logger } from '../../utils/logger';
import boardService from '../../modules/boards/board.service';
import { BoardStatus } from '@prisma/client';

export default (io: Server, socket: Socket) => {
  const userId = (socket as any).userId;

  /**
   * Board connects and registers itself
   */
  socket.on('board:register', async (data: {
    boardId: string;
    firmwareVersion?: string;
  }) => {
    try {
      const { boardId, firmwareVersion } = data;

      // Update board status to online
      await boardService.updateBoardStatus(boardId, BoardStatus.ONLINE);

      // Join board-specific room
      socket.join(`board:${boardId}`);

      // Store board ID on socket
      (socket as any).boardId = boardId;

      logger.info(`Board registered: ${boardId}`);

      // Notify mobile app that board is online
      io.emit('board:status', {
        boardId,
        status: 'online',
        firmwareVersion,
      });

      socket.emit('board:registered', { success: true, boardId });
    } catch (error) {
      logger.error('Board registration error:', error);
      socket.emit('board:error', { message: 'Registration failed' });
    }
  });

  /**
   * Board sends log message
   */
  socket.on('board:log', (data: {
    boardId: string;
    message: string;
    type?: string;
    timestamp?: number;
  }) => {
    const { boardId, message, type = 'log', timestamp = Date.now() } = data;

    // Broadcast to board room (mobile apps listening)
    io.to(`board:${boardId}`).emit('log', {
      boardId,
      message,
      type,
      timestamp,
    });
  });

  /**
   * Board sends serial data
   */
  socket.on('board:serial', (data: {
    boardId: string;
    data: string;
    timestamp?: number;
  }) => {
    const { boardId, data: serialData, timestamp = Date.now() } = data;

    // Broadcast to board room
    io.to(`board:${boardId}`).emit('serial', {
      boardId,
      data: serialData,
      timestamp,
    });
  });

  /**
   * Board execution status update
   */
  socket.on('board:execution', (data: {
    boardId: string;
    status: 'started' | 'completed' | 'error' | 'stopped';
    message?: string;
  }) => {
    const { boardId, status, message } = data;

    io.to(`board:${boardId}`).emit('execution', {
      boardId,
      status,
      message,
      timestamp: Date.now(),
    });
  });

  /**
   * Mobile app subscribes to board updates
   */
  socket.on('board:subscribe', async (data: { boardId: string }) => {
    try {
      const { boardId } = data;

      if (userId) {
        // Verify user has access to this board
        const board = await boardService.findByBoardId(boardId);
        if (!board) {
          socket.emit('board:error', { message: 'Board not found' });
          return;
        }
      }

      // Join board room to receive updates
      socket.join(`board:${boardId}`);

      logger.info(`User ${userId || socket.id} subscribed to board ${boardId}`);
      socket.emit('board:subscribed', { boardId });
    } catch (error) {
      logger.error('Board subscription error:', error);
      socket.emit('board:error', { message: 'Subscription failed' });
    }
  });

  /**
   * Mobile app unsubscribes from board updates
   */
  socket.on('board:unsubscribe', (data: { boardId: string }) => {
    const { boardId } = data;
    socket.leave(`board:${boardId}`);
    logger.info(`User ${userId || socket.id} unsubscribed from board ${boardId}`);
  });

  /**
   * Mobile app sends command to board
   */
  socket.on('board:command', (data: {
    boardId: string;
    command: string;
    payload?: unknown;
  }) => {
    const { boardId, command, payload } = data;

    // Forward command to board
    io.to(`board:${boardId}`).emit('command', {
      command,
      payload,
      timestamp: Date.now(),
      from: userId || socket.id,
    });

    logger.debug(`Command sent to board ${boardId}: ${command}`);
  });

  /**
   * Mobile app sends blocks to execute
   */
  socket.on('board:execute', (data: {
    boardId: string;
    blocks: unknown[];
  }) => {
    const { boardId, blocks } = data;

    // Forward to board
    io.to(`board:${boardId}`).emit('execute', {
      blocks,
      timestamp: Date.now(),
    });

    logger.info(`Execute command sent to board ${boardId}`);
  });

  /**
   * Mobile app stops execution
   */
  socket.on('board:stop', (data: { boardId: string }) => {
    const { boardId } = data;

    // Forward stop command to board
    io.to(`board:${boardId}`).emit('stop', {
      timestamp: Date.now(),
    });

    logger.info(`Stop command sent to board ${boardId}`);
  });

  /**
   * Handle socket disconnect - update board status if it's a board
   */
  socket.on('disconnect', async () => {
    const boardId = (socket as any).boardId;

    if (boardId) {
      try {
        await boardService.updateBoardStatus(boardId, BoardStatus.OFFLINE);

        // Notify subscribers
        io.emit('board:status', {
          boardId,
          status: 'offline',
        });

        logger.info(`Board disconnected: ${boardId}`);
      } catch (error) {
        logger.error('Error updating board status on disconnect:', error);
      }
    }
  });
};
