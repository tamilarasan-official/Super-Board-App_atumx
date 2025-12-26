/**
 * BlocklyScreen
 * Visual programming workspace using Google Blockly via WebView
 */

import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { WebView } from 'react-native-webview';
import Icon from 'react-native-vector-icons/MaterialIcons';

import BoardAPI from '../services/BoardAPI';
import { COLORS, SCREENS } from '../utils/constants';

// Blockly HTML workspace template
const BLOCKLY_HTML = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <script src="https://unpkg.com/blockly/blockly.min.js"></script>
  <style>
    body { margin: 0; padding: 0; overflow: hidden; }
    #blocklyDiv { height: 100vh; width: 100vw; }
    .blocklyToolboxDiv { background: #f5f5f5 !important; }
  </style>
</head>
<body>
  <div id="blocklyDiv"></div>

  <xml id="toolbox" style="display: none">
    <category name="Control" colour="#5C81A6">
      <block type="controls_repeat_ext">
        <value name="TIMES">
          <shadow type="math_number">
            <field name="NUM">10</field>
          </shadow>
        </value>
      </block>
      <block type="controls_whileUntil"></block>
      <block type="controls_for">
        <value name="FROM">
          <shadow type="math_number"><field name="NUM">1</field></shadow>
        </value>
        <value name="TO">
          <shadow type="math_number"><field name="NUM">10</field></shadow>
        </value>
        <value name="BY">
          <shadow type="math_number"><field name="NUM">1</field></shadow>
        </value>
      </block>
      <block type="controls_if"></block>
    </category>

    <category name="GPIO" colour="#5CA65C">
      <block type="digital_write"></block>
      <block type="digital_read"></block>
      <block type="analog_write"></block>
      <block type="analog_read"></block>
    </category>

    <category name="Timing" colour="#A65C5C">
      <block type="delay_ms"></block>
      <block type="delay_us"></block>
    </category>

    <category name="Math" colour="#5C68A6">
      <block type="math_number"></block>
      <block type="math_arithmetic"></block>
      <block type="math_single"></block>
      <block type="math_random_int">
        <value name="FROM">
          <shadow type="math_number"><field name="NUM">1</field></shadow>
        </value>
        <value name="TO">
          <shadow type="math_number"><field name="NUM">100</field></shadow>
        </value>
      </block>
    </category>

    <category name="Logic" colour="#5CA68D">
      <block type="logic_compare"></block>
      <block type="logic_operation"></block>
      <block type="logic_negate"></block>
      <block type="logic_boolean"></block>
    </category>

    <category name="Variables" colour="#A65C81" custom="VARIABLE"></category>
  </xml>

  <script>
    // Custom block definitions for GPIO operations
    Blockly.defineBlocksWithJsonArray([
      {
        "type": "digital_write",
        "message0": "digitalWrite pin %1 value %2",
        "args0": [
          {"type": "field_number", "name": "PIN", "value": 13, "min": 0, "max": 40},
          {"type": "field_dropdown", "name": "VALUE", "options": [["HIGH", "1"], ["LOW", "0"]]}
        ],
        "previousStatement": null,
        "nextStatement": null,
        "colour": 120,
        "tooltip": "Set digital pin HIGH or LOW"
      },
      {
        "type": "digital_read",
        "message0": "digitalRead pin %1",
        "args0": [
          {"type": "field_number", "name": "PIN", "value": 13, "min": 0, "max": 40}
        ],
        "output": "Number",
        "colour": 120,
        "tooltip": "Read digital pin value"
      },
      {
        "type": "analog_write",
        "message0": "analogWrite pin %1 value %2",
        "args0": [
          {"type": "field_number", "name": "PIN", "value": 13, "min": 0, "max": 40},
          {"type": "field_number", "name": "VALUE", "value": 128, "min": 0, "max": 255}
        ],
        "previousStatement": null,
        "nextStatement": null,
        "colour": 120,
        "tooltip": "Write analog value (PWM)"
      },
      {
        "type": "analog_read",
        "message0": "analogRead pin %1",
        "args0": [
          {"type": "field_number", "name": "PIN", "value": 34, "min": 0, "max": 40}
        ],
        "output": "Number",
        "colour": 120,
        "tooltip": "Read analog pin value"
      },
      {
        "type": "delay_ms",
        "message0": "delay %1 milliseconds",
        "args0": [
          {"type": "field_number", "name": "MS", "value": 1000, "min": 0}
        ],
        "previousStatement": null,
        "nextStatement": null,
        "colour": 0,
        "tooltip": "Wait for specified milliseconds"
      },
      {
        "type": "delay_us",
        "message0": "delayMicroseconds %1",
        "args0": [
          {"type": "field_number", "name": "US", "value": 100, "min": 0}
        ],
        "previousStatement": null,
        "nextStatement": null,
        "colour": 0,
        "tooltip": "Wait for specified microseconds"
      }
    ]);

    // Initialize Blockly workspace
    var workspace = Blockly.inject('blocklyDiv', {
      toolbox: document.getElementById('toolbox'),
      scrollbars: true,
      trashcan: true,
      zoom: {
        controls: true,
        wheel: true,
        startScale: 1.0,
        maxScale: 3,
        minScale: 0.3,
        scaleSpeed: 1.2
      },
      grid: {
        spacing: 20,
        length: 3,
        colour: '#ccc',
        snap: true
      }
    });

    // Generate block commands for the board
    function generateBlocks() {
      var blocks = [];
      var topBlocks = workspace.getTopBlocks(true);

      function processBlock(block) {
        if (!block) return;

        var blockData = null;

        switch(block.type) {
          case 'digital_write':
            blockData = {
              action: 'digitalWrite',
              pin: block.getFieldValue('PIN'),
              value: parseInt(block.getFieldValue('VALUE'))
            };
            break;
          case 'digital_read':
            blockData = {
              action: 'digitalRead',
              pin: block.getFieldValue('PIN')
            };
            break;
          case 'analog_write':
            blockData = {
              action: 'analogWrite',
              pin: block.getFieldValue('PIN'),
              value: block.getFieldValue('VALUE')
            };
            break;
          case 'analog_read':
            blockData = {
              action: 'analogRead',
              pin: block.getFieldValue('PIN')
            };
            break;
          case 'delay_ms':
            blockData = {
              action: 'delay',
              ms: block.getFieldValue('MS')
            };
            break;
          case 'delay_us':
            blockData = {
              action: 'delayMicroseconds',
              us: block.getFieldValue('US')
            };
            break;
          case 'controls_repeat_ext':
            var times = block.getInputTargetBlock('TIMES');
            var timesValue = times ? times.getFieldValue('NUM') : 1;
            var doBlock = block.getInputTargetBlock('DO');
            var loopBlocks = [];
            while (doBlock) {
              var inner = {};
              // Process inner block
              processBlockInner(doBlock, loopBlocks);
              doBlock = doBlock.getNextBlock();
            }
            blockData = {
              action: 'repeat',
              times: timesValue,
              blocks: loopBlocks
            };
            break;
        }

        if (blockData) {
          blocks.push(blockData);
        }

        // Process next connected block
        var nextBlock = block.getNextBlock();
        if (nextBlock) {
          processBlock(nextBlock);
        }
      }

      function processBlockInner(block, targetArray) {
        if (!block) return;
        var blockData = null;

        switch(block.type) {
          case 'digital_write':
            blockData = {
              action: 'digitalWrite',
              pin: block.getFieldValue('PIN'),
              value: parseInt(block.getFieldValue('VALUE'))
            };
            break;
          case 'delay_ms':
            blockData = {
              action: 'delay',
              ms: block.getFieldValue('MS')
            };
            break;
        }

        if (blockData) {
          targetArray.push(blockData);
        }
      }

      topBlocks.forEach(function(block) {
        processBlock(block);
      });

      return blocks;
    }

    // Get blocks and send to React Native
    function getBlocks() {
      var blocks = generateBlocks();
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'blocks',
        data: blocks
      }));
    }

    // Clear workspace
    function clearWorkspace() {
      workspace.clear();
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'cleared'
      }));
    }

    // Send ready message
    window.ReactNativeWebView.postMessage(JSON.stringify({
      type: 'ready'
    }));
  </script>
