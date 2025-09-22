import { Request, Response } from 'express';
import { User, LocationLog, Alert, SafetyScore, GeoFenceZone } from '../models';
import { calculateDistance } from '../utils/geofencing';

/**
 * Get all active tourists with locations, safety scores, and alerts
 * GET /api/dashboard/tourists
 */
export const getDashboardTourists = async (req: Request, res: Response): Promise<void> => {
  try {
    // Only police can access dashboard
    if (req.user?.userType !== 'police') {
      res.status(403).json({
        success: false,
        message: 'Access denied. Police access required',
        error: 'ACCESS_DENIED'
      });
      return;
    }

    const { 
      riskLevel, 
      anomalyOnly = false, 
      limit = 100,
      sortBy = 'riskScore',
      includeInactive = false
    } = req.query;

    // Build tourist query
    const touristQuery: any = { userType: 'tourist' };
    if (!includeInactive) {
      touristQuery.isActive = true;
    }

    // Get all tourists
    const tourists = await User.find(touristQuery)
      .select('name email phone profilePicture isActive emergencyContacts createdAt')
      .lean();

    if (tourists.length === 0) {
      res.status(200).json({
        success: true,
        data: {
          tourists: [],
          summary: { total: 0, active: 0, withAlerts: 0, highRisk: 0 }
        }
      });
      return;
    }

    const touristIds = tourists.map(t => t._id);

    // Get latest location for each tourist (within last 6 hours)
    const sixHoursAgo = new Date();
    sixHoursAgo.setHours(sixHoursAgo.getHours() - 6);

    const latestLocations = await LocationLog.aggregate([
      {
        $match: {
          touristId: { $in: touristIds },
          timestamp: { $gte: sixHoursAgo }
        }
      },
      {
        $sort: { touristId: 1, timestamp: -1 }
      },
      {
        $group: {
          _id: '$touristId',
          latestLocation: { $first: '$$ROOT' }
        }
      }
    ]);

    // Get latest safety score for each tourist (within last 2 hours)
    const twoHoursAgo = new Date();
    twoHoursAgo.setHours(twoHoursAgo.getHours() - 2);

    const latestSafetyScores = await SafetyScore.aggregate([
      {
        $match: {
          touristId: { $in: touristIds },
          timestamp: { $gte: twoHoursAgo }
        }
      },
      {
        $sort: { touristId: 1, timestamp: -1 }
      },
      {
        $group: {
          _id: '$touristId',
          latestScore: { $first: '$$ROOT' }
        }
      }
    ]);

    // Get recent alerts for each tourist (within last 24 hours)
    const twentyFourHoursAgo = new Date();
    twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);

    const recentAlerts = await Alert.find({
      touristId: { $in: touristIds },
      timestamp: { $gte: twentyFourHoursAgo }
    })
    .sort({ timestamp: -1 })
    .select('touristId type severity status timestamp location description')
    .lean();

    // Create maps for efficient lookup
    const locationMap = new Map(latestLocations.map(item => [item._id.toString(), item.latestLocation]));
    const scoreMap = new Map(latestSafetyScores.map(item => [item._id.toString(), item.latestScore]));
    const alertsMap = new Map<string, any[]>();
    
    recentAlerts.forEach(alert => {
      const touristId = alert.touristId.toString();
      if (!alertsMap.has(touristId)) {
        alertsMap.set(touristId, []);
      }
      alertsMap.get(touristId)!.push(alert);
    });

    // Build enhanced tourist data
    const enhancedTourists = tourists.map(tourist => {
      const touristId = tourist._id.toString();
      const location = locationMap.get(touristId);
      const safetyScore = scoreMap.get(touristId);
      const alerts = alertsMap.get(touristId) || [];

      // Calculate status
      let status = 'unknown';
      if (location) {
        const locationAge = (new Date().getTime() - new Date(location.timestamp).getTime()) / (1000 * 60); // minutes
        if (locationAge < 60) status = 'active';
        else if (locationAge < 180) status = 'recent';
        else status = 'stale';
      }

      // Risk assessment
      const riskScore = safetyScore?.numericScore || 0;
      const riskCategory = safetyScore?.riskLevel || 'unknown';
      const hasActiveAlerts = alerts.some(alert => alert.status === 'active');
      const hasPanicAlerts = alerts.some(alert => alert.type === 'panic');

      return {
        id: tourist._id,
        name: tourist.name,
        email: tourist.email,
        phone: tourist.emergencyContacts[0]?.phoneNumber || 'N/A',
        profilePicture: tourist.profilePicture,
        isActive: tourist.isActive,
        status,
        location: location ? {
          latitude: location.latitude,
          longitude: location.longitude,
          timestamp: location.timestamp,
          accuracy: location.accuracy,
          address: location.address,
          ageMinutes: Math.round((new Date().getTime() - new Date(location.timestamp).getTime()) / (1000 * 60))
        } : null,
        safetyScore: safetyScore ? {
          score: safetyScore.numericScore,
          riskLevel: safetyScore.riskLevel,
          riskCategory: safetyScore.riskCategory,
          anomalyFlag: safetyScore.anomalyFlag,
          timestamp: safetyScore.timestamp,
          ageMinutes: Math.round((new Date().getTime() - new Date(safetyScore.timestamp).getTime()) / (1000 * 60))
        } : null,
        alerts: {
          total: alerts.length,
          active: alerts.filter(a => a.status === 'active').length,
          panic: alerts.filter(a => a.type === 'panic').length,
          recent: alerts.slice(0, 3) // Last 3 alerts for quick view
        },
        emergencyContacts: tourist.emergencyContacts?.length || 0,
        flags: {
          hasActiveAlerts,
          hasPanicAlerts,
          isHighRisk: riskScore < 40,
          isStaleLocation: status === 'stale',
          anomalyDetected: safetyScore?.anomalyFlag || false
        }
      };
    });

    // Apply filters
    let filteredTourists = enhancedTourists;

    if (riskLevel) {
      filteredTourists = filteredTourists.filter(t => t.safetyScore?.riskLevel === riskLevel);
    }

    if (anomalyOnly === 'true') {
      filteredTourists = filteredTourists.filter(t => t.flags.anomalyDetected);
    }

    // Sort tourists
    switch (sortBy) {
      case 'riskScore':
        filteredTourists.sort((a, b) => (a.safetyScore?.score || 0) - (b.safetyScore?.score || 0));
        break;
      case 'alerts':
        filteredTourists.sort((a, b) => b.alerts.active - a.alerts.active);
        break;
      case 'lastSeen':
        filteredTourists.sort((a, b) => {
          const aTime = a.location?.timestamp ? new Date(a.location.timestamp).getTime() : 0;
          const bTime = b.location?.timestamp ? new Date(b.location.timestamp).getTime() : 0;
          return bTime - aTime;
        });
        break;
      case 'name':
        filteredTourists.sort((a, b) => a.name.localeCompare(b.name));
        break;
    }

    // Apply limit
    const limitNum = parseInt(limit as string);
    if (limitNum > 0) {
      filteredTourists = filteredTourists.slice(0, limitNum);
    }

    // Calculate summary statistics
    const summary = {
      total: enhancedTourists.length,
      active: enhancedTourists.filter(t => t.status === 'active').length,
      withAlerts: enhancedTourists.filter(t => t.flags.hasActiveAlerts).length,
      highRisk: enhancedTourists.filter(t => t.flags.isHighRisk).length,
      anomalies: enhancedTourists.filter(t => t.flags.anomalyDetected).length,
      staleLocations: enhancedTourists.filter(t => t.flags.isStaleLocation).length
    };

    res.status(200).json({
      success: true,
      data: {
        tourists: filteredTourists,
        summary,
        filters: {
          riskLevel,
          anomalyOnly,
          sortBy,
          limit: limitNum
        },
        lastUpdated: new Date()
      }
    });

  } catch (error) {
    console.error('Dashboard tourists error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve dashboard tourist data',
      error: 'DASHBOARD_TOURISTS_ERROR'
    });
  }
};

