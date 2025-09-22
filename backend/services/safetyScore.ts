import { SafetyScore, LocationLog, Alert, GeoFenceZone, User } from '../models';
import { calculateDistance } from '../utils/geofencing';

interface SafetyFactors {
  locationRisk: number;
  timeOfDay: number;
  crowdDensity: number;
  weatherConditions: number;
  historicalIncidents: number;
  behaviorPattern: number;
  itineraryDeviation: number;
  panicAlertHistory: number;
  inactivityRisk: number;
  aiAnomalyScore: number;
}

interface TripItinerary {
  plannedLocations: Array<{
    latitude: number;
    longitude: number;
    name: string;
    plannedTime: Date;
    type: 'hotel' | 'attraction' | 'restaurant' | 'transport' | 'other';
  }>;
  startDate: Date;
  endDate: Date;
}

interface AIMLModelOutput {
  anomalyProbability: number;
  riskPrediction: number;
  behaviorClassification: 'normal' | 'unusual' | 'concerning' | 'critical';
  confidenceScore: number;
  features: {
    movementPattern: number;
    locationSequence: number;
    timePattern: number;
    socialBehavior: number;
  };
}

/**
 * Calculate comprehensive safety score for a tourist
 * Analyzes last 24-hour LocationLogs, trip itinerary, recent alerts, and AI/ML predictions
 */
export const calculateSafetyScore = async (touristId: string): Promise<any> => {
  try {
    console.log(`🔍 Calculating safety score for tourist: ${touristId}`);
    
    // Get comprehensive data for the last 24 hours
    const last24Hours = new Date();
    last24Hours.setHours(last24Hours.getHours() - 24);
    
    const [
      recentLocations24h,
      recentAlerts,
      tourist,
      allLocationLogs
    ] = await Promise.all([
      LocationLog.find({
        touristId,
        timestamp: { $gte: last24Hours }
      }).sort({ timestamp: -1 }),
      Alert.find({
        touristId,
        timestamp: { $gte: last24Hours }
      }).sort({ timestamp: -1 }),
      User.findById(touristId),
      (LocationLog as any).getRecentLocations(touristId, 20)
    ]);

    if (recentLocations24h.length === 0) {
      throw new Error('No location data available in the last 24 hours for safety score calculation');
    }

    const currentLocation = recentLocations24h[0];
    const { latitude, longitude } = currentLocation;

    // Extract trip itinerary from user profile (if available)
    const tripItinerary = extractTripItinerary(tourist);

    // Calculate comprehensive safety factors
    const factors: SafetyFactors = {
      locationRisk: await calculateLocationRisk(latitude, longitude),
      timeOfDay: calculateTimeOfDayRisk(new Date()),
      crowdDensity: await calculateCrowdDensityRisk(latitude, longitude),
      weatherConditions: await calculateWeatherRisk(latitude, longitude),
      historicalIncidents: await calculateHistoricalIncidentRisk(latitude, longitude),
      behaviorPattern: await calculateBehaviorPatternRisk(touristId, allLocationLogs),
      itineraryDeviation: await calculateItineraryDeviationRisk(currentLocation, tripItinerary),
      panicAlertHistory: calculatePanicAlertRisk(recentAlerts),
      inactivityRisk: calculateInactivityRisk(recentLocations24h),
      aiAnomalyScore: await runAIMLAnomalyDetection(touristId, recentLocations24h, recentAlerts)
    };

    // Enhanced weighted safety score calculation
    const weights = {
      locationRisk: 0.20,
      timeOfDay: 0.10,
      crowdDensity: 0.08,
      weatherConditions: 0.07,
      historicalIncidents: 0.15,
      behaviorPattern: 0.12,
      itineraryDeviation: 0.10,
      panicAlertHistory: 0.08,
      inactivityRisk: 0.05,
      aiAnomalyScore: 0.05
    };

    const numericScore = Math.round(
      factors.locationRisk * weights.locationRisk +
      factors.timeOfDay * weights.timeOfDay +
      factors.crowdDensity * weights.crowdDensity +
      factors.weatherConditions * weights.weatherConditions +
      factors.historicalIncidents * weights.historicalIncidents +
      factors.behaviorPattern * weights.behaviorPattern +
      factors.itineraryDeviation * weights.itineraryDeviation +
      factors.panicAlertHistory * weights.panicAlertHistory +
      factors.inactivityRisk * weights.inactivityRisk +
      factors.aiAnomalyScore * weights.aiAnomalyScore
    );

    // Enhanced risk level assignment with more granular thresholds
    const { riskLevel, riskCategory } = assignRiskLevel(numericScore, factors);

    // Enhanced anomaly detection with AI/ML integration
    const anomalyFlag = await detectComprehensiveAnomalies(touristId, factors, numericScore, recentLocations24h);

    // Generate contextual recommendations
    const recommendations = generateEnhancedSafetyRecommendations(factors, riskLevel, tripItinerary);

    // Predict future risk trends
    const riskTrends = await predictRiskTrends(touristId, factors, numericScore);

    // Create comprehensive safety score record
    const safetyScoreData = {
      touristId,
      timestamp: new Date(),
      numericScore,
      riskLevel,
      riskCategory,
      anomalyFlag,
      factors,
      recommendations,
      riskTrends,
      aimlOutput: await getAIMLModelOutput(touristId, recentLocations24h, factors),
      metadata: {
        algorithmVersion: '2.0.0',
        dataSource: ['location_24h', 'geofence', 'historical', 'behavior', 'itinerary', 'panic_alerts', 'ai_ml'],
        confidence: calculateEnhancedConfidence(factors, recentLocations24h.length),
        analysisTimeframe: '24_hours',
        locationDataPoints: recentLocations24h.length,
        alertCount: recentAlerts.length,
        lastUpdated: new Date()
      }
    };

    const safetyScore = new SafetyScore(safetyScoreData);
    const savedScore = await safetyScore.save();

    console.log(`✅ Safety score calculated: ${numericScore}/100 (${riskLevel}) for tourist ${touristId}`);
    
    return savedScore;
  } catch (error) {
    console.error('Safety score calculation error:', error);
    throw error;
  }
};

