/**
 * Event Listener Service
 * 
 * Listens for server events via WebSocket and triggers notifications
 */

import { notificationService } from './NotificationService';

export interface ServerEvent {
  type: 'recording_saved' | 'person_detected' | 'system_alert';
  data: any;
  timestamp: number;
}

export class EventListenerService {
  private ws: WebSocket | null = null;
  private reconnectInterval: NodeJS.Timeout | null = null;
  private isActive = false;
  private apiEndpoint: string;
  private authToken: string;

  constructor(apiEndpoint: string, authToken: string) {
    this.apiEndpoint = apiEndpoint;
    this.authToken = authToken;
  }

  /**
   * Start listening for server events
   */
  async start(): Promise<void> {
    if (this.isActive) return;

    this.isActive = true;
    await this.connect();
  }

  /**
   * Stop listening for server events
   */
  stop(): void {
    this.isActive = false;
    
    if (this.reconnectInterval) {
      clearInterval(this.reconnectInterval);
      this.reconnectInterval = null;
    }

    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  /**
   * Connect to server WebSocket
   */
  private async connect(): Promise<void> {
    if (!this.isActive) return;

    try {
      const wsProto = this.apiEndpoint.startsWith('https') ? 'wss' : 'ws';
      const base = this.apiEndpoint.replace(/^https?/, wsProto);
      const wsUrl = `${base}/api/v1/ws/mobile-events?token=${encodeURIComponent(this.authToken)}`;

      console.log('Connecting to event stream:', wsUrl);

      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log('Event listener connected');
        
        // Register as mobile client
        this.ws?.send(JSON.stringify({
          type: 'register',
          clientType: 'mobile',
          deviceInfo: {
            platform: 'mobile',
            timestamp: Date.now()
          }
        }));

        // Clear reconnect interval on successful connection
        if (this.reconnectInterval) {
          clearInterval(this.reconnectInterval);
          this.reconnectInterval = null;
        }
      };

      this.ws.onmessage = (event) => {
        try {
          const serverEvent: ServerEvent = JSON.parse(event.data);
          this.handleServerEvent(serverEvent);
        } catch (error) {
          console.error('Failed to parse server event:', error);
        }
      };

      this.ws.onerror = (error) => {
        console.error('Event listener error:', error);
      };

      this.ws.onclose = () => {
        console.log('Event listener disconnected');
        this.ws = null;

        // Auto-reconnect if still active
        if (this.isActive && !this.reconnectInterval) {
          this.reconnectInterval = setInterval(() => {
            console.log('Attempting to reconnect event listener...');
            this.connect();
          }, 5000); // Retry every 5 seconds
        }
      };

    } catch (error) {
      console.error('Failed to connect event listener:', error);
      
      // Retry connection
      if (this.isActive && !this.reconnectInterval) {
        this.reconnectInterval = setInterval(() => {
          this.connect();
        }, 5000);
      }
    }
  }

  /**
   * Handle incoming server events
   */
  private async handleServerEvent(event: ServerEvent): Promise<void> {
    console.log('Received server event:', event);

    switch (event.type) {
      case 'recording_saved':
        await this.handleRecordingEvent(event.data);
        break;

      case 'person_detected':
        await this.handleDetectionEvent(event.data);
        break;

      case 'system_alert':
        await this.handleSystemEvent(event.data);
        break;

      default:
        console.log('Unknown event type:', event.type);
    }
  }

  /**
   * Handle recording saved event
   */
  private async handleRecordingEvent(data: any): Promise<void> {
    const { filename, persons, trigger, duration } = data;
    
    // Only notify for auto recordings (not manual)
    if (trigger && trigger.startsWith('auto')) {
      await notificationService.notifyRecording(filename, persons || []);
    }
  }

  /**
   * Handle person detection event
   */
  private async handleDetectionEvent(data: any): Promise<void> {
    const { name, confidence, isRegistered } = data;
    
    // Only notify for significant detections (high confidence)
    if (confidence && confidence > 0.7) {
      await notificationService.notifyDetection(name, isRegistered);
    }
  }

  /**
   * Handle system event
   */
  private async handleSystemEvent(data: any): Promise<void> {
    const { title, message } = data;
    await notificationService.notifySystem(title, message);
  }

  /**
   * Check if service is active
   */
  isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }
}