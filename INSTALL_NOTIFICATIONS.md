# Install Notification Dependencies

To enable push notifications in the mobile app, you need to install the required Expo packages.

## Installation Commands

Run these commands in your project root:

```bash
# Install expo-notifications for push notifications
npx expo install expo-notifications

# Install expo-device for device detection
npx expo install expo-device
```

## Alternative Installation

If you prefer using npm directly:

```bash
npm install expo-notifications expo-device
```

## Package.json Dependencies

Add these to your `package.json` dependencies:

```json
{
  "dependencies": {
    "expo-notifications": "~0.27.6",
    "expo-device": "~5.9.3"
  }
}
```

## App Configuration

Add notification configuration to your `app.json`:

```json
{
  "expo": {
    "plugins": [
      [
        "expo-notifications",
        {
          "icon": "./assets/notification-icon.png",
          "color": "#00d4ff",
          "sounds": ["./assets/notification-sound.wav"]
        }
      ]
    ],
    "notification": {
      "icon": "./assets/notification-icon.png",
      "color": "#00d4ff"
    }
  }
}
```

## Testing

After installation:

1. **Start the API server**: `start-all.bat`
2. **Run the mobile app**: `npx expo start`
3. **Test on physical device** (notifications don't work in simulator)
4. **Grant notification permissions** when prompted
5. **Trigger detections** to see notifications

## Notification Types

The app will send notifications for:

- 📹 **New Auto Recordings** - When recordings are automatically saved
- ✅ **Registered Person Detected** - When known person is identified  
- ❓ **Unknown Person Detected** - When unregistered person is detected
- 🔔 **System Alerts** - Connection status and system events

## Troubleshooting

**No notifications appearing:**
- Check device notification settings
- Ensure app has notification permissions
- Test on physical device (not simulator)
- Check API server is running on port 8080

**Notifications not working:**
- Verify WebSocket connection to `/api/v1/ws/mobile-events`
- Check console logs for connection errors
- Ensure authentication token is valid

**Performance issues:**
- Notifications are throttled (10 second cooldown per person)
- Only high confidence detections (>75%) trigger notifications
- Background processing is optimized for battery life