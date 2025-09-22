import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { createServer } from 'http';
import { authRoutes, locationRoutes, alertRoutes, safetyScoreRoutes, itineraryRoutes } from './routes';
import dashboardRoutes from './routes/dashboard';
import digitalIdRoutes from './routes/digitalId';
import SocketService from './services/socket';
import DashboardRealtimeService from './services/dashboardRealtime';
import { MapUpdatesService } from './services/mapUpdates';
import { setSocketService } from './controllers/location';
import { setSocketService as setAlertSocketService } from './controllers/alerts';

// Load environment variables
dotenv.config();

const app = express();
const server = createServer(app);
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/tourist-safety-system';

// Initialize Socket.io service
const socketService = new SocketService(server);

// Initialize Dashboard Real-time service
const dashboardRealtimeService = new DashboardRealtimeService(socketService);

// Initialize Map Updates service
const mapUpdatesService = new MapUpdatesService(socketService);

// Inject socket service into controllers
setSocketService(socketService);
setAlertSocketService(socketService);

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Tourist Safety System API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/location', locationRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/safety-score', safetyScoreRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/tourist/itinerary', itineraryRoutes);
app.use('/api/digital-id-hash', digitalIdRoutes);

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
    error: 'SERVER_ERROR',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
    error: 'ROUTE_NOT_FOUND'
  });
});

// Database connection
const connectDB = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
};

// Start server
const startServer = async () => {
  try {
    await connectDB();
    
    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🌐 Health check: http://localhost:${PORT}/health`);
      console.log(`🔐 Auth endpoints: http://localhost:${PORT}/api/auth`);
      console.log(`📍 Location endpoints: http://localhost:${PORT}/api/location`);
      console.log(`🚨 Alert endpoints: http://localhost:${PORT}/api/alerts`);
      console.log(`📊 Safety Score endpoints: http://localhost:${PORT}/api/safety-score`);
      console.log(`� Dashboard endpoints: http://localhost:${PORT}/api/dashboard`);
      console.log(`🗺️ Itinerary endpoints: http://localhost:${PORT}/api/tourist/itinerary`);
      console.log(`�🔌 Socket.io enabled for real-time updates`);
      console.log(`📡 Live map updates activated`);
      
      // Start live map updates (dashboard updates start automatically)
      mapUpdatesService.startLiveMapUpdates();
      
      const connectedUsers = socketService.getConnectedUsersCount();
      console.log(`👥 Connected users: ${connectedUsers.total} (Tourists: ${connectedUsers.tourists}, Police: ${connectedUsers.police})`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Handle process termination
process.on('SIGTERM', async () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  mapUpdatesService.stopLiveMapUpdates();
  await mongoose.connection.close();
  console.log('MongoDB connection closed.');
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received. Shutting down gracefully...');
  mapUpdatesService.stopLiveMapUpdates();
  await mongoose.connection.close();
  console.log('MongoDB connection closed.');
  process.exit(0);
});

// Start the server
startServer();

export default app;