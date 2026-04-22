/**
 * Services Module
 * 
 * Exports all service classes for the facial recognition camera application
 */

export { FrameCaptureService } from './FrameCaptureService';
export type { ImageData, FrameCaptureCallback } from './FrameCaptureService';

export { ImageCompressionService } from './ImageCompressionService';
export type { CompressedImage } from './ImageCompressionService';

export { FrameProcessingPipeline } from './FrameProcessingPipeline';
export type { ProcessedFrameCallback, PipelineErrorCallback, PipelineStats } from './FrameProcessingPipeline';

export { RecognitionAPIClient } from './RecognitionAPIClient';
export type { RecognitionResult, DetectedFace, FaceLocation } from './RecognitionAPIClient';
