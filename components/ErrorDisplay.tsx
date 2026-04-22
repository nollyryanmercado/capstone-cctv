import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

type ErrorType = 'camera-permission' | 'camera-init' | 'network' | 'storage' | null;

interface ErrorDisplayProps {
  errorType: ErrorType;
  onRetry?: () => void;
}

const ERROR_MESSAGES: Record<Exclude<ErrorType, null>, { title: string; message: string }> = {
  'camera-permission': {
    title: 'Camera Permission Required',
    message:
      'Camera access was denied. Please enable camera permissions in your device settings to use this app.',
  },
  'camera-init': {
    title: 'Camera Error',
    message:
      'Failed to initialize the camera. Ensure no other app is using the camera, then try again.',
  },
  network: {
    title: 'Network Unavailable',
    message:
      'Cannot reach the recognition service. Check your internet connection and try again.',
  },
  storage: {
    title: 'Low Storage Warning',
    message: 'Device storage is running low. Free up space to ensure the app works correctly.',
  },
};

export const ErrorDisplay: React.FC<ErrorDisplayProps> = ({ errorType, onRetry }) => {
  if (errorType === null) return null;

  const { title, message } = ERROR_MESSAGES[errorType];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {onRetry && (
        <TouchableOpacity style={styles.retryButton} onPress={onRetry}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#1a1a1a',
  },
  title: {
    color: '#ff6b6b',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  message: {
    color: '#fff',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 8,
  },
  retryText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
