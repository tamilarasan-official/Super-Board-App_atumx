/**
 * Board API Service
 * Handles HTTP communication with the Super Board
 */

import axios from 'axios';
import {
  API_BASE_URL,
  API_ROUTES,
  CONNECTION_TIMEOUT,
} from '../utils/constants';

// Create axios instance with default configuration
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: CONNECTION_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for logging
apiClient.interceptors.request.use(
  config => {
    console.log(`[BoardAPI] ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  error => {
    console.error('[BoardAPI] Request error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for logging
apiClient.interceptors.response.use(
  response => {
    console.log(`[BoardAPI] Response ${response.status}:`, response.data);
    return response;
  },
  error => {
    console.error('[BoardAPI] Response error:', error.message);
    return Promise.reject(error);
  }
);

class BoardAPI {
  /**
   * Test connection to the board
   * @returns {Promise<Object>} Board info response
   */
  async ping() {
    try {
      const response = await apiClient.get(API_ROUTES.PING);
      return {
        success: true,
        data: response.data,
        latency: response.headers['x-response-time'] || null,
      };
    } catch (error) {
      return {
        success: false,
        error: this.handleError(error),
      };
    }
  }

  /**
   * Execute block commands on the board
   * @param {Array} blocks Array of block commands to execute
   * @returns {Promise<Object>} Execution result
   *
   * Example blocks format:
   * [
   *   { action: 'digitalWrite', pin: 13, value: 1 },
   *   { action: 'delay', ms: 1000 },
   *   { action: 'digitalWrite', pin: 13, value: 0 }
   * ]
   */
  async executeBlocks(blocks) {
    try {
      if (!Array.isArray(blocks) || blocks.length === 0) {
        throw new Error('Blocks must be a non-empty array');
      }

      const response = await apiClient.post(API_ROUTES.EXECUTE, { blocks });
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error: this.handleError(error),
      };
    }
  }

  /**
   * Stop current execution on the board
   * @returns {Promise<Object>} Stop result
   */
  async stop() {
    try {
      const response = await apiClient.post(API_ROUTES.STOP);
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error: this.handleError(error),
      };
    }
  }

  /**
   * Send a custom command to the board
   * @param {string} endpoint API endpoint
   * @param {string} method HTTP method
   * @param {Object} data Request body data
   * @returns {Promise<Object>} Response result
   */
  async sendCommand(endpoint, method = 'GET', data = null) {
    try {
      const config = {
        method,
        url: endpoint,
      };

      if (data && (method === 'POST' || method === 'PUT')) {
        config.data = data;
      }

      const response = await apiClient(config);
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error: this.handleError(error),
      };
    }
  }

  /**
   * Handle and format API errors
   * @param {Error} error The error object
   * @returns {Object} Formatted error object
   */
  handleError(error) {
    if (error.code === 'ECONNABORTED') {
      return {
        code: 'TIMEOUT',
        message: 'Connection timeout. Make sure you are connected to the board WiFi.',
      };
    }

    if (error.code === 'ERR_NETWORK') {
      return {
        code: 'NETWORK_ERROR',
        message: 'Network error. Check your WiFi connection to the board.',
      };
    }

    if (error.response) {
      // Server responded with error status
      return {
        code: `HTTP_${error.response.status}`,
        message: error.response.data?.message || `Server error: ${error.response.status}`,
        status: error.response.status,
      };
    }

    return {
      code: 'UNKNOWN',
      message: error.message || 'An unknown error occurred',
    };
  }

  /**
   * Check if the board is reachable
   * @returns {Promise<boolean>} Whether the board is reachable
   */
  async isReachable() {
    const result = await this.ping();
    return result.success;
  }
}

// Export singleton instance
export default new BoardAPI();