/**
 * Extract trip itinerary from user profile
 */
const extractTripItinerary = (tourist: any): TripItinerary | null => {
  try {
    // Check if user has trip itinerary in their profile
    if (tourist && tourist.tripItinerary) {
      return tourist.tripItinerary;
    }
    
    // Placeholder for itinerary extraction from external sources
    // In production, this could integrate with travel booking APIs
    return null;
  } catch (error) {
    console.error('Trip itinerary extraction error:', error);
    return null;
  }
};

/**
 * Calculate itinerary deviation risk
 */
const calculateItineraryDeviationRisk = async (
  currentLocation: any, 
  tripItinerary: TripItinerary | null
): Promise<number> => {
  try {
    if (!tripItinerary || !tripItinerary.plannedLocations.length) {
      return 70; // Neutral score when no itinerary is available
    }

    const currentTime = new Date();
    const { latitude, longitude } = currentLocation;

    // Find the planned location closest to current time
    let closestPlannedLocation = null;
    let minTimeDiff = Infinity;

    for (const planned of tripItinerary.plannedLocations) {
      const timeDiff = Math.abs(currentTime.getTime() - planned.plannedTime.getTime());
      if (timeDiff < minTimeDiff) {
        minTimeDiff = timeDiff;
        closestPlannedLocation = planned;
      }
    }

    if (!closestPlannedLocation) {
      return 60; // Moderate risk if no planned location found
    }

    // Calculate distance from planned location
    const distance = calculateDistance(
      latitude,
      longitude,
      closestPlannedLocation.latitude,
      closestPlannedLocation.longitude
    );

    // Calculate time deviation
    const timeDeviation = minTimeDiff / (1000 * 60 * 60); // hours

    // Risk scoring based on deviation
    let deviationScore = 80; // Start with low risk

    // Distance penalty
    if (distance > 10) deviationScore -= 30; // Major deviation (>10km)
    else if (distance > 5) deviationScore -= 20; // Moderate deviation (5-10km)
    else if (distance > 2) deviationScore -= 10; // Minor deviation (2-5km)

    // Time penalty
    if (timeDeviation > 6) deviationScore -= 25; // Very late/early (>6h)
    else if (timeDeviation > 3) deviationScore -= 15; // Moderately late/early (3-6h)
    else if (timeDeviation > 1) deviationScore -= 5; // Slightly off schedule (1-3h)

    return Math.max(deviationScore, 10);
  } catch (error) {
    console.error('Itinerary deviation calculation error:', error);
    return 60;
  }
};

/**
 * Calculate panic alert history risk
 */