/**
 * Get recent alerts with tourist information and locations
 * GET /api/dashboard/alerts
 */
export const getDashboardAlerts = async (req: Request, res: Response): Promise<void> => {
  try {
    // Only police can access dashboard
    if (req.user?.userType !== 'police') {
      res.status(403).json({
        success: false,
        message: 'Access denied. Police access required',
        error: 'ACCESS_DENIED'
      });
      return;
    }

    const { 
      status = 'all',
      type,
      severity,
      limit = 50,
      timeframe = '24h',
      includeResolved = false
    } = req.query;

    // Calculate timeframe
    let startDate = new Date();
    switch (timeframe) {
      case '1h':
        startDate.setHours(startDate.getHours() - 1);
        break;
      case '6h':
        startDate.setHours(startDate.getHours() - 6);
        break;
      case '24h':
        startDate.setHours(startDate.getHours() - 24);
        break;
      case '7d':
        startDate.setDate(startDate.getDate() - 7);
        break;
      default:
        startDate.setHours(startDate.getHours() - 24);
    }

    // Build alert query
    const alertQuery: any = {
      timestamp: { $gte: startDate }
    };

    if (status !== 'all') {
      alertQuery.status = status;
    }

    if (!includeResolved) {
      alertQuery.status = { $ne: 'resolved' };
    }

    if (type) alertQuery.type = type;
    if (severity) alertQuery.severity = severity;

    // Get alerts with tourist information
    const alerts = await Alert.find(alertQuery)
      .sort({ timestamp: -1 })
      .limit(parseInt(limit as string))
      .populate({
        path: 'touristId',
        select: 'name email phone profilePicture emergencyContacts'
      })
      .populate({
        path: 'acknowledgedBy',
        select: 'name role'
      })
      .populate({
        path: 'resolvedBy',
        select: 'name role'
      })
      .lean();

    // Get latest location for each tourist in the alerts
    const touristIds = [...new Set(alerts.map(alert => alert.touristId._id))];
    
    const latestLocations = await LocationLog.aggregate([
      {
        $match: {
          touristId: { $in: touristIds }
        }
      },
      {
        $sort: { touristId: 1, timestamp: -1 }
      },
      {
        $group: {
          _id: '$touristId',
          latestLocation: { $first: '$$ROOT' }
        }
      }
    ]);

    const locationMap = new Map(latestLocations.map(item => [item._id.toString(), item.latestLocation]));

    // Enhance alerts with location data
    const enhancedAlerts = alerts.map(alert => {
      const touristId = alert.touristId._id.toString();
      const latestLocation = locationMap.get(touristId);

      return {
        id: alert._id,
        type: alert.type,
        severity: alert.severity,
        status: alert.status,
        timestamp: alert.timestamp,
        description: alert.description,
        location: alert.location,
        tourist: {
          id: (alert.touristId as any)._id,
          name: (alert.touristId as any).name,
          email: (alert.touristId as any).email,
          phone: (alert.touristId as any).emergencyContacts?.[0]?.phoneNumber || 'N/A',
          profilePicture: (alert.touristId as any).profilePicture,
          emergencyContacts: (alert.touristId as any).emergencyContacts?.length || 0
        },
        currentLocation: latestLocation ? {
          latitude: latestLocation.latitude,
          longitude: latestLocation.longitude,
          timestamp: latestLocation.timestamp,
          address: latestLocation.address,
          ageMinutes: Math.round((new Date().getTime() - new Date(latestLocation.timestamp).getTime()) / (1000 * 60)),
          distanceFromAlert: alert.location ? calculateDistance(
            alert.location.latitude,
            alert.location.longitude,
            latestLocation.latitude,
            latestLocation.longitude
          ) : null
        } : null,
        response: {
          acknowledgedBy: alert.acknowledgedBy,
          acknowledgedAt: alert.acknowledgedAt,
          resolvedBy: alert.resolvedBy,
          resolvedAt: alert.resolvedAt,
          responseTime: alert.acknowledgedAt ? 
            Math.round((new Date(alert.acknowledgedAt).getTime() - new Date(alert.timestamp).getTime()) / (1000 * 60)) : null
        },
        flags: {
          isPanic: alert.type === 'panic',
          isActive: alert.status === 'active',
          isRecent: (new Date().getTime() - new Date(alert.timestamp).getTime()) < (30 * 60 * 1000), // Last 30 min
          needsAttention: alert.status === 'active' && alert.type === 'panic'
        }
      };
    });

    // Calculate statistics
    const stats = {
      total: enhancedAlerts.length,
      active: enhancedAlerts.filter(a => a.status === 'active').length,
      panic: enhancedAlerts.filter(a => a.type === 'panic').length,
      critical: enhancedAlerts.filter(a => a.severity === 'critical').length,
      unacknowledged: enhancedAlerts.filter(a => !a.response.acknowledgedBy).length,
      avgResponseTime: enhancedAlerts
        .filter(a => a.response.responseTime)
        .reduce((sum, a) => sum + (a.response.responseTime || 0), 0) / 
        Math.max(enhancedAlerts.filter(a => a.response.responseTime).length, 1)
    };

    res.status(200).json({
      success: true,
      data: {
        alerts: enhancedAlerts,
        statistics: stats,
        filters: {
          status,
          type,
          severity,
          timeframe,
          limit: parseInt(limit as string)
        },
        timeRange: {
          start: startDate,
          end: new Date()
        },
        lastUpdated: new Date()
      }
    });

  } catch (error) {
    console.error('Dashboard alerts error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve dashboard alerts data',
      error: 'DASHBOARD_ALERTS_ERROR'
    });
  }
};

