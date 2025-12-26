/**
 * ConnectionStatus Component
 * Displays the current connection status to a Super Board
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { COLORS, CONNECTION_STATUS } from '../utils/constants';

const ConnectionStatus = ({
  status = CONNECTION_STATUS.DISCONNECTED,
  boardName = null,
  onDisconnect = null,
  onRetry = null,
  style = {},
}) => {
  // Get status configuration
  const getStatusConfig = () => {
    switch (status) {
      case CONNECTION_STATUS.CONNECTED:
        return {
          icon: 'wifi',
          color: COLORS.SECONDARY,
          text: boardName ? `Connected to ${boardName}` : 'Connected',
          bgColor: '#E8F5E9',
        };
      case CONNECTION_STATUS.CONNECTING:
        return {
          icon: 'sync',
          color: COLORS.WARNING,
          text: 'Connecting...',
          bgColor: '#FFF3E0',
        };
      case CONNECTION_STATUS.ERROR:
        return {
          icon: 'error-outline',
          color: COLORS.ERROR,
          text: 'Connection failed',
          bgColor: '#FFEBEE',
        };
      case CONNECTION_STATUS.DISCONNECTED:
      default:
        return {
          icon: 'wifi-off',
          color: COLORS.TEXT_SECONDARY,
          text: 'Not connected',
          bgColor: COLORS.BACKGROUND,
        };
    }
  };

  const config = getStatusConfig();
  const isConnecting = status === CONNECTION_STATUS.CONNECTING;

  return (
    <View style={[styles.container, { backgroundColor: config.bgColor }, style]}>
      <View style={styles.statusInfo}>
        {isConnecting ? (
          <ActivityIndicator size="small" color={config.color} />
        ) : (
          <Icon name={config.icon} size={20} color={config.color} />
        )}
        <Text style={[styles.statusText, { color: config.color }]}>
          {config.text}
        </Text>
      </View>

      <View style={styles.actions}>
        {/* Retry button for error state */}
        {status === CONNECTION_STATUS.ERROR && onRetry && (
          <TouchableOpacity
            style={styles.retryButton}
            onPress={onRetry}
            activeOpacity={0.7}
          >
            <Icon name="refresh" size={16} color={COLORS.PRIMARY} />
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        )}

        {/* Disconnect button for connected state */}
        {status === CONNECTION_STATUS.CONNECTED && onDisconnect && (
          <TouchableOpacity
            style={styles.disconnectButton}
            onPress={onDisconnect}
            activeOpacity={0.7}
          >
            <Icon name="close" size={16} color={COLORS.ERROR} />
            <Text style={styles.disconnectText}>Disconnect</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

// Compact version of the status indicator
export const ConnectionStatusBadge = ({
  status = CONNECTION_STATUS.DISCONNECTED,
}) => {
  const getConfig = () => {
    switch (status) {
      case CONNECTION_STATUS.CONNECTED:
        return { color: COLORS.SECONDARY, icon: 'wifi' };
      case CONNECTION_STATUS.CONNECTING:
        return { color: COLORS.WARNING, icon: 'sync' };
      case CONNECTION_STATUS.ERROR:
        return { color: COLORS.ERROR, icon: 'error' };
      default:
        return { color: COLORS.TEXT_SECONDARY, icon: 'wifi-off' };
    }
  };

  const config = getConfig();

  return (
    <View style={[styles.badge, { backgroundColor: config.color }]}>
      <Icon name={config.icon} size={14} color={COLORS.WHITE} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    marginHorizontal: 16,
    marginVertical: 8,
  },
  statusInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 8,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
    backgroundColor: COLORS.WHITE,
    borderWidth: 1,
    borderColor: COLORS.PRIMARY,
  },
  retryText: {
    color: COLORS.PRIMARY,
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 4,
  },
  disconnectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
    backgroundColor: COLORS.WHITE,
    borderWidth: 1,
    borderColor: COLORS.ERROR,
  },
  disconnectText: {
    color: COLORS.ERROR,
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 4,
  },
  badge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default ConnectionStatus;
