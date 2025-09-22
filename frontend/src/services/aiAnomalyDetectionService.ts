import { LocationData, MovementPattern, Coordinates } from './gpsService';

export interface AnomalyDetection {
  id: string;
  type: 'speed' | 'direction' | 'stationary' | 'pattern' | 'panic' | 'deviation';
  severity: 'low' | 'medium' | 'high' | 'critical';
  confidence: number; // 0-100
  description: string;
  timestamp: number;
  location: LocationData;
  details: {
    [key: string]: string | number | boolean | string[] | number[] | Coordinates | { start: number; end: number };
  };
}

export interface TouristBehaviorProfile {
  userId: string;
  avgSpeed: number;
  commonAreas: Coordinates[];
  usualActiveHours: { start: number; end: number };
  typicalMovementPattern: 'walker' | 'public-transport' | 'taxi' | 'mixed';
  baselineHeartRate: number;
  stressThreshold: number;
}

export interface RealTimeAnalytics {
  currentRiskLevel: 'low' | 'medium' | 'high' | 'critical';
  anomaliesDetected: number;
  lastAnomalyTime: number | null;
  behaviorScore: number; // 0-100 (100 = normal behavior)
  predictedNextLocation?: Coordinates;
  estimatedDestination?: string;
}

class AIAnomalyDetectionService {
  private behaviorProfile: TouristBehaviorProfile | null = null;
  private locationHistory: LocationData[] = [];
  private movementHistory: MovementPattern[] = [];
  private anomalies: AnomalyDetection[] = [];
  private anomalyCallbacks: ((anomaly: AnomalyDetection) => void)[] = [];
  private isMonitoring = false;

  // Machine learning thresholds (in real app, these would be trained)
  private readonly THRESHOLDS = {
    SPEED_ANOMALY: 45, // m/s (162 km/h) - truly dangerous vehicular speed
    MODERATE_SPEED_ALERT: 30, // m/s (108 km/h) - highway speeds but still concerning
    SLOW_SPEED_ANOMALY: 0.05, // m/s - almost stationary for too long
    DIRECTION_CHANGE_THRESHOLD: 120, // degrees - very sharp direction changes
    STATIONARY_TIME_ALERT: 60, // minutes - extended stationary time
    HEART_RATE_SPIKE: 40, // BPM above baseline
    PANIC_HEART_RATE: 140, // BPM absolute threshold
    DEVIATION_DISTANCE: 5000, // meters (5km) - significant deviation from usual areas
    CONSECUTIVE_ANOMALIES_THRESHOLD: 3, // Number of consecutive anomalies before escalation
    TIME_BETWEEN_ANOMALIES: 60000, // 1 minute - minimum time between similar anomalies
    PATTERN_CONFIDENCE_THRESHOLD: 75 // minimum confidence for anomaly detection
  };

  // Start AI monitoring
  startMonitoring(userId: string): void {
    this.isMonitoring = true;
    this.initializeBehaviorProfile(userId);
    console.log('AI Anomaly Detection started for user:', userId);
  }

  // Stop AI monitoring
  stopMonitoring(): void {
    this.isMonitoring = false;
    this.anomalies = [];
    console.log('AI Anomaly Detection stopped');
  }

  // Initialize or load user behavior profile
  private initializeBehaviorProfile(userId: string): void {
    // In real app, this would load from database/API
    this.behaviorProfile = {
      userId,
      avgSpeed: 1.4, // Average walking speed
      commonAreas: [
        { latitude: 28.6139, longitude: 77.2090, accuracy: 10 }, // Connaught Place
        { latitude: 28.6562, longitude: 77.2410, accuracy: 10 }  // Red Fort
      ],
      usualActiveHours: { start: 8, end: 22 },
      typicalMovementPattern: 'walker',
      baselineHeartRate: 75,
      stressThreshold: 90
    };
  }

