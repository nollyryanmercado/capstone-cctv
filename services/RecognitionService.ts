/**
 * RecognitionService - handles real-time face recognition
 */

import axios, { AxiosInstance } from 'axios';
import { CameraView } from 'expo-camera';

export interface FaceLocation {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface DetectedFace {
  location: FaceLocation;
  identity: string | null;
  confidence: number;
  recognized: boolean;
}

export interface RecognitionResult {
  faces: DetectedFace[];
  processing_time_ms: number;
  face_count: number;
}

export class RecognitionService {
  private readonly axiosInstance: AxiosInstance;
  private authToken: string;
  private isProcessing = false;

  constructor(apiEndpoint: string, authToken: string) {
    if (!apiEndpoint.startsWith('https://') && !apiEndpoint.startsWith('http://')) {
      throw new Error('Invalid API endpoint');
    }

    this.authToken = authToken;
    this.axiosInstance = axios.create({
      baseURL: apiEndpoint,
      timeout: 5000,
    });
  }

  public async recognizeFrame(
    cameraRef: React.RefObject<CameraView>
  ): Promise<RecognitionResult | null> {
    if (!cameraRef.current || this.isProcessing) {
      return null;
    }

    this.isProcessing = true;

    try {
      // Capture with minimal settings to reduce flash
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.3,
        base64: false,
        skipProcessing: true,
        mute: true,
        exif: false,
        additionalExif: {},
        imageType: 'jpg',
      });

      if (!photo) {
        return null;
      }

      const formData = new FormData();
      const fileEntry = {
        uri: photo.uri,
        type: 'image/jpeg',
        name: 'frame.jpg',
      } as unknown as Blob;

      formData.append('image', fileEntry);

      const response = await this.axiosInstance.post<RecognitionResult>(
        '/api/v1/recognize',
        formData,
        {
          headers: {
            Authorization: `Bearer ${this.authToken}`,
            'Content-Type': 'multipart/form-data',
          },
        }
      );

      return response.data;

    } catch (error) {
      return null;
    } finally {
      this.isProcessing = false;
    }
  }

  public setAuthToken(token: string): void {
    this.authToken = token;
  }

  public get processing(): boolean {
    return this.isProcessing;
  }
}