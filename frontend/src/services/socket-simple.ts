// services/socket-simple.ts - Simplified Real-time Socket.IO Client Service
import { io, Socket } from 'socket.io-client';

class SocketService {
  private socket: Socket | null = null;
  private isConnected = false;
  private userId?: string;
  private userType?: 'tourist' | 'police';

  connect(userId?: string, userType: 'tourist' | 'police' = 'tourist') {
    if (this.socket?.connected) {
      console.log('Socket already connected');
      return;
    }

    this.userId = userId;
    this.userType = userType;

    const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';
    
    this.socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      timeout: 20000,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    this.socket.on('connect', () => {
      console.log('🔌 Connected to Socket.IO server');
      this.isConnected = true;
      
      // Join appropriate room
      if (userId) {
        this.socket?.emit('join_room', { userType, userId });
      }
    });

    this.socket.on('disconnect', () => {
      console.log('🔌 Disconnected from Socket.IO server');
      this.isConnected = false;
    });

    this.socket.on('connect_error', (error) => {
      console.error('❌ Socket.IO connection error:', error);
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }

  // Location Updates
  sendLocationUpdate(data: {
    userId: string;
    latitude: number;
    longitude: number;
    timestamp: Date;
  }) {
    if (this.socket?.connected) {
      this.socket.emit('location_update', data);
      console.log('📍 Location update sent:', data);
    }
  }

  onLocationUpdate(callback: (data: any) => void) {
    this.socket?.on('real_time_location', callback);
  }

  // Alert System
  triggerAlert(data: {
    userId: string;
    type: 'panic' | 'geo-fence' | 'anomaly';
    latitude: number;
    longitude: number;
    severity?: string;
  }) {
    if (this.socket?.connected) {
      this.socket.emit('trigger_alert', data);
      console.log('🚨 Alert triggered:', data);
    }
  }

  onNewAlert(callback: (data: any) => void) {
    this.socket?.on('new_alert', callback);
  }

  onAlertConfirmed(callback: (data: any) => void) {
    this.socket?.on('alert_confirmed', callback);
  }

  // Dashboard Data
  requestDashboardData() {
    if (this.socket?.connected) {
      this.socket.emit('get_dashboard_data');
    }
  }

  onDashboardData(callback: (data: any) => void) {
    this.socket?.on('dashboard_data', callback);
  }

  // Real-time Updates
  onTouristLocationUpdate(callback: (data: any) => void) {
    this.socket?.on('tourist_location_update', callback);
  }

  onLiveMapUpdate(callback: (data: any) => void) {
    this.socket?.on('live_map_update', callback);
  }

  onHeatmapUpdate(callback: (data: any) => void) {
    this.socket?.on('heatmap_data_update', callback);
  }

  onIncidentUpdate(callback: (data: any) => void) {
    this.socket?.on('incident_markers_update', callback);
  }

  // Utility methods
  isSocketConnected(): boolean {
    return this.isConnected && this.socket?.connected === true;
  }

  getSocket(): Socket | null {
    return this.socket;
  }

  getUserId(): string | undefined {
    return this.userId;
  }

  getUserType(): 'tourist' | 'police' | undefined {
    return this.userType;
  }

  // Remove event listeners
  removeAllListeners() {
    this.socket?.removeAllListeners();
  }

  removeListener(event: string) {
    this.socket?.off(event);
  }
}

// Create singleton instance
const socketService = new SocketService();
export default socketService;