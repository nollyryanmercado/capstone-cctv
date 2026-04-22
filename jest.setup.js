// Jest setup file for configuring test environment

// Mock Expo's winter runtime
global.__ExpoImportMetaRegistry = {
  register: jest.fn(),
  get: jest.fn(),
};

// Mock structuredClone if not available
if (typeof global.structuredClone === 'undefined') {
  global.structuredClone = (obj) => JSON.parse(JSON.stringify(obj));
}

// Mock expo-camera
jest.mock('expo-camera', () => ({
  CameraView: 'CameraView',
  useCameraPermissions: jest.fn(),
}));

// Set up AppState.currentState as a string
// This needs to be done before any tests run
if (typeof jest !== 'undefined') {
  const { AppState } = require('react-native');
  if (AppState && !AppState.currentState) {
    AppState.currentState = 'active';
  }
}
