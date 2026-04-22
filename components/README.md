# CameraModule Component

## Overview

The `CameraModule` component is responsible for managing device camera access, handling permissions, and displaying the live camera preview for the facial recognition camera application.

## Features

- **Automatic Permission Request**: Automatically requests camera permissions when the component mounts
- **Permission State Handling**: Handles all permission states (granted, denied, restricted, undetermined)
- **Error Messages**: Displays user-friendly error messages when camera access is denied
- **Platform Instructions**: Provides platform-specific instructions for enabling camera permissions
- **Live Camera Preview**: Displays live camera feed when permissions are granted

## Requirements Implemented

- **Requirement 1.1**: Requests camera permission from the device when the app launches
- **Requirement 1.2**: Displays error message explaining that camera access is required when permission is denied

## Usage

```tsx
import { CameraModule } from './components/CameraModule';

function App() {
  const handlePermissionGranted = () => {
    console.log('Camera permission granted');
  };

  const handlePermissionDenied = () => {
    console.log('Camera permission denied');
  };

  return (
    <CameraModule
      onPermissionGranted={handlePermissionGranted}
      onPermissionDenied={handlePermissionDenied}
    />
  );
}
```

## Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `onPermissionGranted` | `() => void` | No | Callback invoked when camera permission is granted |
| `onPermissionDenied` | `() => void` | No | Callback invoked when camera permission is denied |

## Permission States

The component handles the following permission states:

1. **Granted**: Camera permission is granted - displays live camera preview
2. **Denied**: Camera permission is denied - displays error message with instructions
3. **Restricted**: Camera access is restricted (iOS) - displays error message
4. **Undetermined**: Permission status is being loaded - displays loading message

## Error Handling

When camera permission is denied, the component displays:

- Error title: "Camera Access Required"
- Error message explaining why camera access is needed
- Platform-specific instructions for enabling camera permissions in device settings

### iOS Instructions
```
Settings → Privacy & Security → Camera → Facial Recognition Camera
```

### Android Instructions
```
Settings → Apps → Facial Recognition Camera → Permissions → Camera
```

## Implementation Details

- Uses `expo-camera`'s `useCameraPermissions` hook for permission management
- Uses `CameraView` component for displaying the camera preview
- Automatically requests permissions on mount if `canAskAgain` is true
- Handles permission request errors gracefully with try-catch blocks
- Logs errors to console for debugging purposes

## Testing

To test the component:

1. **Permission Granted**: Grant camera permission when prompted - should display camera preview
2. **Permission Denied**: Deny camera permission - should display error message with instructions
3. **Permission Restricted**: Test on iOS with restricted camera access - should display error message
4. **Re-request Permission**: Deny permission, then enable in settings and return to app - should display camera preview

## Next Steps

Future enhancements for this component (implemented in subsequent tasks):

- Camera initialization and lifecycle management (Task 2.2)
- Camera preview controls (start, stop, release)
- Foreground/background transition handling
- Camera initialization error handling
