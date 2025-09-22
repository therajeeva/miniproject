import { Request, Response } from 'express';
import { LocationLog, User } from '../models';
import { validateCoordinates, checkGeofenceViolation, createGeofenceAlert, checkGeofenceExit } from '../utils/geofencing';
import { calculateSafetyScore } from '../services/safetyScore';
import { DeviationDetectionService } from '../services/deviationDetection';
import SocketService from '../services/socket';

// Socket service instance (will be injected from server)
let socketService: SocketService;

export const setSocketService = (service: SocketService) => {
  socketService = service;
};

/**
 * Update tourist location
 * POST /api/location/update-location
 */
export const updateLocation = async (req: Request, res: Response): Promise<void> => {
  try {
    const { touristId, latitude, longitude, timestamp, accuracy, speed, altitude, heading } = req.body;

    // Input validation
    if (!touristId || !latitude || !longitude || !timestamp) {
      res.status(400).json({
        success: false,
        message: 'Required fields: touristId, latitude, longitude, timestamp',
        error: 'MISSING_REQUIRED_FIELDS'
      });
      return;
    }

    // Validate coordinates
    if (!validateCoordinates(latitude, longitude)) {
      res.status(400).json({
        success: false,
        message: 'Invalid GPS coordinates',
        error: 'INVALID_COORDINATES'
      });
      return;
    }

    // Verify tourist exists and is active
    const tourist = await User.findById(touristId);
    if (!tourist || !tourist.isActive) {
      res.status(404).json({
        success: false,
        message: 'Tourist not found or inactive',
        error: 'TOURIST_NOT_FOUND'
      });
      return;
    }

    // Get previous location for exit detection
    const previousLocation = await LocationLog.findOne({ touristId })
      .sort({ timestamp: -1 })
      .limit(1);

    // Create location log entry
    const locationData = {
      touristId,
      timestamp: new Date(timestamp),
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      accuracy: accuracy ? parseFloat(accuracy) : undefined,
      speed: speed ? parseFloat(speed) : undefined,
      altitude: altitude ? parseFloat(altitude) : undefined,
      heading: heading ? parseFloat(heading) : undefined
    };

    const locationLog = new LocationLog(locationData);
    const savedLocation = await locationLog.save();

    // Check for geofence violations
    const geofenceCheck = await checkGeofenceViolation(latitude, longitude);
    const alertsCreated = [];

    if (geofenceCheck.isViolation) {
      // Create alerts for each violated zone
      for (const zone of geofenceCheck.zones) {
        try {
          const alert = await createGeofenceAlert(touristId, latitude, longitude, zone);
          alertsCreated.push(alert);

          // Send real-time alert notification
          if (socketService) {
            socketService.broadcastAlert({
              alertId: alert._id.toString(),
              touristId,
              type: alert.type,
              severity: alert.severity,
              location: {
                latitude: alert.location.latitude,
                longitude: alert.location.longitude
              },
              timestamp: alert.timestamp
            });

            // Send geofence notification to tourist
            socketService.sendGeofenceNotification(touristId, zone, 'entry');
          }
        } catch (alertError) {
          console.error('Failed to create geofence alert:', alertError);
        }
      }
    }

    // Check for geofence exits
    if (previousLocation) {
      await checkGeofenceExit(
        touristId,
        latitude,
        longitude,
        previousLocation.latitude,
        previousLocation.longitude
      );
    }

    // Check for itinerary deviations
    let deviationResult = null;
    try {
      const deviationData = {
        touristId,
        currentLocation: {
          latitude: parseFloat(latitude),
          longitude: parseFloat(longitude),
          timestamp: new Date(timestamp),
          accuracy: accuracy ? parseFloat(accuracy) : undefined
        },
        previousLocation: previousLocation ? {
          latitude: previousLocation.latitude,
          longitude: previousLocation.longitude,
          timestamp: previousLocation.timestamp
        } : undefined
      };

      deviationResult = await DeviationDetectionService.checkLocationDeviation(deviationData);
      
      // Process any detected deviations
      if (deviationResult.hasDeviation) {
        await DeviationDetectionService.processDeviation(
          deviationResult,
          touristId,
          { latitude: parseFloat(latitude), longitude: parseFloat(longitude) }
        );

        // Send real-time deviation alert
        if (socketService) {
          socketService.broadcastDeviationAlert({
            touristId,
            deviationType: deviationResult.deviationType || 'unknown',
            severity: deviationResult.severity,
            description: deviationResult.description,
            location: { latitude, longitude },
            timestamp: new Date(),
            suggestedAction: deviationResult.suggestedAction
          });
        }

        console.log(`Itinerary deviation detected for tourist ${touristId}:`, {
          type: deviationResult.deviationType,
          severity: deviationResult.severity,
          description: deviationResult.description
        });
      }
    } catch (deviationError) {
      console.error('Itinerary deviation check failed:', deviationError);
      // Continue without deviation checking
    }

    // Calculate safety score
    let safetyScore;
    try {
      safetyScore = await calculateSafetyScore(touristId);
      
      // Send safety score update via Socket.io
      if (socketService) {
        socketService.sendSafetyScoreUpdate(touristId, safetyScore);
      }
    } catch (scoreError) {
      console.error('Safety score calculation failed:', scoreError);
      // Continue without safety score update
    }

    // Send real-time location update
    if (socketService) {
      socketService.broadcastLocationUpdate({
        touristId,
        latitude,
        longitude,
        timestamp: new Date(timestamp),
        accuracy,
        speed
      });
    }

    // Prepare response
    const response: any = {
      success: true,
      message: 'Location updated successfully',
      data: {
        locationLog: savedLocation,
        geofenceViolations: geofenceCheck.isViolation,
        alertsCreated: alertsCreated.length,
        safetyScore: safetyScore ? {
          score: safetyScore.numericScore,
          riskLevel: safetyScore.riskLevel,
          anomalyFlag: safetyScore.anomalyFlag
        } : null,
        itineraryDeviation: deviationResult ? {
          hasDeviation: deviationResult.hasDeviation,
          type: deviationResult.deviationType,
          severity: deviationResult.severity,
          description: deviationResult.description,
          suggestedAction: deviationResult.suggestedAction
        } : null
      }
    };

    // Add alert details if any were created
    if (alertsCreated.length > 0) {
      response.data.alerts = alertsCreated.map(alert => ({
        id: alert._id,
        type: alert.type,
        severity: alert.severity,
        description: alert.description
      }));
    }

    res.status(200).json(response);

  } catch (error) {
    console.error('Location update error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to update location',
      error: 'LOCATION_UPDATE_ERROR'
    });
  }
};

