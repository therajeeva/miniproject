import { TripItinerary, LocationLog, Alert } from '../models';
import { calculateDistance } from '../utils/geofencing';
import { Types } from 'mongoose';

export interface DeviationCheckResult {
  hasDeviation: boolean;
  deviationType: 'route_deviation' | 'schedule_delay' | 'unplanned_stop' | 'extended_stay' | 'skipped_waypoint' | null;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  deviationDistance?: number; // meters
  timeDeviation?: number; // minutes
  relatedWaypoint?: number;
  suggestedAction?: string;
}

export interface LocationDeviationData {
  touristId: Types.ObjectId;
  currentLocation: {
    latitude: number;
    longitude: number;
    timestamp: Date;
    accuracy?: number;
  };
  previousLocation?: {
    latitude: number;
    longitude: number;
    timestamp: Date;
  };
}

/**
 * GPS Deviation Detection Service
 * Analyzes tourist location against planned itinerary and detects anomalies
 */
export class DeviationDetectionService {
  
  /**
   * Main function to check for itinerary deviations
   */
  static async checkLocationDeviation(data: LocationDeviationData): Promise<DeviationCheckResult> {
    try {
      // Get active itinerary for the tourist
      const itinerary = await TripItinerary.findOne({
        touristId: data.touristId,
        status: 'active',
        startDate: { $lte: new Date() },
        endDate: { $gte: new Date() }
      });
      
      if (!itinerary) {
        return {
          hasDeviation: false,
          deviationType: null,
          severity: 'low',
          description: 'No active itinerary found for deviation checking'
        };
      }

      // Get current waypoint
      const currentWaypoint = itinerary.waypoints[itinerary.currentWaypointIndex];
      if (!currentWaypoint) {
        return {
          hasDeviation: false,
          deviationType: null,
          severity: 'low',
          description: 'No current waypoint to check against'
        };
      }

      // Perform multiple deviation checks
      const checks = await Promise.all([
        this.checkRouteDeviation(data, itinerary, currentWaypoint),
        this.checkScheduleDeviation(data, itinerary, currentWaypoint),
        this.checkUnplannedStop(data, itinerary),
        this.checkExtendedStay(data, itinerary, currentWaypoint),
        this.checkSkippedWaypoint(data, itinerary)
      ]);

      // Find the most severe deviation
      const deviations = checks.filter(check => check.hasDeviation);
      
      if (deviations.length === 0) {
        return {
          hasDeviation: false,
          deviationType: null,
          severity: 'low',
          description: 'Tourist is following planned itinerary'
        };
      }

      // Return the most severe deviation
      const severityOrder = { 'critical': 4, 'high': 3, 'medium': 2, 'low': 1 };
      const mostSevere = deviations.reduce((prev, current) => 
        severityOrder[current.severity] > severityOrder[prev.severity] ? current : prev
      );

      return mostSevere;

    } catch (error) {
      console.error('Deviation check error:', error);
      return {
        hasDeviation: false,
        deviationType: null,
        severity: 'low',
        description: 'Error occurred during deviation checking'
      };
    }
  }

