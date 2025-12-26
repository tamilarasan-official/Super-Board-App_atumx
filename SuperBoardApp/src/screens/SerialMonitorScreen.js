/**
 * SerialMonitorScreen
 * Real-time serial output monitor for Super Board
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

import WebSocketService from '../services/WebSocketService';
import { ConnectionStatusBadge } from '../components/ConnectionStatus';
import { COLORS, CONNECTION_STATUS } from '../utils/constants';

const SerialMonitorScreen = ({ route }) => {
  const [logs, setLogs] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isAutoScroll, setIsAutoScroll] = useState(true);
  const flatListRef = useRef(null);

  const board = route?.params?.board;

  /**
   * Connect to WebSocket on mount
   */
  useEffect(() => {
    connectWebSocket();

    // Cleanup on unmount
    return () => {
      WebSocketService.disconnect();
    };
  }, []);

  /**
   * Subscribe to WebSocket events
   */
  useEffect(() => {
    // Connection status listener
    const unsubscribeConnection = WebSocketService.on('connectionChange', ({ connected }) => {
      setIsConnected(connected);
    });

    // Log message listener
    const unsubscribeLog = WebSocketService.on('log', (logMessage) => {
      addLog(logMessage);
    });

    // Serial data listener
    const unsubscribeSerial = WebSocketService.on('serial', (serialMessage) => {
      addLog({ ...serialMessage, type: 'serial' });
    });

    // Error listener
    const unsubscribeError = WebSocketService.on('error', ({ message }) => {
      addLog({
        id: Date.now().toString(),
        message: `Error: ${message}`,
        timestamp: Date.now(),
        type: 'error',
      });
    });

    return () => {
      unsubscribeConnection();
      unsubscribeLog();
      unsubscribeSerial();
      unsubscribeError();
    };
  }, []);

  /**
   * Auto-scroll to bottom when new logs arrive
   */
  useEffect(() => {
    if (isAutoScroll && logs.length > 0 && flatListRef.current) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [logs, isAutoScroll]);

  /**
   * Connect to the board's WebSocket server
   */
  const connectWebSocket = async () => {
    try {
      await WebSocketService.connect();
      addLog({
        id: 'connected',
        message: 'Connected to board',
        timestamp: Date.now(),
        type: 'system',
      });
    } catch (error) {
      console.error('WebSocket connection error:', error);
      addLog({
        id: 'error-connect',
        message: `Connection failed: ${error.message}`,
        timestamp: Date.now(),
        type: 'error',
      });
    }
  };

  /**
   * Add a log entry
   */
  const addLog = useCallback((log) => {
    setLogs((prevLogs) => {
      // Limit to 500 logs to prevent memory issues
      const newLogs = [...prevLogs, log];
      if (newLogs.length > 500) {
        return newLogs.slice(-500);
      }
      return newLogs;
    });
  }, []);

  /**
   * Clear all logs
   */
  const handleClear = () => {
    Alert.alert(
      'Clear Logs',
      'Are you sure you want to clear all logs?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          onPress: () => setLogs([]),
        },
      ]
    );
  };

  /**
   * Reconnect to WebSocket
   */
  const handleReconnect = () => {
    WebSocketService.disconnect();
    connectWebSocket();
  };

  /**
   * Toggle auto-scroll
   */
  const toggleAutoScroll = () => {
    setIsAutoScroll(!isAutoScroll);
  };

  /**
   * Format timestamp for display
   */
  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 3,
    });
  };

  /**
   * Get style for log type
   */
  const getLogTypeStyle = (type) => {
    switch (type) {
      case 'error':
        return styles.errorLog;
      case 'system':
        return styles.systemLog;
      case 'serial':
        return styles.serialLog;
      default:
        return styles.normalLog;
    }
  };

  /**
   * Render individual log entry
   */
  const renderLogItem = ({ item }) => (
    <View style={[styles.logItem, getLogTypeStyle(item.type)]}>
      <Text style={styles.timestamp}>{formatTimestamp(item.timestamp)}</Text>
      <Text style={styles.logMessage}>{item.message}</Text>
    </View>
  );

  /**
   * Render empty state
   */
  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Icon name="terminal" size={48} color={COLORS.TEXT_SECONDARY} />
      <Text style={styles.emptyText}>No logs yet</Text>
      <Text style={styles.emptySubtext}>
        Logs from the board will appear here
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header / Toolbar */}
      <View style={styles.toolbar}>
        <View style={styles.statusSection}>
          <ConnectionStatusBadge
            status={isConnected ? CONNECTION_STATUS.CONNECTED : CONNECTION_STATUS.DISCONNECTED}
          />
          <Text style={styles.statusText}>
            {isConnected ? 'Connected' : 'Disconnected'}
          </Text>
        </View>

        <View style={styles.toolbarButtons}>
          <TouchableOpacity
            style={[styles.iconButton, isAutoScroll && styles.activeButton]}
            onPress={toggleAutoScroll}
          >
            <Icon
              name={isAutoScroll ? 'vertical-align-bottom' : 'pause'}
              size={20}
              color={isAutoScroll ? COLORS.PRIMARY : COLORS.TEXT_SECONDARY}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.iconButton}
            onPress={handleReconnect}
          >
            <Icon name="refresh" size={20} color={COLORS.TEXT_PRIMARY} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.iconButton}
            onPress={handleClear}
          >
            <Icon name="delete-outline" size={20} color={COLORS.ERROR} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Log List */}
      <FlatList
        ref={flatListRef}
        data={logs}
        keyExtractor={(item) => item.id}
        renderItem={renderLogItem}
        ListEmptyComponent={renderEmptyState}
        style={styles.logList}
        contentContainerStyle={logs.length === 0 && styles.emptyList}
        showsVerticalScrollIndicator={true}
        initialNumToRender={20}
        maxToRenderPerBatch={20}
        windowSize={10}
        onScrollBeginDrag={() => setIsAutoScroll(false)}
      />

      {/* Log count footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          {logs.length} log{logs.length !== 1 ? 's' : ''}
        </Text>
        {!isAutoScroll && (
          <TouchableOpacity onPress={() => setIsAutoScroll(true)}>
            <Text style={styles.scrollToBottomText}>Scroll to bottom</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
  },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#2D2D2D',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#404040',
  },
  statusSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusText: {
    color: COLORS.WHITE,
    fontSize: 14,
    marginLeft: 8,
  },
  toolbarButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconButton: {
    padding: 8,
    marginLeft: 4,
    borderRadius: 4,
  },
  activeButton: {
    backgroundColor: '#404040',
  },
  logList: {
    flex: 1,
    backgroundColor: '#1E1E1E',
  },
  logItem: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#2D2D2D',
  },
  normalLog: {
    backgroundColor: '#1E1E1E',
  },
  errorLog: {
    backgroundColor: '#3D1F1F',
  },
  systemLog: {
    backgroundColor: '#1F2D3D',
  },
  serialLog: {
    backgroundColor: '#1F3D1F',
  },
  timestamp: {
    color: '#808080',
    fontSize: 11,
    fontFamily: 'monospace',
    marginRight: 8,
    minWidth: 85,
  },
  logMessage: {
    color: '#D4D4D4',
    fontSize: 12,
    fontFamily: 'monospace',
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyText: {
    color: COLORS.TEXT_SECONDARY,
    fontSize: 16,
    marginTop: 12,
  },
  emptySubtext: {
    color: '#606060',
    fontSize: 12,
    marginTop: 4,
  },
  emptyList: {
    flexGrow: 1,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#2D2D2D',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#404040',
  },
  footerText: {
    color: '#808080',
    fontSize: 12,
  },
  scrollToBottomText: {
    color: COLORS.PRIMARY,
    fontSize: 12,
  },
});

export default SerialMonitorScreen;