const calculatePanicAlertRisk = (recentAlerts: any[]): number => {
  try {
    if (recentAlerts.length === 0) {
      return 80; // Good score when no alerts
    }

    const panicAlerts = recentAlerts.filter(alert => alert.type === 'panic');
    const otherAlerts = recentAlerts.filter(alert => alert.type !== 'panic');

    let riskScore = 80;

    // Panic alerts are high risk indicators
    if (panicAlerts.length > 0) {
      riskScore -= panicAlerts.length * 25; // -25 per panic alert
    }

    // Other alerts also indicate risk
    if (otherAlerts.length > 0) {
      riskScore -= otherAlerts.length * 10; // -10 per other alert
    }

    // Recent alert timing
    const recentPanicAlert = panicAlerts.find(alert => {
      const timeDiff = new Date().getTime() - alert.timestamp.getTime();
      return timeDiff < 2 * 60 * 60 * 1000; // Within last 2 hours
    });

    if (recentPanicAlert) {
      riskScore -= 20; // Additional penalty for very recent panic
    }

    return Math.max(riskScore, 5); // Minimum score of 5
  } catch (error) {
    console.error('Panic alert risk calculation error:', error);
    return 50;
  }
};

/**
 * Calculate inactivity risk based on movement patterns
 */
const calculateInactivityRisk = (locations24h: any[]): number => {
  try {
    if (locations24h.length < 2) {
      return 50; // Insufficient data
    }

    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
    const sixHoursAgo = new Date(now.getTime() - 6 * 60 * 60 * 1000);

    // Recent location updates
    const recentLocations = locations24h.filter(loc => loc.timestamp >= oneHourAgo);
    const last2Hours = locations24h.filter(loc => loc.timestamp >= twoHoursAgo);
    const last6Hours = locations24h.filter(loc => loc.timestamp >= sixHoursAgo);

    let inactivityScore = 80; // Start with good score

    // Check for lack of recent updates
    if (recentLocations.length === 0) {
      inactivityScore -= 25; // No updates in last hour
      
      if (last2Hours.length === 0) {
        inactivityScore -= 25; // No updates in last 2 hours
        
        if (last6Hours.length === 0) {
          inactivityScore -= 30; // No updates in last 6 hours - critical
        }
      }
    }

    // Check for minimal movement
    if (last6Hours.length > 1) {
      const totalDistance = calculateTotalDistance(last6Hours);
      
      if (totalDistance < 0.1) { // Less than 100m in 6 hours
        inactivityScore -= 20; // Potentially concerning inactivity
      } else if (totalDistance < 0.5) { // Less than 500m in 6 hours
        inactivityScore -= 10; // Some concern about movement
      }
    }

    return Math.max(inactivityScore, 10);
  } catch (error) {
    console.error('Inactivity risk calculation error:', error);
    return 60;
  }
};

/**
 * AI/ML Anomaly Detection Placeholder
 */
const runAIMLAnomalyDetection = async (
  touristId: string,
  locations24h: any[],
  recentAlerts: any[]
): Promise<number> => {
  try {
    console.log(`🤖 Running AI/ML anomaly detection for tourist: ${touristId}`);
    
    // PLACEHOLDER: In production, this would call a trained ML model
    // Features that would be extracted for the ML model:
    const features = extractMLFeatures(locations24h, recentAlerts);
    
    // Simulate ML model prediction
    const mlPrediction = await simulateMLModelPrediction(features);
    
    // Convert ML model output to safety score (0-100)
    const safetyScore = convertMLPredictionToSafetyScore(mlPrediction);
    
    console.log(`🤖 AI/ML anomaly score: ${safetyScore}/100`);
    
    return safetyScore;
  } catch (error) {
    console.error('AI/ML anomaly detection error:', error);
    return 70; // Default moderate score
  }
};

/**
 * Extract features for ML model (Placeholder)
 */
const extractMLFeatures = (locations24h: any[], recentAlerts: any[]): any => {
  return {
    // Movement pattern features
    movementVariance: calculateMovementVariance(locations24h),
    averageSpeed: calculateAverageSpeed(locations24h),
    directionChanges: countDirectionChanges(locations24h),
    stationaryPeriods: countStationaryPeriods(locations24h),
    
    // Temporal features
    hourOfDay: new Date().getHours(),
    dayOfWeek: new Date().getDay(),
    timeInCurrentLocation: calculateTimeInCurrentLocation(locations24h),
    
    // Alert features
    recentAlertCount: recentAlerts.length,
    panicAlertCount: recentAlerts.filter(a => a.type === 'panic').length,
    
    // Location features
    uniqueLocationsVisited: countUniqueLocations(locations24h),
    distanceFromSafeZones: calculateDistanceFromSafeZones(locations24h[0] || {}),
    
    // Behavioral features
    communicationPattern: 0.5, // Placeholder for communication frequency
    socialInteraction: 0.7,     // Placeholder for social media activity
    deviceUsage: 0.6           // Placeholder for app usage patterns
  };
};

