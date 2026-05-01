import { StatusBar } from 'expo-status-bar';
import React, { useState, useRef, useEffect } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, SafeAreaView, TextInput, Alert, Dimensions, Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { CameraView } from 'expo-camera';
import { CameraModule } from './components/CameraModule';
import { RealTimeCameraView } from './components/RealTimeCameraView';
import { FaceBoundingBoxes } from './components/FaceBoundingBoxes';
import { PoseStickman } from './components/PoseStickman';
import { AppStateProvider } from './services/StateManager';
import { RegistrationService } from './services/RegistrationService';
import { WebSocketStreamResult, StreamFace, StreamPose, StreamTrackedObject } from './services/WebSocketStreamService';
import { UserManagementService } from './services/UserManagementService';
import { UserManagementScreen } from './screens/UserManagementScreen';
import { WebRTCMonitorView } from './components/WebRTCMonitorView';
import { notificationService } from './services/NotificationService';
import { EventListenerService } from './services/EventListenerService';

// Load config
import config from './config.json';

type Screen = 'home' | 'recognize' | 'register' | 'users' | 'monitor' | 'recordings';
type CameraFacing = 'front' | 'back';
type CameraSource = 'phone' | 'laptop';

const registrationService = new RegistrationService(
  config.apiEndpoint,
  config.authToken
);

const userManagementService = new UserManagementService(
  config.apiEndpoint,
  config.authToken
);

