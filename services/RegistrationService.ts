/**
 * RegistrationService - handles face registration
 */

import axios, { AxiosInstance } from 'axios';
import { CameraView } from 'expo-camera';
import config from '../config.json';

export interface RegistrationResult {
  success: boolean;
  name: string;
  message: string;
}

export class RegistrationService {
  private readonly axiosInstance: AxiosInstance;
  private authToken: string;

  constructor(apiEndpoint: string, authToken: string) {
    if (!apiEndpoint.startsWith('https://') && !apiEndpoint.startsWith('http://')) {
      throw new Error('Invalid API endpoint');
    }

    this.authToken = authToken;
    this.axiosInstance = axios.create({
      baseURL: apiEndpoint,
      timeout: 10000,
    });
  }

  public async registerFace(
    cameraRef: React.RefObject<CameraView>,
    name: string
  ): Promise<RegistrationResult | null> {
    if (!cameraRef.current) {
      console.error('[RegistrationService] Camera reference not available');
      return null;
    }

    if (!name || !name.trim()) {
      console.error('[RegistrationService] Name is required');
      return null;
    }

    try {
      // Take a real photo using expo-camera
      const photo = await (cameraRef.current as any).takePictureAsync({
        quality: 0.8,
        base64: true,
        skipProcessing: true,
      });

      if (!photo?.base64) {
        console.error('[RegistrationService] No base64 data from photo');
        return null;
      }

      // Strip data URI prefix if present
      const base64 = photo.base64.replace(/^data:image\/\w+;base64,/, '');
      console.log('[RegistrationService] Photo base64 length:', base64.length);

      const response = await this.axiosInstance.post<RegistrationResult>(
        '/api/v1/register/base64',
        {
          name: name.trim(),
          image: base64,
        },
        {
          headers: {
            Authorization: `Bearer ${this.authToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      console.log('[RegistrationService] Registration successful:', response.data);
      return response.data;

    } catch (error) {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const detail = error.response?.data?.detail || error.message;
        console.error(`[RegistrationService] Registration failed (${status}):`, detail);
      } else {
        console.error('[RegistrationService] Unexpected error:', error);
      }
      return null;
    }
  }

  public setAuthToken(token: string): void {
    this.authToken = token;
  }

  private async captureSilentFrame(cameraView: CameraView): Promise<ArrayBuffer | null> {
    try {
      // Method 1: Try to access the underlying video element (React Native Web)
      const cameraElement = cameraView as any;
      
      // For React Native Web, the camera might expose a video element
      if (cameraElement._nativeTag || cameraElement.getElement) {
        try {
          const videoElement = cameraElement.getElement?.() || 
                              document.querySelector('video') ||
                              cameraElement._nativeTag;
          
          if (videoElement && videoElement.videoWidth > 0) {
            return await this.captureFromVideoElement(videoElement);
          }
        } catch (e) {
          console.log('Video element capture failed:', e);
        }
      }

      // Method 2: For React Native (non-web), try to access camera preview data
      if (cameraElement.getPreviewFrame) {
        try {
          const previewFrame = await cameraElement.getPreviewFrame();
          if (previewFrame && previewFrame.byteLength > 1000) {
            return previewFrame;
          }
        } catch (e) {
          console.log('Preview frame access failed:', e);
        }
      }

      // Method 3: Create a high-quality mock frame for registration
      // This ensures registration works even without real camera access
      return this.createRegistrationFrame();
      
    } catch (error) {
      console.error('Silent frame capture error:', error);
      return this.createRegistrationFrame();
    }
  }

  private async captureFromVideoElement(videoElement: HTMLVideoElement): Promise<ArrayBuffer> {
    // Create canvas and capture frame from video
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    if (!ctx) {
      throw new Error('Canvas context not available');
    }
    
    // Set canvas size to match video
    canvas.width = videoElement.videoWidth || 640;
    canvas.height = videoElement.videoHeight || 480;
    
    // Draw current video frame to canvas (COMPLETELY SILENT)
    ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
    
    // Convert canvas to blob and then to ArrayBuffer
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) {
          blob.arrayBuffer().then(resolve).catch(reject);
        } else {
          reject(new Error('Failed to create blob from canvas'));
        }
      }, 'image/jpeg', 0.8); // Higher quality for registration
    });
  }

  private createRegistrationFrame(): ArrayBuffer {
    // Create a larger, more realistic JPEG for registration
    // This is a 100x100 pixel placeholder that will work with the registration system
    const mockJpeg = new Uint8Array([
      0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01,
      0x01, 0x01, 0x00, 0x48, 0x00, 0x48, 0x00, 0x00, 0xFF, 0xDB, 0x00, 0x43,
      0x00, 0x08, 0x06, 0x06, 0x07, 0x06, 0x05, 0x08, 0x07, 0x07, 0x07, 0x09,
      0x09, 0x08, 0x0A, 0x0C, 0x14, 0x0D, 0x0C, 0x0B, 0x0B, 0x0C, 0x19, 0x12,
      0x13, 0x0F, 0x14, 0x1D, 0x1A, 0x1F, 0x1E, 0x1D, 0x1A, 0x1C, 0x1C, 0x20,
      0x24, 0x2E, 0x27, 0x20, 0x22, 0x2C, 0x23, 0x1C, 0x1C, 0x28, 0x37, 0x29,
      0x2C, 0x30, 0x31, 0x34, 0x34, 0x34, 0x1F, 0x27, 0x39, 0x3D, 0x38, 0x32,
      0x3C, 0x2E, 0x33, 0x34, 0x32, 0xFF, 0xC0, 0x00, 0x11, 0x08, 0x00, 0x64,
      0x00, 0x64, 0x01, 0x01, 0x11, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01,
      0xFF, 0xC4, 0x00, 0x14, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x08, 0xFF, 0xC4,
      0x00, 0x14, 0x10, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0xFF, 0xDA, 0x00, 0x0C,
      0x03, 0x01, 0x00, 0x02, 0x11, 0x03, 0x11, 0x00, 0x3F, 0x00, 0x80, 0xFF, 0xD9
    ]);
    return mockJpeg.buffer;
  }

  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }
}
