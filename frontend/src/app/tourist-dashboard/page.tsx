'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { 
  MapPin, 
  Shield, 
  AlertTriangle, 
  Phone, 
  MessageCircle, 
  Navigation, 
  Activity,
  Clock,
  Bell,
  Settings,
  LogOut,
  User,
  Heart,
  Zap,
  Target,
  TrendingUp,
  Crosshair,
  Radio,
  Wifi,
  Battery,
  Map,
  Copy,
  CheckCircle
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { gpsService, LocationData, MovementPattern } from '../../services/gpsService';
import { geofencingService, GeofenceAlert, ProximityWarning } from '../../services/geofencingService';
import { aiAnomalyDetectionService, AnomalyDetection, RealTimeAnalytics } from '../../services/aiAnomalyDetectionService';
import { getTouristId } from '../../utils/touristId';
import dynamic from 'next/dynamic';

// Dynamically import the map component to avoid SSR issues
const RealTimeMap = dynamic(() => import('../../components/RealTimeMap'), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-96 bg-gray-900 rounded-lg">
      <div className="text-white text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
        <p>Loading map...</p>
      </div>
    </div>
  )
});

interface User {
  email: string;
  userType: 'tourist' | 'police';
  token: string;
  isAuthenticated: boolean;
}

interface EnhancedDangerAlert {
  id: string;
  type: 'geofence' | 'anomaly' | 'emergency' | 'proximity' | 'ai-detection';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  timestamp: string;
  location: string;
  source: 'gps' | 'geofencing' | 'ai' | 'manual';
  autoEscalated?: boolean;
  confidence?: number;
}

interface SafetyMetrics {
  gpsAccuracy: 'excellent' | 'good' | 'fair' | 'poor' | 'unknown';
  currentZones: string[];
  movementPattern: 'normal' | 'erratic' | 'stationary' | 'suspicious';
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  behaviorScore: number;
  anomaliesDetected: number;
}

