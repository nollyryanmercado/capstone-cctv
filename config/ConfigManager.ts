/**
 * ConfigManager
 * 
 * Responsibilities:
 * - Load configuration from config.json file
 * - Validate configuration parameters
 * - Provide type-safe access to configuration values
 * - Handle configuration errors gracefully
 * 
 * Requirements: 10.1, 10.3
 */

import Constants from 'expo-constants';

/**
 * Application configuration interface
 * Requirements: 10.1 - Configuration structure
 */
export interface AppConfig {
  apiEndpoint: string;
  authToken: string;
  frameRate: number;           // 1-10 fps
  compressionQuality: number;  // 0-1
  recognitionEnabled: boolean;
  requestTimeout: number;      // milliseconds
  maxRetries: number;
}

/**
 * Configuration validation error
 */
export class ConfigValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigValidationError';
  }
}

/**
 * Default configuration values
 */
const DEFAULT_CONFIG: AppConfig = {
  apiEndpoint: 'https://api.example.com',
  authToken: '',
  frameRate: 5,
  compressionQuality: 0.7,
  recognitionEnabled: true,
  requestTimeout: 5000,
  maxRetries: 2,
};

/**
 * ConfigManager class
 * 
 * Manages application configuration loading and validation
 */
export class ConfigManager {
  private config: AppConfig | null = null;

  /**
   * Load configuration from config.json file
   * Requirements: 10.1 - Read Recognition_API endpoint URL from configuration file
   * @returns Promise resolving to validated configuration
   */
  public async loadConfig(): Promise<AppConfig> {
    try {
      // Load config.json using expo-constants
      // In development, this will load from the project root
      // In production, this should be bundled with the app
      const configData = await this.loadConfigFile();

      // Validate and merge with defaults
      const validatedConfig = this.validateConfig(configData);
      
      this.config = validatedConfig;
      console.info('Configuration loaded successfully:', {
        apiEndpoint: validatedConfig.apiEndpoint,
        frameRate: validatedConfig.frameRate,
        compressionQuality: validatedConfig.compressionQuality,
        recognitionEnabled: validatedConfig.recognitionEnabled,
        requestTimeout: validatedConfig.requestTimeout,
        maxRetries: validatedConfig.maxRetries,
      });

      return validatedConfig;
    } catch (error) {
      console.error('Failed to load configuration:', error);
      
      // Fall back to default configuration
      console.warn('Using default configuration');
      this.config = DEFAULT_CONFIG;
      return DEFAULT_CONFIG;
    }
  }

  /**
   * Load configuration file
   * @returns Promise resolving to raw configuration data
   */
  private async loadConfigFile(): Promise<Partial<AppConfig>> {
    try {
      // Attempt to load config.json from the project
      // Note: In a real app, you might use expo-constants or AsyncStorage
      // For now, we'll import it directly
      const configModule = require('../../config.json');
      return configModule as Partial<AppConfig>;
    } catch (error) {
      console.warn('Could not load config.json, using defaults');
      return {};
    }
  }

  /**
   * Validate configuration parameters
   * Requirements: 10.3 - Configuration validation (frame rate 1-10 fps, quality 0-1)
   * @param configData Raw configuration data
   * @returns Validated configuration
   * @throws ConfigValidationError if validation fails
   */
  private validateConfig(configData: Partial<AppConfig>): AppConfig {
    const config: AppConfig = {
      ...DEFAULT_CONFIG,
      ...configData,
    };

    const errors: string[] = [];

    // Validate API endpoint
    if (!config.apiEndpoint || typeof config.apiEndpoint !== 'string') {
      errors.push('apiEndpoint must be a non-empty string');
    } else if (!this.isValidUrl(config.apiEndpoint)) {
      errors.push('apiEndpoint must be a valid URL');
    }

    // Validate auth token
    if (typeof config.authToken !== 'string') {
      errors.push('authToken must be a string');
    }

    // Validate frame rate (1-10 fps)
    if (typeof config.frameRate !== 'number') {
      errors.push('frameRate must be a number');
    } else if (config.frameRate < 1 || config.frameRate > 10) {
      errors.push('frameRate must be between 1 and 10 fps');
    }

    // Validate compression quality (0-1)
    if (typeof config.compressionQuality !== 'number') {
      errors.push('compressionQuality must be a number');
    } else if (config.compressionQuality < 0 || config.compressionQuality > 1) {
      errors.push('compressionQuality must be between 0 and 1');
    }

    // Validate recognition enabled
    if (typeof config.recognitionEnabled !== 'boolean') {
      errors.push('recognitionEnabled must be a boolean');
    }

    // Validate request timeout
    if (typeof config.requestTimeout !== 'number') {
      errors.push('requestTimeout must be a number');
    } else if (config.requestTimeout <= 0) {
      errors.push('requestTimeout must be positive');
    }

    // Validate max retries
    if (typeof config.maxRetries !== 'number') {
      errors.push('maxRetries must be a number');
    } else if (config.maxRetries < 0) {
      errors.push('maxRetries must be non-negative');
    }

    // Throw error if validation failed
    if (errors.length > 0) {
      throw new ConfigValidationError(
        `Configuration validation failed:\n${errors.map(e => `  - ${e}`).join('\n')}`
      );
    }

    return config;
  }

  /**
   * Validate URL format
   * @param url URL string to validate
   * @returns True if URL is valid
   */
  private isValidUrl(url: string): boolean {
    try {
      const urlObj = new URL(url);
      return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
    } catch {
      return false;
    }
  }

  /**
   * Get current configuration
   * @returns Current configuration or null if not loaded
   */
  public getConfig(): AppConfig | null {
    return this.config;
  }

  /**
   * Get configuration value by key
   * @param key Configuration key
   * @returns Configuration value
   * @throws Error if configuration not loaded
   */
  public get<K extends keyof AppConfig>(key: K): AppConfig[K] {
    if (!this.config) {
      throw new Error('Configuration not loaded. Call loadConfig() first.');
    }
    return this.config[key];
  }

  /**
   * Update configuration value
   * @param key Configuration key
   * @param value New value
   * @throws ConfigValidationError if validation fails
   */
  public set<K extends keyof AppConfig>(key: K, value: AppConfig[K]): void {
    if (!this.config) {
      throw new Error('Configuration not loaded. Call loadConfig() first.');
    }

    // Create updated config for validation
    const updatedConfig = {
      ...this.config,
      [key]: value,
    };

    // Validate updated configuration
    const validatedConfig = this.validateConfig(updatedConfig);
    
    // Update configuration
    this.config = validatedConfig;
    console.info(`Configuration updated: ${key} = ${value}`);
  }

  /**
   * Reset configuration to defaults
   */
  public reset(): void {
    this.config = { ...DEFAULT_CONFIG };
    console.info('Configuration reset to defaults');
  }

  /**
   * Check if configuration is loaded
   * @returns True if configuration is loaded
   */
  public isLoaded(): boolean {
    return this.config !== null;
  }
}

/**
 * Singleton instance of ConfigManager
 */
export const configManager = new ConfigManager();

/**
 * Load configuration on app startup
 * Requirements: 10.1 - Load configuration on app startup
 * @returns Promise resolving to configuration
 */
export async function loadAppConfig(): Promise<AppConfig> {
  return await configManager.loadConfig();
}

/**
 * Get current configuration
 * @returns Current configuration
 * @throws Error if configuration not loaded
 */
export function getAppConfig(): AppConfig {
  const config = configManager.getConfig();
  if (!config) {
    throw new Error('Configuration not loaded. Call loadAppConfig() first.');
  }
  return config;
}