  // Process new location data for anomaly detection
  processLocationUpdate(location: LocationData, movement: MovementPattern, heartRate?: number): AnomalyDetection[] {
    if (!this.isMonitoring || !this.behaviorProfile) return [];

    // Add to history
    this.locationHistory.push(location);
    this.movementHistory.push(movement);

    // Keep only recent history (last 50 points)
    if (this.locationHistory.length > 50) {
      this.locationHistory = this.locationHistory.slice(-50);
      this.movementHistory = this.movementHistory.slice(-50);
    }

    const detectedAnomalies: AnomalyDetection[] = [];

    // Speed anomaly detection
    const speedAnomalies = this.detectSpeedAnomalies(location, movement);
    detectedAnomalies.push(...speedAnomalies);

    // Movement pattern anomaly detection
    const patternAnomalies = this.detectPatternAnomalies(location, movement);
    detectedAnomalies.push(...patternAnomalies);

    // Stationary behavior anomaly
    const stationaryAnomaly = this.detectStationaryAnomaly(movement);
    if (stationaryAnomaly) detectedAnomalies.push(stationaryAnomaly);

    // Location deviation anomaly
    const deviationAnomaly = this.detectLocationDeviation(location);
    if (deviationAnomaly) detectedAnomalies.push(deviationAnomaly);

    // Heart rate anomaly (if available)
    if (heartRate) {
      const heartRateAnomaly = this.detectHeartRateAnomaly(location, heartRate);
      if (heartRateAnomaly) detectedAnomalies.push(heartRateAnomaly);
    }

    // Time-based anomaly
    const timeAnomaly = this.detectTimeBasedAnomaly(location);
    if (timeAnomaly) detectedAnomalies.push(timeAnomaly);

    // Store anomalies and notify callbacks
    detectedAnomalies.forEach(anomaly => {
      this.anomalies.push(anomaly);
      this.anomalyCallbacks.forEach(callback => callback(anomaly));
    });

    // Keep only recent anomalies (last 24 hours)
    const oneDayAgo = Date.now() - (24 * 60 * 60 * 1000);
    this.anomalies = this.anomalies.filter(a => a.timestamp > oneDayAgo);

    return detectedAnomalies;
  }

  // Detect speed-related anomalies
  private detectSpeedAnomalies(location: LocationData, movement: MovementPattern): AnomalyDetection[] {
    const anomalies: AnomalyDetection[] = [];

    // Check for recent similar anomalies to prevent spam
    const recentSpeedAnomalies = this.anomalies.filter(a => 
      a.type === 'speed' && 
      (Date.now() - a.timestamp) < this.THRESHOLDS.TIME_BETWEEN_ANOMALIES
    );

    if (recentSpeedAnomalies.length > 0) {
      return anomalies; // Skip if recent similar anomaly exists
    }

    // Critical speed - truly dangerous (45+ m/s = 162+ km/h)
    if (movement.averageSpeed > this.THRESHOLDS.SPEED_ANOMALY) {
      anomalies.push({
        id: `speed_critical_${Date.now()}`,
        type: 'speed',
        severity: 'critical',
        confidence: Math.min(95, (movement.averageSpeed / this.THRESHOLDS.SPEED_ANOMALY) * 90),
        description: `CRITICAL: Extremely high speed detected: ${movement.averageSpeed.toFixed(1)} m/s (${(movement.averageSpeed * 3.6).toFixed(1)} km/h) - Possible vehicle accident or emergency`,
        timestamp: Date.now(),
        location,
        details: {
          detectedSpeed: movement.averageSpeed,
          expectedSpeed: this.behaviorProfile?.avgSpeed || 2,
          speedType: 'emergency_vehicle_or_accident',
          riskLevel: 'immediate_danger'
        }
      });
    }
    // High speed - concerning but not critical (30-45 m/s = 108-162 km/h)
    else if (movement.averageSpeed > this.THRESHOLDS.MODERATE_SPEED_ALERT) {
      anomalies.push({
        id: `speed_high_${Date.now()}`,
        type: 'speed',
        severity: 'high',
        confidence: Math.min(85, (movement.averageSpeed / this.THRESHOLDS.MODERATE_SPEED_ALERT) * 75),
        description: `High speed detected: ${movement.averageSpeed.toFixed(1)} m/s (${(movement.averageSpeed * 3.6).toFixed(1)} km/h) - Monitor for safety`,
        timestamp: Date.now(),
        location,
        details: {
          detectedSpeed: movement.averageSpeed,
          expectedSpeed: this.behaviorProfile?.avgSpeed || 2,
          speedType: 'highway_vehicle',
          riskLevel: 'elevated'
        }
      });
    }

    // Only flag erratic movement if there's actual concern
    if (movement.isErratic && movement.averageSpeed > 5) { // Only if moving at reasonable speed
      const recentErraticAnomalies = this.anomalies.filter(a => 
        a.type === 'pattern' && 
        (Date.now() - a.timestamp) < this.THRESHOLDS.TIME_BETWEEN_ANOMALIES * 2
      );

      if (recentErraticAnomalies.length === 0) {
        anomalies.push({
          id: `speed_erratic_${Date.now()}`,
          type: 'pattern',
          severity: movement.averageSpeed > 15 ? 'medium' : 'low',
          confidence: 70,
          description: 'Erratic movement pattern detected - monitoring for distress signals',
          timestamp: Date.now(),
          location,
          details: {
            patternType: 'erratic_speed',
            averageSpeed: movement.averageSpeed,
            context: 'movement_irregularity'
          }
        });
      }
    }

    return anomalies;
  }

