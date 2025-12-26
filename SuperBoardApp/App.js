/**
 * Super Board App
 * WiFi-based Visual Programming App for ESP32 boards
 *
 * Main entry point for the application
 */

import React, { useEffect } from 'react';
import { StatusBar, LogBox } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import AppNavigator from './src/navigation/AppNavigator';

// Ignore specific warnings that are expected in development
LogBox.ignoreLogs([
  'Non-serializable values were found in the navigation state',
  'Require cycle:',
]);

const App = () => {
  useEffect(() => {
    // Any app-level initialization can go here
    console.log('Super Board App started');
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar
        barStyle="light-content"
        backgroundColor="#6200EE"
        translucent={false}
      />
      <AppNavigator />
    </GestureHandlerRootView>
  );
};

export default App;
