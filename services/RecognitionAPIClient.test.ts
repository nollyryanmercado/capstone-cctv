/**
 * Unit tests for RecognitionAPIClient
 *
 * Tests cover:
 * - Request formatting with authentication (Req 5.2)
 * - HTTPS-only enforcement (Req 5.1)
 * - Timeout handling – 5-second limit (Req 5.4)
 * - Retry logic – up to 2 additional attempts (Req 5.5)
 * - Response parsing into TypeScript models (Req 5.1)
 * - Error handling for various HTTP status codes (Req 5.3)
 */

import axios from 'axios';
import { RecognitionAPIClient, RecognitionResult } from './RecognitionAPIClient';
import { CompressedImage } from './ImageCompressionService';

jest.mock('axios');

const mockedAxios = axios as jest.Mocked<typeof axios>;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const HTTPS_ENDPOINT = 'https://api.example.com';
const AUTH_TOKEN = 'test-token-abc123';

const sampleImage: CompressedImage = {
  data: 'base64encodedimagedata',
  mimeType: 'image/jpeg',
  size: 12345,
};

const apiResponse = {
  faces: [
    {
      location: { top: 0.1, right: 0.6, bottom: 0.5, left: 0.2 },
      identity: 'Alice',
      confidence: 0.92,
      recognized: true,
    },
    {
      location: { top: 0.2, right: 0.8, bottom: 0.7, left: 0.5 },
      identity: null,
      confidence: 0.0,
      recognized: false,
    },
  ],
  processing_time_ms: 120,
  face_count: 2,
};

/** Build a resolved axios response */
function makeAxiosResponse(data: unknown, status = 200) {
  return Promise.resolve({ data, status, headers: {}, config: {}, statusText: 'OK' });
}

/** Build a rejected axios error with an HTTP response */
function makeAxiosHttpError(status: number) {
  const err = new Error(`Request failed with status code ${status}`) as any;
  err.isAxiosError = true;
  err.response = { status, data: { error: 'error' }, headers: {}, config: {} };
  err.config = {};
  // Make axios.isAxiosError return true for this object
  Object.setPrototypeOf(err, Error.prototype);
  return err;
}

/** Build a rejected axios timeout error */
function makeAxiosTimeoutError() {
  const err = new Error('timeout of 5000ms exceeded') as any;
  err.isAxiosError = true;
  err.code = 'ECONNABORTED';
  err.response = undefined;
  err.config = {};
  return err;
}

/** Build a rejected axios network error (no response) */
function makeAxiosNetworkError() {
  const err = new Error('Network Error') as any;
  err.isAxiosError = true;
  err.response = undefined;
  err.config = {};
  return err;
}

// ---------------------------------------------------------------------------
// Setup: make axios.create return a mock instance
// ---------------------------------------------------------------------------

let mockPost: jest.Mock;
let mockAxiosInstance: any;

beforeEach(() => {
  jest.clearAllMocks();

  mockPost = jest.fn();
  mockAxiosInstance = { post: mockPost };

  mockedAxios.create = jest.fn().mockReturnValue(mockAxiosInstance);
  // Make axios.isAxiosError work correctly in tests
  mockedAxios.isAxiosError = jest.fn((err: any) => Boolean(err?.isAxiosError));
});

// ---------------------------------------------------------------------------
// Constructor / configuration
// ---------------------------------------------------------------------------

describe('RecognitionAPIClient – constructor', () => {
  it('creates an axios instance with the given HTTPS endpoint and 5-second timeout', () => {
    new RecognitionAPIClient(HTTPS_ENDPOINT, AUTH_TOKEN);

    expect(mockedAxios.create).toHaveBeenCalledWith({
      baseURL: HTTPS_ENDPOINT,
      timeout: 5000,
    });
  });

  it('throws when a non-HTTPS endpoint is provided (Req 5.1)', () => {
    expect(() => new RecognitionAPIClient('http://insecure.example.com', AUTH_TOKEN)).toThrow(
      /HTTPS/
    );
  });

  it('accepts a valid HTTPS endpoint without throwing', () => {
    expect(() => new RecognitionAPIClient(HTTPS_ENDPOINT, AUTH_TOKEN)).not.toThrow();
  });
});

// ---------------------------------------------------------------------------
// Authentication header (Req 5.2)
// ---------------------------------------------------------------------------