/**
 * Simulate ML model prediction (Placeholder for actual ML model)
 */
const simulateMLModelPrediction = async (features: any): Promise<AIMLModelOutput> => {
  // PLACEHOLDER: This would be replaced with actual ML model inference
  // Example: TensorFlow.js, ONNX Runtime, or API call to ML service
  
  const mockPrediction: AIMLModelOutput = {
    anomalyProbability: Math.random() * 0.3, // 0-30% anomaly probability
    riskPrediction: 0.2 + Math.random() * 0.6, // 20-80% risk prediction
    behaviorClassification: Math.random() > 0.8 ? 'unusual' : 'normal',
    confidenceScore: 0.7 + Math.random() * 0.3, // 70-100% confidence
    features: {
      movementPattern: Math.random(),
      locationSequence: Math.random(),
      timePattern: Math.random(),
      socialBehavior: Math.random()
    }
  };
  
  return mockPrediction;
};

/**
 * Convert ML prediction to safety score
 */
const convertMLPredictionToSafetyScore = (prediction: AIMLModelOutput): number => {
  // Convert anomaly probability and risk prediction to safety score
  const baseScore = 80;
  const anomalyPenalty = prediction.anomalyProbability * 40; // Max -40 for high anomaly
  const riskPenalty = prediction.riskPrediction * 30; // Max -30 for high risk
  
  const score = baseScore - anomalyPenalty - riskPenalty;
  return Math.max(Math.min(Math.round(score), 100), 0);
};

/**
 * Calculate location-based risk score
 */
const calculateLocationRisk = async (latitude: number, longitude: number): Promise<number> => {
  try {
    // Check geofence zones
    const zones = await (GeoFenceZone as any).findZonesContainingPoint(longitude, latitude);
    
    if (zones.length === 0) {
      return 60; // Neutral score for areas without geofence data
    }

    // Calculate risk based on zone risk levels
    const riskScores = zones.map((zone: any) => {
      switch (zone.riskLevel) {
        case 'low': return 80;
        case 'medium': return 50;
        case 'high': return 20;
        default: return 60;
      }
    });

    // Return the lowest (most risky) score
    return Math.min(...riskScores);
  } catch (error) {
    console.error('Location risk calculation error:', error);
    return 50; // Default moderate risk
  }
};

/**
 * Calculate time-of-day risk score
 */
const calculateTimeOfDayRisk = (timestamp: Date): number => {
  const hour = timestamp.getHours();
  
  // Safer during daytime hours (6 AM - 8 PM)
  if (hour >= 6 && hour <= 20) {
    return 80; // Low risk during day
  } else if (hour >= 21 && hour <= 23) {
    return 60; // Medium risk in evening
  } else {
    return 30; // High risk during night hours
  }
};

/**
 * Calculate crowd density risk (placeholder implementation)
 */
const calculateCrowdDensityRisk = async (latitude: number, longitude: number): Promise<number> => {
  // In a real implementation, this would integrate with crowd density APIs
  // For now, return a moderate score
  return 60;
};

/**
 * Calculate weather-based risk (placeholder implementation)
 */
const calculateWeatherRisk = async (latitude: number, longitude: number): Promise<number> => {
  // In a real implementation, this would integrate with weather APIs
  // For now, return a moderate score
  return 70;
};

/**
 * Calculate historical incident risk
 */
const calculateHistoricalIncidentRisk = async (latitude: number, longitude: number): Promise<number> => {
  try {
    const radius = 1; // 1 km radius
    const timeFrame = new Date();
    timeFrame.setDate(timeFrame.getDate() - 30); // Last 30 days

    // Count alerts in the area within timeframe
    const nearbyAlerts = await Alert.find({
      timestamp: { $gte: timeFrame },
      'location.latitude': {
        $gte: latitude - 0.01,
        $lte: latitude + 0.01
      },
      'location.longitude': {
        $gte: longitude - 0.01,
        $lte: longitude + 0.01
      }
    }).countDocuments();

    // Calculate risk based on incident density
    if (nearbyAlerts === 0) return 85;
    if (nearbyAlerts <= 2) return 70;
    if (nearbyAlerts <= 5) return 50;
    if (nearbyAlerts <= 10) return 30;
    return 15;
  } catch (error) {
    console.error('Historical incident risk calculation error:', error);
    return 60;
  }
};

/**
 * Calculate behavior pattern risk
 */