  /**
   * Check if tourist has deviated from planned route
   */
  private static async checkRouteDeviation(
    data: LocationDeviationData, 
    itinerary: any, 
    currentWaypoint: any
  ): Promise<DeviationCheckResult> {
    
    const distance = calculateDistance(
      data.currentLocation.latitude,
      data.currentLocation.longitude,
      currentWaypoint.latitude,
      currentWaypoint.longitude
    );

    const distanceMeters = distance * 1000;
    const allowedRadius = Math.max(currentWaypoint.radius, itinerary.allowedDeviationRadius);

    if (distanceMeters > allowedRadius) {
      let severity: 'low' | 'medium' | 'high' | 'critical' = 'medium';
      
      // Determine severity based on distance
      if (distanceMeters > allowedRadius * 3) {
        severity = 'critical';
      } else if (distanceMeters > allowedRadius * 2) {
        severity = 'high';
      } else if (distanceMeters > allowedRadius * 1.5) {
        severity = 'medium';
      } else {
        severity = 'low';
      }

      return {
        hasDeviation: true,
        deviationType: 'route_deviation',
        severity,
        description: `Tourist is ${Math.round(distanceMeters)}m away from planned waypoint "${currentWaypoint.name}" (allowed: ${allowedRadius}m)`,
        deviationDistance: Math.round(distanceMeters),
        relatedWaypoint: itinerary.currentWaypointIndex,
        suggestedAction: severity === 'critical' ? 'Immediate intervention required' : 
                        severity === 'high' ? 'Contact tourist to verify location' : 
                        'Monitor and alert if deviation persists'
      };
    }

    return {
      hasDeviation: false,
      deviationType: null,
      severity: 'low',
      description: 'Tourist is within acceptable range of planned waypoint'
    };
  }

  /**
   * Check if tourist is running behind or ahead of schedule
   */
  private static async checkScheduleDeviation(
    data: LocationDeviationData, 
    itinerary: any, 
    currentWaypoint: any
  ): Promise<DeviationCheckResult> {
    
    const now = new Date();
    const plannedTime = new Date(currentWaypoint.plannedArrivalTime);
    const timeDiffMs = now.getTime() - plannedTime.getTime();
    const timeDiffMinutes = Math.round(timeDiffMs / (1000 * 60));
    const allowedDeviation = itinerary.allowedTimeDeviation;

    if (Math.abs(timeDiffMinutes) > allowedDeviation) {
      let severity: 'low' | 'medium' | 'high' | 'critical' = 'medium';
      
      // Determine severity based on time deviation
      const absDeviation = Math.abs(timeDiffMinutes);
      if (absDeviation > allowedDeviation * 3) {
        severity = 'critical';
      } else if (absDeviation > allowedDeviation * 2) {
        severity = 'high';
      } else if (absDeviation > allowedDeviation * 1.5) {
        severity = 'medium';
      } else {
        severity = 'low';
      }

      const isLate = timeDiffMinutes > 0;
      const description = `Tourist is ${Math.abs(timeDiffMinutes)} minutes ${isLate ? 'late' : 'early'} for waypoint "${currentWaypoint.name}" (allowed: ±${allowedDeviation} min)`;

      return {
        hasDeviation: true,
        deviationType: 'schedule_delay',
        severity,
        description,
        timeDeviation: timeDiffMinutes,
        relatedWaypoint: itinerary.currentWaypointIndex,
        suggestedAction: isLate ? 
          (severity === 'critical' ? 'Contact tourist immediately - significant delay' : 'Adjust remaining schedule') :
          'Monitor for potential issues with early arrival'
      };
    }

    return {
      hasDeviation: false,
      deviationType: null,
      severity: 'low',
      description: 'Tourist is on schedule'
    };
  }