  // Detect movement pattern anomalies
  private detectPatternAnomalies(location: LocationData, movement: MovementPattern): AnomalyDetection[] {
    const anomalies: AnomalyDetection[] = [];

    // Sudden direction changes (possible panic or confusion)
    if (this.movementHistory.length >= 3) {
      const recentDirections = this.movementHistory.slice(-3).map(m => m.direction);
      const directionChanges = [];
      
      for (let i = 1; i < recentDirections.length; i++) {
        const change = Math.abs(recentDirections[i] - recentDirections[i - 1]);
        directionChanges.push(Math.min(change, 360 - change)); // Handle wrap-around
      }

      const avgDirectionChange = directionChanges.reduce((sum, change) => sum + change, 0) / directionChanges.length;
      
      if (avgDirectionChange > this.THRESHOLDS.DIRECTION_CHANGE_THRESHOLD) {
        anomalies.push({
          id: `direction_change_${Date.now()}`,
          type: 'direction',
          severity: avgDirectionChange > 150 ? 'high' : 'medium',
          confidence: Math.min(90, (avgDirectionChange / 180) * 100),
          description: `Frequent direction changes detected - possible disorientation or panic`,
          timestamp: Date.now(),
          location,
          details: {
            avgDirectionChange,
            recentDirections,
            possibleCauses: ['disorientation', 'panic', 'evasive_behavior']
          }
        });
      }
    }

    return anomalies;
  }

  // Detect stationary behavior anomaly
  private detectStationaryAnomaly(movement: MovementPattern): AnomalyDetection | null {
    if (movement.stationaryTime > this.THRESHOLDS.STATIONARY_TIME_ALERT) {
      return {
        id: `stationary_${Date.now()}`,
        type: 'stationary',
        severity: movement.stationaryTime > 60 ? 'high' : 'medium',
        confidence: Math.min(95, (movement.stationaryTime / this.THRESHOLDS.STATIONARY_TIME_ALERT) * 80),
        description: `Tourist has been stationary for ${movement.stationaryTime.toFixed(1)} minutes`,
        timestamp: Date.now(),
        location: this.locationHistory[this.locationHistory.length - 1],
        details: {
          stationaryDuration: movement.stationaryTime,
          possibleCauses: ['rest', 'lost', 'medical_emergency', 'waiting']
        }
      };
    }
    return null;
  }

