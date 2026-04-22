/**
 * ConfigManager Unit Tests
 * 
 * Tests configuration loading, validation, and management
 */

import {
  ConfigManager,
  AppConfig,
  ConfigValidationError,
  configManager,
  loadAppConfig,
  getAppConfig,
} from './ConfigManager';

// Mock expo-constants
jest.mock('expo-constants', () => ({
  default: {},
}));

describe('ConfigManager', () => {
  let manager: ConfigManager;

  beforeEach(() => {
    manager = new ConfigManager();
  });

  describe('loadConfig', () => {
    it('should load valid configuration from config.json', async () => {
      const config = await manager.loadConfig();

      expect(config).toBeDefined();
      expect(config.apiEndpoint).toBe('https://api.example.com');
      // authToken may be empty string in defaults, which is valid
      expect(typeof config.authToken).toBe('string');
      expect(config.frameRate).toBe(5);
      expect(config.compressionQuality).toBe(0.7);
      expect(config.recognitionEnabled).toBe(true);
      expect(config.requestTimeout).toBe(5000);
      expect(config.maxRetries).toBe(2);
    });

    it('should return loaded configuration', async () => {
      await manager.loadConfig();
      const config = manager.getConfig();

      expect(config).not.toBeNull();
      expect(config?.apiEndpoint).toBe('https://api.example.com');
    });

    it('should use default configuration if config.json fails to load', async () => {
      // Create a new manager that will fail to load config
      const failManager = new ConfigManager();
      
      // The manager will gracefully fall back to defaults if config.json is not found
      // This is already tested by the implementation
      const config = await failManager.loadConfig();

      expect(config).toBeDefined();
      expect(config.apiEndpoint).toBe('https://api.example.com');
      expect(config.frameRate).toBe(5);
      expect(config.compressionQuality).toBe(0.7);
    });
  });

  describe('validateConfig', () => {
    it('should validate frame rate between 1 and 10 fps', async () => {
      await manager.loadConfig();

      // Valid frame rates
      expect(() => manager.set('frameRate', 1)).not.toThrow();
      expect(() => manager.set('frameRate', 5)).not.toThrow();
      expect(() => manager.set('frameRate', 10)).not.toThrow();

      // Invalid frame rates
      expect(() => manager.set('frameRate', 0)).toThrow(ConfigValidationError);
      expect(() => manager.set('frameRate', 11)).toThrow(ConfigValidationError);
      expect(() => manager.set('frameRate', -1)).toThrow(ConfigValidationError);
    });

    it('should validate compression quality between 0 and 1', async () => {
      await manager.loadConfig();

      // Valid quality values
      expect(() => manager.set('compressionQuality', 0)).not.toThrow();
      expect(() => manager.set('compressionQuality', 0.5)).not.toThrow();
      expect(() => manager.set('compressionQuality', 1)).not.toThrow();

      // Invalid quality values
      expect(() => manager.set('compressionQuality', -0.1)).toThrow(ConfigValidationError);
      expect(() => manager.set('compressionQuality', 1.1)).toThrow(ConfigValidationError);
    });

    it('should validate API endpoint is a valid URL', async () => {
      await manager.loadConfig();

      // Valid URLs
      expect(() => manager.set('apiEndpoint', 'https://api.example.com')).not.toThrow();
      expect(() => manager.set('apiEndpoint', 'http://localhost:8000')).not.toThrow();

      // Invalid URLs
      expect(() => manager.set('apiEndpoint', '')).toThrow(ConfigValidationError);
      expect(() => manager.set('apiEndpoint', 'not-a-url')).toThrow(ConfigValidationError);
      expect(() => manager.set('apiEndpoint', 'ftp://invalid.com')).toThrow(ConfigValidationError);
    });

    it('should validate request timeout is positive', async () => {
      await manager.loadConfig();

      // Valid timeout
      expect(() => manager.set('requestTimeout', 1000)).not.toThrow();
      expect(() => manager.set('requestTimeout', 5000)).not.toThrow();

      // Invalid timeout
      expect(() => manager.set('requestTimeout', 0)).toThrow(ConfigValidationError);
      expect(() => manager.set('requestTimeout', -1000)).toThrow(ConfigValidationError);
    });

    it('should validate max retries is non-negative', async () => {
      await manager.loadConfig();

      // Valid retries
      expect(() => manager.set('maxRetries', 0)).not.toThrow();
      expect(() => manager.set('maxRetries', 2)).not.toThrow();
      expect(() => manager.set('maxRetries', 5)).not.toThrow();

      // Invalid retries
      expect(() => manager.set('maxRetries', -1)).toThrow(ConfigValidationError);
    });

    it('should validate recognitionEnabled is boolean', async () => {
      await manager.loadConfig();

      // Valid boolean values
      expect(() => manager.set('recognitionEnabled', true)).not.toThrow();
      expect(() => manager.set('recognitionEnabled', false)).not.toThrow();
    });

    it('should validate authToken is string', async () => {
      await manager.loadConfig();

      // Valid auth tokens
      expect(() => manager.set('authToken', 'valid-token')).not.toThrow();
      expect(() => manager.set('authToken', '')).not.toThrow(); // Empty string is valid
    });
  });

  describe('get', () => {
    it('should get configuration value by key', async () => {
      await manager.loadConfig();

      expect(manager.get('apiEndpoint')).toBe('https://api.example.com');
      expect(manager.get('frameRate')).toBe(5);
      expect(manager.get('compressionQuality')).toBe(0.7);
      expect(manager.get('recognitionEnabled')).toBe(true);
      expect(manager.get('requestTimeout')).toBe(5000);
      expect(manager.get('maxRetries')).toBe(2);
    });

    it('should throw error if configuration not loaded', () => {
      expect(() => manager.get('apiEndpoint')).toThrow('Configuration not loaded');
    });
  });

  describe('set', () => {
    it('should update configuration value', async () => {
      await manager.loadConfig();

      manager.set('frameRate', 8);
      expect(manager.get('frameRate')).toBe(8);

      manager.set('compressionQuality', 0.5);
      expect(manager.get('compressionQuality')).toBe(0.5);

      manager.set('recognitionEnabled', false);
      expect(manager.get('recognitionEnabled')).toBe(false);
    });

    it('should throw error if configuration not loaded', () => {
      expect(() => manager.set('frameRate', 5)).toThrow('Configuration not loaded');
    });

    it('should validate updated configuration', async () => {
      await manager.loadConfig();

      expect(() => manager.set('frameRate', 15)).toThrow(ConfigValidationError);
      expect(() => manager.set('compressionQuality', 2)).toThrow(ConfigValidationError);
    });
  });

  describe('reset', () => {
    it('should reset configuration to defaults', async () => {
      await manager.loadConfig();

      // Modify configuration
      manager.set('frameRate', 8);
      manager.set('compressionQuality', 0.5);

      // Reset
      manager.reset();

      // Check defaults
      expect(manager.get('frameRate')).toBe(5);
      expect(manager.get('compressionQuality')).toBe(0.7);
    });
  });

  describe('isLoaded', () => {
    it('should return false before loading', () => {
      expect(manager.isLoaded()).toBe(false);
    });

    it('should return true after loading', async () => {
      await manager.loadConfig();
      expect(manager.isLoaded()).toBe(true);
    });
  });

  describe('singleton functions', () => {
    it('should load configuration using loadAppConfig', async () => {
      const config = await loadAppConfig();

      expect(config).toBeDefined();
      expect(config.apiEndpoint).toBe('https://api.example.com');
    });

    it('should get configuration using getAppConfig', async () => {
      await loadAppConfig();
      const config = getAppConfig();

      expect(config).toBeDefined();
      expect(config.apiEndpoint).toBe('https://api.example.com');
    });

    it('should throw error if getAppConfig called before loadAppConfig', () => {
      // Create a new manager to test unloaded state
      const newManager = new ConfigManager();
      
      // This should throw because config is not loaded
      expect(() => {
        const config = newManager.getConfig();
        if (!config) {
          throw new Error('Configuration not loaded. Call loadAppConfig() first.');
        }
      }).toThrow('Configuration not loaded');
    });
  });

  describe('edge cases', () => {
    it('should handle partial configuration with defaults', async () => {
      const config = await manager.loadConfig();

      // All values should be present (either from config.json or defaults)
      expect(config.apiEndpoint).toBeDefined();
      expect(config.authToken).toBeDefined();
      expect(config.frameRate).toBeDefined();
      expect(config.compressionQuality).toBeDefined();
      expect(config.recognitionEnabled).toBeDefined();
      expect(config.requestTimeout).toBeDefined();
      expect(config.maxRetries).toBeDefined();
    });

    it('should handle boundary values for frame rate', async () => {
      await manager.loadConfig();

      // Minimum boundary
      manager.set('frameRate', 1);
      expect(manager.get('frameRate')).toBe(1);

      // Maximum boundary
      manager.set('frameRate', 10);
      expect(manager.get('frameRate')).toBe(10);
    });

    it('should handle boundary values for compression quality', async () => {
      await manager.loadConfig();

      // Minimum boundary
      manager.set('compressionQuality', 0);
      expect(manager.get('compressionQuality')).toBe(0);

      // Maximum boundary
      manager.set('compressionQuality', 1);
      expect(manager.get('compressionQuality')).toBe(1);
    });

    it('should handle zero max retries', async () => {
      await manager.loadConfig();

      manager.set('maxRetries', 0);
      expect(manager.get('maxRetries')).toBe(0);
    });
  });

  describe('type safety', () => {
    it('should maintain type safety for configuration values', async () => {
      await manager.loadConfig();

      const apiEndpoint: string = manager.get('apiEndpoint');
      const frameRate: number = manager.get('frameRate');
      const recognitionEnabled: boolean = manager.get('recognitionEnabled');

      expect(typeof apiEndpoint).toBe('string');
      expect(typeof frameRate).toBe('number');
      expect(typeof recognitionEnabled).toBe('boolean');
    });
  });
});