/**
 * Get tourist location history
 * GET /api/location/history/:touristId
 */
export const getLocationHistory = async (req: Request, res: Response): Promise<void> => {
  try {
    const { touristId } = req.params;
    const { limit = 50, startDate, endDate } = req.query;

    // Verify tourist exists
    const tourist = await User.findById(touristId);
    if (!tourist) {
      res.status(404).json({
        success: false,
        message: 'Tourist not found',
        error: 'TOURIST_NOT_FOUND'
      });
      return;
    }

    // Authorization check (user can only access their own data, police can access any)
    if (req.user?.userType === 'tourist' && req.user.userId !== touristId) {
      res.status(403).json({
        success: false,
        message: 'Access denied. You can only access your own location history',
        error: 'ACCESS_DENIED'
      });
      return;
    }

    // Build query
    const query: any = { touristId };
    
    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate as string);
      if (endDate) query.timestamp.$lte = new Date(endDate as string);
    }

    // Get location history
    const locations = await LocationLog.find(query)
      .sort({ timestamp: -1 })
      .limit(parseInt(limit as string))
      .populate('touristId', 'name email');

    res.status(200).json({
      success: true,
      data: {
        locations,
        total: locations.length,
        tourist: {
          id: tourist._id,
          name: tourist.name,
          email: tourist.email
        }
      }
    });

  } catch (error) {
    console.error('Get location history error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve location history',
      error: 'LOCATION_HISTORY_ERROR'
    });
  }
};

/**
 * Get current locations of all active tourists (Police only)
 * GET /api/location/current-locations
 */
export const getCurrentLocations = async (req: Request, res: Response): Promise<void> => {
  try {
    // Only police can access this endpoint
    if (req.user?.userType !== 'police') {
      res.status(403).json({
        success: false,
        message: 'Access denied. Police access required',
        error: 'ACCESS_DENIED'
      });
      return;
    }

    // Get latest location for each active tourist
    const currentLocations = await LocationLog.aggregate([
      {
        $lookup: {
          from: 'users',
          localField: 'touristId',
          foreignField: '_id',
          as: 'tourist'
        }
      },
      {
        $unwind: '$tourist'
      },
      {
        $match: {
          'tourist.isActive': true
        }
      },
      {
        $sort: {
          'touristId': 1,
          'timestamp': -1
        }
      },
      {
        $group: {
          _id: '$touristId',
          latestLocation: { $first: '$$ROOT' }
        }
      },
      {
        $replaceRoot: { newRoot: '$latestLocation' }
      },
      {
        $project: {
          touristId: 1,
          timestamp: 1,
          latitude: 1,
          longitude: 1,
          accuracy: 1,
          speed: 1,
          'tourist.name': 1,
          'tourist.email': 1,
          'tourist.emergencyContacts': 1
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: {
        locations: currentLocations,
        total: currentLocations.length,
        timestamp: new Date()
      }
    });

  } catch (error) {
    console.error('Get current locations error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve current locations',
      error: 'CURRENT_LOCATIONS_ERROR'
    });
  }
};

/**
 * Get location statistics
 * GET /api/location/statistics
 */
export const getLocationStatistics = async (req: Request, res: Response): Promise<void> => {
  try {
    const { timeFrame = '24h' } = req.query;

    // Calculate time range
    const now = new Date();
    let startTime: Date;
    
    switch (timeFrame) {
      case '1h':
        startTime = new Date(now.getTime() - 60 * 60 * 1000);
        break;
      case '24h':
        startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '7d':
        startTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startTime = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    }

    // Get statistics
    const [locationStats, uniqueTourists] = await Promise.all([
      LocationLog.aggregate([
        {
          $match: {
            timestamp: { $gte: startTime }
          }
        },
        {
          $group: {
            _id: null,
            totalUpdates: { $sum: 1 },
            averageAccuracy: { $avg: '$accuracy' },
            averageSpeed: { $avg: '$speed' }
          }
        }
      ]),
      LocationLog.distinct('touristId', { timestamp: { $gte: startTime } })
    ]);

    const stats = locationStats[0] || {
      totalUpdates: 0,
      averageAccuracy: 0,
      averageSpeed: 0
    };

    res.status(200).json({
      success: true,
      data: {
        timeFrame,
        period: {
          start: startTime,
          end: now
        },
        statistics: {
          totalLocationUpdates: stats.totalUpdates,
          uniqueActiveTourists: uniqueTourists.length,
          averageAccuracy: Math.round(stats.averageAccuracy || 0),
          averageSpeed: Math.round((stats.averageSpeed || 0) * 100) / 100
        }
      }
    });

  } catch (error) {
    console.error('Get location statistics error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve location statistics',
      error: 'STATISTICS_ERROR'
    });
  }
};