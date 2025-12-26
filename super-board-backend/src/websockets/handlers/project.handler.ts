/**
 * Project WebSocket Handler
 * Handle real-time project collaboration (future feature)
 */

import { Server, Socket } from 'socket.io';
import { logger } from '../../utils/logger';

export default (io: Server, socket: Socket) => {
  const userId = (socket as any).userId;

  /**
   * Join project room for real-time updates
   */
  socket.on('project:join', (data: { projectId: string }) => {
    const { projectId } = data;

    if (!userId) {
      socket.emit('project:error', { message: 'Authentication required' });
      return;
    }

    socket.join(`project:${projectId}`);
    logger.debug(`User ${userId} joined project room: ${projectId}`);

    // Notify others in the room
    socket.to(`project:${projectId}`).emit('project:user-joined', {
      userId,
      timestamp: Date.now(),
    });
  });

  /**
   * Leave project room
   */
  socket.on('project:leave', (data: { projectId: string }) => {
    const { projectId } = data;

    socket.leave(`project:${projectId}`);
    logger.debug(`User ${userId} left project room: ${projectId}`);

    // Notify others
    socket.to(`project:${projectId}`).emit('project:user-left', {
      userId,
      timestamp: Date.now(),
    });
  });

  /**
   * Broadcast block changes (for collaborative editing - future)
   */
  socket.on('project:blocks-update', (data: {
    projectId: string;
    blocks: unknown;
    version: number;
  }) => {
    const { projectId, blocks, version } = data;

    if (!userId) {
      socket.emit('project:error', { message: 'Authentication required' });
      return;
    }

    // Broadcast to others in the room (exclude sender)
    socket.to(`project:${projectId}`).emit('project:blocks-changed', {
      userId,
      blocks,
      version,
      timestamp: Date.now(),
    });
  });

  /**
   * Cursor position for collaborative editing (future)
   */
  socket.on('project:cursor', (data: {
    projectId: string;
    position: { x: number; y: number };
  }) => {
    const { projectId, position } = data;

    if (!userId) return;

    // Broadcast cursor position to others
    socket.to(`project:${projectId}`).emit('project:cursor-move', {
      userId,
      position,
      timestamp: Date.now(),
    });
  });

  /**
   * Project saved notification
   */
  socket.on('project:saved', (data: { projectId: string }) => {
    const { projectId } = data;

    if (!userId) return;

    // Notify others that project was saved
    socket.to(`project:${projectId}`).emit('project:save-complete', {
      userId,
      timestamp: Date.now(),
    });
  });
};
