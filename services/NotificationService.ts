/**
 * Notification Service for Mobile App
 * 
 * Handles push notifications for:
 * - New auto recordings saved
 * - Person detections (registered/unknown)
 * - System events
 */

import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

export interface NotificationData {
  type: 'recording' | 'detection' | 'system';
  title: string;
  body: string;
  data?: any;
}

export class NotificationService {
  private static instance: NotificationService;
  private expoPushToken: string | null = null;
  private isInitialized = false;

  private constructor() {}

  static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  /**
   * Initialize notification service
   */
  async initialize(): Promise<boolean> {
    if (this.isInitialized) return true;

    try {
      // Configure notifications
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: true,
        }),
      });

      // Request permissions
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.warn('Notification permission not granted');
        return false;
      }

      // Get push token for physical device
      if (Device.isDevice) {
        try {
          const token = (await Notifications.getExpoPushTokenAsync()).data;
          this.expoPushToken = token;
          console.log('Expo push token:', token);
        } catch (error) {
          console.warn('Failed to get push token:', error);
        }
      } else {
        console.log('Must use physical device for push notifications');
      }

      this.isInitialized = true;
      return true;
    } catch (error) {
      console.error('Failed to initialize notifications:', error);
      return false;
    }
  }

  /**
   * Show local notification
   */
  async showNotification(notification: NotificationData): Promise<void> {
    if (!this.isInitialized) {
      await this.initialize();
    }

    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: notification.title,
          body: notification.body,
          data: notification.data || {},
          sound: true,
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: null, // Show immediately
      });

      console.log('Notification sent:', notification.title);
    } catch (error) {
      console.error('Failed to show notification:', error);
    }
  }

  /**
   * Show recording notification
   */
  async notifyRecording(filename: string, persons: string[] = []): Promise<void> {
    const personText = persons.length > 0 
      ? `Detected: ${persons.join(', ')}`
      : 'Person detected';

    await this.showNotification({
      type: 'recording',
      title: '📹 New Recording Saved',
      body: `${personText} - ${filename}`,
      data: { filename, persons, timestamp: Date.now() }
    });
  }

  /**
   * Show detection notification
   */
  async notifyDetection(personName: string, isRegistered: boolean): Promise<void> {
    const icon = isRegistered ? '✅' : '❓';
    const status = isRegistered ? 'Authorized' : 'Unknown';
    
    await this.showNotification({
      type: 'detection',
      title: `${icon} Person ${status}`,
      body: `${personName} detected on camera`,
      data: { personName, isRegistered, timestamp: Date.now() }
    });
  }

  /**
   * Show system notification
   */
  async notifySystem(title: string, message: string): Promise<void> {
    await this.showNotification({
      type: 'system',
      title: `🔔 ${title}`,
      body: message,
      data: { timestamp: Date.now() }
    });
  }

  /**
   * Get push token for server registration
   */
  getPushToken(): string | null {
    return this.expoPushToken;
  }

  /**
   * Clear all notifications
   */
  async clearAllNotifications(): Promise<void> {
    await Notifications.dismissAllNotificationsAsync();
  }

  /**
   * Set notification badge count
   */
  async setBadgeCount(count: number): Promise<void> {
    await Notifications.setBadgeCountAsync(count);
  }
}

// Export singleton instance
export const notificationService = NotificationService.getInstance();