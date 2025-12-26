# Super Board App - Setup Guide

This guide will help you set up the Super Board App development environment.

## Prerequisites

1. **Node.js** (v18 or higher)
   - Download from: https://nodejs.org/
   - Verify installation: `node --version`

2. **Java Development Kit** (JDK 17)
   - Download from: https://adoptium.net/
   - Set JAVA_HOME environment variable

3. **Android Studio** (for Android development)
   - Download from: https://developer.android.com/studio
   - Install Android SDK (API 33 or higher)
   - Install Android SDK Build-Tools
   - Install Android Emulator (or use physical device)

4. **VS Code Extensions** (Recommended)
   - ES7+ React/Redux/React-Native snippets
   - React Native Tools
   - Prettier
   - ESLint

## Project Setup

### Step 1: Initialize React Native Project

Since the source files are already created, you need to initialize the React Native project first:

```bash
# Navigate to parent directory
cd "c:\Super Board App-atumx"

# Remove existing SuperBoardApp folder (backup src first!)
# Move src folder temporarily
move SuperBoardApp\src temp_src
move SuperBoardApp\App.js temp_App.js

# Initialize fresh React Native project
npx react-native@0.73.0 init SuperBoardApp --version 0.73.0

# After init completes, restore your source files
xcopy /E /I temp_src SuperBoardApp\src
copy temp_App.js SuperBoardApp\App.js

# Clean up temp files
rmdir /S /Q temp_src
del temp_App.js
```

### Step 2: Install All Dependencies (Single Command)

```bash
cd SuperBoardApp

npm install @react-navigation/native@6.1.9 @react-navigation/stack@6.3.20 react-native-screens@3.29.0 react-native-safe-area-context@4.8.2 react-native-gesture-handler@2.14.1 react-native-wifi-reborn@4.12.0 @react-native-community/netinfo@11.2.1 axios@1.6.5 socket.io-client@4.6.1 @react-native-async-storage/async-storage@1.21.0 react-native-vector-icons@10.0.3 react-native-webview@13.6.4
```

**Dependencies Installed:**
| Package | Version | Purpose |
|---------|---------|---------|
| @react-navigation/native | 6.1.9 | Navigation container |
| @react-navigation/stack | 6.3.20 | Stack navigator |
| react-native-screens | 3.29.0 | Native screen optimization |
| react-native-safe-area-context | 4.8.2 | Safe area handling |
| react-native-gesture-handler | 2.14.1 | Gesture support |
| react-native-wifi-reborn | 4.12.0 | WiFi scanning & connection |
| @react-native-community/netinfo | 11.2.1 | Network state info |
| axios | 1.6.5 | HTTP client |
| socket.io-client | 4.6.1 | WebSocket client |
| @react-native-async-storage/async-storage | 1.21.0 | Local storage |
| react-native-vector-icons | 10.0.3 | Icon library |
| react-native-webview | 13.6.4 | WebView for Blockly |

### Step 3: Configure Android

1. **Copy AndroidManifest.xml**
   Copy the provided `android/app/src/main/AndroidManifest.xml` to your project, replacing the generated one.

2. **Create Network Security Config**
   Create `android/app/src/main/res/xml/` folder and add `network_security_config.xml`

3. **Configure Vector Icons** (for react-native-vector-icons)
   Add to `android/app/build.gradle`:
   ```gradle
   apply from: file("../../node_modules/react-native-vector-icons/fonts.gradle")
   ```

### Step 4: Run the App

```bash
# Start Metro bundler
npm start

# In another terminal, run on Android
npm run android

# Or run on iOS (Mac only)
npm run ios
```

## Project Structure

```
SuperBoardApp/
├── src/
│   ├── screens/
│   │   ├── HomeScreen.js        # Board discovery & connection
│   │   ├── BlocklyScreen.js     # Visual programming workspace
│   │   └── SerialMonitorScreen.js  # Real-time logs
│   ├── services/
│   │   ├── WifiService.js       # WiFi scanning & connection
│   │   ├── BoardAPI.js          # HTTP communication
│   │   └── WebSocketService.js  # Real-time data
│   ├── components/
│   │   ├── BoardCard.js         # Board list item
│   │   └── ConnectionStatus.js  # Connection indicator
│   ├── navigation/
│   │   └── AppNavigator.js      # Navigation setup
│   └── utils/
│       └── constants.js         # App configuration
├── android/                     # Android native code
├── ios/                         # iOS native code
├── App.js                       # App entry point
└── package.json                 # Dependencies
```

## Files Created

| File | Description |
|------|-------------|
| `src/utils/constants.js` | App configuration (IP, ports, colors) |
| `src/services/WifiService.js` | WiFi scanning and board connection |
| `src/services/BoardAPI.js` | HTTP API client for board communication |
| `src/services/WebSocketService.js` | Real-time WebSocket communication |
| `src/components/BoardCard.js` | UI component for board list items |
| `src/components/ConnectionStatus.js` | Connection status indicator |
| `src/screens/HomeScreen.js` | Main screen with board discovery |
| `src/screens/BlocklyScreen.js` | Blockly visual programming |
| `src/screens/SerialMonitorScreen.js` | Serial output monitor |
| `src/navigation/AppNavigator.js` | React Navigation configuration |
| `App.js` | Application entry point |
| `AndroidManifest.xml` | Android permissions |
| `network_security_config.xml` | HTTP traffic configuration |

## Troubleshooting

### WiFi Scan Returns Empty
- Ensure location permission is granted in device settings
- Location services must be enabled on the device
- On Android 10+, approximate location permission is required

### Cannot Connect to Board
- Verify your phone is connected to the board's WiFi network
- Check that the board is broadcasting at 192.168.4.1
- Ensure cleartext traffic is allowed in AndroidManifest

### Metro Bundler Issues
```bash
npm start -- --reset-cache
```

### Android Build Fails
```bash
cd android
./gradlew clean
cd ..
npm run android
```

### iOS Pod Install Fails (Mac only)
```bash
cd ios
pod deintegrate
pod install
cd ..
```

## Testing Checklist

- [ ] App launches successfully
- [ ] Location permission dialog appears
- [ ] WiFi scan finds SuperBoard networks
- [ ] Board card displays signal strength
- [ ] Connect button works
- [ ] Blockly workspace loads
- [ ] Blocks can be dragged and connected
- [ ] Run button sends commands to board
- [ ] Serial Monitor shows real-time logs

## Support

For issues with:
- **React Native**: https://reactnative.dev/docs/troubleshooting
- **React Navigation**: https://reactnavigation.org/docs/troubleshooting
- **WiFi Reborn**: https://github.com/JuanSeBestworker/react-native-wifi-reborn
