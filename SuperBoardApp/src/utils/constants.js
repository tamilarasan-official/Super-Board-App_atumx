/**
 * Application Constants
 * Configuration values for Super Board WiFi communication
 */

// Board Network Configuration
export const BOARD_IP = '192.168.4.1';
export const BOARD_PORT = 80;
export const WEBSOCKET_PORT = 81;

// Connection Settings
export const CONNECTION_TIMEOUT = 5000;
export const SCAN_TIMEOUT = 10000;
export const PING_INTERVAL = 3000;

// WiFi Configuration
export const SSID_PREFIX = 'SuperBoard';

// API Endpoints
export const API_BASE_URL = `http://${BOARD_IP}:${BOARD_PORT}`;
export const WEBSOCKET_URL = `ws://${BOARD_IP}:${WEBSOCKET_PORT}`;

// API Routes
export const API_ROUTES = {
  PING: '/ping',
  EXECUTE: '/execute',
  STOP: '/stop',
};

// Connection States
export const CONNECTION_STATUS = {
  DISCONNECTED: 'disconnected',
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  ERROR: 'error',
};

// Screen Names for Navigation
export const SCREENS = {
  HOME: 'Home',
  BLOCKLY: 'Blockly',
  SERIAL_MONITOR: 'SerialMonitor',
};

// Default Styles - Purple Theme
export const COLORS = {
  PRIMARY: '#6200EE',
  PRIMARY_DARK: '#3700B3',
  PRIMARY_LIGHT: '#BB86FC',
  SECONDARY: '#03DAC6',
  SECONDARY_DARK: '#018786',
  ERROR: '#CF6679',
  ERROR_DARK: '#B00020',
  WARNING: '#FF9800',
  SUCCESS: '#4CAF50',
  BACKGROUND: '#F5F5F5',
  SURFACE: '#FFFFFF',
  WHITE: '#FFFFFF',
  BLACK: '#000000',
  TEXT_PRIMARY: '#212121',
  TEXT_SECONDARY: '#757575',
  TEXT_ON_PRIMARY: '#FFFFFF',
  TEXT_ON_SECONDARY: '#000000',
  BORDER: '#E0E0E0',
  DIVIDER: '#BDBDBD',
  SIGNAL_STRONG: '#4CAF50',
  SIGNAL_MEDIUM: '#FF9800',
  SIGNAL_WEAK: '#CF6679',
  OVERLAY: 'rgba(0, 0, 0, 0.5)',
};