const calculateBehaviorPatternRisk = async (touristId: string, recentLocations: any[]): Promise<number> => {
  try {
    if (recentLocations.length < 2) {
      return 70; // Neutral score for insufficient data
    }

    let riskScore = 70;
    
    // Analyze movement patterns
    const movements = [];
    for (let i = 1; i < recentLocations.length; i++) {
      const distance = calculateDistance(
        recentLocations[i-1].latitude,
        recentLocations[i-1].longitude,
        recentLocations[i].latitude,
        recentLocations[i].longitude
      );
      
      const timeDiff = (recentLocations[i-1].timestamp.getTime() - recentLocations[i].timestamp.getTime()) / (1000 * 60); // minutes
      const speed = distance / (timeDiff / 60); // km/h
      
      movements.push({ distance, timeDiff, speed });
    }

    // Check for erratic movement patterns
    const avgSpeed = movements.reduce((sum, m) => sum + m.speed, 0) / movements.length;
    
    // Unusual speed patterns might indicate distress
    if (avgSpeed > 50) { // Very fast movement (vehicle?)
      riskScore -= 10;
    } else if (avgSpeed < 1 && movements.length > 3) { // Stationary for too long
      riskScore -= 15;
    }

    // Check for rapid direction changes
    let directionChanges = 0;
    for (let i = 2; i < recentLocations.length; i++) {
      // Simple direction change detection
      directionChanges++;
    }
    
    if (directionChanges > recentLocations.length * 0.7) {
      riskScore -= 10; // Erratic movement pattern
    }

    return Math.max(riskScore, 10); // Minimum score of 10
  } catch (error) {
    console.error('Behavior pattern risk calculation error:', error);
    return 60;
  }
};

/**
 * Detect anomalies in tourist behavior or risk factors
 */
const detectAnomalies = async (touristId: string, factors: SafetyFactors, currentScore: number): Promise<boolean> => {
  try {
    // Get historical safety scores for comparison
    const historicalScores = await SafetyScore.find({ touristId })
      .sort({ timestamp: -1 })
      .limit(10);

    if (historicalScores.length < 3) {
      return false; // Need more data for anomaly detection
    }

    const avgHistoricalScore = historicalScores.reduce((sum, score) => sum + score.numericScore, 0) / historicalScores.length;
    
    // Check for significant score drop
    const scoreDrop = avgHistoricalScore - currentScore;
    if (scoreDrop > 30) {
      return true; // Significant safety degradation
    }

    // Check for specific risk factor spikes
    if (factors.locationRisk < 30 || factors.historicalIncidents < 25) {
      return true; // High location or incident risk
    }

    return false;
  } catch (error) {
    console.error('Anomaly detection error:', error);
    return false;
  }
};

/**
 * Generate safety recommendations based on risk factors
 */
const generateSafetyRecommendations = (factors: SafetyFactors, riskLevel: string): string[] => {
  const recommendations: string[] = [];

  if (riskLevel === 'red') {
    recommendations.push('Consider moving to a safer area immediately');
    recommendations.push('Contact emergency services if you feel unsafe');
  }

  if (factors.locationRisk < 40) {
    recommendations.push('You are in a high-risk area. Stay alert and consider leaving');
  }

  if (factors.timeOfDay < 40) {
    recommendations.push('It is late/early hours. Avoid isolated areas');
    recommendations.push('Stay in well-lit, populated areas');
  }

  if (factors.historicalIncidents < 40) {
    recommendations.push('This area has recent security incidents. Exercise extra caution');
  }

  if (factors.behaviorPattern < 50) {
    recommendations.push('Your movement pattern seems unusual. Ensure you are safe');
  }

  if (riskLevel === 'yellow') {
    recommendations.push('Stay aware of your surroundings');
    recommendations.push('Keep emergency contacts accessible');
  }

  if (riskLevel === 'green') {
    recommendations.push('Continue enjoying your trip safely');
  }

  return recommendations;
};

/**
 * Calculate confidence score for the safety assessment
 */
const calculateConfidence = (factors: SafetyFactors): number => {
  // Base confidence on data availability and quality
  let confidence = 0.8;

  // Reduce confidence if using default/placeholder values
  if (factors.crowdDensity === 60) confidence -= 0.1;
  if (factors.weatherConditions === 70) confidence -= 0.1;

  return Math.max(confidence, 0.3);
};

// ===== NEW ENHANCED FUNCTIONS =====

/**
 * Enhanced risk level assignment with granular categorization
 */
