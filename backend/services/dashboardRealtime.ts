import SocketService from './socket';
import { User, LocationLog, Alert, SafetyScore, TripItinerary } from '../models';
import { Types } from 'mongoose';

/**
 * Real-Time Dashboard Service
 * Manages live updates for police dashboard with optimized data streaming
 */
export class DashboardRealtimeService {
  private socketService: SocketService;
  private updateIntervals: Map<string, NodeJS.Timeout> = new Map();
  private lastUpdateTimestamps: Map<string, Date> = new Map();

  constructor(socketService: SocketService) {
    this.socketService = socketService;
    this.initializeRealtimeUpdates();
  }

  /**
   * Initialize all real-time update intervals
   */
  private initializeRealtimeUpdates() {
    // Tourist location updates (every 10 seconds)
    this.scheduleUpdate('tourist_locations', 10000, () => this.broadcastTouristLocations());

    // Dashboard metrics updates (every 30 seconds)
    this.scheduleUpdate('dashboard_metrics', 30000, () => this.broadcastDashboardMetrics());

    // Map heatmap updates (every 60 seconds)
    this.scheduleUpdate('heatmap_data', 60000, () => this.broadcastHeatmapData());

    // Active alerts summary (every 15 seconds)
    this.scheduleUpdate('active_alerts', 15000, () => this.broadcastActiveAlerts());

    // Safety score trends (every 45 seconds)
    this.scheduleUpdate('safety_trends', 45000, () => this.broadcastSafetyTrends());

    console.log('✅ Dashboard real-time updates initialized');
  }

  /**
   * Schedule periodic updates
   */
  private scheduleUpdate(key: string, interval: number, updateFunction: () => Promise<void>) {
    const existingInterval = this.updateIntervals.get(key);
    if (existingInterval) {
      clearInterval(existingInterval);
    }

    const newInterval = setInterval(async () => {
      try {
        await updateFunction();
        this.lastUpdateTimestamps.set(key, new Date());
      } catch (error) {
        console.error(`Error in ${key} update:`, error);
      }
    }, interval);

    this.updateIntervals.set(key, newInterval);
  }

