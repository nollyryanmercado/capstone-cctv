/**
 * Camera Module Type Definitions
 * 
 * Defines interfaces and types for camera-related components
 */

/**
 * Permission status returned by camera permission requests
 */
export type PermissionStatus = 'granted' | 'denied' | 'restricted' | 'undetermined';

/**
 * Camera module interface defining core camera management methods
 * Requirements: 1.1, 1.2, 1.3
 */
export interface ICameraModule {
  /**
   * Request camera permissions from the device
   * @returns Promise resolving to permission status
   */
  requestPermissions(): Promise<PermissionStatus>;
  
  /**
   * Initialize the device camera
   * @returns Promise that resolves when camera is initialized
   */
  initializeCamera(): Promise<void>;
  
  /**
   * Start displaying the camera preview
   */
  startPreview(): void;
  
  /**
   * Stop displaying the camera preview
   */
  stopPreview(): void;
  
  /**
   * Release camera resources
   */
  releaseCamera(): void;
}

/**
 * Camera state for tracking camera status
 */
export type CameraStatus = 'initializing' | 'active' | 'stopped' | 'error';

/**
 * Camera error types
 */
export interface CameraError {
  type: 'permission_denied' | 'initialization_failed' | 'camera_unavailable';
  message: string;
  details?: string;
}
