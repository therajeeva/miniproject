import { Request, Response } from 'express';
import { TripItinerary, User, LocationLog } from '../models';
import { calculateDistance } from '../utils/geofencing';

/**
 * Get tou    // Get recent deviation alerts if requested
    let recentDeviations: any[] = [];
    if (includeDeviations === 'true' && currentItinerary.deviationAlerts.length > 0) {
      recentDeviations = currentItinerary.deviationAlerts
        .filter(alert => !alert.resolved)
        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
        .slice(0, 10)
        .map(alert => ({
          id: (alert as any)._id || alert.timestamp.getTime().toString(),
          type: alert.alertType,
          severity: alert.severity,
          description: alert.description,
          timestamp: alert.timestamp,
          location: alert.location,
          relatedWaypoint: alert.relatedWaypoint,
          deviationDistance: alert.deviationDistance,
          timeDeviation: alert.timeDeviation,
          acknowledged: alert.acknowledged
        }));
    }rary with progress and deviation analysis
 * GET /api/tourist/itinerary
 */
export const getTouristItinerary = async (req: Request, res: Response): Promise<void> => {
  try {
    // Ensure user is authenticated and is a tourist
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required',
        error: 'UNAUTHORIZED'
      });
      return;
    }

    if (req.user.userType !== 'tourist') {
      res.status(403).json({
        success: false,
        message: 'Access denied. Tourist access required',
        error: 'ACCESS_DENIED'
      });
      return;
    }

    const { 
      includeHistory = false,
      includeDeviations = true,
      includeAnalytics = true 
    } = req.query;

    const touristId = req.user.userId;

    // Find current active itinerary
    const currentItinerary = await TripItinerary.findOne({ 
      touristId, 
      status: 'active' 
    }).populate('touristId', 'name email');

    if (!currentItinerary) {
      // Check if there are any planned itineraries
      const upcomingItinerary = await TripItinerary.findOne({
        touristId,
        status: 'planned',
        startDate: { $gt: new Date() }
      }).sort({ startDate: 1 });

      if (upcomingItinerary) {
        res.status(200).json({
          success: true,
          data: {
            currentItinerary: null,
            upcomingItinerary: {
              id: upcomingItinerary._id,
              tripName: upcomingItinerary.tripName,
              startDate: upcomingItinerary.startDate,
              endDate: upcomingItinerary.endDate,
              totalWaypoints: upcomingItinerary.totalWaypoints,
              estimatedDuration: upcomingItinerary.estimatedDuration,
              status: upcomingItinerary.status
            },
            message: 'No active itinerary found. Upcoming trip available.'
          }
        });
        return;
      }

      res.status(404).json({
        success: false,
        message: 'No active or planned itinerary found',
        error: 'NO_ITINERARY'
      });
      return;
    }

    // Get tourist's latest location for deviation analysis
    const latestLocation = await LocationLog.findOne({
      touristId
    }).sort({ timestamp: -1 });

    // Analyze current position vs itinerary
    let currentPositionAnalysis = null;
    if (latestLocation && currentItinerary.waypoints.length > 0) {
      const currentWaypoint = currentItinerary.getCurrentWaypoint();
      const nextWaypoint = currentItinerary.getNextWaypoint();

      if (currentWaypoint) {
        const distanceToCurrentWaypoint = calculateDistance(
          latestLocation.latitude,
          latestLocation.longitude,
          currentWaypoint.latitude,
          currentWaypoint.longitude
        );

        const isWithinRadius = distanceToCurrentWaypoint <= (currentWaypoint.radius / 1000); // Convert to km
        const timeUntilPlanned = new Date(currentWaypoint.plannedArrivalTime).getTime() - new Date().getTime();
        const minutesUntilPlanned = Math.round(timeUntilPlanned / (1000 * 60));

        currentPositionAnalysis = {
          currentLocation: {
            latitude: latestLocation.latitude,
            longitude: latestLocation.longitude,
            timestamp: latestLocation.timestamp,
            accuracy: latestLocation.accuracy
          },
          currentWaypoint: {
            index: currentItinerary.currentWaypointIndex,
            name: currentWaypoint.name,
            distanceAway: Math.round(distanceToCurrentWaypoint * 1000), // meters
            isWithinRadius,
            timeUntilPlanned: minutesUntilPlanned,
            status: currentWaypoint.visitStatus
          },
          nextWaypoint: nextWaypoint ? {
            index: currentItinerary.currentWaypointIndex + 1,
            name: nextWaypoint.name,
            plannedArrivalTime: nextWaypoint.plannedArrivalTime,
            distanceAway: Math.round(calculateDistance(
              latestLocation.latitude,
              latestLocation.longitude,
              nextWaypoint.latitude,
              nextWaypoint.longitude
            ) * 1000) // meters
          } : null,
          deviation: {
            isDeviated: !isWithinRadius && currentWaypoint.visitStatus === 'current',
            deviationDistance: !isWithinRadius ? Math.round(distanceToCurrentWaypoint * 1000) : 0,
            allowedRadius: currentWaypoint.radius
          }
        };
      }
    }

    // Format waypoints with enhanced information
    const enhancedWaypoints = currentItinerary.waypoints.map((waypoint, index) => {
      const isCurrentWaypoint = index === currentItinerary.currentWaypointIndex;
      const isPassed = index < currentItinerary.currentWaypointIndex;
      const isFuture = index > currentItinerary.currentWaypointIndex;

      // Calculate time deviations for visited waypoints
      let timeDeviation = null;
      if (waypoint.actualArrivalTime && waypoint.plannedArrivalTime) {
        timeDeviation = Math.round(
          (waypoint.actualArrivalTime.getTime() - waypoint.plannedArrivalTime.getTime()) / (1000 * 60)
        );
      }

      return {
        index,
        name: waypoint.name,
        description: waypoint.description,
        location: {
          latitude: waypoint.latitude,
          longitude: waypoint.longitude
        },
        timing: {
          plannedArrival: waypoint.plannedArrivalTime,
          plannedDeparture: waypoint.plannedDepartureTime,
          actualArrival: waypoint.actualArrivalTime,
          actualDeparture: waypoint.actualDepartureTime,
          estimatedDuration: waypoint.estimatedDuration,
          actualTimeSpent: waypoint.timeSpent,
          timeDeviation
        },
        status: {
          visitStatus: waypoint.visitStatus,
          isCurrent: isCurrentWaypoint,
          isPassed,
          isFuture,
          priority: waypoint.priority,
          category: waypoint.category
        },
        safety: {
          radius: waypoint.radius,
          deviationDistance: waypoint.deviationDistance
        },
        notes: waypoint.notes
      };
    });

    // Get recent deviation alerts if requested
    let recentDeviations: any[] = [];
    if (includeDeviations === 'true' && currentItinerary.deviationAlerts.length > 0) {
      recentDeviations = currentItinerary.deviationAlerts
        .filter(alert => !alert.resolved)
        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
        .slice(0, 10)
        .map(alert => ({
          id: (alert as any)._id,
          type: alert.alertType,
          severity: alert.severity,
          description: alert.description,
          timestamp: alert.timestamp,
          location: alert.location,
          relatedWaypoint: alert.relatedWaypoint,
          deviationDistance: alert.deviationDistance,
          timeDeviation: alert.timeDeviation,
          acknowledged: alert.acknowledged
        }));
    }

    // Calculate route progress
    const routeProgress = {
      totalWaypoints: currentItinerary.totalWaypoints,
      completedWaypoints: currentItinerary.completedWaypoints,
      currentWaypointIndex: currentItinerary.currentWaypointIndex,
      progressPercentage: currentItinerary.progressPercentage,
      estimatedCompletion: null as Date | null
    };

    // Estimate completion time based on remaining waypoints and current pace
    if (currentItinerary.waypoints.length > currentItinerary.currentWaypointIndex) {
      const remainingWaypoints = currentItinerary.waypoints.slice(currentItinerary.currentWaypointIndex);
      const totalRemainingTime = remainingWaypoints.reduce((sum, wp) => sum + wp.estimatedDuration, 0);
      
      if (totalRemainingTime > 0) {
        routeProgress.estimatedCompletion = new Date(Date.now() + (totalRemainingTime * 60 * 1000));
      }
    }

    // Analytics data if requested
    let analytics = null;
    if (includeAnalytics === 'true') {
      analytics = {
        tripOverview: {
          tripName: currentItinerary.tripName,
          startDate: currentItinerary.startDate,
          endDate: currentItinerary.endDate,
          actualStartTime: currentItinerary.actualStartTime,
          estimatedDuration: currentItinerary.estimatedDuration,
          actualDuration: currentItinerary.actualDuration,
          totalDistance: currentItinerary.totalDistance,
          totalDistanceTraveled: currentItinerary.totalDistanceTraveled
        },
        deviationStats: currentItinerary.deviationStats,
        performance: {
          onTimeArrivals: currentItinerary.waypoints.filter(wp => 
            wp.actualArrivalTime && wp.plannedArrivalTime &&
            Math.abs(wp.actualArrivalTime.getTime() - wp.plannedArrivalTime.getTime()) <= (currentItinerary.allowedTimeDeviation * 60 * 1000)
          ).length,
          totalVisited: currentItinerary.completedWaypoints,
          skippedWaypoints: currentItinerary.waypoints.filter(wp => wp.visitStatus === 'skipped').length,
          avgTimeDeviation: currentItinerary.deviationStats.avgTimeDeviation,
          routeEfficiency: currentItinerary.deviationStats.routeEfficiency
        },
        safety: {
          lastCheckIn: currentItinerary.lastCheckIn,
          safetyCheckpoints: currentItinerary.safetyCheckpoints.length,
          emergencyContacts: currentItinerary.emergencyContacts.length,
          totalDeviationAlerts: currentItinerary.totalDeviations,
          unresolvedAlerts: currentItinerary.deviationAlerts.filter(alert => !alert.resolved).length
        }
      };
    }

    // Get historical itineraries if requested
    let historicalItineraries: any[] = [];
    if (includeHistory === 'true') {
      const pastItineraries = await TripItinerary.find({
        touristId,
        status: 'completed',
        endDate: { $lt: new Date() }
      })
      .sort({ endDate: -1 })
      .limit(5)
      .select('tripName startDate endDate progressPercentage deviationStats.routeEfficiency totalDeviations');

      historicalItineraries = pastItineraries.map(itinerary => ({
        id: itinerary._id,
        tripName: itinerary.tripName,
        startDate: itinerary.startDate,
        endDate: itinerary.endDate,
        completionRate: itinerary.progressPercentage,
        routeEfficiency: itinerary.deviationStats.routeEfficiency,
        totalDeviations: itinerary.totalDeviations
      }));
    }

    // Construct response
    const response = {
      success: true,
      data: {
        itinerary: {
          id: currentItinerary._id,
          tripName: currentItinerary.tripName,
          description: currentItinerary.description,
          status: currentItinerary.status,
          dates: {
            startDate: currentItinerary.startDate,
            endDate: currentItinerary.endDate,
            actualStartTime: currentItinerary.actualStartTime,
            actualEndTime: currentItinerary.actualEndTime
          },
          waypoints: enhancedWaypoints,
          progress: routeProgress,
          settings: {
            allowedDeviationRadius: currentItinerary.allowedDeviationRadius,
            allowedTimeDeviation: currentItinerary.allowedTimeDeviation,
            trackingMode: currentItinerary.trackingMode,
            autoAdvanceWaypoints: currentItinerary.autoAdvanceWaypoints,
            alertOnDeviation: currentItinerary.alertOnDeviation,
            alertOnDelay: currentItinerary.alertOnDelay
          }
        },
        currentPosition: currentPositionAnalysis,
        recentDeviations,
        analytics,
        historicalItineraries
      },
      lastUpdated: new Date()
    };

    res.status(200).json(response);

  } catch (error) {
    console.error('Get tourist itinerary error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve itinerary',
      error: 'ITINERARY_RETRIEVAL_ERROR'
    });
  }
};

