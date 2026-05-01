/**
 * VideoStreamProcessor - Real-time video stream processing
 * Processes live camera feed without photo capture
 */

import axios, { AxiosInstance } from 'axios';

export interface StreamFace {
  name: string;
  confidence: number;
  bounding_box: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface StreamPose {
  pose: Array<{
    x: number;
    y: number;
    z: number;
    visibility: number;
  }> | null;
  action: string;
  confidence: number;
}

export interface StreamResult {
  faces: StreamFace[];
  pose: StreamPose;
  message: string;
  processing_time_ms: number;
}

export class VideoStreamProcessor {
  private readonly axiosInstance: AxiosInstance;
  private authToken: string;
  private isProcessing = false;
  private processingQueue: string[] = [];
  private maxQueueSize = 3;

  constructor(apiEndpoint: string, authToken: string) {
    this.authToken = authToken;
    this.axiosInstance = axios.create({
      baseURL: apiEndpoint,
      timeout: 2000, // Fast timeout for real-time
    });
  }

  public async processVideoFrame(frameData: string): Promise<StreamResult | null> {
    // Skip if already processing or queue is full
    if (this.isProcessing || this.processingQueue.length >= this.maxQueueSize) {
      return null;
    }

    this.isProcessing = true;
    this.processingQueue.push(frameData);

    try {
      // Create form data from base64 frame
      const formData = new FormData();
      
      // Convert base64 to blob
      const response = await fetch(frameData);
      const blob = await response.blob();
      
      formData.append('image', blob, 'frame.jpg');

      const result = await this.axiosInstance.post<StreamResult>(
        '/api/v1/enhanced-recognize',
        formData,
        {
          headers: {
            Authorization: `Bearer ${this.authToken}`,
            'Content-Type': 'multipart/form-data',
          },
        }
      );

      return result.data;

    } catch (error) {
      console.log('Stream processing error:', error);
      return null;
    } finally {
      this.isProcessing = false;
      this.processingQueue.pop();
    }
  }

  public get processing(): boolean {
    return this.isProcessing;
  }

  public clearQueue(): void {
    this.processingQueue = [];
  }
}