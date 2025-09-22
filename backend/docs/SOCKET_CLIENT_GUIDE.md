# Socket.io Real-Time Client Integration Guide

## Tourist Safety System - Real-Time Updates

This guide provides comprehensive instructions for integrating with the Tourist Safety System's real-time Socket.io server for police dashboard clients and tourist mobile applications.

## Table of Contents

1. [Connection Setup](#connection-setup)
2. [Authentication](#authentication)
3. [Police Dashboard Events](#police-dashboard-events)
4. [Tourist Mobile App Events](#tourist-mobile-app-events)
5. [Event Examples](#event-examples)
6. [Error Handling](#error-handling)
7. [Best Practices](#best-practices)

## Connection Setup

### Police Dashboard Connection

```javascript
import io from 'socket.io-client';

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';

const socket = io(SOCKET_URL, {
  auth: {
    token: localStorage.getItem('authToken'), // JWT token
  },
  transports: ['websocket', 'polling'],
  upgrade: true,
  rememberUpgrade: true,
});

// Join police dashboard room for targeted updates
socket.on('connect', () => {
  console.log('Connected to police dashboard:', socket.id);
  socket.emit('join_room', 'police_dashboard');
});
```

### Tourist Mobile App Connection

```javascript
import io from 'socket.io-client';

const socket = io(SOCKET_URL, {
  auth: {
    token: userToken, // JWT token from login
  },
  transports: ['websocket', 'polling'],
});

socket.on('connect', () => {
  console.log('Connected as tourist:', socket.id);
  // Tourist automatically joins their personal room: `tourist_${touristId}`
});
```

## Authentication

The Socket.io server requires JWT token authentication. Include your token in the connection auth object:

```javascript
const socket = io(SOCKET_URL, {
  auth: {
    token: 'your-jwt-token-here'
  }
});

// Handle authentication errors
socket.on('connect_error', (error) => {
  if (error.message === 'Authentication token required') {
    // Redirect to login or refresh token
    console.error('Authentication failed:', error.message);
  }
});
```

## Police Dashboard Events

### 🚨 Critical Alerts

#### Panic Alert (Highest Priority)
```javascript
socket.on('panic_alert', (data) => {
  /*
  Data structure:
  {
    alertId: "alert_123",
    touristId: "tourist_456", 
    touristName: "John Doe",
    location: {
      latitude: 40.7128,
      longitude: -74.0060,
      address: "123 Main St, New York, NY"
    },
    timestamp: "2024-01-15T10:30:00Z",
    severity: "critical",
    priority: "CRITICAL",
    requiresImmediate: true,
    emergencyContacts: [
      {
        name: "Jane Doe",
        phone: "+1-555-0123", 
        relationship: "Emergency Contact"
      }
    ],
    metadata: {
      batteryLevel: 25,
      networkSignal: 85,
      lastKnownSafeLocation: {
        latitude: 40.7100,
        longitude: -74.0050,
        timestamp: "2024-01-15T10:25:00Z"
      }
    },
    broadcastedAt: "2024-01-15T10:30:01Z"
  }
  */
  
  // Handle panic alert - show emergency modal
  showEmergencyModal(data);
  playAlertSound('critical');
  highlightTouristOnMap(data.touristId, data.location);
  notifyEmergencyTeam(data);
});

// Dashboard panic alert with UI instructions
socket.on('dashboard_panic_alert', (data) => {
  /*
  Additional dashboard-specific data:
  {
    ...panickAlertData,
    dashboardUpdate: {
      showEmergencyModal: true,
      highlightOnMap: true,
      playAlertSound: true
    }
  }
  */
  
  // Update dashboard UI immediately
  if (data.dashboardUpdate.showEmergencyModal) {
    showEmergencyResponseModal(data);
  }
  if (data.dashboardUpdate.highlightOnMap) {
    map.centerOnLocation(data.location, 16);
    map.addEmergencyMarker(data.location, 'panic');
  }
  if (data.dashboardUpdate.playAlertSound) {
    audioManager.playAlert('panic');
  }
});
```

#### Geofence Alert
```javascript
socket.on('geofence_alert', (data) => {
  /*
  Data structure:
  {
    alertId: "alert_789",
    touristId: "tourist_456",
    touristName: "John Doe", 
    type: "geofence_entry", // or "geofence_exit"
    zoneName: "Restricted Area - Construction Zone",
    zoneType: "restricted", // "dangerous", "safe", "tourist_zone"
    riskLevel: "high", // "low", "medium", "high", "critical"
    location: {
      latitude: 40.7128,
      longitude: -74.0060
    },
    timestamp: "2024-01-15T10:30:00Z",
    severity: "high",
    autoNotifyPolice: true,
    priority: "HIGH", // or "MEDIUM"
    broadcastedAt: "2024-01-15T10:30:01Z"
  }
  */
  
  // Handle geofence violation
  addAlertToQueue(data);
  updateTouristStatus(data.touristId, 'geofence_violation');
  
  if (data.riskLevel === 'critical' || data.riskLevel === 'high') {
    showHighPriorityAlert(data);
  }
});

// Map-specific geofence updates
socket.on('map_geofence_update', (data) => {
  /*
  Data includes map update instructions:
  {
    ...geofenceData,
    mapUpdate: {
      centerOn: { latitude: 40.7128, longitude: -74.0060 },
      showZoneBoundary: true,
      highlightTourist: true,
      zoomLevel: 15
    }
  }
  */
  
  // Update map visualization
  if (data.mapUpdate.centerOn) {
    map.centerOn(data.mapUpdate.centerOn, data.mapUpdate.zoomLevel);
  }
  if (data.mapUpdate.showZoneBoundary) {
    map.highlightGeofenceZone(data.zoneName);
  }
  if (data.mapUpdate.highlightTourist) {
    map.highlightTourist(data.touristId, 'geofence_violation');
  }
});
```

#### Anomaly Alert (AI/ML Detection)
```javascript
socket.on('anomaly_alert', (data) => {
  /*
  Data structure:
  {
    alertId: "alert_101",
    touristId: "tourist_456",
    touristName: "John Doe",
    anomalyType: "movement_pattern", // "location_anomaly", "behavior_anomaly", "route_deviation", "schedule_deviation"
    description: "Unusual movement pattern detected - potential distress",
    severity: "medium", // "low", "medium", "high", "critical"
    location: {
      latitude: 40.7128,
      longitude: -74.0060
    },
    timestamp: "2024-01-15T10:30:00Z",
    confidence: 0.85, // AI confidence score (0-1)
    mlModelVersion: "v2.1",
    suggestedActions: [
      "Monitor tourist closely",
      "Verify current status", 
      "Check for panic alerts"
    ],
    priority: "MEDIUM", // "LOW", "MEDIUM", "HIGH"
    aiInsights: {
      confidence: "85%",
      modelVersion: "v2.1",
      recommendedActions: ["Monitor tourist closely", "Verify current status"],
      requiresHumanReview: false
    },
    relatedData: {
      safetyScore: 45,
      deviationDistance: 250,
      timeDeviation: -15,
      riskFactors: ["isolated_area", "night_time", "low_battery"]
    },
    broadcastedAt: "2024-01-15T10:30:01Z"
  }
  */
  
  // Handle AI/ML anomaly detection
  addAnomalyToReview(data);
  
  if (data.confidence > 0.8 && data.severity === 'high') {
    showHighConfidenceAnomaly(data);
  }
  
  // Update AI dashboard widgets
  updateAnomalyCounter(data.anomalyType);
  updateConfidenceMetrics(data.confidence);
});
```

#### Itinerary Deviation Alert
```javascript
socket.on('tourist_deviation_alert', (data) => {
  /*
  Data structure:
  {
    touristId: "tourist_456",
    deviationType: "route_deviation", // "schedule_delay", "unplanned_stop", "extended_stay", "skipped_waypoint"
    severity: "high",
    description: "Tourist is 500m from planned waypoint 'Eiffel Tower'",
    location: { latitude: 48.8584, longitude: 2.2945 },
    timestamp: "2024-01-15T10:30:00Z",
    suggestedAction: "Contact tourist to verify location",
    broadcastedAt: "2024-01-15T10:30:01Z"
  }
  */
  
  // Handle itinerary deviation
  addDeviationAlert(data);
  updateTouristItineraryStatus(data.touristId, data.deviationType);
  
  if (data.severity === 'critical') {
    prioritizeDeviation(data);
  }
});
```

### 📊 Dashboard Updates

#### Live Location Updates
```javascript
socket.on('live_map_update', (data) => {
  /*
  Data structure:
  {
    updateType: "tourist_location", // "police_location", "incident_marker", "geofence_update", "heatmap_update"
    data: {
      tourists: [
        {
          touristId: "tourist_456",
          touristName: "John Doe",
          location: {
            latitude: 40.7128,
            longitude: -74.0060,
            timestamp: "2024-01-15T10:30:00Z",
            accuracy: 5,
            speed: 3.2,
            heading: 180
          },
          safetyScore: {
            score: 75,
            riskLevel: "medium",
            anomalyFlag: false
          },
          contact: {
            phone: "+1-555-0123",
            email: "john@example.com"
          }
        }
      ],
      totalCount: 25,
      lastUpdate: "2024-01-15T10:30:00Z"
    },
    timestamp: "2024-01-15T10:30:00Z",
    broadcastedAt: "2024-01-15T10:30:01Z"
  }
  */
  
  // Update map with live locations
  data.data.tourists.forEach(tourist => {
    map.updateTouristLocation(tourist.touristId, tourist.location);
    updateTouristCard(tourist.touristId, tourist);
  });
});

// Specific tourist location updates
socket.on('tourist_location_update', (data) => {
  /*
  Data structure:
  {
    touristId: "tourist_456",
    location: {
      latitude: 40.7128,
      longitude: -74.0060,
      timestamp: "2024-01-15T10:30:00Z",
      accuracy: 5,
      speed: 3.2,
      heading: 180
    }
  }
  */
  
  // Update specific tourist on map
  map.updateTouristMarker(data.touristId, data.location);
  updateLastSeenTime(data.touristId, data.location.timestamp);
});
```

#### Widget Updates
```javascript
// Tourist count updates
socket.on('tourist_count_update', (data) => {
  /*
  Data structure:
  {
    totalTourists: 150,
    activeTourists: 120,
    recentlyActive: 115,
    atRiskTourists: 8,
    timestamp: "2024-01-15T10:30:00Z"
  }
  */
  
  // Update dashboard widgets
  updateWidget('tourist-count', data.totalTourists);
  updateWidget('active-tourists', data.activeTourists);
  updateWidget('at-risk-tourists', data.atRiskTourists);
});

// Active alerts updates
socket.on('active_alerts_update', (data) => {
  /*
  Data structure:
  {
    totalAlerts: 12,
    panicAlerts: 2,
    geofenceAlerts: 7,
    anomalyAlerts: 3,
    timestamp: "2024-01-15T10:30:00Z"
  }
  */
  
  // Update alert counters
  updateAlertCounters(data);
  
  if (data.panicAlerts > 0) {
    highlightPanicCounter(data.panicAlerts);
  }
});

// Safety overview updates  
socket.on('dashboard_safety_update', (data) => {
  /*
  Data structure:
  {
    touristId: "tourist_456",
    touristName: "John Doe",
    currentScore: 68,
    previousScore: 75,
    riskLevel: "medium",
    anomalyFlag: true,
    timestamp: "2024-01-15T10:30:00Z",
    widgetUpdates: {
      safetyOverview: true,
      touristList: true,
      riskDistribution: true
    }
  }
  */
  
  // Update safety-related widgets
  if (data.widgetUpdates.safetyOverview) {
    updateSafetyOverview();
  }
  if (data.widgetUpdates.touristList) {
    updateTouristSafetyScore(data.touristId, data.currentScore, data.riskLevel);
  }
  if (data.widgetUpdates.riskDistribution) {
    refreshRiskDistributionChart();
  }
});

// Response metrics updates
socket.on('response_metrics_update', (data) => {
  /*
  Data structure:
  {
    avgResponseTime: 8, // minutes
    minResponseTime: 2,
    maxResponseTime: 25,
    resolvedToday: 45,
    pendingAlerts: 12,
    timestamp: "2024-01-15T10:30:00Z"
  }
  */
  
  // Update performance metrics
  updateMetricsWidget('avg-response-time', data.avgResponseTime);
  updateMetricsWidget('resolved-today', data.resolvedToday);
  updateMetricsWidget('pending-alerts', data.pendingAlerts);
});
```

#### Heatmap Updates
```javascript
socket.on('heatmap_data_update', (data) => {
  /*
  Data structure:
  {
    heatmapData: [
      {
        latitude: 40.7128,
        longitude: -74.0060,
        intensity: 0.8,
        count: 15,
        uniqueTourists: 12,
        lastActivity: "2024-01-15T10:25:00Z"
      }
    ],
    timestamp: "2024-01-15T10:30:00Z",
    updateRegion: {
      bounds: {
        north: 40.8,
        south: 40.6,
        east: -73.9,
        west: -74.1
      }
    }
  }
  */
  
  // Update heatmap layer
  map.updateHeatmapLayer(data.heatmapData);
  
  // Update region if specified
  if (data.updateRegion) {
    map.fitBounds(data.updateRegion.bounds);
  }
});
```

#### Bulk Updates (Efficient)
```javascript
socket.on('bulk_update', (data) => {
  /*
  Data structure:
  {
    locations: [LocationUpdate[], // Array of location updates
    alerts: [AlertNotification], // Array of new alerts  
    safetyScores: [SafetyScoreUpdate], // Array of safety score updates
    mapData: [MapUpdate], // Array of map updates
    dashboardData: [DashboardUpdate], // Array of widget updates
    timestamp: "2024-01-15T10:30:00Z",
    updateCount: {
      locations: 25,
      alerts: 3,
      safetyScores: 15,
      mapUpdates: 2,
      dashboardUpdates: 8
    }
  }
  */
  
  // Process bulk updates efficiently
  batchUpdateProcessor.process(data);
  
  // Update status indicator
  updateLastBulkUpdate(data.timestamp, data.updateCount);
});
```

## Tourist Mobile App Events

### Personal Notifications

#### Panic Alert Acknowledgment
```javascript
socket.on('panic_alert_acknowledged', (data) => {
  /*
  Data structure:
  {
    alertId: "alert_123",
    message: "Emergency alert sent to authorities",
    timestamp: "2024-01-15T10:30:01Z",
    estimatedResponseTime: "5-10 minutes"
  }
  */
  
  // Show confirmation to tourist
  showNotification('Emergency alert sent! Help is on the way.', 'success');
  showEstimatedResponseTime(data.estimatedResponseTime);
});
```

#### Geofence Notifications
```javascript
socket.on('geofence_notification', (data) => {
  /*
  Data structure:
  {
    type: "geofence_entry", // or "geofence_exit"
    zoneName: "Tourist Safety Zone",
    zoneType: "safe", // "restricted", "dangerous", "tourist_zone"
    riskLevel: "low",
    message: "You have entered Tourist Safety Zone (safe zone)",
    timestamp: "2024-01-15T10:30:00Z",
    autoNotifyPolice: false
  }
  */
  
  // Show appropriate notification
  const notificationType = data.riskLevel === 'high' || data.riskLevel === 'critical' ? 'warning' : 'info';
  showNotification(data.message, notificationType);
  
  if (data.autoNotifyPolice) {
    showNotification('Authorities have been notified of your location.', 'info');
  }
});
```

#### Route Suggestions
```javascript
socket.on('route_suggestion', (data) => {
  /*
  Data structure:
  {
    message: "We noticed you may have deviated from your planned route",
    suggestion: "Would you like navigation assistance to return to your itinerary?",
    severity: "medium",
    timestamp: "2024-01-15T10:30:00Z"
  }
  */
  
  // Show route deviation notification
  showRouteDeviation(data.message, data.suggestion);
});
```

#### Safety Score Updates
```javascript
socket.on('personal_safety_update', (data) => {
  /*
  Data structure:
  {
    currentScore: 72,
    riskLevel: "medium",
    recommendations: [
      "Stay in well-lit areas",
      "Keep emergency contacts updated", 
      "Check in regularly with your group"
    ],
    timestamp: "2024-01-15T10:30:00Z",
    encouragement: "Great! Your safety score is improving"
  }
  */
  
  // Update safety score display
  updateSafetyScoreWidget(data.currentScore, data.riskLevel);
  showSafetyRecommendations(data.recommendations);
  showEncouragement(data.encouragement);
});
```

#### Itinerary Deviation Notifications
```javascript
socket.on('itinerary_deviation', (data) => {
  /*
  Data structure:
  {
    touristId: "tourist_456",
    deviationType: "route_deviation",
    severity: "medium", 
    description: "You are 200m away from your planned route",
    location: { latitude: 48.8584, longitude: 2.2945 },
    timestamp: "2024-01-15T10:30:00Z",
    suggestedAction: "Check your navigation to return to planned path",
    broadcastedAt: "2024-01-15T10:30:01Z"
  }
  */
  
  // Show deviation notification
  showDeviationAlert(data.description, data.suggestedAction);
  
  if (data.severity === 'high' || data.severity === 'critical') {
    showPriorityAlert(data.description);
  }
});
```

## Error Handling

### Connection Errors
```javascript
socket.on('connect_error', (error) => {
  console.error('Socket connection error:', error);
  
  // Handle specific error types
  switch (error.message) {
    case 'Authentication token required':
      // Redirect to login
      redirectToLogin();
      break;
    case 'Tourist user not found or inactive':
    case 'Police user not found or inactive':
      // Show user not found error
      showUserError('User account not found or inactive');
      break;
    default:
      // Show generic connection error
      showConnectionError('Unable to connect to real-time updates');
  }
});

socket.on('disconnect', (reason) => {
  console.log('Socket disconnected:', reason);
  
  if (reason === 'io server disconnect') {
    // Server initiated disconnect - try to reconnect
    socket.connect();
  }
  
  // Show disconnection indicator
  showConnectionStatus('disconnected');
});

socket.on('reconnect', (attemptNumber) => {
  console.log('Socket reconnected after', attemptNumber, 'attempts');
  showConnectionStatus('connected');
});
```

### Data Validation
```javascript
// Validate incoming data structure
function validateAlertData(data) {
  const required = ['alertId', 'touristId', 'type', 'severity', 'location', 'timestamp'];
  
  for (const field of required) {
    if (!data[field]) {
      console.error(`Missing required field: ${field}`);
      return false;
    }
  }
  
  // Validate location
  if (!data.location.latitude || !data.location.longitude) {
    console.error('Invalid location data');
    return false;
  }
  
  return true;
}

// Use validation in event handlers
socket.on('panic_alert', (data) => {
  if (!validateAlertData(data)) {
    console.error('Invalid panic alert data received');
    return;
  }
  
  handlePanicAlert(data);
});
```

## Best Practices

### 1. Connection Management
```javascript
// Implement reconnection logic
socket.on('disconnect', () => {
  // Attempt to reconnect every 5 seconds
  setTimeout(() => {
    if (!socket.connected) {
      socket.connect();
    }
  }, 5000);
});

// Handle authentication token expiry
socket.on('connect_error', (error) => {
  if (error.message.includes('Authentication')) {
    // Refresh token and reconnect
    refreshAuthToken().then((newToken) => {
      socket.auth.token = newToken;
      socket.connect();
    });
  }
});
```

### 2. Event Throttling
```javascript
// Throttle location updates to prevent UI lag
let lastLocationUpdate = 0;
const LOCATION_UPDATE_THROTTLE = 1000; // 1 second

socket.on('tourist_location_update', (data) => {
  const now = Date.now();
  if (now - lastLocationUpdate < LOCATION_UPDATE_THROTTLE) {
    return; // Skip this update
  }
  
  lastLocationUpdate = now;
  updateTouristLocation(data);
});
```

### 3. Memory Management
```javascript
// Clean up event listeners on component unmount
useEffect(() => {
  const eventHandlers = {
    'panic_alert': handlePanicAlert,
    'geofence_alert': handleGeofenceAlert,
    'anomaly_alert': handleAnomalyAlert,
    // ... other handlers
  };

  // Register event listeners
  Object.entries(eventHandlers).forEach(([event, handler]) => {
    socket.on(event, handler);
  });

  // Cleanup function
  return () => {
    Object.keys(eventHandlers).forEach(event => {
      socket.off(event);
    });
  };
}, []);
```

### 4. Error Boundary
```javascript
// Wrap Socket.io components with error boundaries
class SocketErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Socket component error:', error, errorInfo);
    // Log to error reporting service
  }

  render() {
    if (this.state.hasError) {
      return <div>Real-time updates temporarily unavailable</div>;
    }

    return this.props.children;
  }
}
```

### 5. Performance Optimization
```javascript
// Use React.memo for components that receive frequent updates
const TouristMarker = React.memo(({ tourist, location }) => {
  return (
    <Marker 
      position={[location.latitude, location.longitude]}
      icon={getTouristIcon(tourist.safetyScore.riskLevel)}
    >
      <Popup>
        <TouristInfo tourist={tourist} />
      </Popup>
    </Marker>
  );
}, (prevProps, nextProps) => {
  // Only re-render if location or safety level changed
  return (
    prevProps.location.latitude === nextProps.location.latitude &&
    prevProps.location.longitude === nextProps.location.longitude &&
    prevProps.tourist.safetyScore.riskLevel === nextProps.tourist.safetyScore.riskLevel
  );
});
```

## Testing

### Mock Socket Server for Development
```javascript
// Create mock socket server for testing
import { Server } from 'socket.io';
import { createServer } from 'http';

const mockServer = createServer();
const mockSocket = new Server(mockServer);

mockSocket.on('connection', (socket) => {
  console.log('Mock client connected');
  
  // Send mock panic alert every 30 seconds
  setInterval(() => {
    socket.emit('panic_alert', {
      alertId: `mock_${Date.now()}`,
      touristId: 'mock_tourist',
      touristName: 'Test Tourist',
      location: {
        latitude: 40.7128 + (Math.random() - 0.5) * 0.01,
        longitude: -74.0060 + (Math.random() - 0.5) * 0.01,
        address: 'Mock Address'
      },
      timestamp: new Date().toISOString(),
      severity: 'critical',
      emergencyContacts: []
    });
  }, 30000);
});

mockServer.listen(3001);
```

This comprehensive guide provides everything needed to integrate with the Tourist Safety System's real-time updates. The system supports both police dashboard monitoring and tourist mobile applications with specialized event types for different scenarios.