  /**
   * Check for unplanned stops (stationary for extended period outside waypoints)
   */
  private static async checkUnplannedStop(
    data: LocationDeviationData, 
    itinerary: any
  ): Promise<DeviationCheckResult> {
    
    if (!data.previousLocation) {
      return {
        hasDeviation: false,
        deviationType: null,
        severity: 'low',
        description: 'Insufficient location history for unplanned stop detection'
      };
    }

    // Check if tourist has been stationary
    const distance = calculateDistance(
      data.currentLocation.latitude,
      data.currentLocation.longitude,
      data.previousLocation.latitude,
      data.previousLocation.longitude
    );

    const stationaryThreshold = 0.05; // 50 meters
    const timeStationary = data.currentLocation.timestamp.getTime() - data.previousLocation.timestamp.getTime();
    const minutesStationary = timeStationary / (1000 * 60);

    if (distance < stationaryThreshold && minutesStationary > 30) {
      // Check if current location is near any planned waypoint
      const nearPlannedWaypoint = itinerary.waypoints.some((waypoint: any) => {
        const distToWaypoint = calculateDistance(
          data.currentLocation.latitude,
          data.currentLocation.longitude,
          waypoint.latitude,
          waypoint.longitude
        );
        return distToWaypoint * 1000 < waypoint.radius;
      });

      if (!nearPlannedWaypoint) {
        let severity: 'low' | 'medium' | 'high' | 'critical' = 'medium';
        
        if (minutesStationary > 120) {
          severity = 'critical';
        } else if (minutesStationary > 90) {
          severity = 'high';
        } else if (minutesStationary > 60) {
          severity = 'medium';
        } else {
          severity = 'low';
        }

        return {
          hasDeviation: true,
          deviationType: 'unplanned_stop',
          severity,
          description: `Tourist has been stationary for ${Math.round(minutesStationary)} minutes at an unplanned location`,
          timeDeviation: Math.round(minutesStationary),
          suggestedAction: severity === 'critical' ? 'Immediate welfare check required' : 
                          severity === 'high' ? 'Contact tourist to verify status' :
                          'Monitor for movement resumption'
        };
      }
    }

    return {
      hasDeviation: false,
      deviationType: null,
      severity: 'low',
      description: 'No unplanned stops detected'
    };
  }

  /**
   * Check for extended stays at waypoints
   */
  private static async checkExtendedStay(
    data: LocationDeviationData, 
    itinerary: any, 
    currentWaypoint: any
  ): Promise<DeviationCheckResult> {
    
    if (currentWaypoint.visitStatus !== 'current' || !currentWaypoint.actualArrivalTime) {
      return {
        hasDeviation: false,
        deviationType: null,
        severity: 'low',
        description: 'Cannot check extended stay - waypoint not currently being visited'
      };
    }

    const now = new Date();
    const arrivalTime = new Date(currentWaypoint.actualArrivalTime);
    const timeAtWaypoint = now.getTime() - arrivalTime.getTime();
    const minutesAtWaypoint = timeAtWaypoint / (1000 * 60);
    const plannedDuration = currentWaypoint.estimatedDuration;
    const allowedExtension = plannedDuration * 0.5; // 50% extension allowed

    if (minutesAtWaypoint > plannedDuration + allowedExtension) {
      let severity: 'low' | 'medium' | 'high' | 'critical' = 'medium';
      const excessTime = minutesAtWaypoint - plannedDuration;
      
      if (excessTime > plannedDuration * 2) {
        severity = 'critical';
      } else if (excessTime > plannedDuration) {
        severity = 'high';
      } else if (excessTime > plannedDuration * 0.75) {
        severity = 'medium';
      } else {
        severity = 'low';
      }

      return {
        hasDeviation: true,
        deviationType: 'extended_stay',
        severity,
        description: `Tourist has been at "${currentWaypoint.name}" for ${Math.round(minutesAtWaypoint)} minutes (planned: ${plannedDuration} min)`,
        timeDeviation: Math.round(minutesAtWaypoint - plannedDuration),
        relatedWaypoint: itinerary.currentWaypointIndex,
        suggestedAction: severity === 'critical' ? 'Contact tourist - excessive delay affecting schedule' :
                        'Notify about schedule impact and suggest departure'
      };
    }

    return {
      hasDeviation: false,
      deviationType: null,
      severity: 'low',
      description: 'Tourist visit duration is within expected range'
    };
  }