/**
 * Get heatmap data for tourist density and risk zones
 * GET /api/dashboard/heatmap
 */
export const getDashboardHeatmap = async (req: Request, res: Response): Promise<void> => {
  try {
    // Only police can access dashboard
    if (req.user?.userType !== 'police') {
      res.status(403).json({
        success: false,
        message: 'Access denied. Police access required',
        error: 'ACCESS_DENIED'
      });
      return;
    }

    const { 
      gridSize = 0.01, // ~1km at equator
      timeframe = '24h',
      includeAlerts = true,
      minDensity = 1
    } = req.query;

    // Calculate timeframe
    let startDate = new Date();
    switch (timeframe) {
      case '1h':
        startDate.setHours(startDate.getHours() - 1);
        break;
      case '6h':
        startDate.setHours(startDate.getHours() - 6);
        break;
      case '24h':
        startDate.setHours(startDate.getHours() - 24);
        break;
      case '7d':
        startDate.setDate(startDate.getDate() - 7);
        break;
      default:
        startDate.setHours(startDate.getHours() - 24);
    }

    const gridSizeNum = parseFloat(gridSize as string);

    // Get location data within timeframe
    const locationData = await LocationLog.aggregate([
      {
        $match: {
          timestamp: { $gte: startDate }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: 'touristId',
          foreignField: '_id',
          as: 'tourist',
          pipeline: [
            { $match: { userType: 'tourist' } },
            { $project: { name: 1, isActive: 1 } }
          ]
        }
      },
      {
        $unwind: '$tourist'
      },
      {
        $addFields: {
          gridLat: {
            $multiply: [
              { $floor: { $divide: ['$latitude', gridSizeNum] } },
              gridSizeNum
            ]
          },
          gridLng: {
            $multiply: [
              { $floor: { $divide: ['$longitude', gridSizeNum] } },
              gridSizeNum
            ]
          }
        }
      },
      {
        $group: {
          _id: {
            lat: '$gridLat',
            lng: '$gridLng'
          },
          count: { $sum: 1 },
          uniqueTourists: { $addToSet: '$touristId' },
          avgLatitude: { $avg: '$latitude' },
          avgLongitude: { $avg: '$longitude' },
          timestamps: { $push: '$timestamp' },
          activeTourists: {
            $sum: {
              $cond: [{ $eq: ['$tourist.isActive', true] }, 1, 0]
            }
          }
        }
      },
      {
        $match: {
          count: { $gte: parseInt(minDensity as string) }
        }
      },
      {
        $addFields: {
          density: '$count',
          uniqueCount: { $size: '$uniqueTourists' },
          activityLevel: {
            $cond: [
              { $gte: ['$count', 20] }, 'high',
              { $cond: [
                { $gte: ['$count', 10] }, 'medium', 'low'
              ]}
            ]
          }
        }
      },
      {
        $sort: { count: -1 }
      }
    ]);

    // Get alert data for risk zones if requested
    let alertHeatmap: any[] = [];
    if (includeAlerts === 'true') {
      alertHeatmap = await Alert.aggregate([
        {
          $match: {
            timestamp: { $gte: startDate },
            location: { $exists: true, $ne: null }
          }
        },
        {
          $addFields: {
            gridLat: {
              $multiply: [
                { $floor: { $divide: ['$location.latitude', gridSizeNum] } },
                gridSizeNum
              ]
            },
            gridLng: {
              $multiply: [
                { $floor: { $divide: ['$location.longitude', gridSizeNum] } },
                gridSizeNum
              ]
            }
          }
        },
        {
          $group: {
            _id: {
              lat: '$gridLat',
              lng: '$gridLng'
            },
            alertCount: { $sum: 1 },
            panicCount: {
              $sum: {
                $cond: [{ $eq: ['$type', 'panic'] }, 1, 0]
              }
            },
            criticalCount: {
              $sum: {
                $cond: [{ $eq: ['$severity', 'critical'] }, 1, 0]
              }
            },
            avgLatitude: { $avg: '$location.latitude' },
            avgLongitude: { $avg: '$location.longitude' },
            alertTypes: { $addToSet: '$type' },
            riskLevel: {
              $max: {
                $switch: {
                  branches: [
                    { case: { $eq: ['$type', 'panic'] }, then: 5 },
                    { case: { $eq: ['$severity', 'critical'] }, then: 4 },
                    { case: { $eq: ['$severity', 'high'] }, then: 3 },
                    { case: { $eq: ['$severity', 'medium'] }, then: 2 }
                  ],
                  default: 1
                }
              }
            }
          }
        },
        {
          $sort: { alertCount: -1 }
        }
      ]);
    }

    // Get geofence zones for context
    const geofenceZones = await GeoFenceZone.find({
      isActive: true
    })
    .select('name type coordinates properties riskLevel')
    .lean();

    // Combine location and alert data
    const combinedHeatmap = locationData.map(location => {
      const alertData = alertHeatmap.find(alert =>
        alert._id.lat === location._id.lat && alert._id.lng === location._id.lng
      );

      // Calculate risk score based on alerts and density
      let riskScore = 0;
      if (alertData) {
        riskScore = alertData.riskLevel;
      }

      // Increase risk for high density areas
      if (location.density >= 30) riskScore += 1;
      if (location.density >= 50) riskScore += 1;

      return {
        latitude: location.avgLatitude,
        longitude: location.avgLongitude,
        density: location.density,
        uniqueTourists: location.uniqueCount,
        activeTourists: location.activeTourists,
        activityLevel: location.activityLevel,
        alerts: alertData ? {
          total: alertData.alertCount,
          panic: alertData.panicCount,
          critical: alertData.criticalCount,
          types: alertData.alertTypes,
          riskLevel: alertData.riskLevel
        } : {
          total: 0,
          panic: 0,
          critical: 0,
          types: [],
          riskLevel: 0
        },
        riskScore: Math.min(riskScore, 5),
        riskCategory: riskScore >= 4 ? 'critical' : riskScore >= 3 ? 'high' : riskScore >= 2 ? 'medium' : 'low',
        gridPosition: {
          lat: location._id.lat,
          lng: location._id.lng
        }
      };
    });

    // Add alert-only zones (areas with alerts but no recent tourist activity)
    const alertOnlyZones = alertHeatmap.filter(alert =>
      !locationData.some(loc => 
        loc._id.lat === alert._id.lat && loc._id.lng === alert._id.lng
      )
    ).map(alert => ({
      latitude: alert.avgLatitude,
      longitude: alert.avgLongitude,
      density: 0,
      uniqueTourists: 0,
      activeTourists: 0,
      activityLevel: 'none' as const,
      alerts: {
        total: alert.alertCount,
        panic: alert.panicCount,
        critical: alert.criticalCount,
        types: alert.alertTypes,
        riskLevel: alert.riskLevel
      },
      riskScore: alert.riskLevel,
      riskCategory: alert.riskLevel >= 4 ? 'critical' : alert.riskLevel >= 3 ? 'high' : alert.riskLevel >= 2 ? 'medium' : 'low',
      gridPosition: {
        lat: alert._id.lat,
        lng: alert._id.lng
      }
    }));

    const allHeatmapData = [...combinedHeatmap, ...alertOnlyZones];

    // Calculate statistics
    const stats = {
      totalPoints: allHeatmapData.length,
      totalDensity: allHeatmapData.reduce((sum, point) => sum + point.density, 0),
      totalAlerts: allHeatmapData.reduce((sum, point) => sum + point.alerts.total, 0),
      riskDistribution: {
        critical: allHeatmapData.filter(p => p.riskCategory === 'critical').length,
        high: allHeatmapData.filter(p => p.riskCategory === 'high').length,
        medium: allHeatmapData.filter(p => p.riskCategory === 'medium').length,
        low: allHeatmapData.filter(p => p.riskCategory === 'low').length
      },
      densityRange: {
        max: Math.max(...allHeatmapData.map(p => p.density)),
        avg: allHeatmapData.reduce((sum, p) => sum + p.density, 0) / allHeatmapData.length,
        min: Math.min(...allHeatmapData.map(p => p.density))
      }
    };

    res.status(200).json({
      success: true,
      data: {
        heatmap: allHeatmapData,
        geofenceZones,
        statistics: stats,
        parameters: {
          gridSize: gridSizeNum,
          timeframe,
          includeAlerts,
          minDensity: parseInt(minDensity as string)
        },
        timeRange: {
          start: startDate,
          end: new Date()
        },
        lastUpdated: new Date()
      }
    });

  } catch (error) {
    console.error('Dashboard heatmap error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve heatmap data',
      error: 'DASHBOARD_HEATMAP_ERROR'
    });
  }
};

