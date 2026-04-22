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
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        base64: false,
        skipProcessing: false,
        mute: config.muteCameraSound,
      });

      if (!photo) {
        console.error('[RegistrationService] Failed to capture photo');
        return null;
      }

      const formData = new FormData();
      formData.append('name', name.trim());

      const fileEntry = {
        uri: photo.uri,
        type: 'image/jpeg',
        name: 'face.jpg',
      } as unknown as Blob;

      formData.append('image', fileEntry);

      const response = await this.axiosInstance.post<RegistrationResult>(
        '/api/v1/register',
        formData,
        {
          headers: {
            Authorization: `Bearer ${this.authToken}`,
            'Content-Type': 'multipart/form-data',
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
}
