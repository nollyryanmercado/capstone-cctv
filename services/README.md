# Services

This directory contains service classes that provide core functionality for the facial recognition camera application.

## FrameCaptureService

The `FrameCaptureService` class manages frame capture from the device camera with configurable frame rates and automatic throttling.

### Features

- **Configurable Frame Rate**: Supports frame rates from 1-10 fps
- **Automatic Throttling**: Limits transmission to maximum 5 fps to manage bandwidth and API load
- **Hardware Optimization**: Ensures minimum 10 fps capture from camera hardware
- **Callback Mechanism**: Emits captured frames via callback for processing
- **Error Handling**: Continues capturing despite individual frame errors
- **Resource Management**: Proper cleanup of intervals and references

### Usage

```typescript
import { FrameCaptureService } from './services/FrameCaptureService';
import { CameraView } from 'expo-camera';

// Create service instance
const captureService = new FrameCaptureService();

// Set camera reference
const cameraRef = useRef<CameraView>(null);
captureService.setCameraRef(cameraRef);

// Register callback for captured frames
captureService.onFrameCaptured((frame) => {
  console.log('Frame captured:', frame);
  // Process frame (e.g., send to API)
});

// Start capturing at 5 fps
captureService.startCapture(5);

// Stop capturing
captureService.stopCapture();

// Cleanup when done
captureService.cleanup();
```

### API Reference

#### `setCameraRef(cameraRef: React.RefObject<CameraView>): void`
Set the camera reference for frame capture.

#### `onFrameCaptured(callback: FrameCaptureCallback): void`
Register a callback function to be called when a frame is captured.

#### `startCapture(frameRate: number): void`
Start capturing frames at the specified frame rate (1-10 fps).
- Validates frame rate range
- Automatically throttles to maximum 5 fps if needed
- Ensures minimum 10 fps hardware capture rate

#### `stopCapture(): void`
Stop capturing frames and clear the capture interval.

#### `captureFrame(): Promise<ImageData>`
Capture a single frame from the camera.
- Returns: Promise resolving to ImageData with uri, width, height, and format
- Throws: Error if camera reference not set or capture fails

#### `isActive(): boolean`
Check if frame capture is currently active.

#### `getFrameRate(): number`
Get the current frame rate setting in fps.

#### `cleanup(): void`
Clean up resources, stop capture, and clear references.

### Requirements Satisfied

- **Requirement 1.5**: Configurable frame rate (1-10 fps) with minimum 10 fps hardware capture
- **Requirement 2.1**: Frame capture and emission mechanism
- **Requirement 2.5**: Frame rate throttling to maximum 5 fps

### Testing

Comprehensive unit tests are provided in `FrameCaptureService.test.ts`:
- Frame rate configuration and validation
- Frame rate throttling
- Frame capture functionality
- Callback mechanism
- Start/stop behavior
- Error handling
- Resource cleanup

Run tests:
```bash
npm test services/FrameCaptureService.test.ts
```
