/**
 * FrameProcessingPipeline
 * 
 * Responsibilities:
 * - Integrate FrameCaptureService with ImageCompressionService
 * - Implement async processing to avoid blocking UI thread
 * - Handle errors in the compression pipeline
 * - Coordinate frame capture and compression flow
 * 
 * Requirements: 2.1, 2.2, 6.3
 */

import { FrameCaptureService, ImageData } from './FrameCaptureService';
import { ImageCompressionService, CompressedImage } from './ImageCompressionService';

/**
 * Callback type for processed frames
 */
export type ProcessedFrameCallback = (compressedImage: CompressedImage) => void;

/**
 * Error callback type for pipeline errors
 */
export type PipelineErrorCallback = (error: Error) => void;

/**
 * Pipeline statistics
 */
export interface PipelineStats {
  framesProcessed: number;
  framesErrored: number;
  averageCompressionRatio: number;
  lastProcessingTime: number;
}

/**
 * FrameProcessingPipeline class
 * 
 * Orchestrates the integration between frame capture and compression services
 * Requirements: 2.1, 2.2, 6.3 - Connect frame capture to compression pipeline
 */
export class FrameProcessingPipeline {
  private frameCaptureService: FrameCaptureService;
  private imageCompressionService: ImageCompressionService;
  private processedFrameCallback: ProcessedFrameCallback | null = null;
  private errorCallback: PipelineErrorCallback | null = null;
  private isProcessing: boolean = false;
  
  // Statistics tracking
  private stats: PipelineStats = {
    framesProcessed: 0,
    framesErrored: 0,
    averageCompressionRatio: 0,
    lastProcessingTime: 0,
  };

  // Processing queue for async handling
  private processingQueue: Promise<void> = Promise.resolve();

  /**
   * Constructor
   * @param frameCaptureService Instance of FrameCaptureService
   * @param imageCompressionService Instance of ImageCompressionService
   */
  constructor(
    frameCaptureService: FrameCaptureService,
    imageCompressionService: ImageCompressionService
  ) {
    this.frameCaptureService = frameCaptureService;
    this.imageCompressionService = imageCompressionService;
  }

  /**
   * Register callback for processed frames
   * @param callback Function to call when a frame is processed
   */
  public onFrameProcessed(callback: ProcessedFrameCallback): void {
    this.processedFrameCallback = callback;
  }

  /**
   * Register callback for pipeline errors
   * @param callback Function to call when an error occurs
   */
  public onError(callback: PipelineErrorCallback): void {
    this.errorCallback = callback;
  }

  /**
   * Start the frame processing pipeline
   * @param frameRate Desired frame rate (1-10 fps)
   * @param compressionQuality Compression quality (0-1)
   * Requirements: 2.1 - Start frame capture
   * Requirements: 6.3 - Compress frames before transmission
   */
  public start(frameRate: number, compressionQuality: number = 0.7): void {
    if (this.isProcessing) {
      console.warn('Pipeline already running');
      return;
    }

    // Reset statistics
    this.stats = {
      framesProcessed: 0,
      framesErrored: 0,
      averageCompressionRatio: 0,
      lastProcessingTime: 0,
    };

    // Register frame capture callback
    this.frameCaptureService.onFrameCaptured((frame: ImageData) => {
      // Process frame asynchronously to avoid blocking UI
      this.processFrameAsync(frame, compressionQuality);
    });

    // Start frame capture
    this.frameCaptureService.startCapture(frameRate);
    this.isProcessing = true;

    console.info(
      `Frame processing pipeline started: ${frameRate} fps, quality ${compressionQuality}`
    );
  }

  /**
   * Stop the frame processing pipeline
   */
  public stop(): void {
    if (!this.isProcessing) {
      console.warn('Pipeline not running');
      return;
    }

    // Stop frame capture
    this.frameCaptureService.stopCapture();
    this.isProcessing = false;

    console.info('Frame processing pipeline stopped');
    console.info('Pipeline statistics:', this.stats);
  }

