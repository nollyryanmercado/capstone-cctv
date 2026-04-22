/**
 * ImageCompressionService Unit Tests
 * 
 * Tests for image compression, resizing, and encoding functionality
 * Requirements: 2.2, 6.3
 */

import { ImageCompressionService } from './ImageCompressionService';
import { ImageData } from './FrameCaptureService';
import * as ImageManipulator from 'expo-image-manipulator';

// Mock expo-image-manipulator
jest.mock('expo-image-manipulator', () => ({
  manipulateAsync: jest.fn(),
  SaveFormat: {
    JPEG: 'jpeg',
    PNG: 'png',
  },
}));

describe('ImageCompressionService', () => {
  let service: ImageCompressionService;
  let mockImageData: ImageData;

  beforeEach(() => {
    service = new ImageCompressionService();
    mockImageData = {
      uri: 'file:///path/to/image.jpg',
      width: 1920,
      height: 1080,
      format: 'jpeg',
    };

    // Clear all mocks
    jest.clearAllMocks();
  });

  describe('compressImage', () => {
    it('should compress image with default quality (0.7)', async () => {
      // Arrange
      const mockBase64 = 'base64encodeddata';
      const mockResult = {
        uri: 'file:///path/to/compressed.jpg',
        width: 1920,
        height: 1080,
        base64: mockBase64,
      };

      (ImageManipulator.manipulateAsync as jest.Mock).mockResolvedValue(mockResult);

      // Act
      const result = await service.compressImage(mockImageData);

      // Assert
      expect(ImageManipulator.manipulateAsync).toHaveBeenCalledWith(
        mockImageData.uri,
        [],
        {
          compress: 0.7,
          format: ImageManipulator.SaveFormat.JPEG,
          base64: true,
        }
      );

      expect(result).toEqual({
        data: mockBase64,
        mimeType: 'image/jpeg',
        size: expect.any(Number),
      });

      // Verify size calculation (base64 is ~4/3 of original)
      const expectedSize = Math.ceil((mockBase64.length * 3) / 4);
      expect(result.size).toBe(expectedSize);
    });

    it('should compress image with custom quality', async () => {
      // Arrange
      const customQuality = 0.5;
      const mockBase64 = 'base64data';
      const mockResult = {
        uri: 'file:///path/to/compressed.jpg',
        width: 1920,
        height: 1080,
        base64: mockBase64,
      };

      (ImageManipulator.manipulateAsync as jest.Mock).mockResolvedValue(mockResult);

      // Act
      const result = await service.compressImage(mockImageData, customQuality);

      // Assert
      expect(ImageManipulator.manipulateAsync).toHaveBeenCalledWith(
        mockImageData.uri,
        [],
        {
          compress: customQuality,
          format: ImageManipulator.SaveFormat.JPEG,
          base64: true,
        }
      );

      expect(result.data).toBe(mockBase64);
      expect(result.mimeType).toBe('image/jpeg');
    });

    it('should use default quality when invalid quality is provided', async () => {
      // Arrange
      const invalidQuality = 1.5; // Invalid: > 1
      const mockBase64 = 'base64data';
      const mockResult = {
        uri: 'file:///path/to/compressed.jpg',
        width: 1920,
        height: 1080,
        base64: mockBase64,
      };

      (ImageManipulator.manipulateAsync as jest.Mock).mockResolvedValue(mockResult);
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();

      // Act
      await service.compressImage(mockImageData, invalidQuality);

      // Assert
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        expect.stringContaining('Invalid quality')
      );
      expect(ImageManipulator.manipulateAsync).toHaveBeenCalledWith(
        mockImageData.uri,
        [],
        {
          compress: 0.7, // Should use default
          format: ImageManipulator.SaveFormat.JPEG,
          base64: true,
        }
      );

      consoleWarnSpy.mockRestore();
    });

    it('should throw error when base64 data is not generated', async () => {
      // Arrange
      const mockResult = {
        uri: 'file:///path/to/compressed.jpg',
        width: 1920,
        height: 1080,
        base64: undefined, // No base64 data
      };

      (ImageManipulator.manipulateAsync as jest.Mock).mockResolvedValue(mockResult);

      // Act & Assert
      await expect(service.compressImage(mockImageData)).rejects.toThrow(
        'Failed to generate base64 data'
      );
    });

    it('should throw error when compression fails', async () => {
      // Arrange
      const error = new Error('Compression failed');
      (ImageManipulator.manipulateAsync as jest.Mock).mockRejectedValue(error);

      // Act & Assert
      await expect(service.compressImage(mockImageData)).rejects.toThrow(
        'Image compression failed: Compression failed'
      );
    });
  });

  describe('resizeImage', () => {
    it('should resize image to target dimensions maintaining aspect ratio (width limited)', async () => {
      // Arrange
      const maxWidth = 640;
      const maxHeight = 480;
      const mockResult = {
        uri: 'file:///path/to/resized.jpg',
        width: 640,
        height: 360, // Maintains 16:9 aspect ratio
        base64: undefined,
      };

      (ImageManipulator.manipulateAsync as jest.Mock).mockResolvedValue(mockResult);

      // Act
      const result = await service.resizeImage(mockImageData, maxWidth, maxHeight);

      // Assert
      expect(ImageManipulator.manipulateAsync).toHaveBeenCalledWith(
        mockImageData.uri,
        [
          {
            resize: {
              width: 640,
              height: 360,
            },
          },
        ],
        {
          compress: 1.0,
          format: ImageManipulator.SaveFormat.JPEG,
          base64: false,
        }
      );

      expect(result).toEqual({
        uri: mockResult.uri,
        width: 640,
        height: 360,
        format: 'jpeg',
      });
    });

    it('should resize image to target dimensions maintaining aspect ratio (height limited)', async () => {
      // Arrange
      const tallImage: ImageData = {
        uri: 'file:///path/to/tall.jpg',
        width: 1080,
        height: 1920, // Portrait orientation
        format: 'jpeg',
      };
      const maxWidth = 640;
      const maxHeight = 480;
      const mockResult = {
        uri: 'file:///path/to/resized.jpg',
        width: 270, // Maintains aspect ratio
        height: 480,
        base64: undefined,
      };

      (ImageManipulator.manipulateAsync as jest.Mock).mockResolvedValue(mockResult);

      // Act
      const result = await service.resizeImage(tallImage, maxWidth, maxHeight);

      // Assert
      expect(ImageManipulator.manipulateAsync).toHaveBeenCalledWith(
        tallImage.uri,
        [
          {
            resize: {
              width: 270,
              height: 480,
            },
          },
        ],
        {
          compress: 1.0,
          format: ImageManipulator.SaveFormat.JPEG,
          base64: false,
        }
      );

      expect(result.width).toBe(270);
      expect(result.height).toBe(480);
    });

    it('should skip resize when image is already within target dimensions', async () => {
      // Arrange
      const smallImage: ImageData = {
        uri: 'file:///path/to/small.jpg',
        width: 320,
        height: 240,
        format: 'jpeg',
      };
      const maxWidth = 640;
      const maxHeight = 480;
      const consoleInfoSpy = jest.spyOn(console, 'info').mockImplementation();

      // Act
      const result = await service.resizeImage(smallImage, maxWidth, maxHeight);

      // Assert
      expect(ImageManipulator.manipulateAsync).not.toHaveBeenCalled();
      expect(consoleInfoSpy).toHaveBeenCalledWith(
        expect.stringContaining('already within target dimensions')
      );
      expect(result).toEqual(smallImage);

      consoleInfoSpy.mockRestore();
    });

    it('should throw error for invalid dimensions', async () => {
      // Act & Assert
      await expect(service.resizeImage(mockImageData, 0, 480)).rejects.toThrow(
        'Invalid dimensions: width and height must be positive'
      );

      await expect(service.resizeImage(mockImageData, 640, -1)).rejects.toThrow(
        'Invalid dimensions: width and height must be positive'
      );
    });

    it('should throw error when resize fails', async () => {
      // Arrange
      const error = new Error('Resize failed');
      (ImageManipulator.manipulateAsync as jest.Mock).mockRejectedValue(error);

      // Act & Assert
      await expect(service.resizeImage(mockImageData, 640, 480)).rejects.toThrow(
        'Image resize failed: Resize failed'
      );
    });
  });

  describe('resizeAndCompress', () => {
    it('should resize and compress image in single operation', async () => {
      // Arrange
      const mockBase64 = 'base64encodeddata';
      const mockResult = {
        uri: 'file:///path/to/processed.jpg',
        width: 640,
        height: 360,
        base64: mockBase64,
      };

      (ImageManipulator.manipulateAsync as jest.Mock).mockResolvedValue(mockResult);

      // Act
      const result = await service.resizeAndCompress(mockImageData);

      // Assert
      expect(ImageManipulator.manipulateAsync).toHaveBeenCalledWith(
        mockImageData.uri,
        [
          {
            resize: {
              width: 640,
              height: 360,
            },
          },
        ],
        {
          compress: 0.7,
          format: ImageManipulator.SaveFormat.JPEG,
          base64: true,
        }
      );

      expect(result).toEqual({
        data: mockBase64,
        mimeType: 'image/jpeg',
        size: expect.any(Number),
      });
    });

    it('should only compress when image is already within target dimensions', async () => {
      // Arrange
      const smallImage: ImageData = {
        uri: 'file:///path/to/small.jpg',
        width: 320,
        height: 240,
        format: 'jpeg',
      };
      const mockBase64 = 'base64data';
      const mockResult = {
        uri: 'file:///path/to/compressed.jpg',
        width: 320,
        height: 240,
        base64: mockBase64,
      };

      (ImageManipulator.manipulateAsync as jest.Mock).mockResolvedValue(mockResult);

      // Act
      const result = await service.resizeAndCompress(smallImage);

      // Assert
      // Should be called with empty actions array (no resize)
      expect(ImageManipulator.manipulateAsync).toHaveBeenCalledWith(
        smallImage.uri,
        [], // No resize action
        {
          compress: 0.7,
          format: ImageManipulator.SaveFormat.JPEG,
          base64: true,
        }
      );

      expect(result.data).toBe(mockBase64);
    });

    it('should use custom quality for compression', async () => {
      // Arrange
      const customQuality = 0.5;
      const mockBase64 = 'base64data';
      const mockResult = {
        uri: 'file:///path/to/processed.jpg',
        width: 640,
        height: 360,
        base64: mockBase64,
      };

      (ImageManipulator.manipulateAsync as jest.Mock).mockResolvedValue(mockResult);

      // Act
      await service.resizeAndCompress(mockImageData, customQuality);

      // Assert
      expect(ImageManipulator.manipulateAsync).toHaveBeenCalledWith(
        mockImageData.uri,
        expect.any(Array),
        {
          compress: customQuality,
          format: ImageManipulator.SaveFormat.JPEG,
          base64: true,
        }
      );
    });

    it('should log processing information', async () => {
      // Arrange
      const mockBase64 = 'base64data';
      const mockResult = {
        uri: 'file:///path/to/processed.jpg',
        width: 640,
        height: 360,
        base64: mockBase64,
      };

      (ImageManipulator.manipulateAsync as jest.Mock).mockResolvedValue(mockResult);
      const consoleInfoSpy = jest.spyOn(console, 'info').mockImplementation();

      // Act
      await service.resizeAndCompress(mockImageData);

      // Assert
      expect(consoleInfoSpy).toHaveBeenCalledWith(
        expect.stringContaining('Image processed: 1920x1080 -> 640x360')
      );

      consoleInfoSpy.mockRestore();
    });

    it('should throw error when processing fails', async () => {
      // Arrange
      const error = new Error('Processing failed');
      (ImageManipulator.manipulateAsync as jest.Mock).mockRejectedValue(error);

      // Act & Assert
      await expect(service.resizeAndCompress(mockImageData)).rejects.toThrow(
        'Image processing failed: Processing failed'
      );
    });
  });

  describe('getTargetDimensions', () => {
    it('should return target dimensions (640x480)', () => {
      // Act
      const dimensions = service.getTargetDimensions();

      // Assert
      expect(dimensions).toEqual({
        width: 640,
        height: 480,
      });
    });
  });

  describe('getDefaultQuality', () => {
    it('should return default quality (0.7)', () => {
      // Act
      const quality = service.getDefaultQuality();

      // Assert
      expect(quality).toBe(0.7);
    });
  });

  describe('Compression ratio verification', () => {
    it('should reduce image size through compression', async () => {
      // Arrange
      // Simulate a large base64 string (representing uncompressed data)
      const largeBase64 = 'a'.repeat(100000); // 100KB of data
      const compressedBase64 = 'b'.repeat(50000); // 50KB after compression

      const mockResult = {
        uri: 'file:///path/to/compressed.jpg',
        width: 1920,
        height: 1080,
        base64: compressedBase64,
      };

      (ImageManipulator.manipulateAsync as jest.Mock).mockResolvedValue(mockResult);

      // Act
      const result = await service.compressImage(mockImageData, 0.7);

      // Assert
      // Verify that the result size is calculated correctly
      const expectedSize = Math.ceil((compressedBase64.length * 3) / 4);
      expect(result.size).toBe(expectedSize);
      expect(result.size).toBeLessThan(100000); // Should be smaller than original
    });
  });

  describe('Format conversion', () => {
    it('should convert to JPEG format', async () => {
      // Arrange
      const pngImage: ImageData = {
        uri: 'file:///path/to/image.png',
        width: 1920,
        height: 1080,
        format: 'png',
      };
      const mockBase64 = 'base64data';
      const mockResult = {
        uri: 'file:///path/to/converted.jpg',
        width: 1920,
        height: 1080,
        base64: mockBase64,
      };

      (ImageManipulator.manipulateAsync as jest.Mock).mockResolvedValue(mockResult);

      // Act
      const result = await service.compressImage(pngImage);

      // Assert
      expect(ImageManipulator.manipulateAsync).toHaveBeenCalledWith(
        pngImage.uri,
        [],
        {
          compress: 0.7,
          format: ImageManipulator.SaveFormat.JPEG,
          base64: true,
        }
      );
      expect(result.mimeType).toBe('image/jpeg');
    });
  });
});
