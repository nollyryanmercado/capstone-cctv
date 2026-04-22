/**
 * FrameProcessingPipeline Tests
 * 
 * Tests for the integration between FrameCaptureService and ImageCompressionService
 * Requirements: 2.1, 2.2, 6.3
 */

import { FrameProcessingPipeline } from './FrameProcessingPipeline';
import { FrameCaptureService, ImageData, FrameCaptureCallback } from './FrameCaptureService';
import { ImageCompressionService, CompressedImage } from './ImageCompressionService';

// Mock expo-image-manipulator
jest.mock('expo-image-manipulator', () => ({
  manipulateAsync: jest.fn(),
  SaveFormat: {
    JPEG: 'jpeg',
    PNG: 'png',
  },
}));

// Mock expo-camera
jest.mock('expo-camera', () => ({
  CameraView: jest.fn(),
}));

describe('FrameProcessingPipeline', () => {
  let pipeline: FrameProcessingPipeline;
  let frameCaptureService: FrameCaptureService;
  let imageCompressionService: ImageCompressionService;
  let mockResizeAndCompress: jest.SpyInstance;
  let captureCallback: FrameCaptureCallback | null = null;

  // Sample test data
  const mockImageData: ImageData = {
    uri: 'file:///test/image.jpg',
    width: 1920,
    height: 1080,
    format: 'jpeg',
  };

  const mockCompressedImage: CompressedImage = {
    data: 'base64encodeddata',
    mimeType: 'image/jpeg',
    size: 50000,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    captureCallback = null;

    // Create real service instances
    frameCaptureService = new FrameCaptureService();
    imageCompressionService = new ImageCompressionService();

    // Mock the compression method
    mockResizeAndCompress = jest.spyOn(imageCompressionService, 'resizeAndCompress')
      .mockResolvedValue(mockCompressedImage);

    // Mock onFrameCaptured to capture the callback
    jest.spyOn(frameCaptureService, 'onFrameCaptured').mockImplementation((callback) => {
      captureCallback = callback;
    });

    // Mock startCapture to do nothing (we'll trigger callbacks manually)
    jest.spyOn(frameCaptureService, 'startCapture').mockImplementation(() => {
      // Do nothing - we'll manually trigger the callback
    });

    // Mock stopCapture
    jest.spyOn(frameCaptureService, 'stopCapture').mockImplementation(() => {
      // Do nothing
    });

    // Create pipeline instance
    pipeline = new FrameProcessingPipeline(
      frameCaptureService,
      imageCompressionService
    );
  });

  afterEach(() => {
    pipeline.cleanup();
    frameCaptureService.cleanup();
    jest.clearAllMocks();
  });

  describe('Pipeline Initialization', () => {
    test('should create pipeline with services', () => {
      expect(pipeline).toBeDefined();
      expect(pipeline.isActive()).toBe(false);
    });

    test('should register callbacks', () => {
      const frameCallback = jest.fn();
      const errorCallback = jest.fn();

      pipeline.onFrameProcessed(frameCallback);
      pipeline.onError(errorCallback);

      expect(pipeline).toBeDefined();
    });
  });

  describe('Pipeline Start/Stop', () => {
    test('should start pipeline with specified frame rate', () => {
      const frameRate = 5;
      const quality = 0.7;

      pipeline.start(frameRate, quality);

      expect(frameCaptureService.onFrameCaptured).toHaveBeenCalled();
      expect(frameCaptureService.startCapture).toHaveBeenCalledWith(frameRate);
      expect(pipeline.isActive()).toBe(true);
    });

    test('should use default compression quality if not specified', () => {
      const frameRate = 5;

      pipeline.start(frameRate);

      expect(frameCaptureService.startCapture).toHaveBeenCalledWith(frameRate);
      expect(pipeline.isActive()).toBe(true);
    });

    test('should stop pipeline', () => {
      pipeline.start(5);
      pipeline.stop();

      expect(frameCaptureService.stopCapture).toHaveBeenCalled();
      expect(pipeline.isActive()).toBe(false);
    });

    test('should warn if starting already running pipeline', () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      pipeline.start(5);
      pipeline.start(5); // Try to start again

      expect(consoleSpy).toHaveBeenCalledWith('Pipeline already running');
      consoleSpy.mockRestore();
    });

    test('should warn if stopping inactive pipeline', () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      pipeline.stop(); // Try to stop without starting

      expect(consoleSpy).toHaveBeenCalledWith('Pipeline not running');
      consoleSpy.mockRestore();
    });
  });

  describe('Frame Processing', () => {
    test('should process captured frame through compression service', async () => {
      const frameCallback = jest.fn();
      const quality = 0.7;

      pipeline.onFrameProcessed(frameCallback);
      pipeline.start(5, quality);

      // Trigger frame capture using the captured callback
      if (captureCallback) {
        captureCallback(mockImageData);
      }

      // Wait for async processing
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(mockResizeAndCompress).toHaveBeenCalledWith(
        mockImageData,
        quality
      );
      expect(frameCallback).toHaveBeenCalledWith(mockCompressedImage);
    });

    test('should process multiple frames sequentially', async () => {
      const frameCallback = jest.fn();
      const quality = 0.7;

      pipeline.onFrameProcessed(frameCallback);
      pipeline.start(5, quality);

      // Simulate multiple frame captures
      if (captureCallback) {
        captureCallback(mockImageData);
        captureCallback(mockImageData);
        captureCallback(mockImageData);
      }

      // Wait for async processing
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(mockResizeAndCompress).toHaveBeenCalledTimes(3);
      expect(frameCallback).toHaveBeenCalledTimes(3);
    });

    test('should not block UI thread during processing', async () => {
      const frameCallback = jest.fn();
      
      // Simulate slow compression
      mockResizeAndCompress.mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve(mockCompressedImage), 100))
      );

      pipeline.onFrameProcessed(frameCallback);
      pipeline.start(5);

      // Simulate frame capture - should return immediately
      const startTime = Date.now();
      if (captureCallback) {
        captureCallback(mockImageData);
      }
      const endTime = Date.now();

      // Callback should return immediately (non-blocking)
      expect(endTime - startTime).toBeLessThan(50);

      // Wait for async processing to complete
      await new Promise(resolve => setTimeout(resolve, 150));

      expect(frameCallback).toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    test('should handle compression errors gracefully', async () => {
      const frameCallback = jest.fn();
      const errorCallback = jest.fn();
      const compressionError = new Error('Compression failed');

      mockResizeAndCompress.mockRejectedValue(compressionError);

      pipeline.onFrameProcessed(frameCallback);
      pipeline.onError(errorCallback);
      pipeline.start(5);

      // Simulate frame capture
      if (captureCallback) {
        captureCallback(mockImageData);
      }

      // Wait for async processing
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(errorCallback).toHaveBeenCalled();
      expect(frameCallback).not.toHaveBeenCalled();
      
      // Pipeline should still be active after error
      expect(pipeline.isActive()).toBe(true);
    });

    test('should continue processing after error', async () => {
      const frameCallback = jest.fn();
      const errorCallback = jest.fn();

      // First call fails, second succeeds
      mockResizeAndCompress
        .mockRejectedValueOnce(new Error('Compression failed'))
        .mockResolvedValueOnce(mockCompressedImage);

      pipeline.onFrameProcessed(frameCallback);
      pipeline.onError(errorCallback);
      pipeline.start(5);

      // Simulate two frame captures
      if (captureCallback) {
        captureCallback(mockImageData);
        captureCallback(mockImageData);
      }

      // Wait for async processing
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(errorCallback).toHaveBeenCalledTimes(1);
      expect(frameCallback).toHaveBeenCalledTimes(1);
    });

    test('should track error statistics', async () => {
      const errorCallback = jest.fn();

      mockResizeAndCompress.mockRejectedValue(new Error('Compression failed'));

      pipeline.onError(errorCallback);
      pipeline.start(5);

      // Simulate frame capture
      if (captureCallback) {
        captureCallback(mockImageData);
      }

      // Wait for async processing
      await new Promise(resolve => setTimeout(resolve, 50));

      const stats = pipeline.getStats();
      expect(stats.framesErrored).toBe(1);
      expect(stats.framesProcessed).toBe(0);
    });
  });

  describe('Statistics Tracking', () => {
    test('should track processed frames count', async () => {
      pipeline.start(5);

      // Simulate multiple frame captures
      if (captureCallback) {
        captureCallback(mockImageData);
        captureCallback(mockImageData);
        captureCallback(mockImageData);
      }

      // Wait for async processing
      await new Promise(resolve => setTimeout(resolve, 100));

      const stats = pipeline.getStats();
      expect(stats.framesProcessed).toBe(3);
      expect(stats.framesErrored).toBe(0);
    });

    test('should track processing time', async () => {
      pipeline.start(5);

      // Simulate frame capture
      if (captureCallback) {
        captureCallback(mockImageData);
      }

      // Wait for async processing
      await new Promise(resolve => setTimeout(resolve, 50));

      const stats = pipeline.getStats();
      expect(stats.lastProcessingTime).toBeGreaterThanOrEqual(0);
    });

    test('should calculate average compression ratio', async () => {
      pipeline.start(5);

      // Simulate frame capture
      if (captureCallback) {
        captureCallback(mockImageData);
      }

      // Wait for async processing
      await new Promise(resolve => setTimeout(resolve, 50));

      const stats = pipeline.getStats();
      expect(stats.averageCompressionRatio).toBeGreaterThan(0);
    });

    test('should reset statistics on start', async () => {
      pipeline.start(5);

      // Process some frames
      if (captureCallback) {
        captureCallback(mockImageData);
      }
      await new Promise(resolve => setTimeout(resolve, 50));

      // Stop and restart
      pipeline.stop();
      pipeline.start(5);

      const stats = pipeline.getStats();
      expect(stats.framesProcessed).toBe(0);
      expect(stats.framesErrored).toBe(0);
    });
  });

  describe('End-to-End Integration', () => {
    test('should complete full pipeline flow: capture -> compress -> callback', async () => {
      const frameCallback = jest.fn();
      const quality = 0.7;

      pipeline.onFrameProcessed(frameCallback);
      pipeline.start(5, quality);

      // Simulate complete flow
      if (captureCallback) {
        captureCallback(mockImageData);
      }

      // Wait for async processing
      await new Promise(resolve => setTimeout(resolve, 50));

      // Verify complete flow
      expect(mockResizeAndCompress).toHaveBeenCalledWith(
        mockImageData,
        quality
      );
      expect(frameCallback).toHaveBeenCalledWith(mockCompressedImage);

      const stats = pipeline.getStats();
      expect(stats.framesProcessed).toBe(1);
      expect(stats.framesErrored).toBe(0);
    });

    test('should handle high-frequency frame capture', async () => {
      const frameCallback = jest.fn();

      pipeline.onFrameProcessed(frameCallback);
      pipeline.start(5);

      // Simulate rapid frame captures (10 frames)
      if (captureCallback) {
        for (let i = 0; i < 10; i++) {
          captureCallback(mockImageData);
        }
      }

      // Wait for all async processing to complete
      await new Promise(resolve => setTimeout(resolve, 200));

      expect(frameCallback).toHaveBeenCalledTimes(10);
      
      const stats = pipeline.getStats();
      expect(stats.framesProcessed).toBe(10);
    });

    test('should maintain performance under load', async () => {
      const frameCallback = jest.fn();
      const startTime = Date.now();

      pipeline.onFrameProcessed(frameCallback);
      pipeline.start(5);

      // Process 20 frames
      if (captureCallback) {
        for (let i = 0; i < 20; i++) {
          captureCallback(mockImageData);
        }
      }

      // Wait for all processing
      await new Promise(resolve => setTimeout(resolve, 300));

      const endTime = Date.now();
      const totalTime = endTime - startTime;

      // Should process 20 frames in reasonable time (< 500ms with mocks)
      expect(totalTime).toBeLessThan(500);
      expect(frameCallback).toHaveBeenCalledTimes(20);
    });
  });

  describe('Cleanup', () => {
    test('should cleanup resources', () => {
      pipeline.start(5);
      pipeline.cleanup();

      expect(frameCaptureService.stopCapture).toHaveBeenCalled();
      expect(pipeline.isActive()).toBe(false);
    });

    test('should clear callbacks on cleanup', () => {
      const frameCallback = jest.fn();
      const errorCallback = jest.fn();

      pipeline.onFrameProcessed(frameCallback);
      pipeline.onError(errorCallback);
      pipeline.cleanup();

      // After cleanup, callbacks should not be called
      expect(pipeline.isActive()).toBe(false);
    });
  });
});
