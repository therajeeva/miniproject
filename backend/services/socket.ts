import { Server as SocketIOServer, Socket } from 'socket.io';
import { Server as HTTPServer } from 'http';
import jwt from 'jsonwebtoken';
import { User, PoliceUser } from '../models';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  userType?: 'tourist' | 'police';
  role?: string;
  region?: string;
}

// Enhanced interface for location updates
interface LocationUpdate {
  touristId: string;
  latitude: number;
  longitude: number;
  timestamp: Date;
  accuracy?: number;
  speed?: number;
  heading?: number;
  altitude?: number;
}

// Enhanced interface for alert notifications
interface AlertNotification {
  alertId: string;
  touristId: string;
  type: string;
  severity: string;
  location: {
    latitude: number;
    longitude: number;
  };
  timestamp: Date;
  metadata?: any;
}

// Interface for panic alerts
interface PanicAlert {
  alertId: string;
  touristId: string;
  touristName: string;
  location: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  timestamp: Date;
  severity: 'critical';
  emergencyContacts?: Array<{
    name: string;
    phone: string;
    relationship: string;
  }>;
  metadata?: {
    batteryLevel?: number;
    networkSignal?: number;
    lastKnownSafeLocation?: {
      latitude: number;
      longitude: number;
      timestamp: Date;
    };
  };
}

// Interface for geofence alerts
interface GeofenceAlert {
  alertId: string;
  touristId: string;
  touristName: string;
  type: 'geofence_entry' | 'geofence_exit';
  zoneName: string;
  zoneType: 'restricted' | 'dangerous' | 'safe' | 'tourist_zone';
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  location: {
    latitude: number;
    longitude: number;
  };
  timestamp: Date;
  severity: 'low' | 'medium' | 'high' | 'critical';
  autoNotifyPolice: boolean;
}

// Interface for anomaly alerts
interface AnomalyAlert {
  alertId: string;
  touristId: string;
  touristName: string;
  anomalyType: 'movement_pattern' | 'location_anomaly' | 'behavior_anomaly' | 'route_deviation' | 'schedule_deviation';
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  location: {
    latitude: number;
    longitude: number;
  };
  timestamp: Date;
  confidence: number; // 0-1, AI/ML confidence score
  mlModelVersion?: string;
  suggestedActions: string[];
  relatedData?: {
    safetyScore?: number;
    deviationDistance?: number;
    timeDeviation?: number;
    riskFactors?: string[];
  };
}

// Interface for safety score updates
interface SafetyScoreUpdate {
  touristId: string;
  touristName: string;
  previousScore: number;
  currentScore: number;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  riskCategory: string;
  timestamp: Date;
  factors: {
    locationRisk: number;
    behaviorRisk: number;
    environmentalRisk: number;
    historicalRisk: number;
  };
  anomalyFlag: boolean;
  recommendations?: string[];
}

// Interface for map updates
interface MapUpdate {
  updateType: 'tourist_location' | 'police_location' | 'incident_marker' | 'geofence_update' | 'heatmap_update';
  data: any;
  timestamp: Date;
  affectedRegion?: {
    bounds: {
      north: number;
      south: number;
      east: number;
      west: number;
    };
  };
}

// Interface for dashboard widget updates
interface DashboardUpdate {
  widgetType: 'tourist_count' | 'active_alerts' | 'safety_overview' | 'response_metrics' | 'risk_distribution';
  data: any;
  timestamp: Date;
  priority: 'low' | 'medium' | 'high' | 'critical';
}

class SocketService {
  private io: SocketIOServer;
  private connectedUsers: Map<string, AuthenticatedSocket> = new Map();
  private policeUsers: Map<string, AuthenticatedSocket> = new Map();

  constructor(server: HTTPServer) {
    this.io = new SocketIOServer(server, {
      cors: {
        origin: process.env.FRONTEND_URL || "http://localhost:3000",
        methods: ["GET", "POST"],
        credentials: true
      },
      pingTimeout: 60000,
      pingInterval: 25000
    });

    this.setupMiddleware();
    this.setupEventHandlers();
  }