const assignRiskLevel = (numericScore: number, factors: SafetyFactors): {
  riskLevel: 'green' | 'yellow' | 'red';
  riskCategory: string;
} => {
  let riskLevel: 'green' | 'yellow' | 'red';
  let riskCategory: string;

  if (numericScore >= 80) {
    riskLevel = 'green';
    riskCategory = 'very_low';
  } else if (numericScore >= 70) {
    riskLevel = 'green';
    riskCategory = 'low';
  } else if (numericScore >= 60) {
    riskLevel = 'yellow';
    riskCategory = 'moderate';
  } else if (numericScore >= 40) {
    riskLevel = 'yellow';
    riskCategory = 'elevated';
  } else if (numericScore >= 25) {
    riskLevel = 'red';
    riskCategory = 'high';
  } else {
    riskLevel = 'red';
    riskCategory = 'critical';
  }

  // Override based on specific critical factors
  if (factors.panicAlertHistory < 30 || factors.aiAnomalyScore < 20) {
    riskLevel = 'red';
    riskCategory = 'critical';
  }

  return { riskLevel, riskCategory };
};

/**
 * Enhanced anomaly detection with comprehensive analysis
 */
const detectComprehensiveAnomalies = async (
  touristId: string,
  factors: SafetyFactors,
  currentScore: number,
  locations24h: any[]
): Promise<boolean> => {
  try {
    // Get historical safety scores for trend analysis
    const historicalScores = await SafetyScore.find({ touristId })
      .sort({ timestamp: -1 })
      .limit(20);

    let anomalyDetected = false;

    // 1. Significant score drop detection
    if (historicalScores.length >= 3) {
      const avgHistoricalScore = historicalScores.slice(1).reduce((sum, score) => sum + score.numericScore, 0) / (historicalScores.length - 1);
      const scoreDrop = avgHistoricalScore - currentScore;
      
      if (scoreDrop > 35) {
        console.log(`⚠️ Anomaly detected: Significant score drop (${scoreDrop} points)`);
        anomalyDetected = true;
      }
    }

    // 2. Critical factor thresholds
    if (factors.locationRisk < 25 || factors.historicalIncidents < 20) {
      console.log(`⚠️ Anomaly detected: Critical location or incident risk`);
      anomalyDetected = true;
    }

    // 3. Multiple panic alerts
    if (factors.panicAlertHistory < 40) {
      console.log(`⚠️ Anomaly detected: Multiple recent panic alerts`);
      anomalyDetected = true;
    }

    // 4. Severe itinerary deviation
    if (factors.itineraryDeviation < 30) {
      console.log(`⚠️ Anomaly detected: Severe deviation from planned itinerary`);
      anomalyDetected = true;
    }

    // 5. Extended inactivity
    if (factors.inactivityRisk < 35) {
      console.log(`⚠️ Anomaly detected: Extended period of inactivity`);
      anomalyDetected = true;
    }

    // 6. AI/ML model flags high anomaly
    if (factors.aiAnomalyScore < 30) {
      console.log(`⚠️ Anomaly detected: AI/ML model flagged high anomaly probability`);
      anomalyDetected = true;
    }

    // 7. Movement pattern anomalies
    if (locations24h.length > 5) {
      const movementAnomalies = detectMovementAnomalies(locations24h);
      if (movementAnomalies) {
        console.log(`⚠️ Anomaly detected: Unusual movement patterns`);
        anomalyDetected = true;
      }
    }

    return anomalyDetected;
  } catch (error) {
    console.error('Comprehensive anomaly detection error:', error);
    return false;
  }
};

/**
 * Generate enhanced safety recommendations
 */
