# Audio Support in WebRTC

## Overview

Audio support has been added to the WebRTC video streaming system. The camera page now captures and transmits audio along with video, and the monitor page receives and plays the audio stream.

---

## Features

### ✅ Audio Capture (Camera Page)
- Microphone audio is captured along with video
- Audio is transmitted via WebRTC peer connection
- Uses browser's `getUserMedia` API with `audio: true`

### ✅ Audio Playback (Monitor Page)
- Audio is received and played automatically
- Volume control slider (0-100%)
- Mute/Unmute button
- Audio indicator in stats panel
- Volume persists across mute/unmute

---

## User Controls

### Monitor Page Controls

**Mute Button** (🔊 Mute / 🔇 Unmute)
- Click to toggle audio on/off
- Located in the video card header
- Shows current state

**Volume Slider**
- Range: 0-100%
- Located next to mute button
- Real-time volume adjustment
- Setting to 0 automatically mutes

**Audio Indicator**
- Located in Stats panel
- 🔇 = No audio / Disconnected
- 🔊 = Audio active (green)

---

## Technical Details

### Camera Page Changes (`web/index.html`)

```javascript
// Audio enabled in getUserMedia
const constraints = {
  video: { ... },
  audio: true  // ← Audio capture enabled
};
```

### Monitor Page Changes (`web/monitor.html`)

1. **Video Element**
   - No `muted` attribute (audio plays by default)
   - `autoplay` and `playsinline` enabled

2. **Audio Controls**
   ```javascript
   // Mute toggle
   function toggleMute() { ... }
   
   // Volume control
   function changeVolume(value) {
     video.volume = value / 100;
   }
   ```

3. **Audio Track Detection**
   ```javascript
   pc.ontrack = (event) => {
     if (event.track.kind === 'audio') {
       // Update audio indicator
     }
   }
   ```

---

## Browser Compatibility

### Supported Browsers
- ✅ Chrome/Edge (Chromium) - Full support
- ✅ Firefox - Full support
- ✅ Safari - Full support (iOS 11+)
- ✅ Opera - Full support

### Requirements
- Microphone permission required on camera page
- Speaker/audio output on monitor page
- HTTPS or localhost (WebRTC requirement)

---

## Usage

### Starting with Audio

1. **Camera Page:**
   ```
   1. Open: https://192.168.1.9:8000/web/
   2. Grant microphone permission when prompted
   3. Click "Start Camera"
   4. Audio + video streaming starts
   ```

2. **Monitor Page:**
   ```
   1. Open: https://192.168.1.9:8000/web/monitor.html
   2. Click "Connect"
   3. Audio plays automatically when connected
   4. Use controls to adjust volume or mute
   ```

---

## Troubleshooting

### No Audio on Monitor

**Check:**
1. Camera page has microphone permission
2. Monitor page volume is not at 0
3. Monitor page is not muted (check button)
4. System audio is not muted
5. Audio indicator shows 🔊 (green)

**Solutions:**
- Refresh camera page and grant mic permission
- Check browser console for errors
- Verify audio track in browser DevTools (Media tab)
- Try different browser

### Audio Choppy or Delayed

**Causes:**
- Network latency
- CPU overload
- Bandwidth limitations

**Solutions:**
- Check network connection
- Close other applications
- Reduce video quality if needed
- Use wired connection instead of WiFi

### Echo or Feedback

**Cause:**
- Monitor audio playing back into camera microphone

**Solutions:**
- Use headphones on monitor side
- Mute monitor when camera is nearby
- Reduce monitor volume
- Use separate rooms for camera and monitor

### Microphone Permission Denied

**Solution:**
1. Click lock icon in browser address bar
2. Allow microphone access
3. Refresh page
4. Click "Start Camera" again

---

## Audio Quality Settings

### Default Settings
- Sample rate: Browser default (typically 48kHz)
- Channels: Mono or Stereo (browser decides)
- Codec: Opus (WebRTC default)
- Bitrate: Adaptive (based on network)

### Customization (Optional)

To customize audio quality, modify camera page constraints:

```javascript
const constraints = {
  video: { ... },
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
    sampleRate: 48000,
    channelCount: 1  // Mono for lower bandwidth
  }
};
```

---

## Security & Privacy

### Permissions
- Microphone access required on camera page
- User must explicitly grant permission
- Permission can be revoked anytime

### Privacy Considerations
- Audio is transmitted peer-to-peer (WebRTC)
- No server-side recording by default
- Audio only transmitted when camera is active
- Mute button provides instant privacy

### Best Practices
- Only grant mic permission to trusted pages
- Use mute when not speaking
- Be aware of surroundings when audio is active
- Check audio indicator to confirm state

---

## Mobile Support

### Mobile Browser
- ✅ Audio works in mobile browsers
- ✅ Same controls available
- ⚠️ May require user interaction to start audio

### Mobile App (React Native)
- ✅ Audio supported via WebView
- ✅ Uses HTTP server (port 8888)
- ⚠️ May have platform-specific limitations

---

## API Reference

### JavaScript Functions

**toggleMute()**
- Toggles audio mute state
- Updates button text
- Logs action

**changeVolume(value)**
- Sets volume (0-100)
- Parameters: `value` (number, 0-100)
- Auto-mutes if value is 0

### HTML Elements

**#remote-video**
- Video element with audio
- Properties: `volume`, `muted`

**#mute-btn**
- Mute toggle button
- Text: "🔊 Mute" or "🔇 Unmute"

**#volume-slider**
- Range input (0-100)
- Real-time volume control

**#s-audio**
- Audio status indicator
- Values: "🔇" (off) or "🔊" (on)

---

## Testing

### Quick Test

1. Start system: `start-all.bat`
2. Open camera page, grant mic permission
3. Open monitor page in another tab
4. Speak into microphone
5. Verify audio plays on monitor
6. Test mute button
7. Test volume slider

### Verification Checklist

- [ ] Microphone permission granted
- [ ] Audio indicator shows 🔊 (green)
- [ ] Audio plays on monitor
- [ ] Mute button works
- [ ] Volume slider works
- [ ] No echo or feedback
- [ ] Audio quality acceptable
- [ ] Multiple monitors receive audio

---

## Performance Impact

### Bandwidth
- Audio adds ~32-64 kbps per connection
- Minimal compared to video (~500-2000 kbps)
- Opus codec is very efficient

### CPU
- Negligible CPU impact
- Audio encoding/decoding is lightweight
- No impact on detection performance

### Latency
- Audio latency: ~50-200ms
- Similar to video latency
- Acceptable for monitoring use case

---

## Future Enhancements (Optional)

Possible improvements for production use:

1. **Audio Recording**
   - Save audio to file
   - Sync with video recording

2. **Two-Way Audio**
   - Monitor can speak back to camera
   - Intercom functionality

3. **Audio Analysis**
   - Sound level meter
   - Noise detection
   - Speech recognition

4. **Advanced Controls**
   - Equalizer
   - Noise gate
   - Compression

---

## Summary

✅ **Audio support is now fully functional!**

- Camera captures and transmits audio
- Monitor receives and plays audio
- User controls: mute, volume, indicator
- Works across all platforms
- No additional setup required

**Ready to use!** 🎉

---

*Last Updated: April 26, 2026*
