### **Super Board App - Project Documentation**



> Project Overview



Project: WiFi-based Visual Programming App for SUBO Super Board (ESP32)  

Platform: React Native CLI  

Development: VS Code (Primary) + Xcode (iOS builds only)  

Goal: Drag-and-drop programming interface for ESP32 boards



> Core Features



1\. WiFi Board Discovery - Scan and connect to nearby boards

2\. Visual Programming - Google Blockly drag-and-drop interface

3\. Serial Monitor - Real-time board output and logs



> System Architecture





Mobile App (React Native)          Super Board (ESP32)

┌─────────────────────┐           ┌──────────────────┐

│  WiFi Scanner       │           │  WiFi AP Mode    │

│  ↓                  │  ───WiFi──►  192.168.4.1    │

│  Blockly Workspace  │           │                  │

│  ↓                  │  ─HTTP──►  │  Web Server     │

│  Send Commands      │           │  Execute Blocks  │

│  ↓                  │  ◄─WS──   │                  │

│  Serial Monitor     │           │  Send Logs       │

└─────────────────────┘           └──────────────────┘



> Complete Dependencies



Install All Dependencies



```bash

\# Create project

npx react-native init SuperBoardApp --version 0.73.0

cd SuperBoardApp



\# Core Dependencies

npm install react-navigation/native@6.1.9

npm install @react-navigation/stack@6.3.20

npm install react-native-screens@3.29.0

npm install react-native-safe-area-context@4.8.2

npm install react-native-gesture-handler@2.14.1



\# WiFi \& Network

npm install react-native-wifi-reborn@4.12.0

npm install @react-native-community/netinfo@11.2.1



\# HTTP \& WebSocket

npm install axios@1.6.5

npm install socket.io-client@4.6.1



\# Storage

npm install @react-native-async-storage/async-storage@1.21.0



\# UI Components

npm install react-native-vector-icons@10.0.3

npm install react-native-paper@5.11.6



\# Blockly (will need web integration)

npm install react-native-webview@13.6.4



\# Utilities

npm install react-native-permissions@4.1.0

```



\### iOS-Specific (Run on Mac only)

```bash

cd ios

pod install

cd ..

```



---



> VS Code Setup



Required VS Code Extensions



1\. ES7+ React/Redux/React-Native snippets - dsznajder.es7-react-js-snippets

2\. React Native Tools - msjsdiag.vscode-react-native

3\. Prettier - esbenp.prettier-vscode

4\. ESLint - dbaeumer.vscode-eslint

5\. React-Native/React/Redux snippets - EQuimper.react-native-react-redux



VS Code Settings (.vscode/settings.json)



```json

{

&nbsp; "editor.formatOnSave": true,

&nbsp; "editor.defaultFormatter": "esbenp.prettier-vscode",

&nbsp; "javascript.updateImportsOnFileMove.enabled": "always",

&nbsp; "typescript.updateImportsOnFileMove.enabled": "always",

&nbsp; "emmet.includeLanguages": {

&nbsp;   "javascript": "javascriptreact"

&nbsp; }

}

```



Launch Configuration (.vscode/launch.json)



```json

{

&nbsp; "version": "0.2.0",

&nbsp; "configurations": \[

&nbsp;   {

&nbsp;     "name": "Debug Android",

&nbsp;     "request": "launch",

&nbsp;     "type": "reactnative",

&nbsp;     "cwd": "${workspaceFolder}",

&nbsp;     "platform": "android"

&nbsp;   },

&nbsp;   {

&nbsp;     "name": "Debug iOS",

&nbsp;     "request": "launch",

&nbsp;     "type": "reactnative",

&nbsp;     "cwd": "${workspaceFolder}",

&nbsp;     "platform": "ios"

&nbsp;   }

&nbsp; ]

}


> Project Structure





SuperBoardApp/

├── .vscode/                    # VS Code configs

├── android/                    # Android build files

├── ios/                        # iOS build files (Xcode)

├── src/

│   ├── screens/

│   │   ├── HomeScreen.js           # Board discovery

│   │   ├── BlocklyScreen.js        # Visual programming

│   │   └── SerialMonitorScreen.js  # Real-time logs

│   ├── services/

│   │   ├── WifiService.js          # WiFi scan/connect

│   │   ├── BoardAPI.js             # HTTP requests

│   │   └── WebSocketService.js     # Real-time data

│   ├── components/

│   │   ├── BoardCard.js            # Board list item

│   │   └── BlocklyWorkspace.js     # Blockly integration

│   └── utils/

│       └── constants.js            # IP, ports, config

├── App.js

├── package.json

└── README.md



> Required Permissions



Android (android/app/src/main/AndroidManifest.xml)



Add inside `<manifest>` tag:



```xml