const generateEnhancedSafetyRecommendations = (
  factors: SafetyFactors,
  riskLevel: string,
  tripItinerary: TripItinerary | null
): string[] => {
  const recommendations: string[] = [];

  // Critical recommendations for red level
  if (riskLevel === 'red') {
    recommendations.push('🚨 IMMEDIATE ACTION REQUIRED: Move to a safer location');
    recommendations.push('📞 Contact emergency services or local authorities');
    recommendations.push('👥 Stay in populated, well-lit areas');
    recommendations.push('📱 Keep your phone charged and accessible');
  }

  // Specific factor-based recommendations
  if (factors.locationRisk < 40) {
    recommendations.push('📍 You are in a high-risk area - consider leaving immediately');
    recommendations.push('🚶‍♂️ Move towards tourist police stations or safe zones');
  }

  if (factors.timeOfDay < 40) {
    recommendations.push('🌙 Late/early hours detected - avoid isolated areas');
    recommendations.push('💡 Stay in well-lit, populated areas');
    recommendations.push('🚖 Use trusted transportation options');
  }

  if (factors.historicalIncidents < 40) {
    recommendations.push('⚠️ This area has recent security incidents - exercise extreme caution');
    recommendations.push('👮‍♂️ Contact local police if you notice anything suspicious');
  }

  if (factors.itineraryDeviation < 50) {
    if (tripItinerary) {
      recommendations.push('📋 You have deviated from your planned itinerary');
      recommendations.push('🗺️ Consider returning to your planned route');
      recommendations.push('📞 Inform your emergency contacts of location changes');
    }
  }

  if (factors.panicAlertHistory < 50) {
    recommendations.push('🚨 Recent panic alerts detected - ensure your safety');
    recommendations.push('👥 Consider staying with trusted companions');
    recommendations.push('📞 Keep emergency contacts readily available');
  }

  if (factors.inactivityRisk < 50) {
    recommendations.push('📱 Update your location regularly');
    recommendations.push('💬 Check in with emergency contacts');
    recommendations.push('🆘 Use panic button if you need immediate help');
  }

  if (factors.aiAnomalyScore < 40) {
    recommendations.push('🤖 Unusual patterns detected in your behavior');
    recommendations.push('🔍 Review your recent activities for any concerns');
    recommendations.push('📞 Consider contacting someone you trust');
  }

  // General recommendations based on risk level
  if (riskLevel === 'yellow') {
    recommendations.push('⚠️ Moderate risk detected - stay alert');
    recommendations.push('👀 Be aware of your surroundings');
    recommendations.push('📱 Keep emergency contacts accessible');
    recommendations.push('🗺️ Stay in familiar, well-traveled areas');
  }

  if (riskLevel === 'green') {
    recommendations.push('✅ Low risk - continue enjoying your trip safely');
    recommendations.push('📱 Continue regular location updates');
    recommendations.push('🤝 Share your itinerary with trusted contacts');
  }

  return recommendations;
};

/**
 * Predict future risk trends (AI/ML Placeholder)
 */
const predictRiskTrends = async (
  touristId: string,
  factors: SafetyFactors,
  currentScore: number
): Promise<any> => {
  try {
    // PLACEHOLDER: In production, this would use predictive ML models
    // to forecast risk trends based on historical data, planned itinerary,
    // weather forecasts, event calendars, etc.
    
    const predictions = {
      next1Hour: Math.max(currentScore - 5 + Math.random() * 10, 0),
      next6Hours: Math.max(currentScore - 10 + Math.random() * 20, 0),
      next24Hours: Math.max(currentScore - 15 + Math.random() * 30, 0),
      confidence: 0.6 + Math.random() * 0.3,
      trendDirection: currentScore > 60 ? 'stable' : 'improving',
      keyRiskFactors: ['location_risk', 'time_of_day']
    };

    return predictions;
  } catch (error) {
    console.error('Risk trend prediction error:', error);
    return null;
  }
};

/**
 * Get AI/ML model comprehensive output
 */
const getAIMLModelOutput = async (
  touristId: string,
  locations24h: any[],
  factors: SafetyFactors
): Promise<AIMLModelOutput> => {
  try {
    // Extract features for ML model
    const features = extractMLFeatures(locations24h, []);
    
    // Get ML model prediction
    const mlOutput = await simulateMLModelPrediction(features);
    
    return mlOutput;
  } catch (error) {
    console.error('AI/ML model output error:', error);
    return {
      anomalyProbability: 0.1,
      riskPrediction: 0.3,
      behaviorClassification: 'normal',
      confidenceScore: 0.5,
      features: {
        movementPattern: 0.5,
        locationSequence: 0.5,
        timePattern: 0.5,
        socialBehavior: 0.5
      }
    };
  }
};

/**
 * Calculate enhanced confidence score
 */
const calculateEnhancedConfidence = (factors: SafetyFactors, dataPoints: number): number => {
  let confidence = 0.8;

  // Reduce confidence for placeholder implementations
  if (factors.crowdDensity === 60) confidence -= 0.05;
  if (factors.weatherConditions === 70) confidence -= 0.05;
  if (factors.aiAnomalyScore === 70) confidence -= 0.1;

  // Adjust based on data availability
  if (dataPoints < 5) confidence -= 0.2;
  else if (dataPoints < 10) confidence -= 0.1;
  else if (dataPoints > 50) confidence += 0.1;

  return Math.max(Math.min(confidence, 1.0), 0.3);
};

// ===== HELPER FUNCTIONS FOR MOVEMENT ANALYSIS =====