/**
 * Update waypoint status (mark as visited, skipped, etc.)
 * PUT /api/tourist/itinerary/waypoint/:waypointIndex
 */
export const updateWaypointStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user || req.user.userType !== 'tourist') {
      res.status(403).json({
        success: false,
        message: 'Access denied',
        error: 'ACCESS_DENIED'
      });
      return;
    }

    const { waypointIndex } = req.params;
    const { status, arrivalTime, departureTime, notes } = req.body;

    const waypointIdx = parseInt(waypointIndex);
    if (isNaN(waypointIdx) || waypointIdx < 0) {
      res.status(400).json({
        success: false,
        message: 'Invalid waypoint index',
        error: 'INVALID_WAYPOINT_INDEX'
      });
      return;
    }

    const currentItinerary = await (TripItinerary as any).findCurrentItinerary(req.user.userId);
    if (!currentItinerary) {
      res.status(404).json({
        success: false,
        message: 'No active itinerary found',
        error: 'NO_ACTIVE_ITINERARY'
      });
      return;
    }

    if (waypointIdx >= currentItinerary.waypoints.length) {
      res.status(400).json({
        success: false,
        message: 'Waypoint index out of range',
        error: 'WAYPOINT_OUT_OF_RANGE'
      });
      return;
    }

    const waypoint = currentItinerary.waypoints[waypointIdx];
    const oldStatus = waypoint.visitStatus;

    // Update waypoint status
    if (status) waypoint.visitStatus = status;
    if (arrivalTime) waypoint.actualArrivalTime = new Date(arrivalTime);
    if (departureTime) waypoint.actualDepartureTime = new Date(departureTime);
    if (notes) waypoint.notes = notes;

    // Auto-calculate time spent if both times are provided
    if (waypoint.actualArrivalTime && waypoint.actualDepartureTime) {
      waypoint.timeSpent = Math.round(
        (waypoint.actualDepartureTime.getTime() - waypoint.actualArrivalTime.getTime()) / (1000 * 60)
      );
    }

    // Auto-advance to next waypoint if this one is completed and auto-advance is enabled
    if (status === 'visited' && currentItinerary.autoAdvanceWaypoints && 
        waypointIdx === currentItinerary.currentWaypointIndex) {
      currentItinerary.advanceToNextWaypoint();
    }

    await currentItinerary.save();

    res.status(200).json({
      success: true,
      message: `Waypoint ${waypointIdx} status updated from ${oldStatus} to ${status}`,
      data: {
        waypointIndex: waypointIdx,
        oldStatus,
        newStatus: status,
        currentWaypointIndex: currentItinerary.currentWaypointIndex,
        progressPercentage: currentItinerary.progressPercentage
      }
    });

  } catch (error) {
    console.error('Update waypoint status error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to update waypoint status',
      error: 'WAYPOINT_UPDATE_ERROR'
    });
  }
};

