import express from 'express';
import http from 'http';
import cors from 'cors';
import { Server } from 'socket.io';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

// Import routes
import digitalTouristIDRoutes from './routes/digitalTouristID';
import geoFencingRoutes from './routes/geoFencing';
import authRoutes from './routes/auth';

// Load environment variables
dotenv.config();

const app = express();
const server = http.createServer(app);

// CORS configuration
app.use(cors({
  origin: ["http://localhost:3000", "http://127.0.0.1:3000"],
  methods: ["GET", "POST", "PUT", "DELETE"],
  credentials: true
}));

app.use(express.json());

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/digital-id', digitalTouristIDRoutes);
app.use('/api/geo-fence', geoFencingRoutes);

// Socket.IO setup with CORS
const io = new Server(server, {
  cors: {
    origin: ["http://localhost:3000", "http://127.0.0.1:3000"],
    methods: ["GET", "POST"],
    credentials: true
  }
});

// MongoDB connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/tourist_safety';

mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('✅ Connected to MongoDB');
  })
  .catch((error) => {
    console.error('❌ MongoDB connection error:', error);
  });

// Import models
import { User, Alert, LocationLog } from './models';

// Socket.IO connection handling
io.on('connection', (socket: any) => {
  console.log('🔌 User connected:', socket.id);

  // Join room based on user type
  socket.on('join_room', (data: any) => {
    const { userType, userId } = data;
    const room = userType === 'police' ? 'police_dashboard' : 'tourist_app';
    socket.join(room);
    socket.userId = userId;
    console.log(`👤 User ${userId} joined ${room}`);
  });

  // Handle location updates
  socket.on('location_update', async (data: any) => {
    try {
      const { userId, latitude, longitude, timestamp } = data;
      
      // Save to database
      const locationLog = new LocationLog({
        touristId: userId,
        latitude,
        longitude,
        timestamp: new Date(timestamp),
        address: `${latitude}, ${longitude}`
      });
      
      await locationLog.save();
      
      // Broadcast to police dashboard
      io.to('police_dashboard').emit('real_time_location', {
        userId,
        latitude,
        longitude,
        timestamp
      });
      
      console.log(`📍 Location updated for user ${userId}`);
    } catch (error) {
      console.error('Location update error:', error);
    }
  });

  // Handle alert triggers
  socket.on('trigger_alert', async (data: any) => {
    try {
      const { userId, type, latitude, longitude, severity = 'high' } = data;
      
      // Create alert in database
      const alert = new Alert({
        touristId: userId,
        type,
        location: { latitude, longitude },
        severity,
        status: 'active',
        timestamp: new Date()
      });
      
      await alert.save();
      
      // Broadcast to all police
      io.to('police_dashboard').emit('new_alert', {
        alertId: alert._id,
        userId,
        type,
        latitude,
        longitude,
        severity,
        timestamp: alert.timestamp
      });
      
      // Send confirmation to user
      socket.emit('alert_confirmed', {
        alertId: alert._id,
        message: 'Alert sent successfully!'
      });
      
      console.log(`🚨 Alert triggered by user ${userId}`);
    } catch (error) {
      console.error('Alert trigger error:', error);
    }
  });

  // Handle dashboard data requests
  socket.on('get_dashboard_data', async () => {
    try {
      // Get recent alerts
      const recentAlerts = await Alert.find({ status: 'active' })
        .populate('touristId', 'name email')
        .sort({ timestamp: -1 })
        .limit(10);

      // Get active tourists count
      const activeTouristsCount = await User.countDocuments({ 
        isActive: true 
      });

      // Get recent locations
      const recentLocations = await LocationLog.find({})
        .populate('user', 'name')
        .sort({ timestamp: -1 })
        .limit(20);

      const dashboardData = {
        stats: {
          activeTourists: activeTouristsCount,
          activeAlerts: recentAlerts.length,
          totalAlerts: await Alert.countDocuments(),
          resolvedAlerts: await Alert.countDocuments({ status: 'resolved' })
        },
        recentAlerts: recentAlerts.map(alert => ({
          id: alert._id,
          type: alert.type,
          severity: alert.severity,
          location: alert.location,
          timestamp: alert.timestamp,
          tourist: alert.touristId
        })),
        recentLocations: recentLocations.map(loc => ({
          userId: loc.touristId,
          latitude: loc.latitude,
          longitude: loc.longitude,
          timestamp: loc.timestamp
        }))
      };

      socket.emit('dashboard_data', dashboardData);
    } catch (error) {
      console.error('Dashboard data error:', error);
    }
  });

  socket.on('disconnect', () => {
    console.log('🔌 User disconnected:', socket.id);
  });
});

// Basic API endpoints
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Tourist Safety Backend is running',
    timestamp: new Date().toISOString()
  });
});

// Get all tourists
app.get('/api/tourists', async (req, res) => {
  try {
    const tourists = await User.find({}).select('name email isActive');
    res.json({ success: true, data: tourists });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error?.message || 'Unknown error' });
  }
});

// Get all alerts
app.get('/api/alerts', async (req, res) => {
  try {
    const alerts = await Alert.find({})
      .populate('touristId', 'name email')
      .sort({ timestamp: -1 });
    res.json({ success: true, data: alerts });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error?.message || 'Unknown error' });
  }
});

// Create new location
app.post('/api/location', async (req, res) => {
  try {
    const { userId, latitude, longitude } = req.body;
    
    const locationLog = new LocationLog({
      touristId: userId,
      latitude,
      longitude,
      timestamp: new Date(),
      address: `${latitude}, ${longitude}`
    });
    
    await locationLog.save();
    
    // Broadcast to connected clients
    io.to('police_dashboard').emit('real_time_location', {
      userId,
      latitude,
      longitude,
      timestamp: locationLog.timestamp
    });
    
    res.json({ success: true, data: locationLog });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error?.message || 'Unknown error' });
  }
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 Socket.IO server ready for real-time connections`);
});

// Handle server shutdown gracefully
process.on('SIGTERM', async () => {
  console.log('👋 SIGTERM received, shutting down gracefully');
  await mongoose.connection.close();
  server.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});