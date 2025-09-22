# Location Tracking System - Smart Tourist Safety

## Overview

The location tracking system provides real-time GPS monitoring, geofencing capabilities, safety score calculation, and instant alerts for the Smart Tourist Safety Monitoring System.

## 🚀 Features

### Core Functionality
- **Real-time Location Updates**: GPS coordinate tracking with timestamp validation
- **Geofencing**: Automatic detection when tourists enter/exit defined zones
- **Safety Score Calculation**: ML-powered risk assessment based on multiple factors
- **Live Alerts**: Instant notifications for geofence violations and safety concerns
- **Socket.io Integration**: Real-time communication between tourists and police

### Location Tracking
- GPS coordinate validation and storage
- Historical location data with pagination
- Movement pattern analysis
- Speed and accuracy tracking
- Distance calculations using Haversine formula

### Geofencing System
- Polygon-based zone definitions (GeoJSON format)
- Entry/exit detection with MongoDB 2dsphere indexing
- Risk-level based alerting (low/medium/high)
- Zone statistics and analytics
- Custom alert configurations per zone

### Safety Score Engine
- Multi-factor risk assessment:
  - Location risk (based on geofence zones)
  - Time of day analysis
  - Historical incident data
  - Behavior pattern recognition
  - Weather conditions (extensible)
  - Crowd density (extensible)
- Real-time score updates
- Anomaly detection
- Personalized safety recommendations

### Real-time Communication
- WebSocket connections for instant updates
- Tourist location broadcasting to police dashboard
- Emergency alert system
- Geofence entry/exit notifications
- Safety score updates

## 📡 API Endpoints

### Location Tracking

#### Update Location
```http
POST /api/location/update-location
Authorization: Bearer <token>
Content-Type: application/json

{
  "touristId": "user_id",
  "latitude": 28.6139,
  "longitude": 77.2090,
  "timestamp": "2025-09-22T10:30:00Z",
  "accuracy": 5.0,
  "speed": 1.2,
  "altitude": 218.5,
  "heading": 90
}
```

**Response:**
```json
{
  "success": true,
  "message": "Location updated successfully",
  "data": {
    "locationLog": { ... },
    "geofenceViolations": false,
    "alertsCreated": 0,
    "safetyScore": {
      "score": 75,
      "riskLevel": "yellow",
      "anomalyFlag": false
    }
  }
}
```

#### Get Location History
```http
GET /api/location/history/:touristId?limit=50&startDate=2025-09-01&endDate=2025-09-22
Authorization: Bearer <token>
```

#### Get Current Locations (Police Only)
```http
GET /api/location/current-locations
Authorization: Bearer <police_token>
```

#### Get My Current Location
```http
GET /api/location/my-current
Authorization: Bearer <tourist_token>
```

#### Get Statistics (Police Only)
```http
GET /api/location/statistics?timeFrame=24h
Authorization: Bearer <police_token>
```

## 🔌 Socket.io Events

### Client to Server Events

#### Tourist Events
```javascript
// Send location update
socket.emit('location_update', {
  touristId: 'user_id',
  latitude: 28.6139,
  longitude: 77.2090,
  timestamp: new Date(),
  accuracy: 5.0,
  speed: 1.2
});

// Send emergency alert
socket.emit('emergency_alert', {
  type: 'panic',
  message: 'Need immediate help',
  location: { latitude: 28.6139, longitude: 77.2090 }
});
```

#### Police Events
```javascript
// Acknowledge alert
socket.emit('acknowledge_alert', {
  alertId: 'alert_id'
});

// Update police location
socket.emit('police_location_update', {
  latitude: 28.6139,
  longitude: 77.2090,
  vehicleId: 'patrol_01'
});
```

### Server to Client Events

#### Tourist Notifications
```javascript
// Location update confirmation
socket.on('location_update_received', (data) => {
  console.log('Location processed:', data);
});

// Safety score update
socket.on('safety_score_update', (data) => {
  console.log('New safety score:', data.score);
  console.log('Risk level:', data.riskLevel);
  console.log('Recommendations:', data.recommendations);
});

// Geofence notification
socket.on('geofence_notification', (data) => {
  console.log('Zone entry/exit:', data);
});

// Alert created
socket.on('alert_created', (data) => {
  console.log('New alert:', data);
});
```

#### Police Dashboard Events
```javascript
// Tourist location updates
socket.on('tourist_location_update', (data) => {
  console.log('Tourist moved:', data);
});

// New alerts
socket.on('new_alert', (data) => {
  console.log('Alert triggered:', data);
});

// Emergency alerts
socket.on('emergency_alert', (data) => {
  console.log('EMERGENCY:', data);
});

// Safety score updates
socket.on('tourist_safety_score_update', (data) => {
  console.log('Tourist safety score changed:', data);
});
```