  /**
   * Process a frame asynchronously
   * @param frame Captured frame to process
   * @param compressionQuality Compression quality (0-1)
   * Requirements: 2.2 - Async processing to avoid blocking UI thread
   */
  private processFrameAsync(frame: ImageData, compressionQuality: number): void {
    // Chain processing to ensure sequential execution
    // This prevents overwhelming the system with concurrent compression operations
    this.processingQueue = this.processingQueue
      .then(() => this.processFrame(frame, compressionQuality))
      .catch((error) => {
        // Errors are already handled in processFrame, but catch here to prevent
        // unhandled promise rejections from breaking the queue
        console.error('Unhandled error in processing queue:', error);
      });
  }

  /**
   * Process a single frame through the compression pipeline
   * @param frame Captured frame to process
   * @param compressionQuality Compression quality (0-1)
   * Requirements: 2.2 - Encode frames in format compatible with Recognition_API
   * Requirements: 6.3 - Compress frames before transmission
   */
  private async processFrame(
    frame: ImageData,
    compressionQuality: number
  ): Promise<void> {
    const startTime = Date.now();

    try {
      // Compress and resize frame using ImageCompressionService
      // This combines both operations for optimal performance
      const compressedImage = await this.imageCompressionService.resizeAndCompress(
        frame,
        compressionQuality
      );

      const processingTime = Date.now() - startTime;

      // Update statistics
      this.updateStats(frame, compressedImage, processingTime);

      // Emit processed frame via callback.
      // The original frame (ImageData) goes out of scope here and is eligible for GC,
      // satisfying Requirement 6.3 — image data is released after compression.
      if (this.processedFrameCallback) {
        this.processedFrameCallback(compressedImage);
      }

      console.debug(
        `Frame processed in ${processingTime}ms, ` +
        `compression ratio: ${this.calculateCompressionRatio(frame, compressedImage).toFixed(2)}`
      );
    } catch (error) {
      // Handle compression errors
      this.handleError(error, frame);
    }
  }

  /**
   * Handle pipeline errors
   * @param error Error that occurred
   * @param frame Frame that caused the error
   * Requirements: 2.2 - Error handling for compression failures
   */
  private handleError(error: unknown, frame: ImageData): void {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const pipelineError = new Error(
      `Frame processing failed: ${errorMessage} (frame: ${frame.uri})`
    );

    console.error('Pipeline error:', pipelineError);

    // Update error statistics
    this.stats.framesErrored++;

    // Emit error via callback
    if (this.errorCallback) {
      this.errorCallback(pipelineError);
    }

    // Continue processing despite errors (don't stop the pipeline)
  }

  /**
   * Update pipeline statistics
   * @param originalFrame Original captured frame
   * @param compressedImage Compressed image
   * @param processingTime Processing time in milliseconds
   */
  private updateStats(
    originalFrame: ImageData,
    compressedImage: CompressedImage,
    processingTime: number
  ): void {
    this.stats.framesProcessed++;
    this.stats.lastProcessingTime = processingTime;

    // Calculate compression ratio
    const compressionRatio = this.calculateCompressionRatio(
      originalFrame,
      compressedImage
    );

    // Update average compression ratio (running average)
    this.stats.averageCompressionRatio =
      (this.stats.averageCompressionRatio * (this.stats.framesProcessed - 1) +
        compressionRatio) /
      this.stats.framesProcessed;
  }

  /**
   * Calculate compression ratio
   * @param originalFrame Original frame
   * @param compressedImage Compressed image
   * @returns Compression ratio (original size / compressed size)
   */
  private calculateCompressionRatio(
    originalFrame: ImageData,
    compressedImage: CompressedImage
  ): number {
    // Estimate original size (assuming 24-bit RGB)
    const originalSize = originalFrame.width * originalFrame.height * 3;
    const compressedSize = compressedImage.size;

    return originalSize / compressedSize;
  }

  /**
   * Get pipeline statistics
   * @returns Current pipeline statistics
   */
  public getStats(): PipelineStats {
    return { ...this.stats };
  }

  /**
   * Check if pipeline is currently processing
   * @returns True if pipeline is active
   */
  public isActive(): boolean {
    return this.isProcessing;
  }

  /**
   * Cleanup resources
   */
  public cleanup(): void {
    this.stop();
    this.processedFrameCallback = null;
    this.errorCallback = null;
  }
}