  /**
   * Check if tourist has skipped a planned waypoint
   */
  private static async checkSkippedWaypoint(
    data: LocationDeviationData, 
    itinerary: any
  ): Promise<DeviationCheckResult> {
    
    const currentWaypoint = itinerary.waypoints[itinerary.currentWaypointIndex];
    const nextWaypoint = itinerary.waypoints[itinerary.currentWaypointIndex + 1];
    
    if (!currentWaypoint || !nextWaypoint) {
      return {
        hasDeviation: false,
        deviationType: null,
        severity: 'low',
        description: 'Cannot check for skipped waypoints'
      };
    }

    // Check if tourist is closer to next waypoint than current waypoint
    const distToCurrent = calculateDistance(
      data.currentLocation.latitude,
      data.currentLocation.longitude,
      currentWaypoint.latitude,
      currentWaypoint.longitude
    ) * 1000;

    const distToNext = calculateDistance(
      data.currentLocation.latitude,
      data.currentLocation.longitude,
      nextWaypoint.latitude,
      nextWaypoint.longitude
    ) * 1000;

    // If significantly closer to next waypoint and current waypoint is still pending/current
    if (distToNext < distToCurrent * 0.5 && 
        currentWaypoint.visitStatus !== 'visited' &&
        distToNext < nextWaypoint.radius) {
      
      let severity: 'low' | 'medium' | 'high' | 'critical' = 'medium';
      
      if (currentWaypoint.priority === 'must-visit') {
        severity = 'high';
      } else if (currentWaypoint.priority === 'recommended') {
        severity = 'medium';
      } else {
        severity = 'low';
      }

      return {
        hasDeviation: true,
        deviationType: 'skipped_waypoint',
        severity,
        description: `Tourist appears to have skipped waypoint "${currentWaypoint.name}" and is near "${nextWaypoint.name}"`,
        relatedWaypoint: itinerary.currentWaypointIndex,
        deviationDistance: Math.round(distToCurrent),
        suggestedAction: severity === 'high' ? 'Alert tourist about missed must-visit location' :
                        'Confirm if waypoint was intentionally skipped'
      };
    }

    return {
      hasDeviation: false,
      deviationType: null,
      severity: 'low',
      description: 'No skipped waypoints detected'
    };
  }

  /**
   * Process deviation and create appropriate alerts
   */
  static async processDeviation(
    deviation: DeviationCheckResult, 
    touristId: Types.ObjectId, 
    location: { latitude: number; longitude: number }
  ): Promise<void> {
    
    if (!deviation.hasDeviation || !deviation.deviationType) {
      return;
    }

    try {
      // Update itinerary with deviation alert
      const itinerary = await TripItinerary.findOne({
        touristId,
        status: 'active',
        startDate: { $lte: new Date() },
        endDate: { $gte: new Date() }
      });
      if (itinerary) {
        itinerary.deviationAlerts.push({
          timestamp: new Date(),
          alertType: deviation.deviationType!,
          severity: deviation.severity,
          description: deviation.description,
          location,
          relatedWaypoint: deviation.relatedWaypoint,
          deviationDistance: deviation.deviationDistance,
          timeDeviation: deviation.timeDeviation,
          acknowledged: false,
          resolved: false
        });

        await itinerary.save();
      }

      // Create system alert for severe deviations
      if (deviation.severity === 'critical' || deviation.severity === 'high') {
        await Alert.create({
          touristId,
          type: 'itinerary_deviation',
          severity: deviation.severity,
          description: `Itinerary Deviation: ${deviation.description}`,
          location: {
            latitude: location.latitude,
            longitude: location.longitude
          },
          metadata: {
            deviationType: deviation.deviationType,
            deviationDistance: deviation.deviationDistance,
            timeDeviation: deviation.timeDeviation,
            relatedWaypoint: deviation.relatedWaypoint,
            suggestedAction: deviation.suggestedAction
          }
        });
      }

    } catch (error) {
      console.error('Process deviation error:', error);
    }
  }

  /**
   * Batch process multiple tourist locations for deviation checking
   */
  static async batchCheckDeviations(
    locationUpdates: LocationDeviationData[]
  ): Promise<DeviationCheckResult[]> {
    
    const results = await Promise.all(
      locationUpdates.map(data => this.checkLocationDeviation(data))
    );

    // Process any detected deviations
    await Promise.all(
      results.map((result, index) => {
        if (result.hasDeviation) {
          return this.processDeviation(
            result, 
            locationUpdates[index].touristId,
            locationUpdates[index].currentLocation
          );
        }
        return Promise.resolve();
      })
    );

    return results;
  }
}