<uses-permission android:name="android.permission.INTERNET" />

<uses-permission android:name="android.permission.ACCESS\_WIFI\_STATE" />

<uses-permission android:name="android.permission.CHANGE\_WIFI\_STATE" />

<uses-permission android:name="android.permission.ACCESS\_FINE\_LOCATION" />

<uses-permission android:name="android.permission.ACCESS\_COARSE\_LOCATION" />

<uses-permission android:name="android.permission.CHANGE\_NETWORK\_STATE" />

<uses-permission android:name="android.permission.ACCESS\_NETWORK\_STATE" />

```



iOS (ios/SuperBoardApp/Info.plist)\*\*



Add before `</dict>`:



```xml

<key>NSLocationWhenInUseUsageDescription</key>

<string>Required to scan WiFi networks</string>

<key>NSLocalNetworkUsageDescription</key>

<string>Required to connect to Super Boards</string>

```



---



> Communication Protocol



Board Configuration

\- WiFi Mode: Access Point (AP)

\- SSID Pattern: `SuperBoard\_XXX`

\- IP Address: `192.168.4.1`

\- HTTP Port: `80`

\- WebSocket Port: `81`



HTTP Endpoints

| Endpoint | Method | Purpose |

|----------|--------|---------|

| `/ping` | GET | Test connection |

| `/execute` | POST | Run block commands |

| `/stop` | POST | Stop execution |



Example Request



```javascript

POST http://192.168.4.1/execute

{

&nbsp; "blocks": \[

&nbsp;   { "action": "digitalWrite", "pin": 13, "value": 1 },

&nbsp;   { "action": "delay", "ms": 1000 },

&nbsp;   { "action": "digitalWrite", "pin": 13, "value": 0 }

&nbsp; ]

}

```



WebSocket Messages



```javascript

// Connect to ws://192.168.4.1:81

// Receive: { type: "log", message: "LED ON", timestamp: 1234567890 }

```



---



>  Development Workflow



Daily Development in VS Code



```bash

\# Terminal 1 - Start Metro Bundler

npm start



\# Terminal 2 - Run Android

npm run android



\# Or connect physical device via USB

\# Enable USB Debugging on Android phone

\# Check connection: adb devices

```



\### \*\*iOS Build on Mac (When Ready)\*\*



```bash

\# 1. Open in Xcode

cd ios

open SuperBoardApp.xcworkspace



\# 2. In Xcode:

\# - Select your development team

\# - Connect iPhone/iPad

\# - Click Run button (⌘R)



\# Or from VS Code terminal:

npm run ios

```



\### \*\*Build APK for Testing (VS Code)\*\*



```bash

cd android

./gradlew assembleRelease

\# APK location: android/app/build/outputs/apk/release/app-release.apk

