/**
 * AppNavigator
 * Main navigation configuration for the Super Board App
 */

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';

import HomeScreen from '../screens/HomeScreen';
import BlocklyScreen from '../screens/BlocklyScreen';
import SerialMonitorScreen from '../screens/SerialMonitorScreen';
import { SCREENS, COLORS } from '../utils/constants';

const Stack = createStackNavigator();

// Default header style configuration
const defaultScreenOptions = {
  headerStyle: {
    backgroundColor: COLORS.PRIMARY,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  headerTintColor: COLORS.WHITE,
  headerTitleStyle: {
    fontWeight: '600',
    fontSize: 18,
  },
  headerBackTitleVisible: false,
  cardStyle: {
    backgroundColor: COLORS.BACKGROUND,
  },
};

const AppNavigator = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={SCREENS.HOME}
        screenOptions={defaultScreenOptions}
      >
        {/* Home Screen - Board Discovery */}
        <Stack.Screen
          name={SCREENS.HOME}
          component={HomeScreen}
          options={{
            title: 'Super Board',
            headerLeft: null, // No back button on home
          }}
        />

        {/* Blockly Screen - Visual Programming */}
        <Stack.Screen
          name={SCREENS.BLOCKLY}
          component={BlocklyScreen}
          options={({ route }) => ({
            title: route?.params?.board?.ssid || 'Blockly Workspace',
            headerStyle: {
              ...defaultScreenOptions.headerStyle,
              backgroundColor: COLORS.PRIMARY_DARK,
            },
          })}
        />

        {/* Serial Monitor Screen - Real-time Logs */}
        <Stack.Screen
          name={SCREENS.SERIAL_MONITOR}
          component={SerialMonitorScreen}
          options={{
            title: 'Serial Monitor',
            headerStyle: {
              ...defaultScreenOptions.headerStyle,
              backgroundColor: '#1E1E1E',
            },
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
