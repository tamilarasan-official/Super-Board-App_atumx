/**
 * HomeScreen
 * Displays discovered Super Boards and handles WiFi connection
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  RefreshControl,
  Alert,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

import BoardCard from '../components/BoardCard';
import ConnectionStatus from '../components/ConnectionStatus';
import WifiService from '../services/WifiService';
import BoardAPI from '../services/BoardAPI';
import { COLORS, CONNECTION_STATUS, SCREENS } from '../utils/constants';

const HomeScreen = ({ navigation }) => {
  // State management
  const [boards, setBoards] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState(CONNECTION_STATUS.DISCONNECTED);
  const [connectedBoard, setConnectedBoard] = useState(null);
  const [connectingBoardId, setConnectingBoardId] = useState(null);

  // Scan for boards on component mount
  useEffect(() => {
    scanForBoards();
  }, []);

  // Check initial connection status
  useEffect(() => {
    checkCurrentConnection();
  }, []);

  /**
   * Check if already connected to a Super Board
   */
  const checkCurrentConnection = async () => {
    try {
      const isConnected = await WifiService.isConnectedToBoard();
      if (isConnected) {
        const currentSSID = await WifiService.getCurrentSSID();
        const isReachable = await BoardAPI.isReachable();

        if (isReachable) {
          setConnectionStatus(CONNECTION_STATUS.CONNECTED);
          setConnectedBoard({ ssid: currentSSID });
        }
      }
    } catch (error) {
      console.error('Error checking connection:', error);
    }
  };

  /**
   * Scan for nearby Super Board WiFi networks
   */
  const scanForBoards = async () => {
    setIsScanning(true);
    try {
      const discoveredBoards = await WifiService.scanForBoards();
      setBoards(discoveredBoards);

      if (discoveredBoards.length === 0) {
        Alert.alert(
          'No Boards Found',
          'Make sure your Super Board is powered on and broadcasting its WiFi network.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Error scanning for boards:', error);
      Alert.alert(
        'Scan Failed',
        error.message || 'Failed to scan for WiFi networks. Please check your permissions.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsScanning(false);
    }
  };

  /**
   * Connect to a selected board
   */
  const handleConnect = async (board) => {
    setConnectingBoardId(board.bssid);
    setConnectionStatus(CONNECTION_STATUS.CONNECTING);

    try {
      // Connect to the board's WiFi network
      const connected = await WifiService.connectToBoard(board.ssid);

      if (!connected) {
        throw new Error('Failed to connect to WiFi network');
      }

      // Verify board is reachable via HTTP
      const isReachable = await BoardAPI.isReachable();

      if (!isReachable) {
        throw new Error('Connected to WiFi but board is not responding');
      }

      // Success - update state and navigate
      setConnectionStatus(CONNECTION_STATUS.CONNECTED);
      setConnectedBoard(board);

      Alert.alert(
        'Connected!',
        `Successfully connected to ${board.ssid}`,
        [
          {
            text: 'Open Blockly',
            onPress: () => navigation.navigate(SCREENS.BLOCKLY, { board }),
          },
          { text: 'Stay Here', style: 'cancel' },
        ]
      );
    } catch (error) {
      console.error('Connection error:', error);
      setConnectionStatus(CONNECTION_STATUS.ERROR);
      setConnectedBoard(null);

      Alert.alert(
        'Connection Failed',
        error.message || 'Failed to connect to the board. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setConnectingBoardId(null);
    }
  };

  /**
   * Disconnect from current board
   */
  const handleDisconnect = async () => {
    try {
      await WifiService.disconnect();
      setConnectionStatus(CONNECTION_STATUS.DISCONNECTED);
      setConnectedBoard(null);
    } catch (error) {
      console.error('Disconnect error:', error);
    }
  };

  /**
   * Render individual board card
   */
  const renderBoardItem = useCallback(({ item }) => (
    <BoardCard
      board={item}
      onConnect={handleConnect}
      isConnecting={connectingBoardId === item.bssid}
      isConnected={connectedBoard?.ssid === item.ssid}
    />
  ), [connectingBoardId, connectedBoard]);

  /**
   * Render empty state when no boards found
   */
  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Icon name="wifi-find" size={64} color={COLORS.TEXT_SECONDARY} />
      <Text style={styles.emptyTitle}>No Boards Found</Text>
      <Text style={styles.emptySubtitle}>
        Pull down to refresh and scan for nearby Super Boards
      </Text>
    </View>
  );

  /**
   * Render list header with connection status
   */
  const renderHeader = () => (
    <View style={styles.header}>
      <ConnectionStatus
        status={connectionStatus}
        boardName={connectedBoard?.ssid}
        onDisconnect={handleDisconnect}
        onRetry={scanForBoards}
      />
      <View style={styles.boardCountContainer}>
        <Text style={styles.boardCountText}>
          {boards.length} board{boards.length !== 1 ? 's' : ''} found
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.BACKGROUND} />

      <FlatList
        data={boards}
        keyExtractor={(item) => item.bssid || item.ssid}
        renderItem={renderBoardItem}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={!isScanning && renderEmptyState}
        refreshControl={
          <RefreshControl
            refreshing={isScanning}
            onRefresh={scanForBoards}
            colors={[COLORS.PRIMARY]}
            tintColor={COLORS.PRIMARY}
          />
        }
        contentContainerStyle={boards.length === 0 && styles.emptyList}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.BACKGROUND,
  },
  header: {
    paddingTop: 8,
  },
  boardCountContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  boardCountText: {
    fontSize: 14,
    color: COLORS.TEXT_SECONDARY,
    fontWeight: '500',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.TEXT_PRIMARY,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.TEXT_SECONDARY,
    textAlign: 'center',
    lineHeight: 20,
  },
  emptyList: {
    flexGrow: 1,
  },
});

export default HomeScreen;