describe('RecognitionAPIClient – authentication', () => {
  it('includes Authorization: Bearer <token> header in every request (Req 5.2)', async () => {
    mockPost.mockReturnValueOnce(makeAxiosResponse(apiResponse));

    const client = new RecognitionAPIClient(HTTPS_ENDPOINT, AUTH_TOKEN);
    await client.recognizeFaces(sampleImage);

    expect(mockPost).toHaveBeenCalledWith(
      '/api/v1/recognize',
      expect.any(FormData),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: `Bearer ${AUTH_TOKEN}`,
        }),
      })
    );
  });

  it('uses the updated token after setAuthToken() is called', async () => {
    mockPost.mockReturnValueOnce(makeAxiosResponse(apiResponse));

    const client = new RecognitionAPIClient(HTTPS_ENDPOINT, AUTH_TOKEN);
    client.setAuthToken('new-token-xyz');
    await client.recognizeFaces(sampleImage);

    expect(mockPost).toHaveBeenCalledWith(
      '/api/v1/recognize',
      expect.any(FormData),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer new-token-xyz',
        }),
      })
    );
  });
});

// ---------------------------------------------------------------------------
// Request formatting
// ---------------------------------------------------------------------------

describe('RecognitionAPIClient – request formatting', () => {
  it('sends a POST to /api/v1/recognize with multipart/form-data content type', async () => {
    mockPost.mockReturnValueOnce(makeAxiosResponse(apiResponse));

    const client = new RecognitionAPIClient(HTTPS_ENDPOINT, AUTH_TOKEN);
    await client.recognizeFaces(sampleImage);

    expect(mockPost).toHaveBeenCalledWith(
      '/api/v1/recognize',
      expect.any(FormData),
      expect.objectContaining({
        headers: expect.objectContaining({
          'Content-Type': 'multipart/form-data',
        }),
      })
    );
  });
});

// ---------------------------------------------------------------------------
// Response parsing (Req 5.1)
// ---------------------------------------------------------------------------

