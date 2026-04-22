# Configuration Management System

This module provides centralized configuration management for the facial recognition camera application.

## Overview

The configuration management system loads and validates application settings from a `config.json` file at the project root. It provides type-safe access to configuration values and ensures all settings meet validation requirements.

## Features

- **Type-safe configuration**: TypeScript interface ensures compile-time type checking
- **Validation**: Automatic validation of configuration values on load and update
- **Default values**: Falls back to sensible defaults if config file is missing
- **Singleton pattern**: Single shared configuration instance across the application
- **Runtime updates**: Configuration can be updated at runtime with validation

## Configuration File

Create a `config.json` file at the project root:

```json
{
  "apiEndpoint": "https://api.example.com",
  "authToken": "your-auth-token-here",
  "frameRate": 5,
  "compressionQuality": 0.7,
  "recognitionEnabled": true,
  "requestTimeout": 5000,
  "maxRetries": 2
}
```

### Configuration Parameters

| Parameter | Type | Range/Format | Description |
|-----------|------|--------------|-------------|
| `apiEndpoint` | string | Valid HTTP/HTTPS URL | Recognition API endpoint URL |
| `authToken` | string | Any string | Authentication token for API requests |
| `frameRate` | number | 1-10 fps | Frame capture rate (frames per second) |
| `compressionQuality` | number | 0-1 | Image compression quality (0=lowest, 1=highest) |
| `recognitionEnabled` | boolean | true/false | Enable/disable facial recognition processing |
| `requestTimeout` | number | > 0 milliseconds | API request timeout duration |
| `maxRetries` | number | ≥ 0 | Maximum number of retry attempts for failed requests |

## Usage

### Loading Configuration on App Startup

```typescript
import { loadAppConfig } from './config';

// In your app initialization (e.g., App.tsx)
async function initializeApp() {
  try {
    const config = await loadAppConfig();
    console.log('Configuration loaded:', config);
  } catch (error) {
    console.error('Failed to load configuration:', error);
  }
}
```

### Accessing Configuration Values

```typescript
import { getAppConfig } from './config';

// Get the entire configuration object
const config = getAppConfig();
console.log('API Endpoint:', config.apiEndpoint);
console.log('Frame Rate:', config.frameRate);

// Or use the config manager directly
import { configManager } from './config';

const apiEndpoint = configManager.get('apiEndpoint');
const frameRate = configManager.get('frameRate');
```

### Updating Configuration at Runtime

```typescript
import { configManager } from './config';

// Update a single configuration value
configManager.set('frameRate', 8);
configManager.set('recognitionEnabled', false);

// Values are validated automatically
try {
  configManager.set('frameRate', 15); // Throws ConfigValidationError (out of range)
} catch (error) {
  console.error('Invalid configuration:', error.message);
}
```

### Resetting to Defaults

```typescript
import { configManager } from './config';

// Reset all configuration to default values
configManager.reset();
```

### Checking if Configuration is Loaded

```typescript
import { configManager } from './config';

if (configManager.isLoaded()) {
  console.log('Configuration is ready');
} else {
  console.log('Configuration not loaded yet');
}
```

## Validation Rules

The configuration manager automatically validates all values:

### Frame Rate
- Must be a number between 1 and 10 (inclusive)
- Represents frames per second for camera capture

### Compression Quality
- Must be a number between 0 and 1 (inclusive)
- 0 = lowest quality (maximum compression)
- 1 = highest quality (minimum compression)
- Default: 0.7 (70% quality)

### API Endpoint
- Must be a valid HTTP or HTTPS URL
- Cannot be empty

### Request Timeout
- Must be a positive number (> 0)
- Specified in milliseconds
- Default: 5000ms (5 seconds)

### Max Retries
- Must be a non-negative number (≥ 0)
- 0 = no retries
- Default: 2 retries

### Recognition Enabled
- Must be a boolean value (true or false)

### Auth Token
- Must be a string (can be empty)

## Error Handling

### ConfigValidationError

Thrown when configuration validation fails:

```typescript
import { ConfigValidationError } from './config';

try {
  configManager.set('frameRate', 15);
} catch (error) {
  if (error instanceof ConfigValidationError) {
    console.error('Validation failed:', error.message);
  }
}
```

### Missing Configuration File

If `config.json` is not found, the system automatically falls back to default values and logs a warning:

```
Could not load config.json, using defaults
Configuration loaded successfully: { ... default values ... }
```

## Default Configuration

If no `config.json` file is provided, the following defaults are used:

```typescript
{
  apiEndpoint: 'https://api.example.com',
  authToken: '',
  frameRate: 5,
  compressionQuality: 0.7,
  recognitionEnabled: true,
  requestTimeout: 5000,
  maxRetries: 2
}
```

## Integration with Other Services

### FrameCaptureService

```typescript
import { getAppConfig } from './config';
import { FrameCaptureService } from './services/FrameCaptureService';

const config = getAppConfig();
const frameCaptureService = new FrameCaptureService();

// Use configured frame rate
frameCaptureService.startCapture(config.frameRate);
```

### ImageCompressionService

```typescript
import { getAppConfig } from './config';
import { ImageCompressionService } from './services/ImageCompressionService';

const config = getAppConfig();
const compressionService = new ImageCompressionService();

// Use configured compression quality
const compressed = await compressionService.compressImage(
  image,
  config.compressionQuality
);
```

### RecognitionAPIClient

```typescript
import { getAppConfig } from './config';
import { RecognitionAPIClient } from './services/RecognitionAPIClient';

const config = getAppConfig();
const apiClient = new RecognitionAPIClient();

// Configure API client with settings
apiClient.setEndpoint(config.apiEndpoint);
apiClient.setAuthToken(config.authToken);
apiClient.setTimeout(config.requestTimeout);
apiClient.setMaxRetries(config.maxRetries);
```

## Testing

The configuration manager includes comprehensive unit tests covering:

- Configuration loading from file
- Validation of all parameters
- Default value fallback
- Runtime updates
- Error handling
- Type safety

Run tests:

```bash
npm test -- config/ConfigManager.test.ts
```

## Requirements Traceability

This implementation satisfies the following requirements:

- **Requirement 10.1**: Read Recognition_API endpoint URL from configuration file
- **Requirement 10.3**: Allow configuration of frame capture rate between 1 and 10 frames per second

## Architecture

The configuration management system follows these design principles:

1. **Singleton Pattern**: Single shared instance via `configManager`
2. **Fail-Safe**: Falls back to defaults if config file is missing
3. **Type Safety**: TypeScript interfaces ensure compile-time checking
4. **Validation**: Runtime validation prevents invalid configurations
5. **Immutability**: Configuration updates create new validated instances

## Future Enhancements

Potential improvements for future versions:

- Persist configuration changes to file
- Support for environment-specific configs (dev, staging, prod)
- Configuration hot-reloading
- Encrypted storage for sensitive values (auth tokens)
- Remote configuration management
- Configuration schema versioning