  private setupMiddleware() {
    // Authentication middleware for Socket.io
    this.io.use(async (socket: AuthenticatedSocket, next) => {
      try {
        const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');
        
        if (!token) {
          return next(new Error('Authentication token required'));
        }

        // Verify JWT token
        const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production';
        const decoded: any = jwt.verify(token, JWT_SECRET);

        // Verify user exists and is active
        let user;
        if (decoded.userType === 'tourist') {
          user = await User.findById(decoded.userId).select('-password');
          if (!user || !user.isActive) {
            return next(new Error('Tourist user not found or inactive'));
          }
        } else if (decoded.userType === 'police') {
          user = await PoliceUser.findById(decoded.userId).select('-password');
          if (!user || !user.isActive) {
            return next(new Error('Police user not found or inactive'));
          }
        } else {
          return next(new Error('Invalid user type'));
        }

        // Attach user info to socket
        socket.userId = decoded.userId;
        socket.userType = decoded.userType;
        socket.role = decoded.role;

        next();
      } catch (error) {
        console.error('Socket authentication error:', error);
        next(new Error('Authentication failed'));
      }
    });
  }

  private setupEventHandlers() {
    this.io.on('connection', (socket: AuthenticatedSocket) => {
      console.log(`User connected: ${socket.userId} (${socket.userType})`);

      // Store connected user
      if (socket.userId) {
        this.connectedUsers.set(socket.userId, socket);
        
        if (socket.userType === 'police') {
          this.policeUsers.set(socket.userId, socket);
        }
      }

      // Join user to their own room
      if (socket.userId) {
        socket.join(`user_${socket.userId}`);
        
        if (socket.userType === 'police') {
          socket.join('police_dashboard');
        }
      }

      // Handle location updates from tourists
      socket.on('location_update', (data: LocationUpdate) => {
        this.handleLocationUpdate(socket, data);
      });

      // Handle emergency alerts
      socket.on('emergency_alert', (data: any) => {
        this.handleEmergencyAlert(socket, data);
      });

      // Handle alert acknowledgment (police only)
      socket.on('acknowledge_alert', (data: { alertId: string }) => {
        if (socket.userType === 'police') {
          this.handleAlertAcknowledgment(socket, data.alertId);
        }
      });

      // Handle police location updates for coverage tracking
      socket.on('police_location_update', (data: any) => {
        if (socket.userType === 'police') {
          this.handlePoliceLocationUpdate(socket, data);
        }
      });

      // Handle disconnect
      socket.on('disconnect', () => {
        console.log(`User disconnected: ${socket.userId} (${socket.userType})`);
        
        if (socket.userId) {
          this.connectedUsers.delete(socket.userId);
          
          if (socket.userType === 'police') {
            this.policeUsers.delete(socket.userId);
          }
        }
      });

      // Send connection confirmation
      socket.emit('connected', {
        message: 'Connected to Tourist Safety System',
        userId: socket.userId,
        userType: socket.userType,
        timestamp: new Date()
      });
    });
  }

  private handleLocationUpdate(socket: AuthenticatedSocket, data: LocationUpdate) {
    if (socket.userType !== 'tourist') {
      socket.emit('error', { message: 'Only tourists can send location updates' });
      return;
    }

    // Validate location data
    if (!data.latitude || !data.longitude || !data.timestamp) {
      socket.emit('error', { message: 'Invalid location data' });
      return;
    }

    // Emit location update to police dashboard
    this.io.to('police_dashboard').emit('tourist_location_update', {
      ...data,
      touristId: socket.userId,
      receivedAt: new Date()
    });

    // Acknowledge receipt
    socket.emit('location_update_received', {
      timestamp: new Date(),
      status: 'success'
    });
  }

  private handleEmergencyAlert(socket: AuthenticatedSocket, data: any) {
    if (socket.userType !== 'tourist') {
      socket.emit('error', { message: 'Only tourists can send emergency alerts' });
      return;
    }

    // Broadcast emergency alert to all police users
    this.io.to('police_dashboard').emit('emergency_alert', {
      touristId: socket.userId,
      alertType: 'emergency',
      ...data,
      timestamp: new Date()
    });

    // Send confirmation to tourist
    socket.emit('emergency_alert_sent', {
      message: 'Emergency alert sent to authorities',
      timestamp: new Date()
    });
  }

  private handleAlertAcknowledgment(socket: AuthenticatedSocket, alertId: string) {
    // Broadcast acknowledgment to other police users
    socket.to('police_dashboard').emit('alert_acknowledged', {
      alertId,
      acknowledgedBy: socket.userId,
      timestamp: new Date()
    });
  }

  private handlePoliceLocationUpdate(socket: AuthenticatedSocket, data: any) {
    // Broadcast police location to other police for coordination
    socket.to('police_dashboard').emit('police_location_update', {
      policeUserId: socket.userId,
      ...data,
      timestamp: new Date()
    });
  }

