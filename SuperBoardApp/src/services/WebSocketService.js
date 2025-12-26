/**
 * WebSocket Service
 * Handles real-time communication with the Super Board for serial monitor
 */

import { io } from 'socket.io-client';
import { WEBSOCKET_URL, CONNECTION_TIMEOUT } from '../utils/constants';

class WebSocketService {
  constructor() {
    this.socket = null;
    this.listeners = new Map();
    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
  }

  /**
   * Connect to the board's WebSocket server
   * @param {Object} options Connection options
   * @returns {Promise<boolean>} Whether connection was successful
   */
  connect(options = {}) {
    return new Promise((resolve, reject) => {
      if (this.isConnected && this.socket) {
        console.log('[WebSocket] Already connected');
        resolve(true);
        return;
      }

      const url = options.url || WEBSOCKET_URL;
      const timeout = options.timeout || CONNECTION_TIMEOUT;

      console.log(`[WebSocket] Connecting to ${url}...`);

      this.socket = io(url, {
        transports: ['websocket'],
        timeout: timeout,
        reconnection: true,
        reconnectionAttempts: this.maxReconnectAttempts,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
      });

      // Connection timeout handler
      const connectionTimeout = setTimeout(() => {
        if (!this.isConnected) {
          this.disconnect();
          reject(new Error('WebSocket connection timeout'));
        }
      }, timeout);

      // Connection events
      this.socket.on('connect', () => {
        clearTimeout(connectionTimeout);
        console.log('[WebSocket] Connected');
        this.isConnected = true;
        this.reconnectAttempts = 0;
        this.emit('connectionChange', { connected: true });
        resolve(true);
      });

      this.socket.on('disconnect', reason => {
        console.log('[WebSocket] Disconnected:', reason);
        this.isConnected = false;
        this.emit('connectionChange', { connected: false, reason });
      });

      this.socket.on('connect_error', error => {
        console.error('[WebSocket] Connection error:', error.message);
        this.emit('error', { message: error.message });
      });

      this.socket.on('reconnect_attempt', attempt => {
        console.log(`[WebSocket] Reconnection attempt ${attempt}`);
        this.reconnectAttempts = attempt;
        this.emit('reconnecting', { attempt });
      });

      this.socket.on('reconnect_failed', () => {
        console.error('[WebSocket] Reconnection failed');
        this.emit('reconnectFailed');
      });

      // Handle incoming log messages from the board
      this.socket.on('log', data => {
        this.emit('log', this.formatLogMessage(data));
      });

      // Handle incoming serial data
      this.socket.on('serial', data => {
        this.emit('serial', this.formatLogMessage(data));
      });

      // Handle board status updates
      this.socket.on('status', data => {
        this.emit('status', data);
      });
    });
  }

  /**
   * Disconnect from the WebSocket server
   */
  disconnect() {
    if (this.socket) {
      console.log('[WebSocket] Disconnecting...');
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
      this.emit('connectionChange', { connected: false, reason: 'manual' });
    }
  }

  /**
   * Format incoming log message with timestamp
   * @param {Object|string} data Raw message data
   * @returns {Object} Formatted log message
   */
  formatLogMessage(data) {
    const timestamp = Date.now();

    if (typeof data === 'string') {
      return {
        id: `${timestamp}-${Math.random().toString(36).substr(2, 9)}`,
        message: data,
        timestamp,
        type: 'log',
      };
    }

    return {
      id: `${timestamp}-${Math.random().toString(36).substr(2, 9)}`,
      message: data.message || JSON.stringify(data),
      timestamp: data.timestamp || timestamp,
      type: data.type || 'log',
      ...data,
    };
  }

  /**
   * Send a message to the board
   * @param {string} event Event name
   * @param {Object} data Data to send
   */
  send(event, data) {
    if (!this.isConnected || !this.socket) {
      console.warn('[WebSocket] Cannot send - not connected');
      return false;
    }

    this.socket.emit(event, data);
    return true;
  }

  /**
   * Subscribe to an event
   * @param {string} event Event name
   * @param {Function} callback Callback function
   * @returns {Function} Unsubscribe function
   */
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(callback);

    // Return unsubscribe function
    return () => {
      const eventListeners = this.listeners.get(event);
      if (eventListeners) {
        eventListeners.delete(callback);
      }
    };
  }

  /**
   * Unsubscribe from an event
   * @param {string} event Event name
   * @param {Function} callback Callback function
   */
  off(event, callback) {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.delete(callback);
    }
  }

  /**
   * Emit an event to all listeners
   * @param {string} event Event name
   * @param {any} data Event data
   */
  emit(event, data) {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`[WebSocket] Error in ${event} listener:`, error);
        }
      });
    }
  }

  /**
   * Get connection status
   * @returns {boolean} Whether connected
   */
  getConnectionStatus() {
    return this.isConnected;
  }

  /**
   * Get the number of reconnection attempts
   * @returns {number} Reconnection attempts
   */
  getReconnectAttempts() {
    return this.reconnectAttempts;
  }
}

// Export singleton instance
export default new WebSocketService();
