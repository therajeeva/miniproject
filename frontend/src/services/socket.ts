// services/socket.ts - Real-time Socket.IO Service
import { io, Socket } from 'socket.io-client';
import { Alert, LocationLog, SafetyScore } from '@/types/api';

class SocketService {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;

  connect(token?: string): void {
    const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

    this.socket = io(SOCKET_URL, {
      auth: {
        token: token || localStorage.getItem('authToken'),
      },
      transports: ['websocket', 'polling'],
      timeout: 20000,
      forceNew: true,
    });

    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('✅ Connected to server');
      this.reconnectAttempts = 0;
      this.emit('user_online', { timestamp: new Date().toISOString() });
    });

    this.socket.on('disconnect', (reason) => {
      console.log('❌ Disconnected from server:', reason);
      if (reason === 'io server disconnect') {
        // Server initiated disconnect, try to reconnect
        this.handleReconnect();
      }
    });

    this.socket.on('connect_error', (error) => {
      console.error('❌ Connection error:', error);
      this.handleReconnect();
    });

    this.socket.on('error', (error) => {
      console.error('❌ Socket error:', error);
    });

    // Authentication events
    this.socket.on('authenticated', (data) => {
      console.log('✅ Authenticated:', data);
    });

    this.socket.on('unauthorized', (error) => {
      console.error('❌ Authentication failed:', error);
      localStorage.removeItem('authToken');
      window.location.href = '/login';
    });
  }

  private handleReconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`🔄 Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);
      
      setTimeout(() => {
        this.socket?.connect();
      }, this.reconnectDelay * this.reconnectAttempts);
    } else {
      console.error('❌ Max reconnection attempts reached');
    }
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  // Emit events to server
  emit(event: string, data: unknown): void {
    if (this.socket?.connected) {
      this.socket.emit(event, data);
    } else {
      console.warn('⚠️ Socket not connected, cannot emit event:', event);
    }
  }

  // Listen for events from server with proper typing
  on<T = unknown>(event: string, callback: (data: T) => void): void {
    if (this.socket) {
      this.socket.on(event, callback);
    }
  }

  // Remove event listeners
  off<T = unknown>(event: string, callback?: (data: T) => void): void {
    if (this.socket) {
      if (callback) {
        this.socket.off(event, callback);
      } else {
        this.socket.off(event);
      }
    }
  }

  // Specific event handlers for tourist safety system
  
  // Alert events
  onAlert(callback: (alert: Alert) => void): void {
    this.on<Alert>('new_alert', callback);
  }

  onAlertUpdate(callback: (alert: Alert) => void): void {
    this.on<Alert>('alert_updated', callback);
  }

  // Location events
  onLocationUpdate(callback: (location: LocationLog) => void): void {
    this.on<LocationLog>('location_update', callback);
  }

  onTouristLocationUpdate(callback: (data: { touristId: string; location: LocationLog }) => void): void {
    this.on<{ touristId: string; location: LocationLog }>('tourist_location_update', callback);
  }

  // Safety score events
  onSafetyScoreUpdate(callback: (score: SafetyScore) => void): void {
    this.on<SafetyScore>('safety_score_update', callback);
  }

  // User status events
  onUserStatusChange(callback: (data: { userId: string; status: 'online' | 'offline' }) => void): void {
    this.on<{ userId: string; status: 'online' | 'offline' }>('user_status_change', callback);
  }

  // Police events
  onPoliceAssignment(callback: (data: { alertId: string; policeId: string }) => void): void {
    this.on<{ alertId: string; policeId: string }>('police_assigned', callback);
  }

  onPoliceResponse(callback: (data: { alertId: string; response: string }) => void): void {
    this.on<{ alertId: string; response: string }>('police_response', callback);
  }

  // Emergency events
  onEmergencyAlert(callback: (alert: Alert) => void): void {
    this.on<Alert>('emergency_alert', callback);
  }

  onMassAlert(callback: (data: { type: string; message: string; area: { lat: number; lng: number; radius: number } }) => void): void {
    this.on<{ type: string; message: string; area: { lat: number; lng: number; radius: number } }>('mass_alert', callback);
  }

  // Tourism events
  onItineraryUpdate(callback: (data: { itineraryId: string; status: string }) => void): void {
    this.on<{ itineraryId: string; status: string }>('itinerary_updated', callback);
  }

  onDigitalIdUpdate(callback: (data: { digitalIdId: string; status: string }) => void): void {
    this.on<{ digitalIdId: string; status: string }>('digital_id_updated', callback);
  }

  // Join/Leave rooms for targeted updates
  joinRoom(roomName: string): void {
    this.emit('join_room', { room: roomName });
  }

  leaveRoom(roomName: string): void {
    this.emit('leave_room', { room: roomName });
  }

  // Tourist-specific rooms
  joinTouristRoom(touristId: string): void {
    this.joinRoom(`tourist_${touristId}`);
  }

  joinPoliceRoom(policeId: string): void {
    this.joinRoom(`police_${policeId}`);
  }

  // Area-based rooms for location updates
  joinAreaRoom(lat: number, lng: number, radius: number = 1000): void {
    this.emit('join_area', { latitude: lat, longitude: lng, radius });
  }

  // Emergency functions
  triggerPanicAlert(location: { latitude: number; longitude: number }): void {
    this.emit('panic_alert', {
      type: 'panic',
      severity: 'critical',
      location,
      timestamp: new Date().toISOString(),
    });
  }

  sendLocationUpdate(location: {
    latitude: number;
    longitude: number;
    accuracy?: number;
    speed?: number;
    heading?: number;
  }): void {
    this.emit('location_update', {
      ...location,
      timestamp: new Date().toISOString(),
    });
  }

  sendPoliceResponse(alertId: string, response: string): void {
    this.emit('police_response', {
      alertId,
      response,
      timestamp: new Date().toISOString(),
    });
  }

  // Connection status
  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  getConnectionState(): string {
    if (!this.socket) return 'disconnected';
    return this.socket.connected ? 'connected' : 'connecting';
  }
}

// Create singleton instance
const socketService = new SocketService();

export default socketService;