  // Public methods for broadcasting from controllers

  /**
   * Send location update to connected clients
   */
  public broadcastLocationUpdate(locationData: LocationUpdate) {
    // Send to police dashboard
    this.io.to('police_dashboard').emit('tourist_location_update', {
      ...locationData,
      broadcastedAt: new Date()
    });

    // Send to tourist's connected devices
    this.io.to(`user_${locationData.touristId}`).emit('location_processed', {
      status: 'processed',
      timestamp: new Date()
    });
  }

  /**
   * Send alert notification to relevant users
   */
  public broadcastAlert(alertData: AlertNotification) {
    // Send to all police users
    this.io.to('police_dashboard').emit('new_alert', {
      ...alertData,
      broadcastedAt: new Date()
    });

    // Send to tourist if they're connected
    this.io.to(`user_${alertData.touristId}`).emit('alert_created', {
      alertId: alertData.alertId,
      type: alertData.type,
      severity: alertData.severity,
      message: this.getAlertMessage(alertData.type, alertData.severity),
      timestamp: alertData.timestamp
    });
  }

  /**
   * Send safety score update to tourist
   */
  public sendSafetyScoreUpdate(touristId: string, safetyScore: any) {
    this.io.to(`user_${touristId}`).emit('safety_score_update', {
      score: safetyScore.numericScore,
      riskLevel: safetyScore.riskLevel,
      recommendations: safetyScore.recommendations,
      timestamp: safetyScore.timestamp
    });

    // Also send to police dashboard for monitoring
    this.io.to('police_dashboard').emit('tourist_safety_score_update', {
      touristId,
      score: safetyScore.numericScore,
      riskLevel: safetyScore.riskLevel,
      anomalyFlag: safetyScore.anomalyFlag,
      timestamp: safetyScore.timestamp
    });
  }

  /**
   * Send geofence notification to tourist
   */
  public sendGeofenceNotification(touristId: string, zone: any, type: 'entry' | 'exit') {
    this.io.to(`user_${touristId}`).emit('geofence_notification', {
      type,
      zoneName: zone.name,
      riskLevel: zone.riskLevel,
      message: `You have ${type === 'entry' ? 'entered' : 'exited'} ${zone.name} (${zone.riskLevel} risk zone)`,
      specialInstructions: zone.metadata?.specialInstructions,
      timestamp: new Date()
    });
  }

  /**
   * Get user-friendly alert message
   */
  private getAlertMessage(type: string, severity: string): string {
    const messages = {
      'geo-fence': {
        high: 'You have entered a high-risk area. Please exercise extreme caution.',
        medium: 'You have entered a restricted area. Please be aware of your surroundings.',
        low: 'You have entered a monitored zone.'
      },
      'panic': {
        high: 'Emergency alert activated. Help is on the way.',
        medium: 'Emergency alert sent to authorities.',
        low: 'Alert registered.'
      },
      'anomaly': {
        high: 'Unusual activity detected. Please confirm your safety.',
        medium: 'Safety check: Are you okay?',
        low: 'Safety monitoring active.'
      }
    };

    const messageGroup = messages[type as keyof typeof messages];
    if (messageGroup) {
      return messageGroup[severity as keyof typeof messageGroup] || 'Safety alert activated';
    }
    return 'Safety alert activated';
  }

  /**
   * Send alert status update
   */
  public broadcastAlertUpdate(
    alertId: string, 
    status: 'acknowledged' | 'resolved', 
    officerId: string
  ): void {
    if (this.io) {
      // Notify police dashboard
      this.io.to('police').emit('alertUpdate', {
        alertId,
        status,
        officerId,
        timestamp: new Date()
      });

      this.io.to('police_dashboard').emit('alertUpdate', {
        alertId,
        status,
        officerId,
        timestamp: new Date()
      });

      console.log(`📝 Alert ${status} by officer ${officerId}: ${alertId}`);
    }
  }

  /**
   * Send notification update to tourist
   */
  public sendNotificationUpdate(
    touristId: string, 
    notificationData: {
      alertId: string;
      notificationsSent: number;
      emergencyContactsNotified: number;
      timestamp: Date;
    }
  ): void {
    if (this.io) {
      this.io.to(`tourist_${touristId}`).emit('notificationUpdate', {
        ...notificationData,
        message: `Emergency contacts notified successfully`
      });

      console.log(`📱 Notification update sent to tourist: ${touristId}`);
    }
  }