```



---



\## 📱 App Features Detail



\### \*\*1. Home Screen\*\*

\- \*\*Function:\*\* Scan WiFi, show available boards

\- \*\*UI:\*\* List with board name, signal strength, connect button

\- \*\*Actions:\*\* Tap board → Connect → Navigate to Blockly



\### \*\*2. Blockly Screen\*\*

\- \*\*Function:\*\* Visual programming workspace

\- \*\*Blocks:\*\* LED control, delays, buzzer, loops

\- \*\*Actions:\*\* Drag blocks → Connect them → Press Run → Send to board



\### \*\*3. Serial Monitor\*\*

\- \*\*Function:\*\* Real-time board output

\- \*\*UI:\*\* Scrolling log with timestamps

\- \*\*Data:\*\* Sensor readings, debug messages, errors



---



\## 🧪 Testing Checklist



\*\*WiFi Features:\*\*

\- \[ ] App scans and shows WiFi networks

\- \[ ] Filters only "SuperBoard" SSIDs

\- \[ ] Connects to board successfully

\- \[ ] Shows connection status



\*\*Blockly Features:\*\*

\- \[ ] Blocks can be dragged and connected

\- \[ ] Run button sends commands to board

\- \[ ] Board executes commands correctly

\- \[ ] Stop button works



\*\*Serial Monitor:\*\*

\- \[ ] Shows real-time board output

\- \[ ] Auto-scrolls new messages

\- \[ ] Clear button works

\- \[ ] Reconnects if disconnected



---



\## 🛠️ Common Issues \& Fixes



| Issue | Solution |

|-------|----------|

| \*\*WiFi scan empty\*\* | Grant location permission in phone settings |

| \*\*Metro bundler error\*\* | `npx react-native start --reset-cache` |

| \*\*Android build fails\*\* | `cd android \&\& ./gradlew clean \&\& cd ..` |

| \*\*iOS pod install fails\*\* | `cd ios \&\& pod deintegrate \&\& pod install` |

| \*\*Cannot connect to board\*\* | Check if phone is on board's WiFi network |

| \*\*HTTP timeout\*\* | Verify board IP is 192.168.4.1 |



---



\## 📋 Development Phases



\### \*\*Phase 1: WiFi Connection (Week 1-2)\*\*

\- Setup project in VS Code

\- Implement WiFi scanning

\- Build Home Screen UI

\- Test board connection



\### \*\*Phase 2: Communication (Week 3-4)\*\*

\- HTTP API client

\- WebSocket service

\- Serial Monitor UI

\- Test command execution



\### \*\*Phase 3: Blockly Integration (Week 5-8)\*\*

\- Integrate Blockly library

\- Create custom blocks

\- Implement code generation

\- Add Run/Stop controls



\### \*\*Phase 4: Polish (Week 9-10)\*\*

\- UI improvements

\- Error handling

\- Save/load projects

\- Testing and bug fixes



---



\## 🔧 Quick Commands Reference



```bash

\# Development

npm start                  # Start Metro bundler

npm run android           # Run on Android

npm run ios               # Run on iOS (Mac only)



\# Debugging

npx react-native log-android    # View Android logs

npx react-native log-ios        # View iOS logs



\# Clean \& Reset

npm start -- --reset-cache      # Clear Metro cache

cd android \&\& ./gradlew clean   # Clean Android build

cd ios \&\& pod deintegrate       # Reset iOS pods



\# Build Release

cd android \&\& ./gradlew assembleRelease  # Android APK

\# iOS: Use Xcode Archive → Distribute

```



---



\## 📱 Device Setup



\### \*\*Android Device\*\*

1\. Enable Developer Options (tap Build Number 7 times)

2\. Enable USB Debugging

3\. Connect USB cable

4\. Run `adb devices` to verify connection



\### \*\*iOS Device (on Mac)\*\*

1\. Connect iPhone/iPad to Mac

2\. Trust computer on device

3\. Open Xcode → Window → Devices and Simulators

4\. Verify device appears



---



\## 📦 package.json Reference



```json

{

&nbsp; "name": "SuperBoardApp",

&nbsp; "version": "1.0.0",

&nbsp; "scripts": {

&nbsp;   "android": "react-native run-android",

&nbsp;   "ios": "react-native run-ios",

&nbsp;   "start": "react-native start",

&nbsp;   "test": "jest"

&nbsp; },

&nbsp; "dependencies": {

&nbsp;   "react": "18.2.0",

&nbsp;   "react-native": "0.73.0",

&nbsp;   "@react-navigation/native": "^6.1.9",

&nbsp;   "@react-navigation/stack": "^6.3.20",

&nbsp;   "react-native-wifi-reborn": "^4.12.0",

&nbsp;   "@react-native-community/netinfo": "^11.2.1",

&nbsp;   "axios": "^1.6.5",

&nbsp;   "socket.io-client": "^4.6.1",

&nbsp;   "@react-native-async-storage/async-storage": "^1.21.0",

&nbsp;   "react-native-webview": "^13.6.4",

&nbsp;   "react-native-vector-icons": "^10.0.3",

&nbsp;   "react-native-screens": "^3.29.0",

&nbsp;   "react-native-safe-area-context": "^4.8.2",

&nbsp;   "react-native-gesture-handler": "^2.14.1"

&nbsp; }

}

```



---



\## 🎯 Success Criteria



\- WiFi scan completes in < 10 seconds

\- Board connection succeeds in < 5 seconds

\- Blockly blocks execute correctly on board

\- Serial monitor shows real-time output

\- App handles disconnection gracefully

\- Works on both Android and iOS



---





