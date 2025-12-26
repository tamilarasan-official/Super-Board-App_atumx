/**
 * BoardCard Component
 * Displays a discovered Super Board with connection options
 */

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { COLORS } from '../utils/constants';
import WifiService from '../services/WifiService';

const BoardCard = ({
  board,
  onConnect,
  isConnecting = false,
  isConnected = false,
}) => {
  // Determine signal strength icon and color
  const getSignalIcon = () => {
    const category = WifiService.getSignalCategory(board.signalQuality);
    switch (category) {
      case 'strong':
        return { icon: 'signal-wifi-4-bar', color: COLORS.SIGNAL_STRONG };
      case 'medium':
        return { icon: 'network-wifi', color: COLORS.SIGNAL_MEDIUM };
      case 'weak':
        return { icon: 'signal-wifi-1-bar', color: COLORS.SIGNAL_WEAK };
      default:
        return { icon: 'signal-wifi-0-bar', color: COLORS.SIGNAL_WEAK };
    }
  };

  const signalInfo = getSignalIcon();

  // Extract board name from SSID (remove prefix)
  const getBoardName = () => {
    const ssid = board.ssid || 'Unknown Board';
    if (ssid.startsWith('SuperBoard_')) {
      return ssid.replace('SuperBoard_', 'Board ');
    }
    return ssid;
  };

  return (
    <View style={[styles.container, isConnected && styles.connectedContainer]}>
      <View style={styles.infoSection}>
        {/* Board Icon */}
        <View style={styles.iconContainer}>
          <Icon
            name="developer-board"
            size={32}
            color={isConnected ? COLORS.SECONDARY : COLORS.PRIMARY}
          />
        </View>

        {/* Board Info */}
        <View style={styles.textContainer}>
          <Text style={styles.boardName}>{getBoardName()}</Text>
          <Text style={styles.ssidText}>{board.ssid}</Text>
          <View style={styles.signalContainer}>
            <Icon name={signalInfo.icon} size={16} color={signalInfo.color} />
            <Text style={[styles.signalText, { color: signalInfo.color }]}>
              {board.signalQuality}% signal
            </Text>
          </View>
        </View>
      </View>

      {/* Connect Button */}
      <TouchableOpacity
        style={[
          styles.connectButton,
          isConnected && styles.connectedButton,
          isConnecting && styles.connectingButton,
        ]}
        onPress={() => onConnect(board)}
        disabled={isConnecting || isConnected}
        activeOpacity={0.7}
      >
        {isConnecting ? (
          <ActivityIndicator size="small" color={COLORS.WHITE} />
        ) : (
          <>
            <Icon
              name={isConnected ? 'check-circle' : 'wifi'}
              size={18}
              color={COLORS.WHITE}
            />
            <Text style={styles.buttonText}>
              {isConnected ? 'Connected' : 'Connect'}
            </Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.WHITE,
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: COLORS.BORDER,
  },
  connectedContainer: {
    borderColor: COLORS.SECONDARY,
    borderWidth: 2,
  },
  infoSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.BACKGROUND,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  boardName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.TEXT_PRIMARY,
    marginBottom: 2,
  },
  ssidText: {
    fontSize: 12,
    color: COLORS.TEXT_SECONDARY,
    marginBottom: 4,
  },
  signalContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  signalText: {
    fontSize: 12,
    marginLeft: 4,
  },
  connectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.PRIMARY,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    minWidth: 100,
    justifyContent: 'center',
  },
  connectedButton: {
    backgroundColor: COLORS.SECONDARY,
  },
  connectingButton: {
    backgroundColor: COLORS.TEXT_SECONDARY,
  },
  buttonText: {
    color: COLORS.WHITE,
    fontWeight: '600',
    fontSize: 14,
    marginLeft: 6,
  },
});

export default BoardCard;