  /**
   * Get connected users count
   */
  public getConnectedUsersCount(): { tourists: number; police: number; total: number } {
    const tourists = Array.from(this.connectedUsers.values()).filter(socket => socket.userType === 'tourist').length;
    const police = this.policeUsers.size;
    
    return {
      tourists,
      police,
      total: tourists + police
    };
  }

  /**
   * Broadcast deviation alert to relevant users
   */
  public broadcastDeviationAlert(deviationData: {
    touristId: string;
    deviationType: string;
    severity: string;
    description: string;
    location: { latitude: number; longitude: number };
    timestamp: Date;
    suggestedAction?: string;
  }) {
    // Send to specific tourist
    this.io.to(`tourist_${deviationData.touristId}`).emit('itinerary_deviation', {
      ...deviationData,
      broadcastedAt: new Date()
    });

    // Send to all police users for monitoring
    this.policeUsers.forEach((socket) => {
      socket.emit('tourist_deviation_alert', {
        ...deviationData,
        broadcastedAt: new Date()
      });
    });

    console.log(`🛣️ Deviation alert broadcast for tourist ${deviationData.touristId}: ${deviationData.deviationType}`);
  }

  /**
   * ====================================================================
   * COMPREHENSIVE REAL-TIME BROADCASTING METHODS FOR POLICE DASHBOARD
   * ====================================================================
   */

  /**
   * Broadcast PANIC ALERT with highest priority
   * Triggers immediate emergency response
   */
  public broadcastPanicAlert(panicData: PanicAlert) {
    // Send to ALL police users immediately
    this.policeUsers.forEach((socket) => {
      socket.emit('panic_alert', {
        ...panicData,
        priority: 'CRITICAL',
        requiresImmediate: true,
        broadcastedAt: new Date()
      });
    });

    // Send acknowledgment to tourist (if connected)
    const touristSocket = this.connectedUsers.get(panicData.touristId);
    if (touristSocket) {
      touristSocket.emit('panic_alert_acknowledged', {
        alertId: panicData.alertId,
        message: 'Emergency alert sent to authorities',
        timestamp: new Date(),
        estimatedResponseTime: '5-10 minutes'
      });
    }

    // Broadcast to dashboard for immediate UI updates
    this.io.to('police_dashboard').emit('dashboard_panic_alert', {
      ...panicData,
      dashboardUpdate: {
        showEmergencyModal: true,
        highlightOnMap: true,
        playAlertSound: true
      },
      broadcastedAt: new Date()
    });

    console.log(`🚨 PANIC ALERT broadcast to ${this.policeUsers.size} police users: ${panicData.alertId}`);
  }

  /**
   * Broadcast GEOFENCE ALERTS for zone violations
   */
  public broadcastGeofenceAlert(geofenceData: GeofenceAlert) {
    // Determine urgency based on zone type and risk level
    const isHighPriority = geofenceData.riskLevel === 'critical' || geofenceData.riskLevel === 'high';
    
    // Send to relevant police users
    this.policeUsers.forEach((socket) => {
      socket.emit('geofence_alert', {
        ...geofenceData,
        priority: isHighPriority ? 'HIGH' : 'MEDIUM',
        broadcastedAt: new Date()
      });
    });

    // Send notification to tourist
    const touristSocket = this.connectedUsers.get(geofenceData.touristId);
    if (touristSocket) {
      touristSocket.emit('geofence_notification', {
        type: geofenceData.type,
        zoneName: geofenceData.zoneName,
        zoneType: geofenceData.zoneType,
        riskLevel: geofenceData.riskLevel,
        message: geofenceData.type === 'geofence_entry' 
          ? `You have entered ${geofenceData.zoneName} (${geofenceData.zoneType} zone)`
          : `You have left ${geofenceData.zoneName} (${geofenceData.zoneType} zone)`,
        timestamp: new Date(),
        autoNotifyPolice: geofenceData.autoNotifyPolice
      });
    }

    // Update dashboard map in real-time
    this.io.to('police_dashboard').emit('map_geofence_update', {
      touristId: geofenceData.touristId,
      touristName: geofenceData.touristName,
      alertType: geofenceData.type,
      zoneName: geofenceData.zoneName,
      location: geofenceData.location,
      riskLevel: geofenceData.riskLevel,
      timestamp: geofenceData.timestamp,
      mapUpdate: {
        centerOn: geofenceData.location,
        showZoneBoundary: true,
        highlightTourist: true,
        zoomLevel: 15
      }
    });

    console.log(`🗺️ Geofence alert broadcast: ${geofenceData.touristName} ${geofenceData.type} ${geofenceData.zoneName}`);
  }