/**
 * Calculate total distance traveled across multiple locations
 */
const calculateTotalDistance = (locations: any[]): number => {
  let totalDistance = 0;
  for (let i = 1; i < locations.length; i++) {
    totalDistance += calculateDistance(
      locations[i-1].latitude,
      locations[i-1].longitude,
      locations[i].latitude,
      locations[i].longitude
    );
  }
  return totalDistance;
};

/**
 * Calculate movement variance to detect erratic behavior
 */
const calculateMovementVariance = (locations: any[]): number => {
  if (locations.length < 3) return 0;
  
  const distances: number[] = [];
  for (let i = 1; i < locations.length; i++) {
    distances.push(calculateDistance(
      locations[i-1].latitude,
      locations[i-1].longitude,
      locations[i].latitude,
      locations[i].longitude
    ));
  }
  
  const mean = distances.reduce((a, b) => a + b, 0) / distances.length;
  const variance = distances.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / distances.length;
  
  return variance;
};

/**
 * Calculate average speed across locations
 */
const calculateAverageSpeed = (locations: any[]): number => {
  if (locations.length < 2) return 0;
  
  let totalDistance = 0;
  let totalTime = 0; // in hours
  
  for (let i = 1; i < locations.length; i++) {
    const distance = calculateDistance(
      locations[i-1].latitude,
      locations[i-1].longitude,
      locations[i].latitude,
      locations[i].longitude
    );
    
    const timeDiff = (locations[i-1].timestamp.getTime() - locations[i].timestamp.getTime()) / (1000 * 60 * 60);
    
    totalDistance += distance;
    totalTime += timeDiff;
  }
  
  return totalTime > 0 ? totalDistance / totalTime : 0;
};

/**
 * Count significant direction changes
 */
const countDirectionChanges = (locations: any[]): number => {
  if (locations.length < 3) return 0;
  
  let directionChanges = 0;
  // Simplified direction change detection
  for (let i = 2; i < locations.length; i++) {
    // In production, this would calculate bearing changes
    directionChanges++;
  }
  
  return directionChanges;
};

/**
 * Count stationary periods (minimal movement)
 */
const countStationaryPeriods = (locations: any[]): number => {
  if (locations.length < 2) return 0;
  
  let stationaryPeriods = 0;
  
  for (let i = 1; i < locations.length; i++) {
    const distance = calculateDistance(
      locations[i-1].latitude,
      locations[i-1].longitude,
      locations[i].latitude,
      locations[i].longitude
    );
    
    if (distance < 0.05) { // Less than 50 meters
      stationaryPeriods++;
    }
  }
  
  return stationaryPeriods;
};

/**
 * Calculate time spent at current location
 */
const calculateTimeInCurrentLocation = (locations: any[]): number => {
  if (locations.length === 0) return 0;
  
  const currentLocation = locations[0];
  let timeAtLocation = 0;
  
  for (const location of locations) {
    const distance = calculateDistance(
      currentLocation.latitude,
      currentLocation.longitude,
      location.latitude,
      location.longitude
    );
    
    if (distance < 0.1) { // Within 100 meters
      const timeDiff = Math.abs(currentLocation.timestamp.getTime() - location.timestamp.getTime()) / (1000 * 60 * 60);
      timeAtLocation += timeDiff;
    }
  }
  
  return timeAtLocation;
};

/**
 * Count unique locations visited
 */
const countUniqueLocations = (locations: any[]): number => {
  const uniqueLocations = new Set();
  
  for (const location of locations) {
    // Round coordinates to create location clusters
    const key = `${location.latitude.toFixed(3)},${location.longitude.toFixed(3)}`;
    uniqueLocations.add(key);
  }
  
  return uniqueLocations.size;
};

/**
 * Calculate distance from known safe zones
 */
const calculateDistanceFromSafeZones = (currentLocation: any): number => {
  // PLACEHOLDER: In production, this would check distance to police stations,
  // hospitals, tourist information centers, embassies, etc.
  return Math.random() * 2; // Mock 0-2km distance
};

/**
 * Detect movement anomalies
 */
const detectMovementAnomalies = (locations: any[]): boolean => {
  if (locations.length < 5) return false;
  
  const variance = calculateMovementVariance(locations);
  const avgSpeed = calculateAverageSpeed(locations);
  const directionChanges = countDirectionChanges(locations);
  
  // Detect anomalies based on thresholds
  return variance > 0.5 || avgSpeed > 80 || avgSpeed < 0.1 || directionChanges > locations.length * 0.8;
};