</body>
</html>
`;

const BlocklyScreen = ({ navigation, route }) => {
  const webViewRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isExecuting, setIsExecuting] = useState(false);
  const [currentBlocks, setCurrentBlocks] = useState([]);

  const board = route?.params?.board;

  /**
   * Handle messages from Blockly WebView
   */
  const handleWebViewMessage = useCallback((event) => {
    try {
      const message = JSON.parse(event.nativeEvent.data);

      switch (message.type) {
        case 'ready':
          setIsLoading(false);
          break;
        case 'blocks':
          setCurrentBlocks(message.data);
          executeBlocks(message.data);
          break;
        case 'cleared':
          setCurrentBlocks([]);
          break;
        default:
          console.log('Unknown message type:', message.type);
      }
    } catch (error) {
      console.error('Error parsing WebView message:', error);
    }
  }, []);

  /**
   * Execute blocks on the connected board
   */
  const executeBlocks = async (blocks) => {
    if (blocks.length === 0) {
      Alert.alert('No Blocks', 'Add some blocks to the workspace before running.');
      return;
    }

    setIsExecuting(true);
    try {
      const result = await BoardAPI.executeBlocks(blocks);

      if (result.success) {
        Alert.alert('Success', 'Blocks executed successfully on the board!');
      } else {
        Alert.alert(
          'Execution Failed',
          result.error?.message || 'Failed to execute blocks on the board.'
        );
      }
    } catch (error) {
      console.error('Execution error:', error);
      Alert.alert('Error', 'An error occurred while executing blocks.');
    } finally {
      setIsExecuting(false);
    }
  };

  /**
   * Request blocks from WebView and execute
   */
  const handleRun = () => {
    if (webViewRef.current) {
      webViewRef.current.injectJavaScript('getBlocks(); true;');
    }
  };

  /**
   * Stop current execution on the board
   */
  const handleStop = async () => {
    try {
      const result = await BoardAPI.stop();
      if (result.success) {
        Alert.alert('Stopped', 'Execution stopped.');
      }
    } catch (error) {
      console.error('Stop error:', error);
    }
  };

  /**
   * Clear the Blockly workspace
   */
  const handleClear = () => {
    Alert.alert(
      'Clear Workspace',
      'Are you sure you want to clear all blocks?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            if (webViewRef.current) {
              webViewRef.current.injectJavaScript('clearWorkspace(); true;');
            }
          },
        },
      ]
    );
  };

  /**
   * Navigate to Serial Monitor
   */
  const handleOpenSerialMonitor = () => {
    navigation.navigate(SCREENS.SERIAL_MONITOR, { board });
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Toolbar */}
      <View style={styles.toolbar}>
        <TouchableOpacity
          style={[styles.toolButton, styles.runButton]}
          onPress={handleRun}
          disabled={isExecuting}
        >
          {isExecuting ? (
            <ActivityIndicator size="small" color={COLORS.WHITE} />
          ) : (
            <Icon name="play-arrow" size={24} color={COLORS.WHITE} />
          )}
          <Text style={styles.toolButtonText}>Run</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.toolButton, styles.stopButton]}
          onPress={handleStop}
        >
          <Icon name="stop" size={24} color={COLORS.WHITE} />
          <Text style={styles.toolButtonText}>Stop</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.toolButton, styles.clearButton]}
          onPress={handleClear}
        >
          <Icon name="delete" size={24} color={COLORS.WHITE} />
          <Text style={styles.toolButtonText}>Clear</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.toolButton, styles.monitorButton]}
          onPress={handleOpenSerialMonitor}
        >
          <Icon name="terminal" size={24} color={COLORS.WHITE} />
          <Text style={styles.toolButtonText}>Monitor</Text>
        </TouchableOpacity>
      </View>

      {/* Blockly WebView */}
      <View style={styles.webViewContainer}>
        {isLoading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={COLORS.PRIMARY} />
            <Text style={styles.loadingText}>Loading Blockly...</Text>
          </View>
        )}
        <WebView
          ref={webViewRef}
          source={{ html: BLOCKLY_HTML }}
          style={styles.webView}
          onMessage={handleWebViewMessage}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          startInLoadingState={false}
          scalesPageToFit={false}
          scrollEnabled={false}
          bounces={false}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.BACKGROUND,
  },
  toolbar: {
    flexDirection: 'row',
    backgroundColor: COLORS.WHITE,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.BORDER,
    justifyContent: 'space-around',
  },
  toolButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    minWidth: 70,
    justifyContent: 'center',
  },
  runButton: {
    backgroundColor: COLORS.SECONDARY,
  },
  stopButton: {
    backgroundColor: COLORS.ERROR,
  },
  clearButton: {
    backgroundColor: COLORS.WARNING,
  },
  monitorButton: {
    backgroundColor: COLORS.PRIMARY,
  },
  toolButtonText: {
    color: COLORS.WHITE,
    fontWeight: '600',
    fontSize: 12,
    marginLeft: 4,
  },
  webViewContainer: {
    flex: 1,
  },
  webView: {
    flex: 1,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.BACKGROUND,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: COLORS.TEXT_SECONDARY,
  },
});

export default BlocklyScreen;
