/**
 * WebRTC Monitor View Component - Embedded
 * 
 * Simple embedded monitor using WebView.
 * Shows camera feed with detection overlays.
 */

import React, { useRef, useState, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator, Text } from 'react-native';
import { WebView } from 'react-native-webview';

// Import config
import config from '../config.json';

interface WebRTCMonitorViewProps {
  apiEndpoint: string;
  authToken: string;
  onStreamResult?: (result: any) => void;
  active: boolean;
}

export const WebRTCMonitorView: React.FC<WebRTCMonitorViewProps> = ({
  apiEndpoint,
  authToken,
  onStreamResult,
  active
}) => {
  const webViewRef = useRef<WebView>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Use monitor URL from config, fallback to localhost
  const monitorUrl = config.monitorUrl || 'http://localhost:8001/web/monitor.html';

  console.log('Loading monitor URL:', monitorUrl);

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        source={{ uri: monitorUrl }}
        style={styles.webview}
        onLoadStart={() => {
          console.log('WebView loading started');
          setLoading(true);
          setError(null);
        }}
        onLoadEnd={() => {
          console.log('WebView loading ended');
          setLoading(false);
        }}
        onError={(syntheticEvent) => {
          const { nativeEvent } = syntheticEvent;
          console.error('WebView error:', nativeEvent);
          setError(nativeEvent.description || 'Failed to load monitor');
          setLoading(false);
        }}
        onHttpError={(syntheticEvent) => {
          const { nativeEvent } = syntheticEvent;
          console.error('WebView HTTP error:', nativeEvent.statusCode);
          setError(`HTTP Error: ${nativeEvent.statusCode}`);
          setLoading(false);
        }}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        mediaPlaybackRequiresUserAction={false}
        allowsInlineMediaPlayback={true}
        scrollEnabled={true}
        bounces={false}
        allowsFullscreenVideo={true}
        mixedContentMode="always"
        originWhitelist={['*']}
        allowFileAccess={true}
        allowUniversalAccessFromFileURLs={true}
        onShouldStartLoadWithRequest={() => true}
      />
      
      {loading && !error && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#00d4ff" />
          <Text style={styles.loadingText}>Loading monitor...</Text>
          <Text style={styles.urlText}>{monitorUrl}</Text>
        </View>
      )}
      
      {error && (
        <View style={styles.errorOverlay}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.errorTitle}>Failed to Load</Text>
          <Text style={styles.errorText}>{error}</Text>
          <Text style={styles.errorUrl}>{monitorUrl}</Text>
          <Text style={styles.errorHint}>
            Make sure:
            {'\n'}• API server is running on port 8080
            {'\n'}• You're on the same network
            {'\n'}• Check config.json for correct URLs
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  webview: {
    flex: 1,
    backgroundColor: '#000',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    color: '#00d4ff',
    fontSize: 18,
    marginTop: 16,
    fontWeight: '600',
  },
  urlText: {
    color: '#666',
    fontSize: 12,
    marginTop: 8,
    fontFamily: 'monospace',
  },
  errorOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  errorTitle: {
    color: '#dc3545',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 12,
  },
  errorText: {
    color: '#dc3545',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 16,
  },
  errorUrl: {
    color: '#666',
    fontSize: 12,
    fontFamily: 'monospace',
    marginBottom: 16,
    textAlign: 'center',
  },
  errorHint: {
    color: '#888',
    fontSize: 12,
    textAlign: 'left',
    lineHeight: 20,
  },
});