// Initialize event listener for notifications
const eventListener = new EventListenerService(
  config.apiEndpoint,
  config.authToken
);

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('home');
  const [cameraFacing, setCameraFacing] = useState<CameraFacing>('front');
  const [personName, setPersonName] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [streamFaces, setStreamFaces] = useState<StreamFace[]>([]);
  const [streamTrackedObjects, setStreamTrackedObjects] = useState<StreamTrackedObject[]>([]);
  const [streamPose, setStreamPose] = useState<StreamPose | null>(null);
  const [recognitionActive, setRecognitionActive] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const cameraRef = useRef<CameraView>(null);

  // Get device name for display in monitor
  const deviceName = Device.modelName || Device.deviceName || `${Platform.OS} Device`;

  // Initialize notifications and event listener on app start
  useEffect(() => {
    initializeNotifications();
    
    // Cleanup on unmount
    return () => {
      eventListener.stop();
    };
  }, []);

  // Initialize notification system
  const initializeNotifications = async () => {
    try {
      // Initialize notification service
      const success = await notificationService.initialize();
      setNotificationsEnabled(success);
      
      if (success) {
        console.log('Notifications initialized successfully');
        
        // Start event listener
        await eventListener.start();
        
        // Show welcome notification
        await notificationService.notifySystem(
          'GuardianEye Active',
          'Monitoring system connected - you\'ll receive alerts for detections and recordings'
        );
      } else {
        console.warn('Notifications not available');
      }
    } catch (error) {
      console.error('Failed to initialize notifications:', error);
    }
  };

  // Handle notification when app is in foreground
  useEffect(() => {
    const subscription = Notifications.addNotificationReceivedListener(notification => {
      console.log('Notification received:', notification);
      
      // You could show an in-app alert or update UI here
      const { title, body } = notification.request.content;
      
      // Show alert for important notifications when app is active
      if (notification.request.content.data?.type === 'detection') {
        Alert.alert(title, body);
      }
    });

    return () => subscription.remove();
  }, []);

  // Handle notification tap when app is in background
  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('Notification tapped:', response);
      
      const data = response.notification.request.content.data;
      
      // Navigate based on notification type
      if (data?.type === 'recording') {
        setCurrentScreen('recordings');
      } else if (data?.type === 'detection') {
        setCurrentScreen('monitor');
      }
    });

    return () => subscription.remove();
  }, []);

  // Start/stop recognition when entering/leaving recognition mode
  useEffect(() => {
    if (currentScreen === 'recognize') {
      setRecognitionActive(true);
    } else {
      setRecognitionActive(false);
    }
  }, [currentScreen]);

  const handleStreamResult = (result: WebSocketStreamResult) => {
    // Debug logging to see what data we're receiving
    console.log('WebSocket result received:', {
      facesCount: result.faces.length,
      poseAction: result.pose?.action,
      message: result.message,
      fps: result.fps
    });
    
    // Update faces and pose from WebSocket stream
    setStreamFaces(result.faces);
    setStreamTrackedObjects(result.tracked_objects || []);
    setStreamPose(result.pose);
  };
  const handlePermissionGranted = () => {
    console.log('Camera permission granted');
  };

  const handlePermissionDenied = () => {
    console.log('Camera permission denied');
  };

  const handleCameraReady = (ref: React.RefObject<CameraView>) => {
    console.log('Camera initialized and ready', ref);
    try {
      if (ref && ref.current) {
        cameraRef.current = ref.current;
        setCameraReady(true);
        console.log('Camera ref stored successfully');
      } else {
        console.warn('Camera ref is null or undefined');
        setCameraReady(false);
      }
    } catch (error) {
      console.error('Error handling camera ready:', error);
      setCameraReady(false);
    }
  };

  const handleCameraError = (error: CameraError) => {
    console.error('Camera error:', error);
    setCameraReady(false);
    // Stop recognition if camera has error
    setRecognitionActive(false);
  };

  const toggleCamera = () => {
    // Clear current data when switching cameras
    setStreamFaces([]);
    setStreamTrackedObjects([]);
    setStreamPose(null);
    setCameraReady(false);
    setCameraFacing(prev => prev === 'front' ? 'back' : 'front');
  };

  const handleCapture = async () => {
    console.log('Capture button pressed');
    console.log('Camera ref status:', cameraRef.current ? 'available' : 'not available');
    
    if (!personName.trim()) {
      Alert.alert('Name Required', 'Please enter a name before capturing');
      return;
    }

    if (!cameraRef.current || !cameraReady) {
      Alert.alert('Camera Not Ready', 'Please wait for the camera to initialize');
      return;
    }

    setIsRegistering(true);

    try {
      // Create a non-null ref for the registration service
      const nonNullCameraRef = { current: cameraRef.current };
      const result = await registrationService.registerFace(nonNullCameraRef, personName);

      if (result && result.success) {
        Alert.alert(
          'Success',
          `${result.name} has been registered successfully!`,
          [
            {
              text: 'Register Another',
              onPress: () => setPersonName(''),
            },
            {
              text: 'Done',
              onPress: () => {
                setPersonName('');
                setCurrentScreen('home');
              },
            },
          ]
        );
      } else {
        Alert.alert(
          'Registration Failed',
          'Could not register face. Make sure your face is clearly visible and try again.'
        );
      }
    } catch (error) {
      console.error('Registration error:', error);
      Alert.alert('Error', 'An unexpected error occurred');
    } finally {
      setIsRegistering(false);
    }
  };

  // Home screen with menu options
  if (currentScreen === 'home') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.homeContainer}>
          {/* Brand Header */}
          <View style={styles.brandHeader}>
            <Text style={styles.brandIcon}>👁️</Text>
            <Text style={styles.brandName}>GuardianEye</Text>
            <Text style={styles.brandTagline}>Smart Surveillance System</Text>
            
            {/* Notification Status */}
            <View style={styles.notificationStatus}>
              <Text style={[styles.notificationIndicator, { color: notificationsEnabled ? '#28a745' : '#dc3545' }]}>
                {notificationsEnabled ? '🔔' : '🔕'}
              </Text>
              <Text style={styles.notificationText}>
                {notificationsEnabled ? 'Notifications Active' : 'Notifications Disabled'}
              </Text>
            </View>
          </View>

          <View style={styles.menuContainer}>
            <TouchableOpacity
              style={[styles.menuButton, styles.menuButtonPrimary]}
              onPress={() => setCurrentScreen('monitor')}
            >
              <View style={styles.menuButtonIcon}>
                <Text style={styles.menuButtonIconText}>📺</Text>
              </View>
              <View style={styles.menuButtonContent}>
                <Text style={styles.menuButtonText}>Monitor Feed</Text>
                <Text style={styles.menuButtonSubtext}>View camera streams remotely</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuButton}
              onPress={() => setCurrentScreen('recognize')}
            >
              <View style={styles.menuButtonIcon}>
                <Text style={styles.menuButtonIconText}>📹</Text>
              </View>
              <View style={styles.menuButtonContent}>
                <Text style={styles.menuButtonText}>Phone Camera</Text>
                <Text style={styles.menuButtonSubtext}>Use this device as camera</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuButton}
              onPress={() => setCurrentScreen('register')}
            >
              <View style={styles.menuButtonIcon}>
                <Text style={styles.menuButtonIconText}>➕</Text>
              </View>
              <View style={styles.menuButtonContent}>
                <Text style={styles.menuButtonText}>Register Face</Text>
                <Text style={styles.menuButtonSubtext}>Add authorized person</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuButton}
              onPress={() => setCurrentScreen('users')}
            >
              <View style={styles.menuButtonIcon}>
                <Text style={styles.menuButtonIconText}>👥</Text>
              </View>
              <View style={styles.menuButtonContent}>
                <Text style={styles.menuButtonText}>Manage Users</Text>
                <Text style={styles.menuButtonSubtext}>View & remove authorized users</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuButton}
              onPress={() => {
                // Open recordings manager in WebView
                setCurrentScreen('recordings');
              }}
            >
              <View style={styles.menuButtonIcon}>
                <Text style={styles.menuButtonIconText}>📁</Text>
              </View>
              <View style={styles.menuButtonContent}>
                <Text style={styles.menuButtonText}>View Recordings</Text>
                <Text style={styles.menuButtonSubtext}>Browse saved recordings</Text>
              </View>
            </TouchableOpacity>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Powered by AI • Real-time Detection</Text>
          </View>
        </View>
        <StatusBar style="light" />
      </SafeAreaView>
    );
  }

  // User management screen
  if (currentScreen === 'users') {
    return (
      <UserManagementScreen
        userService={userManagementService}
        onBack={() => setCurrentScreen('home')}
      />
    );
  }

  // Recordings screen - view recordings manager
  if (currentScreen === 'recordings') {
    const recordingsUrl = config.recordingsUrl || 'http://localhost:8001/web/recordings-manager.html';
    
    return (
      <View style={styles.container}>
        <WebView
          source={{ uri: recordingsUrl }}
          style={styles.webview}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          mixedContentMode="always"
          originWhitelist={['*']}
        />
        
        {/* Top bar */}
        <SafeAreaView style={styles.topBar}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => setCurrentScreen('home')}
          >
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>
          
          <Text style={styles.modeText}>Recordings</Text>
          
          <View style={styles.flipButton} />
        </SafeAreaView>
        
        <StatusBar style="light" />
      </View>
    );
  }

  // Monitor screen - receive WebRTC streams
  if (currentScreen === 'monitor') {
    return (
      <View style={styles.container}>
        <WebRTCMonitorView
          apiEndpoint={config.apiEndpoint}
          authToken={config.authToken}
          onStreamResult={handleStreamResult}
          active={true}
        />
        
        {/* Overlay with detection info */}
        <View style={styles.monitorOverlay}>
          <FaceBoundingBoxes
            faces={streamFaces}
            pose={streamPose || undefined}
            cameraWidth={screenWidth}
            cameraHeight={screenHeight}
            isEnhanced={true}
            trackedObjects={streamTrackedObjects}
          />
          <PoseStickman
            pose={streamPose || undefined}
            cameraWidth={screenWidth}
            cameraHeight={screenHeight}
          />
        </View>
        
        {/* Top bar */}
        <SafeAreaView style={styles.topBar}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => setCurrentScreen('home')}
          >
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>
          
          <Text style={styles.modeText}>Monitor Mode</Text>
          
          <View style={styles.flipButton} />
        </SafeAreaView>
        
        {/* Bottom info */}
        <View style={styles.bottomBar}>
          <View style={styles.recognizeInfo}>
            <Text style={styles.infoText}>
              📡 Receiving Remote Stream
            </Text>
            <Text style={styles.infoText}>
              Faces: {streamFaces.length} detected
            </Text>
            {streamPose && streamPose.action && streamPose.action !== 'No person detected' && (
              <Text style={styles.infoText}>
                🎯 {streamPose.action}
              </Text>
            )}
          </View>
        </View>
        
        <StatusBar style="light" />
      </View>
    );
  }

  // Recognition or Registration screen with camera
  return (
    <AppStateProvider>
      <View style={styles.container}>
        {currentScreen === 'recognize' ? (
          // Real-time video processing mode
          <RealTimeCameraView
            facing={cameraFacing}
            onStreamResult={handleStreamResult}
            onCameraReady={handleCameraReady}
            apiEndpoint={config.apiEndpoint}
            authToken={config.authToken}
            active={recognitionActive}
            usePhoneCamera={true}
            deviceName={deviceName}
          />
        ) : (
          // Traditional camera module for registration
          <CameraModule
            facing={cameraFacing}
            onPermissionGranted={handlePermissionGranted}
            onPermissionDenied={handlePermissionDenied}
            onCameraReady={handleCameraReady}
            onCameraError={handleCameraError}
          />
        )}

        {/* Real-time face bounding boxes overlay */}
        {currentScreen === 'recognize' && (
          <>
            <FaceBoundingBoxes
              faces={streamFaces}
              pose={streamPose || undefined}
              cameraWidth={screenWidth}
              cameraHeight={screenHeight}
              isEnhanced={true}
              trackedObjects={streamTrackedObjects}
            />
            <PoseStickman
              pose={streamPose || undefined}
              cameraWidth={screenWidth}
              cameraHeight={screenHeight}
            />
          </>
        )}

        {/* Top bar with controls */}
        <SafeAreaView style={styles.topBar}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => setCurrentScreen('home')}
          >
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>

          <Text style={styles.modeText}>
            {currentScreen === 'recognize' ? 'Recognition Mode' : 'Registration Mode'}
          </Text>

          <TouchableOpacity
            style={styles.flipButton}
            onPress={toggleCamera}
          >
            <Text style={styles.flipButtonText}>🔄</Text>
          </TouchableOpacity>
        </SafeAreaView>

        {/* Bottom controls */}
        <View style={styles.bottomBar}>
          {currentScreen === 'register' && (
            <View style={styles.registerControls}>
              <TextInput
                style={styles.nameInput}
                placeholder="Enter person's name"
                placeholderTextColor="#888"
                value={personName}
                onChangeText={setPersonName}
                editable={!isRegistering}
              />
              <Text style={styles.instructionText}>
                Position your face in the frame
              </Text>
              <TouchableOpacity
                style={[styles.captureButton, isRegistering && styles.captureButtonDisabled]}
                onPress={handleCapture}
                disabled={isRegistering}
              >
                <Text style={styles.captureButtonText}>
                  {isRegistering ? 'Registering...' : 'Capture & Register'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {currentScreen === 'recognize' && (
            <View style={styles.recognizeInfo}>
              <Text style={styles.infoText}>
                📡 Receiving Laptop Stream
              </Text>
              <Text style={styles.infoText}>
                Camera: {cameraFacing === 'front' ? 'Front' : 'Back'}
              </Text>
              <Text style={styles.infoText}>
                Mode: {recognitionActive ? 'Laptop Camera Stream' : 'Inactive'}
              </Text>
              <Text style={styles.infoText}>
                Faces: {streamFaces.length} detected
              </Text>
              {streamPose && streamPose.action && streamPose.action !== 'No person detected' && (
                <Text style={styles.infoText}>
                  🎯 {streamPose.action}
                </Text>
              )}
            </View>
          )}
        </View>

        <StatusBar style="light" />
      </View>
    </AppStateProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0e27',
  },
  homeContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#0a0e27',
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: 48,
  },
  brandIcon: {
    fontSize: 64,
    marginBottom: 12,
  },
  brandName: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#00d4ff',
    marginBottom: 8,
    letterSpacing: 1,
  },
  brandTagline: {
    fontSize: 14,
    color: '#7a8ba0',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  notificationStatus: {
    alignItems: 'center',
    marginTop: 16,
    padding: 12,
    backgroundColor: 'rgba(26, 31, 58, 0.6)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 212, 255, 0.2)',
  },
  notificationIndicator: {
    fontSize: 24,
    marginBottom: 4,
  },
  notificationText: {
    fontSize: 12,
    color: '#7a8ba0',
    fontWeight: '600',
  },
  menuContainer: {
    width: '100%',
    maxWidth: 400,
    gap: 16,
  },
  menuButton: {
    backgroundColor: '#1a1f3a',
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2a3150',
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  menuButtonPrimary: {
    backgroundColor: '#1a2f4a',
    borderColor: '#00d4ff',
    borderWidth: 2,
  },
  menuButtonIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#2a3150',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  menuButtonIconText: {
    fontSize: 28,
  },
  menuButtonContent: {
    flex: 1,
  },
  menuButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  menuButtonSubtext: {
    fontSize: 13,
    color: '#7a8ba0',
  },
  footer: {
    marginTop: 48,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#4a5568',
    letterSpacing: 1,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#888',
    marginBottom: 48,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(10, 14, 39, 0.95)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 212, 255, 0.3)',
    zIndex: 10,
  },
  backButton: {
    padding: 8,
    backgroundColor: 'rgba(0, 212, 255, 0.1)',
    borderRadius: 8,
  },
  backButtonText: {
    color: '#00d4ff',
    fontSize: 16,
    fontWeight: '600',
  },
  modeText: {
    color: '#00d4ff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  flipButton: {
    padding: 8,
    backgroundColor: 'rgba(0, 212, 255, 0.1)',
    borderRadius: 8,
  },
  flipButtonText: {
    fontSize: 24,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 24,
    backgroundColor: 'rgba(10, 14, 39, 0.95)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 212, 255, 0.3)',
    zIndex: 10,
  },
  registerControls: {
    alignItems: 'center',
  },
  nameInput: {
    width: '100%',
    backgroundColor: '#1a1f3a',
    color: '#fff',
    fontSize: 16,
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#00d4ff',
  },
  instructionText: {
    color: '#00d4ff',
    fontSize: 16,
    marginBottom: 16,
    textAlign: 'center',
    fontWeight: '500',
  },
  captureButton: {
    backgroundColor: '#00d4ff',
    paddingVertical: 16,
    paddingHorizontal: 48,
    borderRadius: 12,
    shadowColor: '#00d4ff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 5,
  },
  captureButtonDisabled: {
    backgroundColor: '#4a5568',
    shadowOpacity: 0,
  },
  captureButtonText: {
    color: '#0a0e27',
    fontSize: 18,
    fontWeight: '700',
  },
  recognizeInfo: {
    alignItems: 'center',
    backgroundColor: 'rgba(0, 212, 255, 0.1)',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 212, 255, 0.3)',
  },
  infoText: {
    color: '#00d4ff',
    fontSize: 14,
    marginBottom: 4,
    fontWeight: '500',
  },
  monitorOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: 'none',
  },
  webview: {
    flex: 1,
    backgroundColor: '#000',
  },
});
