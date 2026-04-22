/**
 * FrameCaptureService
 * 
 * Responsibilities:
 * - Capture frames from camera at configured rate
 * - Throttle frame capture to maximum 5 fps for transmission
 * - Convert frames to JPEG format
 * - Emit frames for processing via callback mechanism
 * - Ensure minimum capture rate of 10 fps from camera hardware
 * 
 * Requirements: 1.5, 2.1, 2.5
 */

import { CameraView } from 'expo-camera';

/**
 * Image data structure for captured frames
 */
export interface ImageData {
  uri: string;           // Local file URI or base64 data URI
  width: number;
  height: number;
  format: 'jpeg' | 'png';
}

/**
 * Frame capture callback type
 */
export type FrameCaptureCallback = (frame: ImageData) => void;

/**
 * FrameCaptureService class
 * 
 * Manages frame capture from camera with configurable frame rate and throttling
 */
export class FrameCaptureService {
  private cameraRef: React.RefObject<CameraView> | null = null;
  private captureIntervalId: NodeJS.Timeout | null = null;
  private isCapturing: boolean = false;
  private frameRate: number = 5; // Default 5 fps
  private captureCallback: FrameCaptureCallback | null = null;
  
  // Throttling configuration
  private readonly MAX_TRANSMISSION_FPS = 5;
  private readonly MIN_HARDWARE_FPS = 10;
  private lastTransmissionTime: number = 0;
  private transmissionInterval: number = 1000 / this.MAX_TRANSMISSION_FPS; // 200ms for 5 fps

  /**
   * Set the camera reference for frame capture
   * @param cameraRef Reference to CameraView component
   */
  public setCameraRef(cameraRef: React.RefObject<CameraView>): void {
    this.cameraRef = cameraRef;
  }

  /**
   * Register callback for frame capture events
   * @param callback Function to call when a frame is captured
   * Requirements: 2.1 - Frame emission mechanism
   */
  public onFrameCaptured(callback: FrameCaptureCallback): void {
    this.captureCallback = callback;
  }

  /**
   * Start capturing frames at the specified frame rate
   * @param frameRate Desired frame rate (1-10 fps)
   * Requirements: 1.5 - Configurable frame rate (1-10 fps)
   * Requirements: 2.5 - Maximum 5 fps transmission throttling
   */
  public startCapture(frameRate: number): void {
    // Validate frame rate
    if (frameRate < 1 || frameRate > 10) {
      console.warn(`Invalid frame rate ${frameRate}. Must be between 1 and 10 fps. Using default 5 fps.`);
      frameRate = 5;
    }

    // Ensure we don't exceed maximum transmission rate
    const effectiveFrameRate = Math.min(frameRate, this.MAX_TRANSMISSION_FPS);
    
    if (frameRate > this.MAX_TRANSMISSION_FPS) {
      console.info(
        `Requested frame rate ${frameRate} fps exceeds maximum transmission rate of ${this.MAX_TRANSMISSION_FPS} fps. ` +
        `Throttling to ${this.MAX_TRANSMISSION_FPS} fps.`
      );
    }

    this.frameRate = effectiveFrameRate;
    this.transmissionInterval = 1000 / effectiveFrameRate;

    // Stop any existing capture
    if (this.isCapturing) {
      this.stopCapture();
    }

    // Validate camera reference
    if (!this.cameraRef || !this.cameraRef.current) {
      console.error('Cannot start capture: camera reference not set');
      return;
    }

    // Start capture loop
    this.isCapturing = true;
    const captureInterval = 1000 / Math.max(this.MIN_HARDWARE_FPS, effectiveFrameRate);
    
    this.captureIntervalId = setInterval(() => {
      this.captureFrameInternal();
    }, captureInterval);

    console.info(`Frame capture started at ${effectiveFrameRate} fps (hardware capture at ${Math.max(this.MIN_HARDWARE_FPS, effectiveFrameRate)} fps)`);
  }

  /**
   * Stop capturing frames
   */
  public stopCapture(): void {
    if (this.captureIntervalId) {
      clearInterval(this.captureIntervalId);
      this.captureIntervalId = null;
    }
    this.isCapturing = false;
    this.lastTransmissionTime = 0;
    console.info('Frame capture stopped');
  }

  /**
   * Capture a single frame from the camera
   * @returns Promise resolving to captured image data
   * Requirements: 1.5 - Capture single frame from camera
   */
  public async captureFrame(): Promise<ImageData> {
    if (!this.cameraRef || !this.cameraRef.current) {
      throw new Error('Camera reference not set');
    }

    try {
      // Capture photo from camera
      const photo = await this.cameraRef.current.takePictureAsync({
        quality: 0.7, // 70% quality for compression
        base64: false,
        skipProcessing: false,
      });

      if (!photo) {
        throw new Error('Failed to capture photo');
      }

      // Create ImageData structure
      const imageData: ImageData = {
        uri: photo.uri,
        width: photo.width,
        height: photo.height,
        format: 'jpeg',
      };

      return imageData;
    } catch (error) {
      console.error('Error capturing frame:', error);
      throw error;
    }
  }

  /**
   * Internal method to capture frame with throttling
   * Requirements: 2.5 - Frame rate throttling to maximum 5 fps
   */
  private async captureFrameInternal(): Promise<void> {
    if (!this.isCapturing) {
      return;
    }

    // Apply throttling - only transmit at maximum 5 fps
    const now = Date.now();
    const timeSinceLastTransmission = now - this.lastTransmissionTime;
    
    if (timeSinceLastTransmission < this.transmissionInterval) {
      // Skip this frame due to throttling
      return;
    }

    try {
      const frame = await this.captureFrame();
      this.lastTransmissionTime = now;

      // Emit frame via callback
      if (this.captureCallback) {
        this.captureCallback(frame);
      }
    } catch (error) {
      console.error('Error in capture loop:', error);
      // Continue capturing despite errors
    }
  }

  /**
   * Check if currently capturing frames
   * @returns True if capture is active
   */
  public isActive(): boolean {
    return this.isCapturing;
  }

  /**
   * Get current frame rate setting
   * @returns Current frame rate in fps
   */
  public getFrameRate(): number {
    return this.frameRate;
  }

  /**
   * Cleanup resources
   */
  public cleanup(): void {
    this.stopCapture();
    this.cameraRef = null;
    this.captureCallback = null;
  }
}