/**
 * Get 3D visualization data for globe and heatmap components
 * GET /api/dashboard/3d-data
 */
export const getDashboard3DData = async (req: Request, res: Response): Promise<void> => {
  try {
    // Only police can access dashboard
    if (req.user?.userType !== 'police') {
      res.status(403).json({
        success: false,
        message: 'Access denied. Police access required',
        error: 'ACCESS_DENIED'
      });
      return;
    }

    const { 
      timeframe = '24h',
      includeTrails = true,
      includePredictions = false,
      detail = 'medium'
    } = req.query;

    // Calculate timeframe
    let startDate = new Date();
    switch (timeframe) {
      case '1h':
        startDate.setHours(startDate.getHours() - 1);
        break;
      case '6h':
        startDate.setHours(startDate.getHours() - 6);
        break;
      case '24h':
        startDate.setHours(startDate.getHours() - 24);
        break;
      case '7d':
        startDate.setDate(startDate.getDate() - 7);
        break;
      default:
        startDate.setHours(startDate.getHours() - 24);
    }

    // Get active tourists with current positions
    const activeTourists = await User.aggregate([
      {
        $match: { userType: 'tourist', isActive: true }
      },
      {
        $lookup: {
          from: 'locationlogs',
          let: { touristId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ['$touristId', '$$touristId'] },
                timestamp: { $gte: startDate }
              }
            },
            { $sort: { timestamp: -1 } },
            { $limit: detail === 'high' ? 100 : detail === 'medium' ? 50 : 20 }
          ],
          as: 'locations'
        }
      },
      {
        $lookup: {
          from: 'safetyscores',
          let: { touristId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ['$touristId', '$$touristId'] },
                timestamp: { $gte: startDate }
              }
            },
            { $sort: { timestamp: -1 } },
            { $limit: 1 }
          ],
          as: 'latestSafetyScore'
        }
      },
      {
        $lookup: {
          from: 'alerts',
          let: { touristId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ['$touristId', '$$touristId'] },
                timestamp: { $gte: startDate },
                status: { $in: ['active', 'acknowledged'] }
              }
            },
            { $sort: { timestamp: -1 } }
          ],
          as: 'activeAlerts'
        }
      },
      {
        $project: {
          name: 1,
          email: 1,
          locations: 1,
          latestSafetyScore: { $arrayElemAt: ['$latestSafetyScore', 0] },
          activeAlerts: 1,
          hasLocations: { $gt: [{ $size: '$locations' }, 0] }
        }
      },
      {
        $match: { hasLocations: true }
      }
    ]);

    // Transform data for 3D visualization
    const touristData3D = activeTourists.map(tourist => {
      const locations = tourist.locations || [];
      const currentLocation = locations[0];
      const safetyScore = tourist.latestSafetyScore;

      // Create trail if requested
      let trail: any[] = [];
      if (includeTrails === 'true' && locations.length > 1) {
        trail = locations.slice(0, 20).map((loc: any, index: number) => ({
          latitude: loc.latitude,
          longitude: loc.longitude,
          altitude: 0.1 + (index * 0.05), // Slight elevation for trail effect
          timestamp: loc.timestamp,
          sequenceIndex: index
        }));
      }

      // Calculate movement metrics
      const movementMetrics = {
        totalDistance: 0,
        avgSpeed: 0,
        maxSpeed: 0,
        stationaryTime: 0
      };

      if (locations.length > 1) {
        let totalDistance = 0;
        let speeds: number[] = [];

        for (let i = 1; i < locations.length; i++) {
          const dist = calculateDistance(
            locations[i-1].latitude,
            locations[i-1].longitude,
            locations[i].latitude,
            locations[i].longitude
          );
          totalDistance += dist;

          const timeDiff = (new Date(locations[i-1].timestamp).getTime() - 
                           new Date(locations[i].timestamp).getTime()) / (1000 * 60 * 60); // hours
          if (timeDiff > 0) {
            speeds.push(dist / timeDiff); // km/h
          }
        }

        movementMetrics.totalDistance = totalDistance;
        movementMetrics.avgSpeed = speeds.length ? speeds.reduce((a, b) => a + b, 0) / speeds.length : 0;
        movementMetrics.maxSpeed = speeds.length ? Math.max(...speeds) : 0;
      }

      return {
        id: tourist._id,
        name: tourist.name,
        email: tourist.email,
        currentPosition: currentLocation ? {
          latitude: currentLocation.latitude,
          longitude: currentLocation.longitude,
          altitude: 1.0, // Base altitude for current position
          timestamp: currentLocation.timestamp,
          accuracy: currentLocation.accuracy,
          address: currentLocation.address
        } : null,
        safetyData: safetyScore ? {
          score: safetyScore.numericScore,
          riskLevel: safetyScore.riskLevel,
          riskCategory: safetyScore.riskCategory,
          anomalyFlag: safetyScore.anomalyFlag,
          riskFactors: safetyScore.riskFactors,
          timestamp: safetyScore.timestamp
        } : null,
        alerts: tourist.activeAlerts.map((alert: any) => ({
          id: alert._id,
          type: alert.type,
          severity: alert.severity,
          timestamp: alert.timestamp,
          location: alert.location
        })),
        trail,
        movement: movementMetrics,
        visualization: {
          color: safetyScore ? 
            (safetyScore.numericScore < 30 ? '#ff4444' : 
             safetyScore.numericScore < 60 ? '#ff8800' : '#44ff44') : '#888888',
          size: tourist.activeAlerts.length > 0 ? 1.5 : 1.0,
          opacity: currentLocation ? 1.0 : 0.5,
          animation: tourist.activeAlerts.some((a: any) => a.type === 'panic') ? 'pulse' : 'none'
        }
      };
    });

    // Get aggregated location density for heat visualization
    const densityData = await LocationLog.aggregate([
      {
        $match: {
          timestamp: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: {
            lat: { $round: [{ $multiply: ['$latitude', 20] }] }, // 0.05 degree grid
            lng: { $round: [{ $multiply: ['$longitude', 20] }] }
          },
          count: { $sum: 1 },
          avgLat: { $avg: '$latitude' },
          avgLng: { $avg: '$longitude' },
          uniqueTourists: { $addToSet: '$touristId' }
        }
      },
      {
        $match: { count: { $gte: 2 } }
      },
      {
        $addFields: {
          intensity: {
            $min: [{ $divide: ['$count', 10] }, 1] // Normalize to 0-1
          },
          uniqueCount: { $size: '$uniqueTourists' }
        }
      },
      {
        $sort: { count: -1 }
      },
      {
        $limit: 200 // Limit for performance
      }
    ]);

    // Transform density data for 3D heatmap
    const heatmapData3D = densityData.map(point => ({
      latitude: point.avgLat,
      longitude: point.avgLng,
      altitude: 0.5 + (point.intensity * 2), // Height based on density
      intensity: point.intensity,
      count: point.count,
      uniqueTourists: point.uniqueCount,
      visualization: {
        color: point.intensity > 0.7 ? '#ff0000' : 
               point.intensity > 0.4 ? '#ff8800' : '#ffff00',
        radius: 0.1 + (point.intensity * 0.4),
        opacity: 0.6 + (point.intensity * 0.4)
      }
    }));

    // Get geofence zones for 3D visualization
    const geofenceZones3D = await GeoFenceZone.find({ isActive: true })
      .select('name metadata coordinates riskLevel')
      .lean()
      .then(zones => zones.map(zone => ({
        id: zone._id,
        name: zone.name,
        type: (zone.metadata as any)?.category || 'unknown',
        coordinates: zone.coordinates,
        riskLevel: zone.riskLevel,
        visualization: {
          color: zone.riskLevel === 'high' ? '#ff4444' : 
                 zone.riskLevel === 'medium' ? '#ff8800' : '#44ff44',
          opacity: 0.3,
          strokeColor: zone.riskLevel === 'high' ? '#aa0000' : 
                       zone.riskLevel === 'medium' ? '#aa4400' : '#008800',
          strokeWidth: 2
        }
      })));

    // Calculate summary statistics
    const summary = {
      activeTourists: touristData3D.length,
      totalAlerts: touristData3D.reduce((sum, t) => sum + t.alerts.length, 0),
      highRiskTourists: touristData3D.filter(t => 
        t.safetyData?.riskCategory === 'high' || t.safetyData?.riskCategory === 'critical'
      ).length,
      densityPoints: heatmapData3D.length,
      geofenceZones: geofenceZones3D.length,
      dataTimeRange: {
        start: startDate,
        end: new Date()
      }
    };

    res.status(200).json({
      success: true,
      data: {
        tourists: touristData3D,
        heatmap: heatmapData3D,
        geofenceZones: geofenceZones3D,
        summary,
        parameters: {
          timeframe,
          includeTrails,
          includePredictions,
          detail
        },
        lastUpdated: new Date()
      }
    });

  } catch (error) {
    console.error('Dashboard 3D data error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve 3D visualization data',
      error: 'DASHBOARD_3D_DATA_ERROR'
    });
  }
};