## 🏗️ Architecture

### File Structure
```
backend/
├── controllers/
│   └── location.ts          # Location tracking endpoints
├── services/
│   ├── socket.ts           # Socket.io service
│   └── safetyScore.ts      # Safety calculation engine
├── utils/
│   └── geofencing.ts       # Geofence utilities
├── models/                 # Database models
│   ├── LocationLog.ts
│   ├── GeoFenceZone.ts
│   ├── SafetyScore.ts
│   └── Alert.ts
└── routes/
    └── location.ts         # Location routes
```

### Data Flow
1. **Tourist sends location** → GPS coordinates received
2. **Validation** → Coordinate format and bounds checking
3. **Storage** → Save to LocationLog collection
4. **Geofencing** → Check if coordinates intersect any zones
5. **Alerting** → Create alerts for violations
6. **Safety Scoring** → Calculate multi-factor risk assessment
7. **Broadcasting** → Send real-time updates via Socket.io

### Geofencing Algorithm
1. Use MongoDB's `$geoIntersects` with 2dsphere indexing
2. Check point-in-polygon for all active geofence zones
3. Filter zones requiring alerts based on risk level
4. Create alerts with severity mapping
5. Update zone entry/exit statistics

### Safety Score Calculation
1. **Location Risk** (25%): Based on geofence zone risk levels
2. **Time of Day** (15%): Higher risk during night hours
3. **Historical Incidents** (20%): Nearby alert frequency
4. **Behavior Pattern** (15%): Movement analysis and anomalies
5. **Weather Conditions** (10%): Weather API integration (extensible)
6. **Crowd Density** (15%): Population density (extensible)

## 🔧 Configuration

### Environment Variables
```env
# Socket.io Configuration
SOCKET_CORS_ORIGIN=http://localhost:3000
SOCKET_PING_TIMEOUT=60000
SOCKET_PING_INTERVAL=25000

# Geofencing Configuration
GEOFENCE_BUFFER_METERS=50
GEOFENCE_CHECK_INTERVAL=30000

# Safety Score Configuration
SAFETY_SCORE_UPDATE_INTERVAL=300000  # 5 minutes
ANOMALY_DETECTION_THRESHOLD=30
```

### MongoDB Indexes
```javascript
// Location Log indexes
db.locationlogs.createIndex({ "touristId": 1, "timestamp": -1 })
db.locationlogs.createIndex({ "location": "2dsphere" })

// GeoFence Zone indexes
db.geofencezones.createIndex({ "coordinates": "2dsphere" })
db.geofencezones.createIndex({ "riskLevel": 1, "isActive": 1 })
```

## 🚀 Usage Examples

### Frontend Integration (JavaScript)

#### Initialize Socket Connection
```javascript
import io from 'socket.io-client';

const socket = io('http://localhost:5000', {
  auth: {
    token: localStorage.getItem('authToken')
  }
});

socket.on('connect', () => {
  console.log('Connected to Tourist Safety System');
});
```

#### Send Location Updates
```javascript
// Get user's current location
navigator.geolocation.getCurrentPosition((position) => {
  const locationData = {
    touristId: user.id,
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    timestamp: new Date(),
    accuracy: position.coords.accuracy,
    speed: position.coords.speed
  };

  // Send via Socket.io for real-time updates
  socket.emit('location_update', locationData);

  // Also send via HTTP API for persistence
  fetch('/api/location/update-location', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(locationData)
  });
});
```

#### Handle Safety Updates
```javascript
socket.on('safety_score_update', (data) => {
  updateSafetyIndicator(data.riskLevel);
  showRecommendations(data.recommendations);
});

socket.on('geofence_notification', (data) => {
  if (data.riskLevel === 'high') {
    showWarning(`You entered a high-risk zone: ${data.zoneName}`);
  }
});
```

## 🔒 Security Considerations

- JWT authentication for all Socket.io connections
- Rate limiting on location updates (max 1 per second)
- Input validation and sanitization
- Geofence zone access control
- Police-only endpoints for sensitive data
- Location data encryption in transit

## 📊 Performance Optimization

- MongoDB 2dsphere indexing for geospatial queries
- Connection pooling for database operations
- Socket.io room-based broadcasting
- Aggregation pipelines for statistics
- Caching for frequently accessed geofence zones

## 🧪 Testing

### Unit Tests
- Geofencing logic validation
- Safety score calculation accuracy
- Socket.io event handling

### Integration Tests
- End-to-end location tracking flow
- Real-time alert system
- Database consistency

### Load Testing
- Concurrent location updates
- Socket.io connection limits
- Database performance under load

The location tracking system is now fully integrated and ready for real-time tourist safety monitoring!