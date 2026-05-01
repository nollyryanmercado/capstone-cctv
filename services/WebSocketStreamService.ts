/**
 * WebSocketStreamService - Real-time video streaming with WebSockets
 * Provides ultra-fast video processing with persistent connection
 */

export interface StreamFace {
  name: string;
  confidence: number;
  bounding_box: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface StreamTrackedObject {
  track_id: number;
  bounding_box: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  name: string | null;
  confidence: number | null;
  has_face: boolean;
  face_bounding_box: {
    x: number;
    y: number;
    width: number;
    height: number;
  } | null;
}

export interface StreamPose {
  pose: Array<{
    x: number;
    y: number;
    z: number;
    visibility: number;
  }> | null;
  action: string;
  confidence: number;
}

export interface WebSocketStreamResult {
  faces: StreamFace[];
  tracked_objects?: StreamTrackedObject[];
  pose: StreamPose;
  message: string;
  processing_time_ms: number;
  frame_count: number;
  fps: number;
}

export class WebSocketStreamService {
  private websocket: WebSocket | null = null;
  private apiEndpoint: string;
  private authToken: string;
  private clientId: string;
  private sourceName: string;
  private isStreaming: boolean;
  private isConnected = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private onResultCallback?: (result: WebSocketStreamResult) => void;
  private onStatusCallback?: (status: string) => void;

  constructor(apiEndpoint: string, authToken: string, sourceName: string = "Phone", isStreaming: boolean = false) {
    this.apiEndpoint = apiEndpoint.replace('http://', 'ws://').replace('https://', 'wss://');
    this.authToken = authToken;
    this.sourceName = sourceName;
    this.isStreaming = isStreaming;
    this.clientId = `client_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    console.log('WebSocketStreamService initialized:', {
      sourceName: this.sourceName,
      isStreaming: this.isStreaming,
      clientId: this.clientId
    });
  }

  public async connect(): Promise<boolean> {
    return new Promise((resolve, reject) => {
      try {
        const wsUrl = `${this.apiEndpoint}/api/v1/ws/recognition/${this.clientId}?token=${encodeURIComponent(this.authToken)}&source_name=${encodeURIComponent(this.sourceName)}&is_streaming=${this.isStreaming}`;
        console.log('Connecting to WebSocket:', wsUrl);
        
        this.websocket = new WebSocket(wsUrl);

        this.websocket.onopen = () => {
          console.log('WebSocket connected successfully');
          this.isConnected = true;
          this.reconnectAttempts = 0;
          this.onStatusCallback?.('Connected');
          resolve(true);
        };

        this.websocket.onmessage = (event) => {
          try {
            const result: WebSocketStreamResult = JSON.parse(event.data);
            this.onResultCallback?.(result);
          } catch (error) {
            console.error('Error parsing WebSocket message:', error);
          }
        };

        this.websocket.onclose = (event) => {
          console.log('WebSocket closed:', event.code, event.reason);
          this.isConnected = false;
          this.onStatusCallback?.('Disconnected');
          
          // Auto-reconnect if not intentionally closed
          if (event.code !== 1000 && this.reconnectAttempts < this.maxReconnectAttempts) {
            this.scheduleReconnect();
          }
        };

        this.websocket.onerror = (error) => {
          console.error('WebSocket error:', error);
          this.onStatusCallback?.('Error');
          reject(error);
        };

        // Connection timeout
        setTimeout(() => {
          if (!this.isConnected) {
            this.websocket?.close();
            reject(new Error('WebSocket connection timeout'));
          }
        }, 5000);

      } catch (error) {
        console.error('Error creating WebSocket:', error);
        reject(error);
      }
    });
  }

  private scheduleReconnect(): void {
    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1); // Exponential backoff
    
    console.log(`Scheduling reconnect attempt ${this.reconnectAttempts} in ${delay}ms`);
    this.onStatusCallback?.(`Reconnecting in ${delay/1000}s...`);
    
    setTimeout(() => {
      if (!this.isConnected) {
        this.connect().catch(error => {
          console.error('Reconnect failed:', error);
        });
      }
    }, delay);
  }

  public async sendFrame(frameData: ArrayBuffer): Promise<void> {
    if (!this.websocket || !this.isConnected || this.websocket.readyState !== WebSocket.OPEN) {
      throw new Error('WebSocket not connected');
    }

    try {
      this.websocket.send(frameData);
    } catch (error) {
      console.error('Error sending frame:', error);
      throw error;
    }
  }

  public onResult(callback: (result: WebSocketStreamResult) => void): void {
    this.onResultCallback = callback;
  }

  public onStatus(callback: (status: string) => void): void {
    this.onStatusCallback = callback;
  }

  public disconnect(): void {
    if (this.websocket) {
      this.isConnected = false;
      this.websocket.close(1000, 'Client disconnect');
      this.websocket = null;
    }
  }

  public get connected(): boolean {
    return this.isConnected && this.websocket?.readyState === WebSocket.OPEN;
  }

  public get connectionState(): string {
    if (!this.websocket) return 'Not initialized';
    
    switch (this.websocket.readyState) {
      case WebSocket.CONNECTING: return 'Connecting';
      case WebSocket.OPEN: return 'Connected';
      case WebSocket.CLOSING: return 'Closing';
      case WebSocket.CLOSED: return 'Closed';
      default: return 'Unknown';
    }
  }
}