  /**
   * Broadcast ANOMALY ALERTS from AI/ML detection
   */
  public broadcastAnomalyAlert(anomalyData: AnomalyAlert) {
    // Determine priority based on confidence and severity
    const priority = anomalyData.confidence > 0.8 && anomalyData.severity === 'critical' ? 'HIGH' :
                    anomalyData.confidence > 0.6 && (anomalyData.severity === 'high' || anomalyData.severity === 'critical') ? 'MEDIUM' : 'LOW';

    // Send to police users with ML context
    this.policeUsers.forEach((socket) => {
      socket.emit('anomaly_alert', {
        ...anomalyData,
        priority,
        aiInsights: {
          confidence: `${Math.round(anomalyData.confidence * 100)}%`,
          modelVersion: anomalyData.mlModelVersion || 'v1.0',
          recommendedActions: anomalyData.suggestedActions,
          requiresHumanReview: anomalyData.confidence < 0.7
        },
        broadcastedAt: new Date()
      });
    });

    // Send discretionary notification to tourist (only for high-confidence, actionable anomalies)
    if (anomalyData.confidence > 0.7 && anomalyData.anomalyType === 'route_deviation') {
      const touristSocket = this.connectedUsers.get(anomalyData.touristId);
      if (touristSocket) {
        touristSocket.emit('route_suggestion', {
          message: 'We noticed you may have deviated from your planned route',
          suggestion: 'Would you like navigation assistance to return to your itinerary?',
          severity: anomalyData.severity,
          timestamp: new Date()
        });
      }
    }

    // Update dashboard analytics widgets
    this.io.to('police_dashboard').emit('dashboard_anomaly_update', {
      touristId: anomalyData.touristId,
      anomalyType: anomalyData.anomalyType,
      severity: anomalyData.severity,
      confidence: anomalyData.confidence,
      location: anomalyData.location,
      timestamp: anomalyData.timestamp,
      widgetUpdates: {
        anomalyCounter: true,
        riskDistribution: true,
        alertsList: true
      }
    });

    console.log(`🤖 Anomaly alert broadcast: ${anomalyData.anomalyType} (${Math.round(anomalyData.confidence * 100)}% confidence)`);
  }

  /**
   * Broadcast SAFETY SCORE UPDATES with trend analysis
   */
  public broadcastSafetyScoreUpdate(scoreData: SafetyScoreUpdate) {
    const scoreChange = scoreData.currentScore - scoreData.previousScore;
    const isSignificantChange = Math.abs(scoreChange) >= 10;
    
    // Send to police for monitoring
    this.policeUsers.forEach((socket) => {
      socket.emit('safety_score_update', {
        ...scoreData,
        trendAnalysis: {
          change: scoreChange,
          direction: scoreChange > 0 ? 'improving' : scoreChange < 0 ? 'deteriorating' : 'stable',
          isSignificant: isSignificantChange,
          alertLevel: scoreData.currentScore < 30 ? 'critical' : 
                     scoreData.currentScore < 50 ? 'high' : 
                     scoreData.currentScore < 70 ? 'medium' : 'low'
        },
        broadcastedAt: new Date()
      });
    });

    // Send personalized update to tourist
    const touristSocket = this.connectedUsers.get(scoreData.touristId);
    if (touristSocket) {
      touristSocket.emit('personal_safety_update', {
        currentScore: scoreData.currentScore,
        riskLevel: scoreData.riskLevel,
        recommendations: scoreData.recommendations || [
          'Stay in well-lit areas',
          'Keep emergency contacts updated',
          'Check in regularly with your group'
        ],
        timestamp: new Date(),
        encouragement: scoreData.currentScore > scoreData.previousScore ? 
          'Great! Your safety score is improving' : 
          'Please follow safety recommendations to improve your score'
      });
    }

    // Update dashboard widgets
    this.io.to('police_dashboard').emit('dashboard_safety_update', {
      touristId: scoreData.touristId,
      touristName: scoreData.touristName,
      currentScore: scoreData.currentScore,
      previousScore: scoreData.previousScore,
      riskLevel: scoreData.riskLevel,
      anomalyFlag: scoreData.anomalyFlag,
      timestamp: scoreData.timestamp,
      widgetUpdates: {
        safetyOverview: true,
        touristList: true,
        riskDistribution: true
      }
    });

    console.log(`📊 Safety score update: ${scoreData.touristName} (${scoreData.previousScore} → ${scoreData.currentScore})`);
  }