describe('RecognitionAPIClient – response parsing', () => {
  it('parses a successful API response into a RecognitionResult', async () => {
    mockPost.mockReturnValueOnce(makeAxiosResponse(apiResponse));

    const client = new RecognitionAPIClient(HTTPS_ENDPOINT, AUTH_TOKEN);
    const result = await client.recognizeFaces(sampleImage);

    expect(result).not.toBeNull();
    expect(result!.faceCount).toBe(2);
    expect(result!.processingTimeMs).toBe(120);
    expect(result!.faces).toHaveLength(2);
    expect(typeof result!.timestamp).toBe('number');
  });

  it('maps recognized face fields correctly', async () => {
    mockPost.mockReturnValueOnce(makeAxiosResponse(apiResponse));

    const client = new RecognitionAPIClient(HTTPS_ENDPOINT, AUTH_TOKEN);
    const result = await client.recognizeFaces(sampleImage);

    const alice = result!.faces[0];
    expect(alice.identity).toBe('Alice');
    expect(alice.confidence).toBe(0.92);
    expect(alice.recognized).toBe(true);
    expect(alice.location).toEqual({ top: 0.1, right: 0.6, bottom: 0.5, left: 0.2 });
  });

  it('maps unknown face fields correctly (identity null, recognized false)', async () => {
    mockPost.mockReturnValueOnce(makeAxiosResponse(apiResponse));

    const client = new RecognitionAPIClient(HTTPS_ENDPOINT, AUTH_TOKEN);
    const result = await client.recognizeFaces(sampleImage);

    const unknown = result!.faces[1];
    expect(unknown.identity).toBeNull();
    expect(unknown.recognized).toBe(false);
  });

  it('returns a result with an empty faces array when no faces are detected', async () => {
    const emptyResponse = { faces: [], processing_time_ms: 50, face_count: 0 };
    mockPost.mockReturnValueOnce(makeAxiosResponse(emptyResponse));

    const client = new RecognitionAPIClient(HTTPS_ENDPOINT, AUTH_TOKEN);
    const result = await client.recognizeFaces(sampleImage);

    expect(result).not.toBeNull();
    expect(result!.faces).toHaveLength(0);
    expect(result!.faceCount).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// Timeout handling (Req 5.4)
// ---------------------------------------------------------------------------

describe('RecognitionAPIClient – timeout handling (Req 5.4)', () => {
  it('configures axios with a 5000ms timeout', () => {
    new RecognitionAPIClient(HTTPS_ENDPOINT, AUTH_TOKEN);

    expect(mockedAxios.create).toHaveBeenCalledWith(
      expect.objectContaining({ timeout: 5000 })
    );
  });

  it('returns null after all retries are exhausted on timeout (Req 5.4, 5.5)', async () => {
    const timeoutErr = makeAxiosTimeoutError();
    mockPost
      .mockRejectedValueOnce(timeoutErr)
      .mockRejectedValueOnce(timeoutErr)
      .mockRejectedValueOnce(timeoutErr);

    const client = new RecognitionAPIClient(HTTPS_ENDPOINT, AUTH_TOKEN);
    const result = await client.recognizeFaces(sampleImage);

    expect(result).toBeNull();
    // 1 initial + 2 retries = 3 total calls
    expect(mockPost).toHaveBeenCalledTimes(3);
  });
});

// ---------------------------------------------------------------------------
// Retry logic (Req 5.5)
// ---------------------------------------------------------------------------

describe('RecognitionAPIClient – retry logic (Req 5.5)', () => {
  it('retries up to 2 times on network errors and succeeds on the third attempt', async () => {
    const networkErr = makeAxiosNetworkError();
    mockPost
      .mockRejectedValueOnce(networkErr)
      .mockRejectedValueOnce(networkErr)
      .mockReturnValueOnce(makeAxiosResponse(apiResponse));

    const client = new RecognitionAPIClient(HTTPS_ENDPOINT, AUTH_TOKEN);
    const result = await client.recognizeFaces(sampleImage);

    expect(result).not.toBeNull();
    expect(result!.faceCount).toBe(2);
    expect(mockPost).toHaveBeenCalledTimes(3);
  });

  it('retries on 5xx server errors', async () => {
    const serverErr = makeAxiosHttpError(503);
    mockPost
      .mockRejectedValueOnce(serverErr)
      .mockReturnValueOnce(makeAxiosResponse(apiResponse));

    const client = new RecognitionAPIClient(HTTPS_ENDPOINT, AUTH_TOKEN);
    const result = await client.recognizeFaces(sampleImage);

    expect(result).not.toBeNull();
    expect(mockPost).toHaveBeenCalledTimes(2);
  });

  it('returns null after exhausting all 3 attempts (1 + 2 retries) on persistent 5xx', async () => {
    const serverErr = makeAxiosHttpError(500);
    mockPost
      .mockRejectedValueOnce(serverErr)
      .mockRejectedValueOnce(serverErr)
      .mockRejectedValueOnce(serverErr);

    const client = new RecognitionAPIClient(HTTPS_ENDPOINT, AUTH_TOKEN);
    const result = await client.recognizeFaces(sampleImage);

    expect(result).toBeNull();
    expect(mockPost).toHaveBeenCalledTimes(3);
  });

  it('does NOT retry on 4xx client errors', async () => {
    const clientErr = makeAxiosHttpError(400);
    mockPost.mockRejectedValueOnce(clientErr);

    const client = new RecognitionAPIClient(HTTPS_ENDPOINT, AUTH_TOKEN);
    const result = await client.recognizeFaces(sampleImage);

    expect(result).toBeNull();
    // Only 1 attempt – no retries for 4xx
    expect(mockPost).toHaveBeenCalledTimes(1);
  });

  it('does NOT retry on 401 Unauthorized', async () => {
    const authErr = makeAxiosHttpError(401);
    mockPost.mockRejectedValueOnce(authErr);

    const client = new RecognitionAPIClient(HTTPS_ENDPOINT, AUTH_TOKEN);
    const result = await client.recognizeFaces(sampleImage);

    expect(result).toBeNull();
    expect(mockPost).toHaveBeenCalledTimes(1);
  });
});

// ---------------------------------------------------------------------------
// Error handling – various HTTP status codes (Req 5.3)
// ---------------------------------------------------------------------------

describe('RecognitionAPIClient – error handling (Req 5.3)', () => {
  it('returns null (does not throw) on 400 Bad Request', async () => {
    mockPost.mockRejectedValueOnce(makeAxiosHttpError(400));

    const client = new RecognitionAPIClient(HTTPS_ENDPOINT, AUTH_TOKEN);
    await expect(client.recognizeFaces(sampleImage)).resolves.toBeNull();
  });

  it('returns null (does not throw) on 401 Unauthorized', async () => {
    mockPost.mockRejectedValueOnce(makeAxiosHttpError(401));

    const client = new RecognitionAPIClient(HTTPS_ENDPOINT, AUTH_TOKEN);
    await expect(client.recognizeFaces(sampleImage)).resolves.toBeNull();
  });

  it('returns null (does not throw) on 413 Payload Too Large', async () => {
    mockPost.mockRejectedValueOnce(makeAxiosHttpError(413));

    const client = new RecognitionAPIClient(HTTPS_ENDPOINT, AUTH_TOKEN);
    await expect(client.recognizeFaces(sampleImage)).resolves.toBeNull();
  });

  it('returns null (does not throw) on 500 Internal Server Error after retries', async () => {
    const err = makeAxiosHttpError(500);
    mockPost
      .mockRejectedValueOnce(err)
      .mockRejectedValueOnce(err)
      .mockRejectedValueOnce(err);

    const client = new RecognitionAPIClient(HTTPS_ENDPOINT, AUTH_TOKEN);
    await expect(client.recognizeFaces(sampleImage)).resolves.toBeNull();
  });

  it('returns null (does not throw) on unexpected non-axios errors', async () => {
    mockPost.mockRejectedValueOnce(new Error('Something completely unexpected'));

    const client = new RecognitionAPIClient(HTTPS_ENDPOINT, AUTH_TOKEN);
    await expect(client.recognizeFaces(sampleImage)).resolves.toBeNull();
  });
});