  // Detect location deviation from usual areas
  private detectLocationDeviation(location: LocationData): AnomalyDetection | null {
    if (!this.behaviorProfile) return null;

    // Check for recent deviation anomalies to prevent spam
    const recentDeviationAnomalies = this.anomalies.filter(a => 
      a.type === 'deviation' && 
      (Date.now() - a.timestamp) < this.THRESHOLDS.TIME_BETWEEN_ANOMALIES * 10 // Longer cooldown for location
    );

    if (recentDeviationAnomalies.length > 0) {
      return null; // Skip if recent deviation anomaly exists
    }

    // If no common areas established yet, don't flag deviation
    if (this.behaviorProfile.commonAreas.length === 0) {
      return null;
    }

    // Calculate distance to nearest common area
    let minDistance = Number.MAX_VALUE;
    for (const commonArea of this.behaviorProfile.commonAreas) {
      const distance = this.calculateDistance(location.coordinates, commonArea);
      minDistance = Math.min(minDistance, distance);
    }

    // Only flag significant deviations (5+ km)
    if (minDistance > this.THRESHOLDS.DEVIATION_DISTANCE) {
      return {
        id: `deviation_${Date.now()}`,
        type: 'deviation',
        severity: minDistance > 20000 ? 'high' : 'medium', // 20km+ is high, 5-20km is medium
        confidence: Math.min(80, Math.max(60, (minDistance / this.THRESHOLDS.DEVIATION_DISTANCE) * 50)),
        description: `Tourist is ${(minDistance / 1000).toFixed(1)}km away from usual areas`,
        timestamp: Date.now(),
        location,
        details: {
          distanceFromUsualAreas: minDistance,
          nearestCommonArea: this.behaviorProfile.commonAreas[0], // Simplified
          context: minDistance > 20000 ? 'significant_travel' : 'extended_area_exploration'
        }
      };
    }

    return null;
  }

  // Detect heart rate anomalies
  private detectHeartRateAnomaly(location: LocationData, heartRate: number): AnomalyDetection | null {
    if (!this.behaviorProfile) return null;

    const baseline = this.behaviorProfile.baselineHeartRate;
    const spike = heartRate - baseline;

    // Critical heart rate
    if (heartRate > this.THRESHOLDS.PANIC_HEART_RATE) {
      return {
        id: `heart_rate_critical_${Date.now()}`,
        type: 'panic',
        severity: 'critical',
        confidence: 95,
        description: `Critical heart rate detected: ${heartRate} BPM (baseline: ${baseline} BPM)`,
        timestamp: Date.now(),
        location,
        details: {
          currentHeartRate: heartRate,
          baselineHeartRate: baseline,
          spike,
          possibleCauses: ['panic', 'medical_emergency', 'physical_exertion']
        }
      };
    }

    // Significant heart rate spike
    if (spike > this.THRESHOLDS.HEART_RATE_SPIKE) {
      return {
        id: `heart_rate_spike_${Date.now()}`,
        type: 'panic',
        severity: spike > 50 ? 'high' : 'medium',
        confidence: Math.min(90, (spike / this.THRESHOLDS.HEART_RATE_SPIKE) * 80),
        description: `Elevated heart rate detected: ${heartRate} BPM (+${spike} from baseline)`,
        timestamp: Date.now(),
        location,
        details: {
          currentHeartRate: heartRate,
          baselineHeartRate: baseline,
          spike,
          possibleCauses: ['stress', 'fear', 'physical_activity']
        }
      };
    }

    return null;
  }

  // Detect time-based anomalies
  private detectTimeBasedAnomaly(location: LocationData): AnomalyDetection | null {
    if (!this.behaviorProfile) return null;

    const currentHour = new Date(location.timestamp).getHours();
    const { start, end } = this.behaviorProfile.usualActiveHours;

    // Activity outside usual hours
    if (currentHour < start || currentHour > end) {
      return {
        id: `time_anomaly_${Date.now()}`,
        type: 'pattern',
        severity: (currentHour >= 23 || currentHour <= 5) ? 'high' : 'medium',
        confidence: 80,
        description: `Activity detected outside usual hours (${currentHour}:00, usual: ${start}:00-${end}:00)`,
        timestamp: Date.now(),
        location,
        details: {
          currentHour,
          usualActiveHours: this.behaviorProfile.usualActiveHours,
          timeCategory: currentHour >= 22 || currentHour <= 6 ? 'night' : 'unusual'
        }
      };
    }

    return null;
  }

  // Calculate distance between coordinates
  private calculateDistance(coord1: Coordinates, coord2: Coordinates): number {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = coord1.latitude * Math.PI / 180;
    const φ2 = coord2.latitude * Math.PI / 180;
    const Δφ = (coord2.latitude - coord1.latitude) * Math.PI / 180;
    const Δλ = (coord2.longitude - coord1.longitude) * Math.PI / 180;

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  }

