# Task 4 Checkpoint - Camera Functionality Testing Guide

## Overview
This guide will help you verify that the camera functionality works correctly on both iOS and Android platforms.

## Prerequisites
- Physical iOS device (iOS 13.0+) OR iOS Simulator
- Physical Android device (Android 8.0+) OR Android Emulator
- Expo Go app installed on physical devices (optional, for quick testing)
- OR development build capability (for full testing)

## Testing Checklist

### Part 1: iOS Testing

#### Setup
1. **Start the development server:**
   ```bash
   npm start
   ```

2. **Choose your testing method:**
   - **Option A (Quick):** Scan QR code with Expo Go app on physical iOS device
   - **Option B (Full):** Run on iOS Simulator: Press `i` in the terminal or run `npm run ios`

#### Test Cases for iOS

- [ ] **TC1.1: Initial Permission Request**
  - Launch the app for the first time
  - Verify permission dialog appears asking for camera access
  - **Expected:** System permission dialog with app name and camera usage description

- [ ] **TC1.2: Permission Granted Flow**
  - Tap "Allow" on the permission dialog
  - **Expected:** 
    - Camera preview appears full-screen
    - Green status indicator at top shows "Camera Active"
    - Front camera is active (you should see yourself)

- [ ] **TC1.3: Permission Denied Flow**
  - If already granted, uninstall and reinstall the app
  - Launch app and tap "Don't Allow" on permission dialog
  - **Expected:**
    - Error screen appears with red status indicator
    - Error message: "Camera Access Required"
    - Instructions shown for enabling camera in iOS Settings
    - No camera preview visible

- [ ] **TC1.4: Camera Preview Quality**
  - With camera active, check the preview
  - **Expected:**
    - Smooth video preview (no lag or stuttering)
    - Preview fills the entire screen
    - Status indicator visible at top

- [ ] **TC1.5: Background/Foreground Transition**
  - With camera active, press home button (or swipe up) to background the app
  - Wait 2-3 seconds
  - Return to the app
  - **Expected:**
    - Camera releases when backgrounded
    - Camera reinitializes when returning to foreground
    - Yellow "Initializing camera..." status appears briefly
    - Camera becomes active again with green status

- [ ] **TC1.6: Screen Size Compatibility**
  - Test on different iOS devices if available (iPhone SE, iPhone 14, iPhone 14 Pro Max)
  - **Expected:**
    - UI adapts to different screen sizes
    - Status indicator remains visible
    - Error messages are readable and properly formatted

### Part 2: Android Testing

#### Setup
1. **Start the development server** (if not already running):
   ```bash
   npm start
   ```

2. **Choose your testing method:**
   - **Option A (Quick):** Scan QR code with Expo Go app on physical Android device
   - **Option B (Full):** Run on Android Emulator: Press `a` in the terminal or run `npm run android`

#### Test Cases for Android

- [ ] **TC2.1: Initial Permission Request**
  - Launch the app for the first time
  - Verify permission dialog appears asking for camera access
  - **Expected:** Android system permission dialog

- [ ] **TC2.2: Permission Granted Flow**
  - Tap "Allow" on the permission dialog
  - **Expected:** 
    - Camera preview appears full-screen
    - Green status indicator at top shows "Camera Active"
    - Front camera is active

- [ ] **TC2.3: Permission Denied Flow**
  - If already granted, uninstall and reinstall the app
  - Launch app and tap "Deny" on permission dialog
  - **Expected:**
    - Error screen appears with red status indicator
    - Error message: "Camera Access Required"
    - Instructions shown for enabling camera in Android Settings
    - No camera preview visible

- [ ] **TC2.4: Permission Denied Permanently**
  - Deny permission and check "Don't ask again"
  - **Expected:**
    - Error screen with instructions to enable in Settings
    - App handles this gracefully without crashing

- [ ] **TC2.5: Camera Preview Quality**
  - With camera active, check the preview
  - **Expected:**
    - Smooth video preview (no lag or stuttering)
    - Preview fills the entire screen
    - Status indicator visible at top

- [ ] **TC2.6: Background/Foreground Transition**
  - With camera active, press home button to background the app
  - Wait 2-3 seconds
  - Return to the app
  - **Expected:**
    - Camera releases when backgrounded
    - Camera reinitializes when returning to foreground
    - Yellow "Initializing camera..." status appears briefly
    - Camera becomes active again with green status