/**
 * Add or acknowledge a deviation alert
 * POST /api/tourist/itinerary/deviation
 */
export const handleDeviationAlert = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user || req.user.userType !== 'tourist') {
      res.status(403).json({
        success: false,
        message: 'Access denied',
        error: 'ACCESS_DENIED'
      });
      return;
    }

    const { action, alertId, deviation } = req.body;

    const currentItinerary = await (TripItinerary as any).findCurrentItinerary(req.user.userId);
    if (!currentItinerary) {
      res.status(404).json({
        success: false,
        message: 'No active itinerary found',
        error: 'NO_ACTIVE_ITINERARY'
      });
      return;
    }

    if (action === 'acknowledge' && alertId) {
      // Acknowledge existing deviation alert
      const alert = currentItinerary.deviationAlerts.id(alertId);
      if (alert) {
        alert.acknowledged = true;
        alert.acknowledgedAt = new Date();
        await currentItinerary.save();

        res.status(200).json({
          success: true,
          message: 'Deviation alert acknowledged',
          data: { alertId, acknowledgedAt: alert.acknowledgedAt }
        });
      } else {
        res.status(404).json({
          success: false,
          message: 'Deviation alert not found',
          error: 'ALERT_NOT_FOUND'
        });
      }
    } else if (action === 'report' && deviation) {
      // Report new deviation
      currentItinerary.addDeviationAlert({
        alertType: deviation.type,
        severity: deviation.severity || 'medium',
        description: deviation.description,
        location: deviation.location,
        relatedWaypoint: deviation.waypointIndex,
        deviationDistance: deviation.distance,
        timeDeviation: deviation.timeDeviation
      });

      await currentItinerary.save();

      res.status(201).json({
        success: true,
        message: 'Deviation alert reported',
        data: {
          alertType: deviation.type,
          severity: deviation.severity,
          timestamp: new Date()
        }
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Invalid action or missing required parameters',
        error: 'INVALID_REQUEST'
      });
    }

  } catch (error) {
    console.error('Handle deviation alert error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to handle deviation alert',
      error: 'DEVIATION_ALERT_ERROR'
    });
  }
};