const TouristDashboard: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [touristId, setTouristId] = useState<string | null>(null);
  const [idCopied, setIdCopied] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<LocationData | null>(null);
  const [alertCounter, setAlertCounter] = useState(0); // Counter for unique alert IDs
  const [safetyMetrics, setSafetyMetrics] = useState<SafetyMetrics>({
    gpsAccuracy: 'unknown',
    currentZones: [],
    movementPattern: 'normal',
    riskLevel: 'low',
    behaviorScore: 100,
    anomaliesDetected: 0
  });
  const [alerts, setAlerts] = useState<EnhancedDangerAlert[]>([]);
  const [proximityWarnings, setProximityWarnings] = useState<ProximityWarning[]>([]);
  const [realTimeAnalytics, setRealTimeAnalytics] = useState<RealTimeAnalytics | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [emergencyMode, setEmergencyMode] = useState(false);
  const [heartRate, setHeartRate] = useState(75);
  const [batteryLevel, setBatteryLevel] = useState(85);
  const router = useRouter();

  useEffect(() => {
    // Check authentication
    const userData = localStorage.getItem('user');
    if (!userData) {
      router.push('/auth');
      return;
    }

    const parsedUser = JSON.parse(userData);
    if (parsedUser.userType !== 'tourist') {
      router.push('/auth');
      return;
    }

    setUser(parsedUser);

    // Load tourist ID
    const storedTouristId = getTouristId(parsedUser.email) || localStorage.getItem('touristId');
    setTouristId(storedTouristId);

    // Initialize enhanced tracking services
    const initializeServices = async () => {
      try {
        // Start GPS tracking
        const initialLocation = await gpsService.startTracking();
        setCurrentLocation(initialLocation);
        setIsTracking(true);

        // Start geofencing monitoring
        geofencingService.startMonitoring();

        // Start AI anomaly detection
        aiAnomalyDetectionService.startMonitoring(parsedUser.email);

        // Set up service callbacks
        setupServiceCallbacks();

        // Update safety metrics
        updateSafetyMetrics();

        // Start periodic updates
        const updateInterval = setInterval(() => {
          updateSafetyMetrics();
          updateVitalSigns();
        }, 5000); // Update every 5 seconds

        return () => clearInterval(updateInterval);
      } catch (error) {
        console.error('Failed to initialize tracking services:', error);
        addAlert({
          id: Date.now().toString(),
          type: 'emergency',
          severity: 'high',
          message: 'GPS tracking failed to start. Please enable location permissions.',
          timestamp: new Date().toISOString(),
          location: 'Unknown',
          source: 'gps'
        });
      }
    };

    initializeServices();

    return () => {
      // Cleanup services
      gpsService.stopTracking();
      geofencingService.stopMonitoring();
      aiAnomalyDetectionService.stopMonitoring();
    };
  }, [router]);

  // Initialize all tracking services
  // const initializeTrackingServices = async (userId: string) => {
  //   // This function is now integrated into useEffect
  // };

  // Set up callbacks for all services
  const setupServiceCallbacks = () => {
    // GPS location updates
    gpsService.onLocationUpdate((location: LocationData) => {
      setCurrentLocation(location);
      
      // Update geofencing with new location
      const geofenceAlerts = geofencingService.updateLocation(location);
      processGeofenceAlerts(geofenceAlerts);
      
      // Update AI analysis
      const movement = gpsService.analyzeMovementPattern();
      const anomalies = aiAnomalyDetectionService.processLocationUpdate(location, movement, heartRate);
      processAnomalies(anomalies);
    });

    // Geofencing alerts
    geofencingService.onAlert((alert: GeofenceAlert) => {
      addAlert({
        id: `geofence_${alert.id}_${Math.random().toString(36).substring(2, 9)}`,
        type: 'geofence',
        severity: alert.severity,
        message: alert.message,
        timestamp: new Date(alert.timestamp).toISOString(),
        location: alert.location.address,
        source: 'geofencing'
      });
    });

    // Proximity warnings
    geofencingService.onProximityWarning((warnings: ProximityWarning[]) => {
      setProximityWarnings(warnings);
      
      // Add proximity alerts
      warnings.forEach((warning, index) => {
        addAlert({
          id: `proximity_${Date.now()}_${index}_${Math.random().toString(36).substring(2, 9)}`,
          type: 'proximity',
          severity: warning.severity,
          message: warning.message,
          timestamp: new Date().toISOString(),
          location: warning.zoneName,
          source: 'geofencing'
        });
      });
    });

    // AI anomaly detection
    aiAnomalyDetectionService.onAnomalyDetected((anomaly: AnomalyDetection) => {
      addAlert({
        id: `ai_${anomaly.id}_${Math.random().toString(36).substring(2, 9)}`,
        type: 'ai-detection',
        severity: anomaly.severity,
        message: anomaly.description,
        timestamp: new Date(anomaly.timestamp).toISOString(),
        location: anomaly.location.address,
        source: 'ai',
        confidence: anomaly.confidence
      });

      // Auto-escalate critical anomalies
      if (anomaly.severity === 'critical') {
        setTimeout(() => {
          if (!emergencyMode) {
            escalateToPolice(anomaly);
          }
        }, 15000); // 15 seconds for critical anomalies
      }
    });
  };

  // Process geofence alerts
  const processGeofenceAlerts = (geofenceAlerts: GeofenceAlert[]) => {
    geofenceAlerts.forEach(alert => {
      // Auto-escalate danger zone entries
      if (alert.type === 'entry' && alert.severity === 'high') {
        setTimeout(() => {
          if (!emergencyMode) {
            escalateToPolice(alert);
          }
        }, 30000); // 30 seconds for danger zone entry
      }
    });
  };

  // Process AI anomalies
  const processAnomalies = (anomalies: AnomalyDetection[]) => {
    if (anomalies.length === 0) return;

    // Check for panic-level anomalies
    const panicAnomalies = anomalies.filter(a => a.type === 'panic' || a.severity === 'critical');
    if (panicAnomalies.length > 0) {
      setEmergencyMode(true);
      
      // Immediate escalation for panic situations
      setTimeout(() => {
        escalateToPolice(panicAnomalies[0]);
      }, 5000); // Only 5 seconds for panic situations
    }
  };

  // Update safety metrics from all services
  const updateSafetyMetrics = () => {
    const gpsAccuracy = gpsService.getAccuracyStatus();
    const currentZones = geofencingService.getCurrentZones().map(zone => zone.name);
    const analytics = aiAnomalyDetectionService.getRealTimeAnalytics();
    const movement = gpsService.analyzeMovementPattern();
    
    setRealTimeAnalytics(analytics);
    
    setSafetyMetrics({
      gpsAccuracy,
      currentZones,
      movementPattern: movement.isErratic ? 'erratic' : 
                      movement.stationaryTime > 20 ? 'stationary' : 'normal',
      riskLevel: analytics.currentRiskLevel,
      behaviorScore: analytics.behaviorScore,
      anomaliesDetected: analytics.anomaliesDetected
    });
  };

  // Update vital signs (mock data - in real app would come from wearables)
  const updateVitalSigns = () => {
    // Simulate heart rate changes based on risk level
    setHeartRate(prev => {
      const baseRate = 75;
      const riskMultiplier = safetyMetrics.riskLevel === 'critical' ? 1.6 :
                           safetyMetrics.riskLevel === 'high' ? 1.4 :
                           safetyMetrics.riskLevel === 'medium' ? 1.2 : 1.0;
      const targetRate = Math.round(baseRate * riskMultiplier);
      return Math.round(prev + (targetRate - prev) * 0.1); // Smooth transition
    });

    // Simulate battery drain
    setBatteryLevel(prev => Math.max(10, prev - 0.1));
  };

  // Add alert to the system with unique ID and duplicate prevention
  const addAlert = (alert: EnhancedDangerAlert) => {
    // Increment counter for uniqueness
    setAlertCounter(prev => prev + 1);
    
    // Create truly unique ID with counter, timestamp, and random string
    const uniqueId = `alert_${alertCounter + 1}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    
    const uniqueAlert = {
      ...alert,
      id: uniqueId
    };
    
    setAlerts(prev => {
      // Double-check for duplicates (shouldn't happen with our new system)
      const existingIds = new Set(prev.map(a => a.id));
      if (existingIds.has(uniqueAlert.id)) {
        console.warn('Duplicate alert ID detected and prevented:', uniqueAlert.id);
        uniqueAlert.id = `${uniqueId}_backup_${Math.random().toString(36).substring(2, 9)}`;
      }
      
      return [uniqueAlert, ...prev.slice(0, 9)]; // Keep last 10 alerts
    });

    // Show browser notification
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('Safety Alert!', {
        body: alert.message,
        icon: '/favicon.ico'
      });
    }
  };

  // Enhanced escalation to police with more context
  const escalateToPolice = (alert: AnomalyDetection | GeofenceAlert | { description?: string; message?: string; confidence?: number }) => {
    console.log('Escalating to police with enhanced context:', alert);
    setEmergencyMode(true);
    
    // Extract message safely from different alert types
    let alertMessage = 'Emergency situation detected';
    let alertConfidence = 95;
    
    if ('description' in alert && alert.description) {
      alertMessage = alert.description;
    } else if ('message' in alert && alert.message) {
      alertMessage = alert.message;
    }
    
    if ('confidence' in alert && alert.confidence) {
      alertConfidence = alert.confidence;
    }
    
    const escalationAlert: EnhancedDangerAlert = {
      id: `escalation_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      type: 'emergency',
      severity: 'critical',
      message: `EMERGENCY: Auto-escalated to police - ${alertMessage}`,
      timestamp: new Date().toISOString(),
      location: currentLocation?.address || 'Unknown location',
      source: 'ai',
      autoEscalated: true,
      confidence: alertConfidence
    };
    
    addAlert(escalationAlert);
  };

  const handleEmergencySOS = () => {
    setEmergencyMode(true);
    const emergencyAlert: EnhancedDangerAlert = {
      id: `sos_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      type: 'emergency',
      severity: 'critical',
      message: 'EMERGENCY SOS ACTIVATED - Help is on the way!',
      timestamp: new Date().toISOString(),
      location: currentLocation?.address || 'Unknown location',
      source: 'manual'
    };
    
    addAlert(emergencyAlert);

    // Immediate police notification for manual SOS
    setTimeout(() => {
      const policeResponse: EnhancedDangerAlert = {
        id: `police_response_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
        type: 'emergency',
        severity: 'critical',
        message: 'Police unit dispatched to your location',
        timestamp: new Date().toISOString(),
        location: 'ETA: 3-5 minutes',
        source: 'manual'
      };
      addAlert(policeResponse);
    }, 2000);
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('authToken');
    localStorage.removeItem('touristId');
    router.push('/auth');
  };

  const copyTouristId = async () => {
    if (touristId) {
      try {
        await navigator.clipboard.writeText(touristId);
        setIdCopied(true);
        setTimeout(() => setIdCopied(false), 2000);
      } catch (err) {
        console.error('Failed to copy tourist ID:', err);
      }
    }
  };

  const getSafetyColor = () => {
    switch (safetyMetrics.riskLevel) {
      case 'low': return 'text-green-400';
      case 'medium': return 'text-yellow-400';
      case 'high': return 'text-orange-400';
      case 'critical': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  const getSafetyBgColor = () => {
    switch (safetyMetrics.riskLevel) {
      case 'low': return 'from-green-500/20 to-green-600/20 border-green-500/30';
      case 'medium': return 'from-yellow-500/20 to-yellow-600/20 border-yellow-500/30';
      case 'high': return 'from-orange-500/20 to-orange-600/20 border-orange-500/30';
      case 'critical': return 'from-red-500/20 to-red-600/20 border-red-500/30';
      default: return 'from-gray-500/20 to-gray-600/20 border-gray-500/30';
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 to-purple-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <header className="bg-gradient-to-r from-black/40 via-purple-900/30 to-black/40 backdrop-blur-md border-b border-white/20 p-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500 rounded-xl flex items-center justify-center shadow-xl">
              <User className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
                Tourist Dashboard
              </h1>
              <p className="text-purple-200 text-sm">{user.email}</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <button 
              onClick={() => router.push('/profile')}
              className="p-2 text-white/60 hover:text-white transition-colors rounded-lg hover:bg-white/10"
              title="View Profile"
            >
              <User className="w-5 h-5" />
            </button>
            <button 
              onClick={() => router.push('/settings')}
              className="p-2 text-white/60 hover:text-white transition-colors rounded-lg hover:bg-white/10"
              title="Settings"
            >
              <Settings className="w-5 h-5" />
            </button>
            <button 
              onClick={handleLogout}
              className="p-2 text-white/60 hover:text-white transition-colors"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Emergency SOS Button */}
        <motion.button
          onClick={handleEmergencySOS}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className={`w-full p-8 rounded-2xl font-bold text-2xl text-white transition-all shadow-2xl ${
            emergencyMode 
              ? 'bg-gradient-to-br from-red-500 via-red-600 to-red-700 animate-pulse ring-4 ring-red-500/50' 
              : 'bg-gradient-to-br from-red-500 via-red-600 to-red-700 hover:from-red-600 hover:via-red-700 hover:to-red-800 transform hover:shadow-red-500/25 hover:shadow-xl'
          }`}
        >
          <div className="flex items-center justify-center space-x-4">
            <div className="p-2 bg-white/20 rounded-full">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <span>{emergencyMode ? 'EMERGENCY MODE ACTIVE' : 'EMERGENCY SOS'}</span>
          </div>
          {emergencyMode && (
            <div className="mt-4 p-3 bg-black/20 rounded-lg">
              <p className="text-red-100 text-lg">🚨 Police have been notified</p>
              <p className="text-red-200 text-sm">Help is on the way • Stay calm</p>
            </div>
          )}
        </motion.button>

        {/* Tourist ID Card */}
        {touristId && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-br from-blue-900/40 via-purple-900/40 to-indigo-900/40 backdrop-blur-md border border-blue-500/30 rounded-2xl p-6 shadow-xl"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                Your Digital Tourist ID
              </h3>
              <div className="p-2 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg">
                <User className="w-6 h-6 text-white" />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="p-4 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-xl border border-blue-400/30">
                  <Shield className="w-8 h-8 text-blue-400" />
                </div>
                <div>
                  <p className="text-white font-mono text-xl font-bold tracking-wider">{touristId}</p>
                  <p className="text-blue-300 text-sm mt-1">🔒 Keep this ID safe • Share only with authorities</p>
                </div>
              </div>
              <button
                onClick={copyTouristId}
                className="flex items-center space-x-2 bg-gradient-to-r from-blue-500/20 to-cyan-500/20 hover:from-blue-500/30 hover:to-cyan-500/30 p-4 rounded-xl transition-all border border-blue-400/30 hover:border-blue-300/50"
              >
                {idCopied ? (
                  <>
                    <CheckCircle className="w-5 h-5 text-green-400" />
                    <span className="text-green-400 text-sm font-medium">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-5 h-5 text-blue-400" />
                    <span className="text-blue-400 text-sm font-medium">Copy ID</span>
                  </>
                )}
              </button>
            </div>
          </motion.div>
        )}

        {/* Real-time Map Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Live Location & Risk Map</h3>
            <MapPin className="w-6 h-6 text-green-400" />
          </div>
          <RealTimeMap
            userType="tourist"
            onLocationUpdate={(location) => {
              // Handle location updates for enhanced tracking
              console.log('Location updated:', location);
            }}
            onRiskZoneEnter={(zone) => {
              // Handle risk zone entry alerts
              const alert: EnhancedDangerAlert = {
                id: `zone_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
                type: 'geofence',
                severity: zone.severity,
                message: `Entered ${zone.title}: ${zone.description}`,
                timestamp: new Date().toISOString(),
                location: zone.title,
                source: 'geofencing'
              };
              addAlert(alert);
            }}
          />
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Safety Status */}
          <div className={`bg-gradient-to-br ${getSafetyBgColor()} backdrop-blur-md border rounded-2xl p-6`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Safety Status</h3>
              <Shield className={`w-6 h-6 ${getSafetyColor()}`} />
            </div>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-2xl font-bold ${getSafetyColor()}`}>
                    {safetyMetrics.riskLevel.toUpperCase()}
                  </span>
                  <span className="text-white text-lg font-bold">{safetyMetrics.behaviorScore}%</span>
                </div>
                <div className="w-full bg-white/20 rounded-full h-3">
                  <div 
                    className={`h-3 rounded-full transition-all duration-500 ${
                      safetyMetrics.behaviorScore >= 70 ? 'bg-green-500' :
                      safetyMetrics.behaviorScore >= 40 ? 'bg-yellow-500' :
                      safetyMetrics.behaviorScore >= 20 ? 'bg-orange-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${safetyMetrics.behaviorScore}%` }}
                  />
                </div>
              </div>
              <div className="space-y-1">
                {safetyMetrics.currentZones.length > 0 ? (
                  safetyMetrics.currentZones.map((zone: string, index: number) => (
                    <div key={index} className="text-white/80 text-sm flex items-center">
                      <div className="w-2 h-2 bg-orange-400 rounded-full mr-2" />
                      Currently in: {zone}
                    </div>
                  ))
                ) : (
                  <div className="text-white/80 text-sm flex items-center">
                    <div className="w-2 h-2 bg-green-400 rounded-full mr-2" />
                    GPS Accuracy: {safetyMetrics.gpsAccuracy}
                  </div>
                )}
                <div className="text-white/80 text-sm flex items-center">
                  <div className="w-2 h-2 bg-blue-400 rounded-full mr-2" />
                  Movement: {safetyMetrics.movementPattern}
                </div>
                {safetyMetrics.anomaliesDetected > 0 && (
                  <div className="text-white/80 text-sm flex items-center">
                    <div className="w-2 h-2 bg-red-400 rounded-full mr-2" />
                    {safetyMetrics.anomaliesDetected} anomalies detected
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Current Location */}
          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Current Location</h3>
              <MapPin className="w-6 h-6 text-blue-400" />
            </div>
            {currentLocation && (
              <div className="space-y-3">
                <div>
                  <p className="text-white font-medium">{currentLocation.address}</p>
                  <p className="text-white/60 text-sm">
                    {currentLocation.coordinates.latitude.toFixed(4)}, {currentLocation.coordinates.longitude.toFixed(4)}
                  </p>
                </div>
                <div className="flex items-center justify-between">
                  <span className={`text-sm font-medium ${isTracking ? 'text-green-400' : 'text-red-400'}`}>
                    {isTracking ? '● Live Tracking' : '● Tracking Disabled'}
                  </span>
                  <button
                    onClick={() => setIsTracking(!isTracking)}
                    className="px-3 py-1 bg-blue-500 text-white text-sm rounded-lg hover:bg-blue-600 transition-colors"
                  >
                    {isTracking ? 'Disable' : 'Enable'}
                  </button>
                </div>
                <p className="text-white/60 text-xs">
                  Last updated: {new Date(currentLocation.timestamp).toLocaleTimeString()}
                </p>
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-3">
              <button className="flex flex-col items-center p-3 bg-white/10 rounded-lg hover:bg-white/20 transition-colors">
                <Phone className="w-6 h-6 text-green-400 mb-1" />
                <span className="text-white text-sm">Emergency Call</span>
              </button>
              <button className="flex flex-col items-center p-3 bg-white/10 rounded-lg hover:bg-white/20 transition-colors">
                <MessageCircle className="w-6 h-6 text-blue-400 mb-1" />
                <span className="text-white text-sm">Send Message</span>
              </button>
              <button className="flex flex-col items-center p-3 bg-white/10 rounded-lg hover:bg-white/20 transition-colors">
                <Navigation className="w-6 h-6 text-purple-400 mb-1" />
                <span className="text-white text-sm">Get Directions</span>
              </button>
              <button className="flex flex-col items-center p-3 bg-white/10 rounded-lg hover:bg-white/20 transition-colors">
                <Activity className="w-6 h-6 text-orange-400 mb-1" />
                <span className="text-white text-sm">Health Check</span>
              </button>
            </div>
          </div>
        </div>

        {/* Recent Alerts */}
        <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Recent Alerts</h3>
            <Bell className="w-6 h-6 text-yellow-400" />
          </div>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {alerts.length === 0 ? (
              <p className="text-white/60 text-center py-8">No alerts at the moment</p>
            ) : (
              alerts.map((alert) => (
                <motion.div
                  key={alert.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`p-4 rounded-lg border ${
                    alert.severity === 'critical' ? 'bg-red-500/20 border-red-500/30' :
                    alert.severity === 'high' ? 'bg-orange-500/20 border-orange-500/30' :
                    alert.severity === 'medium' ? 'bg-yellow-500/20 border-yellow-500/30' :
                    'bg-blue-500/20 border-blue-500/30'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <AlertTriangle className={`w-4 h-4 ${
                          alert.severity === 'critical' ? 'text-red-400' :
                          alert.severity === 'high' ? 'text-orange-400' :
                          alert.severity === 'medium' ? 'text-yellow-400' :
                          'text-blue-400'
                        }`} />
                        <span className={`text-sm font-medium uppercase ${
                          alert.severity === 'critical' ? 'text-red-400' :
                          alert.severity === 'high' ? 'text-orange-400' :
                          alert.severity === 'medium' ? 'text-yellow-400' :
                          'text-blue-400'
                        }`}>
                          {alert.severity} • {alert.type.replace('-', ' ')}
                        </span>
                      </div>
                      <p className="text-white mb-1">{alert.message}</p>
                      <div className="flex items-center space-x-4 text-white/60 text-xs">
                        <span className="flex items-center">
                          <MapPin className="w-3 h-3 mr-1" />
                          {alert.location}
                        </span>
                        <span className="flex items-center">
                          <Clock className="w-3 h-3 mr-1" />
                          {new Date(alert.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4 }}
            className="bg-gradient-to-br from-red-900/40 via-rose-900/40 to-pink-900/40 backdrop-blur-md border border-red-500/30 rounded-2xl p-6 text-center shadow-xl hover:shadow-red-500/20 transition-all hover:scale-105"
          >
            <div className="p-3 bg-gradient-to-br from-red-500 to-rose-500 rounded-xl mx-auto mb-4 w-fit shadow-lg">
              <Heart className="w-8 h-8 text-white" />
            </div>
            <h4 className="text-white font-bold mb-2 text-lg">Heart Rate</h4>
            <p className="text-3xl font-bold bg-gradient-to-r from-red-400 to-rose-400 bg-clip-text text-transparent mb-1">72 BPM</p>
            <div className="flex items-center justify-center space-x-2">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <p className="text-green-400 text-sm font-medium">Normal Range</p>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5 }}
            className="bg-gradient-to-br from-blue-900/40 via-cyan-900/40 to-teal-900/40 backdrop-blur-md border border-blue-500/30 rounded-2xl p-6 text-center shadow-xl hover:shadow-blue-500/20 transition-all hover:scale-105"
          >
            <div className="p-3 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl mx-auto mb-4 w-fit shadow-lg">
              <Activity className="w-8 h-8 text-white" />
            </div>
            <h4 className="text-white font-bold mb-2 text-lg">Daily Activity</h4>
            <p className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent mb-1">5.2k</p>
            <div className="flex items-center justify-center space-x-2">
              <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
              <p className="text-blue-400 text-sm font-medium">Steps Today</p>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.6 }}
            className="bg-gradient-to-br from-amber-900/40 via-yellow-900/40 to-orange-900/40 backdrop-blur-md border border-amber-500/30 rounded-2xl p-6 text-center shadow-xl hover:shadow-amber-500/20 transition-all hover:scale-105"
          >
            <div className="p-3 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl mx-auto mb-4 w-fit shadow-lg">
              <Zap className="w-8 h-8 text-white" />
            </div>
            <h4 className="text-white font-bold mb-2 text-lg">Device Battery</h4>
            <p className="text-3xl font-bold bg-gradient-to-r from-amber-400 to-yellow-400 bg-clip-text text-transparent mb-1">84%</p>
            <div className="flex items-center justify-center space-x-2">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <p className="text-green-400 text-sm font-medium">Optimal Level</p>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default TouristDashboard;