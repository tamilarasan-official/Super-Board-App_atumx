/**
 * WebSocket Setup
 * Socket.io configuration and event handling
 */

import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { verifyAccessToken } from '../config/jwt';
import { logger } from '../utils/logger';
import boardHandler from './handlers/board.handler';
import projectHandler from './handlers/project.handler';

let io: Server;

// Connected clients map
const connectedClients = new Map<string, {
  socketId: string;
  userId?: string;
  boardId?: string;
}>();

/**
 * Initialize Socket.io server
 */
export const initializeSocket = (httpServer: HttpServer): Server => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || '*',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token ||
                    socket.handshake.headers.authorization?.replace('Bearer ', '');

      if (token) {
        const decoded = verifyAccessToken(token);
        if (decoded) {
          (socket as any).userId = decoded.userId;
          (socket as any).email = decoded.email;
        }
      }

      // Allow connection even without auth (for boards)
      next();
    } catch (error) {
      logger.error('Socket auth error:', error);
      next();
    }
  });

  // Connection handler
  io.on('connection', (socket: Socket) => {
    const userId = (socket as any).userId;

    logger.info(`Socket connected: ${socket.id}${userId ? ` (user: ${userId})` : ''}`);

    // Store connection
    connectedClients.set(socket.id, {
      socketId: socket.id,
      userId,
    });

    // Join user's room if authenticated
    if (userId) {
      socket.join(`user:${userId}`);
    }

    // Register event handlers
    boardHandler(io, socket);
    projectHandler(io, socket);

    // Handle disconnection
    socket.on('disconnect', (reason) => {
      logger.info(`Socket disconnected: ${socket.id} (${reason})`);
      connectedClients.delete(socket.id);
    });

    // Handle errors
    socket.on('error', (error) => {
      logger.error(`Socket error for ${socket.id}:`, error);
    });

    // Ping/pong for connection health
    socket.on('ping', () => {
      socket.emit('pong', { timestamp: Date.now() });
    });
  });

  logger.info('WebSocket server initialized');
  return io;
};

/**
 * Get Socket.io instance
 */
export const getIO = (): Server => {
  if (!io) {
    throw new Error('Socket.io not initialized');
  }
  return io;
};

/**
 * Emit event to specific user
 */
export const emitToUser = (userId: string, event: string, data: unknown): void => {
  io.to(`user:${userId}`).emit(event, data);
};

/**
 * Emit event to specific board room
 */
export const emitToBoard = (boardId: string, event: string, data: unknown): void => {
  io.to(`board:${boardId}`).emit(event, data);
};

/**
 * Emit event to all connected clients
 */
export const broadcast = (event: string, data: unknown): void => {
  io.emit(event, data);
};

/**
 * Get connected clients count
 */
export const getConnectedCount = (): number => {
  return connectedClients.size;
};

/**
 * Get connected user sockets
 */
export const getUserSockets = (userId: string): string[] => {
  const sockets: string[] = [];
  connectedClients.forEach((client, socketId) => {
    if (client.userId === userId) {
      sockets.push(socketId);
    }
  });
  return sockets;
};

export default {
  initializeSocket,
  getIO,
  emitToUser,
  emitToBoard,
  broadcast,
  getConnectedCount,
  getUserSockets,
};
