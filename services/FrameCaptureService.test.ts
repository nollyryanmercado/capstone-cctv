/**
 * FrameCaptureService Unit Tests
 * 
 * Tests for frame capture functionality including:
 * - Frame rate configuration and validation
 * - Frame rate throttling (5 fps limit)
 * - Frame capture from camera
 * - Callback mechanism for frame emission
 * - Start/stop capture behavior
 * - Minimum hardware capture rate (10 fps)
 */

import { FrameCaptureService, ImageData } from './FrameCaptureService';
import { CameraView } from 'expo-camera';

// Mock expo-camera
jest.mock('expo-camera', () => ({
  CameraView: jest.fn(),
}));

describe('FrameCaptureService', () => {
  let service: FrameCaptureService;
  let mockCameraRef: React.RefObject<CameraView>;
  let mockTakePictureAsync: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();

    // Create mock camera reference
    mockTakePictureAsync = jest.fn();
    mockCameraRef = {
      current: {
        takePictureAsync: mockTakePictureAsync,
      } as any,
    };

    // Create service instance
    service = new FrameCaptureService();
    service.setCameraRef(mockCameraRef);

    // Setup default mock response
    mockTakePictureAsync.mockResolvedValue({
      uri: 'file://test-image.jpg',
      width: 640,
      height: 480,
    });
  });

  afterEach(() => {
    service.cleanup();
    jest.useRealTimers();
  });

  describe('setCameraRef', () => {
    it('should set camera reference', () => {
      const newService = new FrameCaptureService();
      newService.setCameraRef(mockCameraRef);
      
      // Verify by attempting to capture (should not throw)
      expect(() => newService.startCapture(5)).not.toThrow();
      newService.cleanup();
    });
  });

  describe('onFrameCaptured', () => {
    it('should register callback for frame capture events', () => {
      const callback = jest.fn();
      service.onFrameCaptured(callback);
      
      // Callback should be registered (verified in capture tests)
      expect(callback).not.toHaveBeenCalled();
    });
  });

  describe('startCapture', () => {
    it('should start capturing frames at specified frame rate', async () => {
      const callback = jest.fn();
      service.onFrameCaptured(callback);

      service.startCapture(5);
      expect(service.isActive()).toBe(true);

      // Advance time to trigger captures
      await jest.advanceTimersByTimeAsync(1000);

      // Should have captured approximately 5 frames in 1 second
      expect(callback).toHaveBeenCalled();
      expect(callback.mock.calls.length).toBeGreaterThanOrEqual(4);
      expect(callback.mock.calls.length).toBeLessThanOrEqual(6);
    });

    it('should validate frame rate and use default if invalid (< 1)', () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
      
      service.startCapture(0);
      
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Invalid frame rate 0')
      );
      expect(service.getFrameRate()).toBe(5); // Default
      
      consoleSpy.mockRestore();
    });

    it('should validate frame rate and use default if invalid (> 10)', () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
      
      service.startCapture(15);
      
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Invalid frame rate 15')
      );
      expect(service.getFrameRate()).toBe(5); // Default
      
      consoleSpy.mockRestore();
    });

    it('should throttle frame rate to maximum 5 fps', () => {
      const consoleSpy = jest.spyOn(console, 'info').mockImplementation();
      
      service.startCapture(10);
      
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Throttling to 5 fps')
      );
      expect(service.getFrameRate()).toBe(5);
      
      consoleSpy.mockRestore();
    });

    it('should accept frame rates between 1 and 5 fps', () => {
      service.startCapture(3);
      expect(service.getFrameRate()).toBe(3);
      expect(service.isActive()).toBe(true);
    });

    it('should stop existing capture before starting new one', async () => {
      const callback = jest.fn();
      service.onFrameCaptured(callback);

      service.startCapture(5);
      await jest.advanceTimersByTimeAsync(500);
      const firstCallCount = callback.mock.calls.length;

      callback.mockClear();
      service.startCapture(2);
      await jest.advanceTimersByTimeAsync(500);
      const secondCallCount = callback.mock.calls.length;

      // Second capture should be at different rate
      expect(secondCallCount).toBeLessThan(firstCallCount);
    });

    it('should handle missing camera reference gracefully', () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      const newService = new FrameCaptureService();
      
      newService.startCapture(5);
      
      expect(consoleSpy).toHaveBeenCalledWith(
        'Cannot start capture: camera reference not set'
      );
      expect(newService.isActive()).toBe(false);
      
      consoleSpy.mockRestore();
    });

    it('should ensure minimum hardware capture rate of 10 fps', () => {
      const consoleSpy = jest.spyOn(console, 'info').mockImplementation();
      
      service.startCapture(3);
      
      // Should log that hardware captures at 10 fps even though transmission is 3 fps
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('hardware capture at 10 fps')
      );
      
      consoleSpy.mockRestore();
    });
  });

  describe('stopCapture', () => {
    it('should stop capturing frames', async () => {
      const callback = jest.fn();
      service.onFrameCaptured(callback);

      service.startCapture(5);
      await jest.advanceTimersByTimeAsync(500);
      
      service.stopCapture();
      expect(service.isActive()).toBe(false);

      const callCountAfterStop = callback.mock.calls.length;
      await jest.advanceTimersByTimeAsync(500);
      
      // No new calls after stop
      expect(callback.mock.calls.length).toBe(callCountAfterStop);
    });

    it('should handle stop when not capturing', () => {
      expect(() => service.stopCapture()).not.toThrow();
      expect(service.isActive()).toBe(false);
    });

    it('should reset last transmission time', async () => {
      const callback = jest.fn();
      service.onFrameCaptured(callback);

      service.startCapture(5);
      await jest.advanceTimersByTimeAsync(500);
      service.stopCapture();

      callback.mockClear();
      service.startCapture(5);
      await jest.advanceTimersByTimeAsync(200);

      // Should start capturing immediately, not wait for previous interval
      expect(callback).toHaveBeenCalled();
    });
  });

  describe('captureFrame', () => {
    it('should capture single frame from camera', async () => {
      const frame = await service.captureFrame();

      expect(mockTakePictureAsync).toHaveBeenCalledWith({
        quality: 0.7,
        base64: false,
        skipProcessing: false,
      });

      expect(frame).toEqual({
        uri: 'file://test-image.jpg',
        width: 640,
        height: 480,
        format: 'jpeg',
      });
    });

    it('should throw error if camera reference not set', async () => {
      const newService = new FrameCaptureService();
      
      await expect(newService.captureFrame()).rejects.toThrow(
        'Camera reference not set'
      );
    });

    it('should throw error if takePictureAsync fails', async () => {
      mockTakePictureAsync.mockRejectedValue(new Error('Camera error'));

      await expect(service.captureFrame()).rejects.toThrow('Camera error');
    });

    it('should throw error if takePictureAsync returns null', async () => {
      mockTakePictureAsync.mockResolvedValue(null);

      await expect(service.captureFrame()).rejects.toThrow(
        'Failed to capture photo'
      );
    });

    it('should capture frame with correct quality setting', async () => {
      await service.captureFrame();

      expect(mockTakePictureAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          quality: 0.7, // 70% quality for compression
        })
      );
    });
  });

  describe('frame rate throttling', () => {
    it('should limit transmission to maximum 5 fps', async () => {
      const callback = jest.fn();
      service.onFrameCaptured(callback);

      service.startCapture(5);
      
      // Advance time by 1 second
      await jest.advanceTimersByTimeAsync(1000);

      // Should have captured approximately 5 frames (with some tolerance)
      expect(callback.mock.calls.length).toBeGreaterThanOrEqual(4);
      expect(callback.mock.calls.length).toBeLessThanOrEqual(6);
    });

    it('should skip frames when transmission interval not elapsed', async () => {
      const callback = jest.fn();
      service.onFrameCaptured(callback);

      service.startCapture(5); // 200ms interval
      
      // Advance by less than interval (but account for hardware capture at 10fps = 100ms)
      await jest.advanceTimersByTimeAsync(50);
      
      // Should not have captured yet (hardware hasn't triggered)
      expect(callback).not.toHaveBeenCalled();
      
      // Advance to complete transmission interval
      await jest.advanceTimersByTimeAsync(150);
      
      // Should have captured now
      expect(callback).toHaveBeenCalled();
    });

    it('should maintain consistent frame rate over time', async () => {
      const callback = jest.fn();
      service.onFrameCaptured(callback);

      service.startCapture(2); // 2 fps = 500ms interval
      
      await jest.advanceTimersByTimeAsync(5000); // 5 seconds

      // Should have captured approximately 10 frames (2 fps * 5 seconds)
      expect(callback.mock.calls.length).toBeGreaterThanOrEqual(9);
      expect(callback.mock.calls.length).toBeLessThanOrEqual(11);
    });
  });

  describe('callback mechanism', () => {
    it('should emit frames via callback when captured', async () => {
      const callback = jest.fn();
      service.onFrameCaptured(callback);

      service.startCapture(5);
      await jest.advanceTimersByTimeAsync(200);

      expect(callback).toHaveBeenCalledWith(
        expect.objectContaining({
          uri: 'file://test-image.jpg',
          width: 640,
          height: 480,
          format: 'jpeg',
        })
      );
    });

    it('should not emit frames if no callback registered', async () => {
      // No callback registered
      service.startCapture(5);
      await jest.advanceTimersByTimeAsync(500);

      // Should not throw error
      expect(service.isActive()).toBe(true);
    });

    it('should continue capturing after callback error', async () => {
      const callback = jest.fn()
        .mockImplementationOnce(() => {
          throw new Error('Callback error');
        })
        .mockImplementationOnce(() => {
          // Second call succeeds
        });

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      service.onFrameCaptured(callback);

      service.startCapture(5);
      await jest.advanceTimersByTimeAsync(400);

      // Should have attempted multiple captures despite error
      expect(callback.mock.calls.length).toBeGreaterThan(1);
      
      consoleSpy.mockRestore();
    });
  });

  describe('isActive', () => {
    it('should return false when not capturing', () => {
      expect(service.isActive()).toBe(false);
    });

    it('should return true when capturing', () => {
      service.startCapture(5);
      expect(service.isActive()).toBe(true);
    });

    it('should return false after stop', () => {
      service.startCapture(5);
      service.stopCapture();
      expect(service.isActive()).toBe(false);
    });
  });

  describe('getFrameRate', () => {
    it('should return current frame rate', () => {
      service.startCapture(3);
      expect(service.getFrameRate()).toBe(3);
    });

    it('should return throttled frame rate when exceeding max', () => {
      service.startCapture(10);
      expect(service.getFrameRate()).toBe(5); // Throttled to max
    });
  });

  describe('cleanup', () => {
    it('should stop capture and clear resources', async () => {
      const callback = jest.fn();
      service.onFrameCaptured(callback);

      service.startCapture(5);
      await jest.advanceTimersByTimeAsync(200);
      
      service.cleanup();

      expect(service.isActive()).toBe(false);
      
      // Should not capture after cleanup
      const callCount = callback.mock.calls.length;
      await jest.advanceTimersByTimeAsync(500);
      expect(callback.mock.calls.length).toBe(callCount);
    });

    it('should clear camera reference', () => {
      service.cleanup();
      
      // Should fail to capture after cleanup
      expect(service.captureFrame()).rejects.toThrow('Camera reference not set');
    });

    it('should handle cleanup when not capturing', () => {
      expect(() => service.cleanup()).not.toThrow();
    });
  });

  describe('error handling', () => {
    it('should continue capturing after frame capture error', async () => {
      const callback = jest.fn();
      service.onFrameCaptured(callback);

      mockTakePictureAsync
        .mockRejectedValueOnce(new Error('Camera error'))
        .mockResolvedValue({
          uri: 'file://test-image.jpg',
          width: 640,
          height: 480,
        });

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      service.startCapture(5);
      await jest.advanceTimersByTimeAsync(400);

      // Should have attempted multiple captures
      expect(mockTakePictureAsync.mock.calls.length).toBeGreaterThan(1);
      expect(service.isActive()).toBe(true);
      
      consoleSpy.mockRestore();
    });

    it('should log errors during capture loop', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      mockTakePictureAsync.mockRejectedValue(new Error('Test error'));

      service.startCapture(5);
      await jest.advanceTimersByTimeAsync(200);

      expect(consoleSpy).toHaveBeenCalledWith(
        'Error in capture loop:',
        expect.any(Error)
      );
      
      consoleSpy.mockRestore();
    });
  });

  describe('integration scenarios', () => {
    it('should handle rapid start/stop cycles', () => {
      service.startCapture(5);
      service.stopCapture();
      service.startCapture(3);
      service.stopCapture();
      service.startCapture(2);

      expect(service.isActive()).toBe(true);
      expect(service.getFrameRate()).toBe(2);
    });

    it('should handle callback changes during capture', async () => {
      const callback1 = jest.fn();
      const callback2 = jest.fn();

      service.onFrameCaptured(callback1);
      service.startCapture(5);
      await jest.advanceTimersByTimeAsync(200);

      service.onFrameCaptured(callback2);
      await jest.advanceTimersByTimeAsync(200);

      expect(callback1).toHaveBeenCalled();
      expect(callback2).toHaveBeenCalled();
    });

    it('should maintain performance with high frame rates', async () => {
      const callback = jest.fn();
      service.onFrameCaptured(callback);

      service.startCapture(10); // Will be throttled to 5
      await jest.advanceTimersByTimeAsync(2000);

      // Should maintain consistent rate
      expect(callback.mock.calls.length).toBeGreaterThanOrEqual(9);
      expect(callback.mock.calls.length).toBeLessThanOrEqual(11);
    });
  });
});
