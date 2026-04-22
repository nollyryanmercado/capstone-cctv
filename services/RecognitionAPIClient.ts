/**
 * RecognitionAPIClient
 *
 * Responsibilities:
 * - Send compressed frames to the Recognition API over HTTPS
 * - Authenticate requests with Bearer token
 * - Format image data as multipart/form-data
 * - Parse RecognizeResponse JSON into TypeScript models
 * - Implement 5-second request timeout
 * - Retry failed requests up to 2 additional times
 * - Log errors and continue processing subsequent frames
 *
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 10.1
 */

import axios, { AxiosInstance, AxiosError } from 'axios';
import { CompressedImage } from './ImageCompressionService';

// ---------------------------------------------------------------------------
// TypeScript models for recognition results
// ---------------------------------------------------------------------------

export interface FaceLocation {
  top: number;    // Normalized 0-1
  right: number;  // Normalized 0-1
  bottom: number; // Normalized 0-1
  left: number;   // Normalized 0-1
}

export interface DetectedFace {
  location: FaceLocation;
  identity: string | null; // Name or null if unknown
  confidence: number;      // 0-1 confidence score
  recognized: boolean;
}

export interface RecognitionResult {
  faces: DetectedFace[];
  processingTimeMs: number;
  faceCount: number;
  timestamp: number; // Client-side timestamp (ms since epoch)
}

// ---------------------------------------------------------------------------
// Raw API response shape (snake_case from Python backend)
// ---------------------------------------------------------------------------

interface ApiDetectedFace {
  location: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
  identity: string | null;
  confidence: number;
  recognized: boolean;
}

interface ApiRecognizeResponse {
  faces: ApiDetectedFace[];
  processing_time_ms: number;
  face_count: number;
}

// ---------------------------------------------------------------------------
// RecognitionAPIClient
// ---------------------------------------------------------------------------

const REQUEST_TIMEOUT_MS = 5000;
const MAX_RETRY_ATTEMPTS = 2;

/**
 * Determines whether a failed request should be retried.
 * Retries on network errors, timeouts, and 5xx server errors.
 */
function isRetryable(error: AxiosError): boolean {
  if (!error.response) {
    // Network error or timeout – always retry
    return true;
  }
  return error.response.status >= 500;
}

export class RecognitionAPIClient {
  private readonly axiosInstance: AxiosInstance;
  private authToken: string;

  /**
   * @param apiEndpoint  Base URL of the Recognition API (must be HTTPS)
   * @param authToken    Bearer token for Authorization header
   */
  constructor(apiEndpoint: string, authToken: string) {
    // Requirement 5.1 – HTTPS-only communication
    if (!apiEndpoint.startsWith('https://')) {
      throw new Error(
        `RecognitionAPIClient requires an HTTPS endpoint. Received: ${apiEndpoint}`
      );
    }

    this.authToken = authToken;

    // Requirement 5.4 – 5-second timeout
    this.axiosInstance = axios.create({
      baseURL: apiEndpoint,
      timeout: REQUEST_TIMEOUT_MS,
    });
  }

  /**
   * Update the authentication token used for subsequent requests.
   * Requirement 5.2
   */
  public setAuthToken(token: string): void {
    this.authToken = token;
  }

  /**
   * Send a compressed image to the Recognition API and return the parsed result.
   *
   * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5
   *
   * @param image  Compressed image from ImageCompressionService
   * @returns      Parsed RecognitionResult, or null when all retries are exhausted
   */
  public async recognizeFaces(image: CompressedImage): Promise<RecognitionResult | null> {
    let lastError: unknown;

    // Attempt the request up to 1 + MAX_RETRY_ATTEMPTS times
    for (let attempt = 0; attempt <= MAX_RETRY_ATTEMPTS; attempt++) {
      try {
        const result = await this.sendRequest(image);
        return result;
      } catch (error) {
        lastError = error;

        const axiosErr = error as AxiosError;
        const isAxiosError = axios.isAxiosError(axiosErr);

        // Requirement 5.3 – log the error and continue
        if (isAxiosError) {
          const status = axiosErr.response?.status;
          const isTimeout =
            axiosErr.code === 'ECONNABORTED' || axiosErr.message.includes('timeout');

          console.error(
            `[RecognitionAPIClient] Request failed (attempt ${attempt + 1}/${MAX_RETRY_ATTEMPTS + 1}):`,
            isTimeout ? 'timeout' : `HTTP ${status ?? 'network error'}`
          );

          // Requirement 5.5 – retry on timeout / network / 5xx
          if (attempt < MAX_RETRY_ATTEMPTS && isRetryable(axiosErr)) {
            continue;
          }
        } else {
          console.error(
            `[RecognitionAPIClient] Unexpected error (attempt ${attempt + 1}):`,
            error
          );
        }

        // Non-retryable error or retries exhausted – stop
        break;
      }
    }

    // Requirement 5.3 – log final failure and return null so the caller can
    // continue processing subsequent frames without throwing.
    console.error('[RecognitionAPIClient] All attempts failed. Skipping frame.', lastError);
    return null;
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  /**
   * Perform a single HTTP POST to /api/v1/recognize.
   *
   * Requirements: 5.1 (HTTPS), 5.2 (auth header), 5.4 (timeout via axios config)
   */
  private async sendRequest(image: CompressedImage): Promise<RecognitionResult> {
    const formData = this.buildFormData(image);

    const response = await this.axiosInstance.post<ApiRecognizeResponse>(
      '/api/v1/recognize',
      formData,
      {
        headers: {
          // Requirement 5.2 – authentication credentials in request headers
          Authorization: `Bearer ${this.authToken}`,
          'Content-Type': 'multipart/form-data',
        },
      }
    );

    return this.parseResponse(response.data);
  }

  /**
   * Build a multipart/form-data payload from a CompressedImage.
   *
   * React Native's FormData implementation accepts an object with `uri`,
   * `type`, and `name` fields for file-like entries.
   */
  private buildFormData(image: CompressedImage): FormData {
    const formData = new FormData();

    // Convert base64 string to a file-like object for React Native FormData
    const fileEntry = {
      uri: `data:${image.mimeType};base64,${image.data}`,
      type: image.mimeType,
      name: 'frame.jpg',
    } as unknown as Blob;

    formData.append('image', fileEntry);
    return formData;
  }

  /**
   * Parse the raw API response into the TypeScript RecognitionResult model.
   */
  private parseResponse(raw: ApiRecognizeResponse): RecognitionResult {
    const faces: DetectedFace[] = raw.faces.map((f) => ({
      location: {
        top: f.location.top,
        right: f.location.right,
        bottom: f.location.bottom,
        left: f.location.left,
      },
      identity: f.identity,
      confidence: f.confidence,
      recognized: f.recognized,
    }));

    return {
      faces,
      processingTimeMs: raw.processing_time_ms,
      faceCount: raw.face_count,
      timestamp: Date.now(),
    };
  }
}