  // Get real-time analytics
  getRealTimeAnalytics(): RealTimeAnalytics {
    const recentAnomalies = this.anomalies.filter(a => a.timestamp > Date.now() - (30 * 60 * 1000)); // Last 30 minutes
    
    // Determine current risk level
    let currentRiskLevel: 'low' | 'medium' | 'high' | 'critical' = 'low';
    const criticalAnomalies = recentAnomalies.filter(a => a.severity === 'critical');
    const highAnomalies = recentAnomalies.filter(a => a.severity === 'high');
    
    if (criticalAnomalies.length > 0) {
      currentRiskLevel = 'critical';
    } else if (highAnomalies.length > 1) {
      currentRiskLevel = 'high';
    } else if (highAnomalies.length > 0 || recentAnomalies.length > 3) {
      currentRiskLevel = 'medium';
    }

    // Calculate behavior score
    let behaviorScore = 100;
    recentAnomalies.forEach(anomaly => {
      switch (anomaly.severity) {
        case 'critical': behaviorScore -= 30; break;
        case 'high': behaviorScore -= 20; break;
        case 'medium': behaviorScore -= 10; break;
        case 'low': behaviorScore -= 5; break;
      }
    });
    behaviorScore = Math.max(0, behaviorScore);

    return {
      currentRiskLevel,
      anomaliesDetected: recentAnomalies.length,
      lastAnomalyTime: recentAnomalies.length > 0 ? Math.max(...recentAnomalies.map(a => a.timestamp)) : null,
      behaviorScore
    };
  }

  // Get all detected anomalies
  getAnomalies(): AnomalyDetection[] {
    return [...this.anomalies];
  }

  // Get recent anomalies
  getRecentAnomalies(hours: number = 1): AnomalyDetection[] {
    const cutoff = Date.now() - (hours * 60 * 60 * 1000);
    return this.anomalies.filter(a => a.timestamp > cutoff);
  }

  // Subscribe to anomaly detection
  onAnomalyDetected(callback: (anomaly: AnomalyDetection) => void): void {
    this.anomalyCallbacks.push(callback);
  }

  // Check if currently monitoring
  isCurrentlyMonitoring(): boolean {
    return this.isMonitoring;
  }

  // Update behavior profile (machine learning adaptation)
  updateBehaviorProfile(updates: Partial<TouristBehaviorProfile>): void {
    if (this.behaviorProfile) {
      this.behaviorProfile = { ...this.behaviorProfile, ...updates };
    }
  }

  // Predict tourist behavior (simplified AI prediction)
  predictRiskLevel(location: LocationData, timeMinutes: number = 30): {
    predictedRisk: 'low' | 'medium' | 'high' | 'critical';
    confidence: number;
    factors: string[];
  } {
    const factors: string[] = [];
    let riskScore = 0;

    // Time-based prediction
    const futureTime = new Date(Date.now() + timeMinutes * 60 * 1000);
    const futureHour = futureTime.getHours();
    
    if (futureHour >= 22 || futureHour <= 6) {
      riskScore += 30;
      factors.push('Night-time hours increase risk');
    }

    // Recent anomaly trend
    const recentAnomalies = this.getRecentAnomalies(2); // Last 2 hours
    if (recentAnomalies.length > 0) {
      riskScore += recentAnomalies.length * 15;
      factors.push(`${recentAnomalies.length} recent anomalies detected`);
    }

    // Movement pattern trend
    if (this.movementHistory.length > 0) {
      const latestMovement = this.movementHistory[this.movementHistory.length - 1];
      if (latestMovement.isErratic) {
        riskScore += 20;
        factors.push('Erratic movement pattern detected');
      }
    }

    // Determine predicted risk level
    let predictedRisk: 'low' | 'medium' | 'high' | 'critical';
    if (riskScore >= 70) predictedRisk = 'critical';
    else if (riskScore >= 50) predictedRisk = 'high';
    else if (riskScore >= 30) predictedRisk = 'medium';
    else predictedRisk = 'low';

    const confidence = Math.min(95, 60 + (factors.length * 10));

    return {
      predictedRisk,
      confidence,
      factors
    };
  }
}

// Export singleton instance
export const aiAnomalyDetectionService = new AIAnomalyDetectionService();
export default aiAnomalyDetectionService;