- [ ] **TC2.7: Screen Size Compatibility**
  - Test on different Android devices if available (small phone, tablet)
  - **Expected:**
    - UI adapts to different screen sizes (4-7 inches)
    - Status indicator remains visible
    - Error messages are readable and properly formatted

### Part 3: Cross-Platform Verification

- [ ] **TC3.1: Consistent Behavior**
  - Compare iOS and Android behavior
  - **Expected:** Both platforms show similar UI and behavior

- [ ] **TC3.2: Error Handling**
  - Test error scenarios on both platforms
  - **Expected:** Clear, helpful error messages on both platforms

- [ ] **TC3.3: Performance**
  - Check app responsiveness on both platforms
  - **Expected:** No lag, smooth transitions, quick camera initialization

## How to Run Tests

### Starting the App

1. **Install dependencies** (if not already done):
   ```bash
   npm install
   ```

2. **Start Expo development server**:
   ```bash
   npm start
   ```

3. **Run on specific platform**:
   - iOS: Press `i` in terminal or run `npm run ios`
   - Android: Press `a` in terminal or run `npm run android`
   - Web (not recommended for camera testing): Press `w` or run `npm run web`

### Testing with Physical Devices

1. Install Expo Go app from App Store (iOS) or Google Play (Android)
2. Ensure your device is on the same WiFi network as your computer
3. Scan the QR code shown in the terminal or Expo Dev Tools
4. App will load on your device

### Testing with Emulators/Simulators

**iOS Simulator:**
- Requires macOS with Xcode installed
- Camera simulation may be limited (shows test pattern instead of real camera)
- Permission flows work normally

**Android Emulator:**
- Requires Android Studio with emulator configured
- Camera simulation available (can use webcam or virtual scene)
- Permission flows work normally

## Known Limitations

1. **iOS Simulator Camera:** May show a test pattern instead of real camera feed
2. **Android Emulator Camera:** May require additional configuration to use webcam
3. **Expo Go Limitations:** Some native features may behave differently than in production builds

## Troubleshooting

### Issue: "Camera permission not working"
- **Solution:** Uninstall and reinstall the app to reset permissions

### Issue: "Camera preview is black"
- **Solution:** 
  - Check if another app is using the camera
  - Restart the app
  - Check device camera settings

### Issue: "App crashes on launch"
- **Solution:**
  - Check terminal for error messages
  - Ensure all dependencies are installed: `npm install`
  - Clear cache: `expo start -c`

### Issue: "Cannot connect to development server"
- **Solution:**
  - Ensure device and computer are on same WiFi network
  - Check firewall settings
  - Try using tunnel mode: `expo start --tunnel`

## Reporting Results

After completing the tests, document:

1. **Platforms Tested:**
   - [ ] iOS (version: _____) - Device: _____
   - [ ] Android (version: _____) - Device: _____

2. **Test Results:**
   - Total test cases: 17
   - Passed: _____
   - Failed: _____
   - Blocked: _____

3. **Issues Found:**
   - List any bugs or unexpected behavior
   - Include screenshots if possible
   - Note severity (Critical, High, Medium, Low)

4. **Overall Assessment:**
   - [ ] Camera functionality works as expected on both platforms
   - [ ] Permission flows work correctly on both platforms
   - [ ] Ready to proceed to Phase 2 (Frame Capture and Compression)

## Next Steps

Once testing is complete and all critical issues are resolved:
1. Document test results
2. Mark Task 4 as complete
3. Proceed to Phase 2: Task 5 (Implement FrameCaptureService)

---

**Requirements Validated:**
- Requirement 1.1: Camera permission request ✓
- Requirement 1.2: Permission denied handling ✓
- Requirement 1.3: Camera initialization ✓
- Requirement 1.4: Live camera preview ✓
- Requirement 6.1: Release camera when backgrounded ✓
- Requirement 6.2: Reinitialize when returning to foreground ✓
- Requirement 7.1: Camera initialization error handling ✓
- Requirement 8.1: iOS 13.0+ compatibility ✓
- Requirement 8.2: Android 8.0+ compatibility ✓
- Requirement 8.3: Expo camera API usage ✓
- Requirement 8.4: Platform-specific permission flows ✓
- Requirement 8.5: Screen size compatibility (4-7 inches) ✓
