import { StatusBar } from 'expo-status-bar';
import React, { useState, useRef, useEffect } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, SafeAreaView, TextInput, Alert, Dimensions } from 'react-native';
import { CameraView } from 'expo-camera';
import { CameraModule } from './components/CameraModule';
import { FaceBoundingBoxes } from './components/FaceBoundingBoxes';
import { AppStateProvider } from './services/StateManager';
import { RegistrationService } from './services/RegistrationService';
import { RecognitionService, DetectedFace } from './services/RecognitionService';
import { UserManagementService } from './services/UserManagementService';
import { UserManagementScreen } from './screens/UserManagementScreen';
import type { CameraError } from './types/camera';

// Load config
import config from './config.json';

type Screen = 'home' | 'recognize' | 'register' | 'users';
type CameraFacing = 'front' | 'back';

const registrationService = new RegistrationService(
  config.apiEndpoint,
  config.authToken
);

const recognitionService = new RecognitionService(
  config.apiEndpoint,
  config.authToken
);

const userManagementService = new UserManagementService(
  config.apiEndpoint,
  config.authToken
);

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('home');
  const [cameraFacing, setCameraFacing] = useState<CameraFacing>('front');
  const [personName, setPersonName] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [detectedFaces, setDetectedFaces] = useState<DetectedFace[]>([]);
  const [recognitionActive, setRecognitionActive] = useState(false);
  const [lastSuccessfulFaces, setLastSuccessfulFaces] = useState<DetectedFace[]>([]);
  const cameraRef = useRef<CameraView>(null);
  const recognitionIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Start/stop recognition when entering/leaving recognition mode
  useEffect(() => {
    if (currentScreen === 'recognize') {
      startRecognition();
    } else {
      stopRecognition();
    }

    return () => {
      stopRecognition();
    };
  }, [currentScreen]);

  const startRecognition = () => {
    if (recognitionIntervalRef.current) return;

    setRecognitionActive(true);
    
    // Use real camera capture but with optimized settings to minimize flash
    recognitionIntervalRef.current = setInterval(async () => {
      if (cameraRef.current && !recognitionService.processing) {
        const result = await recognitionService.recognizeFrame(cameraRef);
        if (result && result.faces) {
          setDetectedFaces(result.faces);
          setLastSuccessfulFaces(result.faces);
        } else {
          // Keep last successful faces for continuity
          setDetectedFaces(lastSuccessfulFaces);
        }
      }
    }, 1500); // Faster updates for better tracking
  };

  const stopRecognition = () => {
    if (recognitionIntervalRef.current) {
      clearInterval(recognitionIntervalRef.current);
      recognitionIntervalRef.current = null;
    }
    setRecognitionActive(false);
    setDetectedFaces([]);
    setLastSuccessfulFaces([]);
  };
  const handlePermissionGranted = () => {
    console.log('Camera permission granted');
  };

  const handlePermissionDenied = () => {
    console.log('Camera permission denied');
  };

  const handleCameraReady = (ref: React.RefObject<CameraView>) => {
    console.log('Camera initialized and ready', ref);
    if (ref && ref.current) {
      cameraRef.current = ref.current;
      console.log('Camera ref stored successfully');
    } else {
      console.warn('Camera ref is null or undefined');
    }
  };

  const handleCameraError = (error: CameraError) => {
    console.error('Camera error:', error);
  };

  const toggleCamera = () => {
    setCameraFacing(prev => prev === 'front' ? 'back' : 'front');
  };

  const handleCapture = async () => {
    console.log('Capture button pressed');
    console.log('Camera ref status:', cameraRef.current ? 'available' : 'not available');
    
    if (!personName.trim()) {
      Alert.alert('Name Required', 'Please enter a name before capturing');
      return;
    }

    if (!cameraRef.current) {
      Alert.alert('Camera Not Ready', 'Please wait for the camera to initialize');
      return;
    }

    setIsRegistering(true);

    try {
      const result = await registrationService.registerFace(cameraRef, personName);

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
          <Text style={styles.title}>Facial Recognition</Text>
          <Text style={styles.subtitle}>School POC Demo</Text>

          <View style={styles.menuContainer}>
            <TouchableOpacity
              style={styles.menuButton}
              onPress={() => setCurrentScreen('recognize')}
            >
              <Text style={styles.menuButtonText}>🎥 Start Recognition</Text>
              <Text style={styles.menuButtonSubtext}>Detect and recognize faces</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuButton}
              onPress={() => setCurrentScreen('register')}
            >
              <Text style={styles.menuButtonText}>➕ Register Face</Text>
              <Text style={styles.menuButtonSubtext}>Add a new person</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuButton}
              onPress={() => setCurrentScreen('users')}
            >
              <Text style={styles.menuButtonText}>👥 Manage Users</Text>
              <Text style={styles.menuButtonSubtext}>View and delete registered users</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.footer}>Tap an option to begin</Text>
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

  // Recognition or Registration screen with camera
  return (
    <AppStateProvider>
      <View style={styles.container}>
        <CameraModule
          facing={cameraFacing}
          onPermissionGranted={handlePermissionGranted}
          onPermissionDenied={handlePermissionDenied}
          onCameraReady={handleCameraReady}
          onCameraError={handleCameraError}
        />

        {/* Face bounding boxes overlay (only in recognition mode) */}
        {currentScreen === 'recognize' && (
          <FaceBoundingBoxes
            faces={detectedFaces}
            cameraWidth={screenWidth}
            cameraHeight={screenHeight}
          />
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
                Camera: {cameraFacing === 'front' ? 'Front' : 'Back'}
              </Text>
              <Text style={styles.infoText}>
                Recognition: {recognitionActive ? 'Active' : 'Inactive'}
              </Text>
              <Text style={styles.infoText}>
                Faces detected: {detectedFaces.length}
              </Text>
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
    backgroundColor: '#000',
  },
  homeContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#1a1a1a',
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
  menuContainer: {
    width: '100%',
    maxWidth: 400,
    gap: 16,
  },
  menuButton: {
    backgroundColor: '#2a2a2a',
    padding: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3a3a3a',
  },
  menuButtonText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
  },
  menuButtonSubtext: {
    fontSize: 14,
    color: '#888',
  },
  footer: {
    marginTop: 48,
    fontSize: 14,
    color: '#666',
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
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    zIndex: 10,
  },
  backButton: {
    padding: 8,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  modeText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  flipButton: {
    padding: 8,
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
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    zIndex: 10,
  },
  registerControls: {
    alignItems: 'center',
  },
  nameInput: {
    width: '100%',
    backgroundColor: '#2a2a2a',
    color: '#fff',
    fontSize: 16,
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#3a3a3a',
  },
  instructionText: {
    color: '#fff',
    fontSize: 16,
    marginBottom: 16,
    textAlign: 'center',
  },
  captureButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 16,
    paddingHorizontal: 48,
    borderRadius: 8,
  },
  captureButtonDisabled: {
    backgroundColor: '#666',
  },
  captureButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  recognizeInfo: {
    alignItems: 'center',
  },
  infoText: {
    color: '#fff',
    fontSize: 14,
    marginBottom: 4,
  },
});