  /**
   * Broadcast LIVE MAP UPDATES for dashboard
   */
  public broadcastMapUpdate(mapData: MapUpdate) {
    // Send comprehensive map updates to police dashboard
    this.io.to('police_dashboard').emit('live_map_update', {
      ...mapData,
      broadcastedAt: new Date()
    });

    // Send specific updates based on type
    switch (mapData.updateType) {
      case 'tourist_location':
        this.io.to('police_dashboard').emit('tourist_location_update', {
          touristId: mapData.data.touristId,
          location: mapData.data.location,
          timestamp: mapData.timestamp,
          accuracy: mapData.data.accuracy,
          speed: mapData.data.speed,
          heading: mapData.data.heading
        });
        break;

      case 'incident_marker':
        this.io.to('police_dashboard').emit('incident_marker_update', {
          incidentId: mapData.data.incidentId,
          type: mapData.data.type,
          location: mapData.data.location,
          severity: mapData.data.severity,
          timestamp: mapData.timestamp
        });
        break;

      case 'heatmap_update':
        this.io.to('police_dashboard').emit('heatmap_data_update', {
          heatmapData: mapData.data.heatmapPoints,
          timestamp: mapData.timestamp,
          updateRegion: mapData.affectedRegion
        });
        break;
    }

    console.log(`🗺️ Map update broadcast: ${mapData.updateType}`);
  }

  /**
   * Broadcast DASHBOARD WIDGET UPDATES
   */
  public broadcastDashboardUpdate(dashboardData: DashboardUpdate) {
    // Send to all connected police dashboards
    this.io.to('police_dashboard').emit('dashboard_widget_update', {
      ...dashboardData,
      broadcastedAt: new Date()
    });

    // Send specific widget updates
    switch (dashboardData.widgetType) {
      case 'tourist_count':
        this.io.to('police_dashboard').emit('tourist_count_update', {
          totalTourists: dashboardData.data.total,
          activeTourists: dashboardData.data.active,
          atRiskTourists: dashboardData.data.atRisk,
          timestamp: dashboardData.timestamp
        });
        break;

      case 'active_alerts':
        this.io.to('police_dashboard').emit('active_alerts_update', {
          totalAlerts: dashboardData.data.total,
          panicAlerts: dashboardData.data.panic,
          geofenceAlerts: dashboardData.data.geofence,
          anomalyAlerts: dashboardData.data.anomaly,
          timestamp: dashboardData.timestamp
        });
        break;

      case 'response_metrics':
        this.io.to('police_dashboard').emit('response_metrics_update', {
          avgResponseTime: dashboardData.data.avgResponseTime,
          resolvedToday: dashboardData.data.resolvedToday,
          pendingAlerts: dashboardData.data.pending,
          timestamp: dashboardData.timestamp
        });
        break;
    }

    console.log(`📊 Dashboard update broadcast: ${dashboardData.widgetType} (${dashboardData.priority} priority)`);
  }

  /**
   * Broadcast BULK UPDATES for efficient dashboard refreshes
   */
  public broadcastBulkUpdate(updates: {
    locations?: LocationUpdate[];
    alerts?: AlertNotification[];
    safetyScores?: SafetyScoreUpdate[];
    mapData?: MapUpdate[];
    dashboardData?: DashboardUpdate[];
  }) {
    // Send comprehensive bulk update to police dashboards
    this.io.to('police_dashboard').emit('bulk_update', {
      ...updates,
      timestamp: new Date(),
      updateCount: {
        locations: updates.locations?.length || 0,
        alerts: updates.alerts?.length || 0,
        safetyScores: updates.safetyScores?.length || 0,
        mapUpdates: updates.mapData?.length || 0,
        dashboardUpdates: updates.dashboardData?.length || 0
      }
    });

    console.log(`📦 Bulk update broadcast: ${Object.keys(updates).join(', ')}`);
  }

  /**
   * Send system notification to all users
   */
  public broadcastSystemNotification(message: string, type: 'info' | 'warning' | 'error' = 'info') {
    this.io.emit('system_notification', {
      message,
      type,
      timestamp: new Date()
    });
  }

  /**
   * Broadcast data to a specific room
   */
  public broadcastToRoom(room: string, event: string, data: any) {
    this.io.to(room).emit(event, {
      ...data,
      timestamp: new Date()
    });
  }
}

export default SocketService;