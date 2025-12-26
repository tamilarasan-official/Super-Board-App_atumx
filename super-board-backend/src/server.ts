/**
 * Server Entry Point
 * Start HTTP server with WebSocket support
 */

import http from 'http';
import app from './app';
import { config } from './config';
import { connectDatabase, disconnectDatabase } from './config/database';
import { connectRedis, disconnectRedis } from './config/redis';
import { initializeSocket } from './websockets/socket';
import { logger } from './utils/logger';

// Create HTTP server
const server = http.createServer(app);

// Initialize WebSocket
const io = initializeSocket(server);

// Graceful shutdown handler
const gracefulShutdown = async (signal: string) => {
  logger.info(`${signal} received. Starting graceful shutdown...`);

  // Close server to stop accepting new connections
  server.close(async () => {
    logger.info('HTTP server closed');

    try {
      // Close WebSocket connections
      io.close(() => {
        logger.info('WebSocket server closed');
      });

      // Disconnect from database
      await disconnectDatabase();

      // Disconnect from Redis
      await disconnectRedis();

      logger.info('Graceful shutdown completed');
      process.exit(0);
    } catch (error) {
      logger.error('Error during shutdown:', error);
      process.exit(1);
    }
  });

  // Force close after 30 seconds
  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 30000);
};

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  gracefulShutdown('UNCAUGHT_EXCEPTION');
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// Start server
const startServer = async () => {
  try {
    // Connect to database (optional in development)
    try {
      await connectDatabase();
      logger.info('Database connected');
    } catch (dbError) {
      if (config.isDevelopment) {
        logger.warn('Database connection failed. Running without database.');
        logger.warn('To enable database: Install PostgreSQL or run: docker-compose up -d db');
        logger.warn('Error:', (dbError as Error).message);
      } else {
        throw dbError;
      }
    }

    // Connect to Redis (optional - continue if fails)
    try {
      await connectRedis();
      logger.info('Redis connected');
    } catch (redisError) {
      logger.warn('Redis connection failed, continuing without cache');
    }

    // Start HTTP server
    server.listen(config.port, () => {
      logger.info(`
========================================
  Super Board Backend Server
========================================
  Environment: ${config.nodeEnv}
  Port: ${config.port}
  API Version: ${config.apiVersion}

  API Endpoints:
  - Health: http://localhost:${config.port}/health
  - API: http://localhost:${config.port}/api
  - Auth: http://localhost:${config.port}/api/auth
  - Users: http://localhost:${config.port}/api/users
  - Projects: http://localhost:${config.port}/api/projects
  - Boards: http://localhost:${config.port}/api/boards
  - Firmware: http://localhost:${config.port}/api/firmware

  WebSocket: ws://localhost:${config.port}
========================================
      `);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Start the server
startServer();

export { server, io };
