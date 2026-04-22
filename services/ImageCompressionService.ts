/**
 * ImageCompressionService
 * 
 * Responsibilities:
 * - Compress captured frames before transmission
 * - Resize images to optimal dimensions for recognition (640x480)
 * - Convert to JPEG format for API compatibility
 * - Encode compressed images to base64 for transmission
 * 
 * Requirements: 2.2, 6.3
 */

import * as ImageManipulator from 'expo-image-manipulator';
import { ImageData } from './FrameCaptureService';

/**
 * Compressed image data structure for API transmission
 */
export interface CompressedImage {
  data: string;          // Base64 encoded image data
  mimeType: string;      // 'image/jpeg' or 'image/png'
  size: number;          // Size in bytes
}

/**
 * ImageCompressionService class
 * 
 * Handles image compression, resizing, and encoding for API transmission
 */
export class ImageCompressionService {
  // Target dimensions for face recognition (640x480)
  private readonly TARGET_WIDTH = 640;
  private readonly TARGET_HEIGHT = 480;
  
  // Default compression quality (70%)
  private readonly DEFAULT_QUALITY = 0.7;

  /**
   * Compress an image with specified quality
   * @param image Image data to compress
   * @param quality Compression quality (0-1), default 0.7 (70%)
   * @returns Promise resolving to compressed image with base64 data
   * Requirements: 2.2 - Encode frames in format compatible with Recognition_API
   * Requirements: 6.3 - Compress frames before transmission to reduce data usage
   */
  public async compressImage(
    image: ImageData,
    quality: number = this.DEFAULT_QUALITY
  ): Promise<CompressedImage> {
    // Validate quality parameter
    if (quality < 0 || quality > 1) {
      console.warn(`Invalid quality ${quality}. Must be between 0 and 1. Using default ${this.DEFAULT_QUALITY}.`);
      quality = this.DEFAULT_QUALITY;
    }

    try {
      // Compress image using expo-image-manipulator
      const result = await ImageManipulator.manipulateAsync(
        image.uri,
        [], // No resize operations here, just compression
        {
          compress: quality,
          format: ImageManipulator.SaveFormat.JPEG,
          base64: true,
        }
      );

      if (!result.base64) {
        throw new Error('Failed to generate base64 data');
      }

      // Calculate approximate size (base64 is ~4/3 of original size)
      const base64Data = result.base64;
      const sizeInBytes = Math.ceil((base64Data.length * 3) / 4);

      const compressedImage: CompressedImage = {
        data: base64Data,
        mimeType: 'image/jpeg',
        size: sizeInBytes,
      };

      return compressedImage;
    } catch (error) {
      console.error('Error compressing image:', error);
      throw new Error(`Image compression failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Resize an image to specified maximum dimensions while maintaining aspect ratio
   * @param image Image data to resize
   * @param maxWidth Maximum width in pixels
   * @param maxHeight Maximum height in pixels
   * @returns Promise resolving to resized image data
   * Requirements: 6.3 - Resize images to optimal dimensions for recognition
   */
  public async resizeImage(
    image: ImageData,
    maxWidth: number,
    maxHeight: number
  ): Promise<ImageData> {
    // Validate dimensions
    if (maxWidth <= 0 || maxHeight <= 0) {
      throw new Error('Invalid dimensions: width and height must be positive');
    }

    // Check if resizing is needed
    if (image.width <= maxWidth && image.height <= maxHeight) {
      console.info('Image already within target dimensions, skipping resize');
      return image;
    }

    try {
      // Calculate resize dimensions while maintaining aspect ratio
      const aspectRatio = image.width / image.height;
      let newWidth = maxWidth;
      let newHeight = maxHeight;

      if (aspectRatio > maxWidth / maxHeight) {
        // Width is the limiting factor
        newHeight = Math.round(maxWidth / aspectRatio);
      } else {
        // Height is the limiting factor
        newWidth = Math.round(maxHeight * aspectRatio);
      }

      // Resize image using expo-image-manipulator
      const result = await ImageManipulator.manipulateAsync(
        image.uri,
        [
          {
            resize: {
              width: newWidth,
              height: newHeight,
            },
          },
        ],
        {
          compress: 1.0, // No compression during resize
          format: ImageManipulator.SaveFormat.JPEG,
          base64: false,
        }
      );

      const resizedImage: ImageData = {
        uri: result.uri,
        width: result.width,
        height: result.height,
        format: 'jpeg',
      };

      return resizedImage;
    } catch (error) {
      console.error('Error resizing image:', error);
      throw new Error(`Image resize failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Resize and compress an image in a single operation for optimal performance
   * @param image Image data to process
   * @param quality Compression quality (0-1), default 0.7 (70%)
   * @returns Promise resolving to compressed image with base64 data
   * Requirements: 2.2, 6.3 - Combined resize and compression for efficiency
   */
  public async resizeAndCompress(
    image: ImageData,
    quality: number = this.DEFAULT_QUALITY
  ): Promise<CompressedImage> {
    // Validate quality parameter
    if (quality < 0 || quality > 1) {
      console.warn(`Invalid quality ${quality}. Must be between 0 and 1. Using default ${this.DEFAULT_QUALITY}.`);
      quality = this.DEFAULT_QUALITY;
    }

    try {
      // Calculate resize dimensions while maintaining aspect ratio
      const aspectRatio = image.width / image.height;
      let newWidth = this.TARGET_WIDTH;
      let newHeight = this.TARGET_HEIGHT;

      if (aspectRatio > this.TARGET_WIDTH / this.TARGET_HEIGHT) {
        // Width is the limiting factor
        newHeight = Math.round(this.TARGET_WIDTH / aspectRatio);
      } else {
        // Height is the limiting factor
        newWidth = Math.round(this.TARGET_HEIGHT * aspectRatio);
      }

      // Build manipulation actions
      const actions: ImageManipulator.Action[] = [];

      // Only add resize if needed
      if (image.width > this.TARGET_WIDTH || image.height > this.TARGET_HEIGHT) {
        actions.push({
          resize: {
            width: newWidth,
            height: newHeight,
          },
        });
      }

      // Perform resize and compression in single operation
      const result = await ImageManipulator.manipulateAsync(
        image.uri,
        actions,
        {
          compress: quality,
          format: ImageManipulator.SaveFormat.JPEG,
          base64: true,
        }
      );

      if (!result.base64) {
        throw new Error('Failed to generate base64 data');
      }

      // Calculate approximate size
      const base64Data = result.base64;
      const sizeInBytes = Math.ceil((base64Data.length * 3) / 4);

      const compressedImage: CompressedImage = {
        data: base64Data,
        mimeType: 'image/jpeg',
        size: sizeInBytes,
      };

      console.info(
        `Image processed: ${image.width}x${image.height} -> ${result.width}x${result.height}, ` +
        `size: ${Math.round(sizeInBytes / 1024)}KB`
      );

      return compressedImage;
    } catch (error) {
      console.error('Error processing image:', error);
      throw new Error(`Image processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get target dimensions for image resizing
   * @returns Object with target width and height
   */
  public getTargetDimensions(): { width: number; height: number } {
    return {
      width: this.TARGET_WIDTH,
      height: this.TARGET_HEIGHT,
    };
  }

  /**
   * Get default compression quality
   * @returns Default quality value (0-1)
   */
  public getDefaultQuality(): number {
    return this.DEFAULT_QUALITY;
  }
}