  /**
   * Broadcast live tourist locations to police dashboards
   */
  async broadcastTouristLocations(): Promise<void> {
    try {
      // Get all active tourists with recent locations
      const oneHourAgo = new Date();
      oneHourAgo.setHours(oneHourAgo.getHours() - 1);

      const touristsWithLocations = await User.aggregate([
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
                  timestamp: { $gte: oneHourAgo }
                }
              },
              { $sort: { timestamp: -1 } },
              { $limit: 1 }
            ],
            as: 'latestLocation'
          }
        },
        {
          $lookup: {
            from: 'safetyscores',
            let: { touristId: '$_id' },
            pipeline: [
              {
                $match: {
                  $expr: { $eq: ['$touristId', '$$touristId'] }
                }
              },
              { $sort: { timestamp: -1 } },
              { $limit: 1 }
            ],
            as: 'latestSafetyScore'
          }
        },
        {
          $match: {
            'latestLocation.0': { $exists: true }
          }
        },
        {
          $project: {
            name: 1,
            email: 1,
            phone: 1,
            location: { $arrayElemAt: ['$latestLocation', 0] },
            safetyScore: { $arrayElemAt: ['$latestSafetyScore', 0] }
          }
        }
      ]);

      // Format location data for map updates
      const locationUpdates = touristsWithLocations.map(tourist => ({
        touristId: tourist._id.toString(),
        touristName: tourist.name,
        location: {
          latitude: tourist.location.latitude,
          longitude: tourist.location.longitude,
          timestamp: tourist.location.timestamp,
          accuracy: tourist.location.accuracy,
          speed: tourist.location.speed,
          heading: tourist.location.heading
        },
        safetyScore: tourist.safetyScore ? {
          score: tourist.safetyScore.numericScore,
          riskLevel: tourist.safetyScore.riskLevel,
          anomalyFlag: tourist.safetyScore.anomalyFlag
        } : null,
        contact: {
          phone: tourist.phone,
          email: tourist.email
        }
      }));

      // Broadcast to police dashboards
      this.socketService.broadcastMapUpdate({
        updateType: 'tourist_location',
        data: {
          tourists: locationUpdates,
          totalCount: locationUpdates.length,
          lastUpdate: new Date()
        },
        timestamp: new Date()
      });

    } catch (error) {
      console.error('Error broadcasting tourist locations:', error);
    }
  }

  /**
   * Broadcast dashboard metrics and KPIs
   */
  async broadcastDashboardMetrics(): Promise<void> {
    try {
      const now = new Date();
      const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      // Get tourist counts
      const touristCounts = await User.aggregate([
        { $match: { userType: 'tourist' } },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            active: { $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] } }
          }
        }
      ]);

      // Get active tourists with recent activity
      const activeTouristsWithLocations = await LocationLog.aggregate([
        {
          $match: { timestamp: { $gte: twentyFourHoursAgo } }
        },
        {
          $group: {
            _id: '$touristId',
            lastSeen: { $max: '$timestamp' }
          }
        },
        {
          $match: {
            lastSeen: { $gte: new Date(now.getTime() - 60 * 60 * 1000) } // Last hour
          }
        },
        { $count: 'recentlyActive' }
      ]);

      // Get alert statistics
      const alertStats = await Alert.aggregate([
        {
          $match: { timestamp: { $gte: twentyFourHoursAgo } }
        },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            active: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
            panic: { $sum: { $cond: [{ $eq: ['$type', 'panic'] }, 1, 0] } },
            geofence: { $sum: { $cond: [{ $eq: ['$type', 'geofence'] }, 1, 0] } },
            resolved: { $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] } }
          }
        }
      ]);

      // Get safety score distribution
      const safetyDistribution = await SafetyScore.aggregate([
        {
          $sort: { touristId: 1, timestamp: -1 }
        },
        {
          $group: {
            _id: '$touristId',
            latestScore: { $first: '$numericScore' },
            riskLevel: { $first: '$riskLevel' }
          }
        },
        {
          $group: {
            _id: '$riskLevel',
            count: { $sum: 1 },
            avgScore: { $avg: '$latestScore' }
          }
        }
      ]);

      // Get response time metrics
      const responseMetrics = await Alert.aggregate([
        {
          $match: {
            timestamp: { $gte: twentyFourHoursAgo },
            acknowledgedAt: { $exists: true }
          }
        },
        {
          $addFields: {
            responseTime: {
              $subtract: ['$acknowledgedAt', '$timestamp']
            }
          }
        },
        {
          $group: {
            _id: null,
            avgResponseTime: { $avg: '$responseTime' },
            minResponseTime: { $min: '$responseTime' },
            maxResponseTime: { $max: '$responseTime' },
            totalResponded: { $sum: 1 }
          }
        }
      ]);

      // Broadcast tourist count updates
      this.socketService.broadcastDashboardUpdate({
        widgetType: 'tourist_count',
        data: {
          total: touristCounts[0]?.total || 0,
          active: touristCounts[0]?.active || 0,
          recentlyActive: activeTouristsWithLocations[0]?.recentlyActive || 0,
          atRisk: safetyDistribution.find(d => d._id === 'high' || d._id === 'critical')?.count || 0
        },
        timestamp: now,
        priority: 'medium'
      });

      // Broadcast alert statistics
      this.socketService.broadcastDashboardUpdate({
        widgetType: 'active_alerts',
        data: {
          total: alertStats[0]?.total || 0,
          active: alertStats[0]?.active || 0,
          panic: alertStats[0]?.panic || 0,
          geofence: alertStats[0]?.geofence || 0,
          resolved: alertStats[0]?.resolved || 0
        },
        timestamp: now,
        priority: 'high'
      });

      // Broadcast safety overview
      this.socketService.broadcastDashboardUpdate({
        widgetType: 'safety_overview',
        data: {
          distribution: safetyDistribution.reduce((acc, item) => {
            acc[item._id] = { count: item.count, avgScore: Math.round(item.avgScore) };
            return acc;
          }, {} as any)
        },
        timestamp: now,
        priority: 'medium'
      });

      // Broadcast response metrics
      if (responseMetrics[0]) {
        this.socketService.broadcastDashboardUpdate({
          widgetType: 'response_metrics',
          data: {
            avgResponseTime: Math.round(responseMetrics[0].avgResponseTime / (1000 * 60)), // Convert to minutes
            minResponseTime: Math.round(responseMetrics[0].minResponseTime / (1000 * 60)),
            maxResponseTime: Math.round(responseMetrics[0].maxResponseTime / (1000 * 60)),
            resolvedToday: responseMetrics[0].totalResponded,
            pending: (alertStats[0]?.active || 0)
          },
          timestamp: now,
          priority: 'medium'
        });
      }

    } catch (error) {
      console.error('Error broadcasting dashboard metrics:', error);
    }
  }

  /**
   * Broadcast heatmap data for tourist density visualization
   */
  async broadcastHeatmapData(): Promise<void> {
    try {
      const fourHoursAgo = new Date();
      fourHoursAgo.setHours(fourHoursAgo.getHours() - 4);

      const heatmapData = await LocationLog.aggregate([
        {
          $match: { timestamp: { $gte: fourHoursAgo } }
        },
        {
          $addFields: {
            gridLat: {
              $multiply: [
                { $floor: { $divide: ['$latitude', 0.005] } }, // ~500m grid
                0.005
              ]
            },
            gridLng: {
              $multiply: [
                { $floor: { $divide: ['$longitude', 0.005] } },
                0.005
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
            latestTimestamp: { $max: '$timestamp' }
          }
        },
        {
          $match: { count: { $gte: 3 } } // Minimum density threshold
        },
        {
          $addFields: {
            intensity: {
              $min: [{ $divide: ['$count', 20] }, 1] // Normalize intensity
            },
            uniqueCount: { $size: '$uniqueTourists' }
          }
        },
        {
          $sort: { count: -1 }
        },
        {
          $limit: 100 // Limit for performance
        }
      ]);

      const formattedHeatmapData = heatmapData.map(point => ({
        latitude: point.avgLatitude,
        longitude: point.avgLongitude,
        intensity: point.intensity,
        count: point.count,
        uniqueTourists: point.uniqueCount,
        lastActivity: point.latestTimestamp
      }));

      this.socketService.broadcastMapUpdate({
        updateType: 'heatmap_update',
        data: {
          heatmapPoints: formattedHeatmapData,
          totalPoints: formattedHeatmapData.length,
          lastUpdate: new Date()
        },
        timestamp: new Date()
      });

    } catch (error) {
      console.error('Error broadcasting heatmap data:', error);
    }
  }

  /**
   * Broadcast active alerts summary
   */
  async broadcastActiveAlerts(): Promise<void> {
    try {
      const activeAlerts = await Alert.find({
        status: { $in: ['active', 'acknowledged'] }
      })
      .populate('touristId', 'name email phone')
      .sort({ timestamp: -1 })
      .limit(20)
      .lean();

      const formattedAlerts = activeAlerts.map(alert => ({
        alertId: alert._id.toString(),
        touristId: alert.touristId._id.toString(),
        touristName: alert.touristId.name,
        type: alert.type,
        severity: alert.severity,
        status: alert.status,
        location: alert.location,
        timestamp: alert.timestamp,
        description: alert.description,
        responseTime: alert.acknowledgedAt ? 
          Math.round((alert.acknowledgedAt.getTime() - alert.timestamp.getTime()) / (1000 * 60)) : null
      }));

      this.socketService.broadcastDashboardUpdate({
        widgetType: 'active_alerts',
        data: {
          alerts: formattedAlerts,
          summary: {
            total: formattedAlerts.length,
            panic: formattedAlerts.filter(a => a.type === 'panic').length,
            geofence: formattedAlerts.filter(a => a.type === 'geofence').length,
            unacknowledged: formattedAlerts.filter(a => a.status === 'active').length
          }
        },
        timestamp: new Date(),
        priority: 'high'
      });

    } catch (error) {
      console.error('Error broadcasting active alerts:', error);
    }
  }

  /**
   * Broadcast safety score trends
   */
  async broadcastSafetyTrends(): Promise<void> {
    try {
      const twentyFourHoursAgo = new Date();
      twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);

      const safetyTrends = await SafetyScore.aggregate([
        {
          $match: { timestamp: { $gte: twentyFourHoursAgo } }
        },
        {
          $sort: { touristId: 1, timestamp: -1 }
        },
        {
          $group: {
            _id: '$touristId',
            scores: { $push: '$numericScore' },
            latestScore: { $first: '$numericScore' },
            latestRiskLevel: { $first: '$riskLevel' },
            anomalyFlag: { $first: '$anomalyFlag' },
            scoreCount: { $sum: 1 }
          }
        },
        {
          $addFields: {
            trend: {
              $cond: [
                { $gte: ['$scoreCount', 2] },
                {
                  $subtract: [
                    { $arrayElemAt: ['$scores', 0] },
                    { $arrayElemAt: ['$scores', 1] }
                  ]
                },
                0
              ]
            }
          }
        },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'tourist',
            pipeline: [
              { $project: { name: 1 } }
            ]
          }
        },
        {
          $unwind: '$tourist'
        },
        {
          $project: {
            touristId: '$_id',
            touristName: '$tourist.name',
            latestScore: 1,
            latestRiskLevel: 1,
            anomalyFlag: 1,
            trend: 1,
            trendDirection: {
              $cond: [
                { $gt: ['$trend', 5] }, 'improving',
                { $cond: [{ $lt: ['$trend', -5] }, 'deteriorating', 'stable'] }
              ]
            }
          }
        }
      ]);

      this.socketService.broadcastDashboardUpdate({
        widgetType: 'safety_overview',
        data: {
          trends: safetyTrends,
          summary: {
            improving: safetyTrends.filter(t => t.trendDirection === 'improving').length,
            deteriorating: safetyTrends.filter(t => t.trendDirection === 'deteriorating').length,
            stable: safetyTrends.filter(t => t.trendDirection === 'stable').length,
            withAnomalies: safetyTrends.filter(t => t.anomalyFlag).length
          }
        },
        timestamp: new Date(),
        priority: 'medium'
      });

    } catch (error) {
      console.error('Error broadcasting safety trends:', error);
    }
  }

  /**
   * Stop all real-time updates
   */
  stopAllUpdates(): void {
    this.updateIntervals.forEach((interval, key) => {
      clearInterval(interval);
      console.log(`Stopped ${key} updates`);
    });
    this.updateIntervals.clear();
  }

  /**
   * Get update status
   */
  getUpdateStatus(): { [key: string]: { lastUpdate: Date | null; isActive: boolean } } {
    const status: { [key: string]: { lastUpdate: Date | null; isActive: boolean } } = {};
    
    this.updateIntervals.forEach((interval, key) => {
      status[key] = {
        lastUpdate: this.lastUpdateTimestamps.get(key) || null,
        isActive: !!interval
      };
    });

    return status;
  }
}

export default DashboardRealtimeService;