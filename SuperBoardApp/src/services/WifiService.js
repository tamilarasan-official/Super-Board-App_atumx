/**
 * WiFi Service
 * Handles WiFi scanning and connection to Super Board devices
 */

import { Platform, PermissionsAndroid } from 'react-native';
import WifiManager from 'react-native-wifi-reborn';
import { SSID_PREFIX, SCAN_TIMEOUT } from '../utils/constants';

class WifiService {
  /**
   * Request location permissions required for WiFi scanning on Android
   * @returns {Promise<boolean>} Whether permissions were granted
   */
  async requestLocationPermission() {
    if (Platform.OS === 'ios') {
      return true;
    }

    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: 'Location Permission Required',
          message:
            'This app needs access to your location to scan for nearby Super Board devices.',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        }
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch (error) {
      console.error('Error requesting location permission:', error);
      return false;
    }
  }

  /**
   * Scan for available WiFi networks and filter for Super Board devices
   * @returns {Promise<Array>} List of discovered Super Board networks
   */
  async scanForBoards() {
    try {
      // Request permissions first
      const hasPermission = await this.requestLocationPermission();
      if (!hasPermission) {
        throw new Error('Location permission denied. Cannot scan for WiFi networks.');
      }

      // Get list of available WiFi networks
      const wifiList = await WifiManager.loadWifiList();

      // Filter networks that start with SuperBoard prefix
      const boards = wifiList
        .filter(network => network.SSID && network.SSID.startsWith(SSID_PREFIX))
        .map(network => ({
          ssid: network.SSID,
          bssid: network.BSSID,
          signalStrength: network.level,
          frequency: network.frequency,
          // Calculate signal quality percentage (typically -100 to -30 dBm)
          signalQuality: this.calculateSignalQuality(network.level),
        }))
        .sort((a, b) => b.signalStrength - a.signalStrength); // Sort by signal strength

      return boards;
    } catch (error) {
      console.error('Error scanning for boards:', error);
      throw error;
    }
  }

  /**
   * Calculate signal quality percentage from dBm value
   * @param {number} rssi Signal strength in dBm
   * @returns {number} Signal quality percentage (0-100)
   */
  calculateSignalQuality(rssi) {
    if (rssi >= -50) return 100;
    if (rssi <= -100) return 0;
    return 2 * (rssi + 100);
  }

  /**
   * Connect to a Super Board WiFi network
   * @param {string} ssid The SSID of the board to connect to
   * @param {string} password Optional password (empty for open networks)
   * @returns {Promise<boolean>} Whether connection was successful
   */
  async connectToBoard(ssid, password = '') {
    try {
      // Request permissions first
      const hasPermission = await this.requestLocationPermission();
      if (!hasPermission) {
        throw new Error('Location permission denied. Cannot connect to WiFi.');
      }

      // Attempt to connect to the network
      if (Platform.OS === 'android') {
        // For Android, use connectToProtectedSSID for networks with password
        // or connectToSSID for open networks
        if (password) {
          await WifiManager.connectToProtectedSSID(ssid, password, false, false);
        } else {
          await WifiManager.connectToSSID(ssid);
        }
      } else {
        // iOS connection handling
        await WifiManager.connectToSSID(ssid);
      }

      // Verify connection
      const currentSSID = await this.getCurrentSSID();
      return currentSSID === ssid;
    } catch (error) {
      console.error('Error connecting to board:', error);
      throw error;
    }
  }

  /**
   * Get the SSID of the currently connected WiFi network
   * @returns {Promise<string|null>} Current SSID or null if not connected
   */
  async getCurrentSSID() {
    try {
      const ssid = await WifiManager.getCurrentWifiSSID();
      return ssid;
    } catch (error) {
      console.error('Error getting current SSID:', error);
      return null;
    }
  }

  /**
   * Check if currently connected to a Super Board network
   * @returns {Promise<boolean>} Whether connected to a Super Board
   */
  async isConnectedToBoard() {
    try {
      const currentSSID = await this.getCurrentSSID();
      return currentSSID && currentSSID.startsWith(SSID_PREFIX);
    } catch (error) {
      return false;
    }
  }

  /**
   * Disconnect from current WiFi network
   * @returns {Promise<void>}
   */
  async disconnect() {
    try {
      if (Platform.OS === 'android') {
        await WifiManager.disconnect();
      }
      // iOS doesn't support programmatic disconnect
    } catch (error) {
      console.error('Error disconnecting from WiFi:', error);
      throw error;
    }
  }

  /**
   * Get the signal strength category based on quality percentage
   * @param {number} quality Signal quality percentage
   * @returns {string} 'strong', 'medium', or 'weak'
   */
  getSignalCategory(quality) {
    if (quality >= 70) return 'strong';
    if (quality >= 40) return 'medium';
    return 'weak';
  }
}

// Export singleton instance
export default new WifiService();
