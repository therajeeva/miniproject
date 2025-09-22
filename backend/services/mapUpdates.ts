// services/mapUpdates.ts - Live Map Updates Service
import SocketService from './socket';
import { User, Alert, LocationLog, TripItinerary, GeoFenceZone } from '../models';
import mongoose from 'mongoose';

export interface LiveMapUpdate {
  updateType: 'tourist_location' | 'police_location' | 'incident_marker' | 'geofence_update' | 'heatmap_update' | 'route_update';
  data: any;
  timestamp: string;
  broadcastedAt: string;
}

export interface TouristLocationData {
  touristId: string;
  touristName: string;
  location: {
    latitude: number;
    longitude: number;
    timestamp: string;
    accuracy: number;
    speed: number;
    heading: number;
  };
  safetyScore: {
    score: number;
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    anomalyFlag: boolean;
  };
  contact: {
    phone: string;
    email: string;
  };
  itinerary?: {
    currentWaypoint: string;
    nextWaypoint: string;
    deviationStatus: 'on_track' | 'minor_deviation' | 'major_deviation';
  };
}

export interface HeatmapDataPoint {
  latitude: number;
  longitude: number;
  intensity: number;
  count: number;
  uniqueTourists: number;
  lastActivity: string;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
}

export interface GeofenceUpdateData {
  zoneId: string;
  zoneName: string;
  zoneType: 'safe' | 'restricted' | 'dangerous' | 'tourist_zone';
  boundaries: Array<{
    latitude: number;
    longitude: number;
  }>;
  touristsInside: string[];
  alertLevel: 'none' | 'warning' | 'danger';
  lastUpdate: string;
}

export class MapUpdatesService {
  private socketService: SocketService;
  private updateIntervals: Map<string, NodeJS.Timeout> = new Map();

  constructor(socketService: SocketService) {
    this.socketService = socketService;
  }

  /**
   * Start live map updates with different update frequencies
   */
  public startLiveMapUpdates(): void {
    // Tourist locations - every 10 seconds
    this.scheduleUpdate('tourist_locations', this.broadcastTouristLocations.bind(this), 10000);
    
    // Heatmap data - every 30 seconds
    this.scheduleUpdate('heatmap_data', this.broadcastHeatmapData.bind(this), 30000);
    
    // Geofence status - every 60 seconds
    this.scheduleUpdate('geofence_status', this.broadcastGeofenceUpdates.bind(this), 60000);
    
    // Route progress - every 20 seconds
    this.scheduleUpdate('route_progress', this.broadcastRouteProgress.bind(this), 20000);
    
    // Incident markers - every 45 seconds
    this.scheduleUpdate('incident_markers', this.broadcastIncidentMarkers.bind(this), 45000);

    console.log('Live map updates started');
  }

  /**
   * Stop all live map updates
   */
  public stopLiveMapUpdates(): void {
    this.updateIntervals.forEach((interval, key) => {
      clearInterval(interval);
      this.updateIntervals.delete(key);
    });
    console.log('Live map updates stopped');
  }

  /**
   * Schedule a recurring update
   */
  private scheduleUpdate(key: string, updateFunction: () => Promise<void>, intervalMs: number): void {
    // Clear existing interval if any
    if (this.updateIntervals.has(key)) {
      clearInterval(this.updateIntervals.get(key)!);
    }

    // Run immediately
    updateFunction().catch(error => {
      console.error(`Error in ${key} update:`, error);
    });

    // Schedule recurring updates
    const interval = setInterval(async () => {
      try {
        await updateFunction();
      } catch (error) {
        console.error(`Error in ${key} update:`, error);
      }
    }, intervalMs);

    this.updateIntervals.set(key, interval);
  }

  /**
   * Broadcast live tourist locations
   */
  private async broadcastTouristLocations(): Promise<void> {
    try {
      // Get active tourists with recent locations
      const cutoffTime = new Date(Date.now() - 30 * 60 * 1000); // 30 minutes ago
      
      const activeTourists = await User.aggregate([
        {
          $match: {
            role: 'tourist',
            isActive: true
          }
        },
        {
          $lookup: {
            from: 'locationlogs',
            let: { userId: '$_id' },
            pipeline: [
              {
                $match: {
                  $expr: { $eq: ['$user', '$$userId'] },
                  timestamp: { $gte: cutoffTime }
                }
              },
              { $sort: { timestamp: -1 } },
              { $limit: 1 }
            ],
            as: 'lastLocation'
          }
        },
        {
          $match: {
            'lastLocation.0': { $exists: true }
          }
        },
        {
          $lookup: {
            from: 'tripitineraries',
            let: { userId: '$_id' },
            pipeline: [
              {
                $match: {
                  $expr: { $eq: ['$tourist', '$$userId'] },
                  status: 'active'
                }
              }
            ],
            as: 'activeItinerary'
          }
        }
      ]);

      const touristLocationData: TouristLocationData[] = await Promise.all(
        activeTourists.map(async (tourist) => {
          const location = tourist.lastLocation[0];
          const itinerary = tourist.activeItinerary[0];

          // Calculate safety score (simplified for demo)
          const safetyScore = await this.calculateSafetyScore(tourist._id, location);

          const data: TouristLocationData = {
            touristId: tourist._id.toString(),
            touristName: `${tourist.firstName} ${tourist.lastName}`,
            location: {
              latitude: location.latitude,
              longitude: location.longitude,
              timestamp: location.timestamp.toISOString(),
              accuracy: location.accuracy || 10,
              speed: location.speed || 0,
              heading: location.heading || 0
            },
            safetyScore: {
              score: safetyScore.score,
              riskLevel: safetyScore.riskLevel,
              anomalyFlag: safetyScore.anomalyFlag
            },
            contact: {
              phone: tourist.phone || '',
              email: tourist.email || ''
            }
          };

          // Add itinerary info if available
          if (itinerary) {
            const currentWaypointIndex = itinerary.currentWaypointIndex || 0;
            const currentWaypoint = itinerary.waypoints[currentWaypointIndex];
            const nextWaypoint = itinerary.waypoints[currentWaypointIndex + 1];

            data.itinerary = {
              currentWaypoint: currentWaypoint?.name || 'Unknown',
              nextWaypoint: nextWaypoint?.name || 'Final destination',
              deviationStatus: this.calculateDeviationStatus(location, currentWaypoint)
            };
          }

          return data;
        })
      );

      const mapUpdate: LiveMapUpdate = {
        updateType: 'tourist_location',
        data: {
          tourists: touristLocationData,
          totalCount: touristLocationData.length,
          lastUpdate: new Date().toISOString()
        },
        timestamp: new Date().toISOString(),
        broadcastedAt: new Date().toISOString()
      };

      // Broadcast to police dashboard
      this.socketService.broadcastToRoom('police_dashboard', 'live_map_update', mapUpdate);

      // Also send individual updates for specific tourists
      touristLocationData.forEach(tourist => {
        this.socketService.broadcastToRoom('police_dashboard', 'tourist_location_update', {
          touristId: tourist.touristId,
          location: tourist.location,
          safetyScore: tourist.safetyScore
        });
      });

    } catch (error) {
      console.error('Error broadcasting tourist locations:', error);
    }
  }

  /**
   * Broadcast heatmap data
   */
  private async broadcastHeatmapData(): Promise<void> {
    try {
      const cutoffTime = new Date(Date.now() - 2 * 60 * 60 * 1000); // 2 hours ago

      // Generate heatmap data from location logs
      const heatmapData = await LocationLog.aggregate([
        {
          $match: {
            timestamp: { $gte: cutoffTime }
          }
        },
        {
          $group: {
            _id: {
              // Group by approximate coordinates (rounded to create grid)
              lat: { $round: [{ $multiply: ['$latitude', 1000] }, 0] },
              lng: { $round: [{ $multiply: ['$longitude', 1000] }, 0] }
            },
            count: { $sum: 1 },
            uniqueTourists: { $addToSet: '$user' },
            lastActivity: { $max: '$timestamp' },
            avgLatitude: { $avg: '$latitude' },
            avgLongitude: { $avg: '$longitude' }
          }
        },
        {
          $match: {
            count: { $gte: 3 } // Only include areas with significant activity
          }
        },
        {
          $project: {
            latitude: '$avgLatitude',
            longitude: '$avgLongitude',
            count: 1,
            uniqueTourists: { $size: '$uniqueTourists' },
            lastActivity: 1,
            intensity: {
              $divide: [
                { $min: ['$count', 50] }, // Cap at 50 for intensity calculation
                50
              ]
            }
          }
        },
        {
          $sort: { count: -1 }
        },
        {
          $limit: 100 // Limit to top 100 hotspots
        }
      ]);

      // Add risk levels based on recent alerts
      const enrichedHeatmapData: HeatmapDataPoint[] = await Promise.all(
        heatmapData.map(async (point) => {
          const riskLevel = await this.calculateAreaRiskLevel(point.latitude, point.longitude);
          
          return {
            latitude: point.latitude,
            longitude: point.longitude,
            intensity: point.intensity,
            count: point.count,
            uniqueTourists: point.uniqueTourists,
            lastActivity: point.lastActivity.toISOString(),
            riskLevel
          };
        })
      );

      const mapUpdate: LiveMapUpdate = {
        updateType: 'heatmap_update',
        data: {
          heatmapData: enrichedHeatmapData,
          timestamp: new Date().toISOString()
        },
        timestamp: new Date().toISOString(),
        broadcastedAt: new Date().toISOString()
      };

      this.socketService.broadcastToRoom('police_dashboard', 'heatmap_data_update', mapUpdate.data);

    } catch (error) {
      console.error('Error broadcasting heatmap data:', error);
    }
  }

  /**
   * Broadcast geofence updates
   */
  private async broadcastGeofenceUpdates(): Promise<void> {
    try {
      // Get all active geofences (this would typically come from a Geofence model)
      const geofenceUpdates: GeofenceUpdateData[] = [
        {
          zoneId: 'tourist_zone_1',
          zoneName: 'Main Tourist District',
          zoneType: 'tourist_zone',
          boundaries: [
            { latitude: 40.7589, longitude: -73.9851 },
            { latitude: 40.7614, longitude: -73.9776 },
            { latitude: 40.7505, longitude: -73.9733 },
            { latitude: 40.7480, longitude: -73.9808 }
          ],
          touristsInside: [],
          alertLevel: 'none',
          lastUpdate: new Date().toISOString()
        },
        {
          zoneId: 'restricted_zone_1',
          zoneName: 'Construction Area',
          zoneType: 'restricted',
          boundaries: [
            { latitude: 40.7350, longitude: -74.0020 },
            { latitude: 40.7370, longitude: -73.9980 },
            { latitude: 40.7330, longitude: -73.9960 },
            { latitude: 40.7310, longitude: -74.0000 }
          ],
          touristsInside: [],
          alertLevel: 'warning',
          lastUpdate: new Date().toISOString()
        }
      ];

      // Check which tourists are in each zone
      const activeTourists = await User.find({ role: 'tourist', isActive: true }).select('_id');
      
      for (const zone of geofenceUpdates) {
        const touristsInZone = await this.getTouristsInGeofence(zone.boundaries, activeTourists.map(t => t._id as any));
        zone.touristsInside = touristsInZone.map(t => t.toString());
        
        // Set alert level based on zone type and tourist count
        if (zone.zoneType === 'restricted' && zone.touristsInside.length > 0) {
          zone.alertLevel = 'danger';
        } else if (zone.zoneType === 'dangerous' && zone.touristsInside.length > 0) {
          zone.alertLevel = 'danger';
        }
      }

      const mapUpdate: LiveMapUpdate = {
        updateType: 'geofence_update',
        data: {
          geofences: geofenceUpdates,
          timestamp: new Date().toISOString()
        },
        timestamp: new Date().toISOString(),
        broadcastedAt: new Date().toISOString()
      };

      this.socketService.broadcastToRoom('police_dashboard', 'geofence_updates', mapUpdate.data);

    } catch (error) {
      console.error('Error broadcasting geofence updates:', error);
    }
  }

  /**
   * Broadcast route progress updates
   */
  private async broadcastRouteProgress(): Promise<void> {
    try {
      const activeItineraries = await TripItinerary.find({ status: 'active' })
        .populate('tourist', 'firstName lastName')
        .lean();

      const routeUpdates = activeItineraries.map(itinerary => {
        const currentWaypointIndex = itinerary.currentWaypointIndex || 0;
        const progress = (currentWaypointIndex / (itinerary.waypoints.length - 1)) * 100;

        return {
          touristId: (itinerary.touristId as any).toString(),
          touristName: 'Tourist Name', // Would need to populate from tourist data
          itineraryId: itinerary._id.toString(),
          progress: Math.round(progress),
          currentWaypoint: itinerary.waypoints[currentWaypointIndex]?.name || 'Unknown',
          nextWaypoint: itinerary.waypoints[currentWaypointIndex + 1]?.name || 'Final destination',
          estimatedCompletion: itinerary.endDate?.toISOString(),
          deviationAlerts: itinerary.deviationAlerts?.length || 0,
          lastUpdate: new Date().toISOString()
        };
      });

      const mapUpdate: LiveMapUpdate = {
        updateType: 'route_update',
        data: {
          routeProgress: routeUpdates,
          timestamp: new Date().toISOString()
        },
        timestamp: new Date().toISOString(),
        broadcastedAt: new Date().toISOString()
      };

      this.socketService.broadcastToRoom('police_dashboard', 'route_progress_update', mapUpdate.data);

    } catch (error) {
      console.error('Error broadcasting route progress:', error);
    }
  }

  /**
   * Broadcast incident markers
   */
  private async broadcastIncidentMarkers(): Promise<void> {
    try {
      const recentIncidents = await Alert.find({
        createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }, // Last 24 hours
        severity: { $in: ['high', 'critical'] }
      })
      .populate('tourist', 'firstName lastName')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

      const incidentMarkers = recentIncidents.map(incident => ({
        incidentId: incident._id.toString(),
        touristId: (incident.touristId as any)?.toString(),
        touristName: 'Tourist Name', // Would need to populate
        type: incident.type,
        severity: incident.severity,
        location: incident.location,
        timestamp: incident.createdAt.toISOString(),
        status: incident.status,
        description: incident.description,
        markerType: this.getMarkerType(incident.type, incident.severity)
      }));

      const mapUpdate: LiveMapUpdate = {
        updateType: 'incident_marker',
        data: {
          incidents: incidentMarkers,
          timestamp: new Date().toISOString()
        },
        timestamp: new Date().toISOString(),
        broadcastedAt: new Date().toISOString()
      };

      this.socketService.broadcastToRoom('police_dashboard', 'incident_markers_update', mapUpdate.data);

    } catch (error) {
      console.error('Error broadcasting incident markers:', error);
    }
  }

  /**
   * Helper method to calculate safety score
   */
  private async calculateSafetyScore(touristId: mongoose.Types.ObjectId, location: any): Promise<{
    score: number;
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    anomalyFlag: boolean;
  }> {
    // Simplified safety score calculation
    let score = 75; // Base score
    
    // Check recent alerts
    const recentAlerts = await Alert.find({
      tourist: touristId,
      createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) } // Last hour
    });

    score -= recentAlerts.length * 10;

    // Time of day factor
    const hour = new Date().getHours();
    if (hour < 6 || hour > 22) {
      score -= 10; // Reduce score for late night/early morning
    }

    // Location accuracy factor
    if (location.accuracy && location.accuracy > 50) {
      score -= 5; // Reduce score for poor GPS accuracy
    }

    score = Math.max(0, Math.min(100, score));

    let riskLevel: 'low' | 'medium' | 'high' | 'critical';
    if (score >= 80) riskLevel = 'low';
    else if (score >= 60) riskLevel = 'medium';
    else if (score >= 40) riskLevel = 'high';
    else riskLevel = 'critical';

    return {
      score,
      riskLevel,
      anomalyFlag: recentAlerts.some(alert => alert.type === 'anomaly')
    };
  }

  /**
   * Calculate deviation status from current waypoint
   */
  private calculateDeviationStatus(location: any, waypoint: any): 'on_track' | 'minor_deviation' | 'major_deviation' {
    if (!waypoint) return 'on_track';

    const distance = this.calculateDistance(
      location.latitude,
      location.longitude,
      waypoint.location.latitude,
      waypoint.location.longitude
    );

    if (distance <= 100) return 'on_track';
    else if (distance <= 500) return 'minor_deviation';
    else return 'major_deviation';
  }

  /**
   * Calculate risk level for a geographical area
   */
  private async calculateAreaRiskLevel(latitude: number, longitude: number): Promise<'low' | 'medium' | 'high' | 'critical'> {
    // Check for recent alerts in the area (within 500m radius)
    const recentAlerts = await Alert.find({
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      'location.latitude': { $gte: latitude - 0.005, $lte: latitude + 0.005 },
      'location.longitude': { $gte: longitude - 0.005, $lte: longitude + 0.005 }
    });

    const alertCount = recentAlerts.length;
    const criticalAlerts = recentAlerts.filter(alert => alert.severity === 'critical').length;

    if (criticalAlerts > 0) return 'critical';
    else if (alertCount >= 5) return 'high';
    else if (alertCount >= 2) return 'medium';
    else return 'low';
  }

  /**
   * Get tourists within a geofence
   */
  private async getTouristsInGeofence(boundaries: Array<{latitude: number, longitude: number}>, touristIds: mongoose.Types.ObjectId[]): Promise<mongoose.Types.ObjectId[]> {
    // Simplified point-in-polygon check
    // In a real implementation, you would use a proper geospatial query
    const touristsInZone: mongoose.Types.ObjectId[] = [];

    for (const touristId of touristIds) {
      const lastLocation = await LocationLog.findOne({ user: touristId }).sort({ timestamp: -1 });
      
      if (lastLocation && this.isPointInPolygon(lastLocation.latitude, lastLocation.longitude, boundaries)) {
        touristsInZone.push(touristId);
      }
    }

    return touristsInZone;
  }

  /**
   * Check if a point is inside a polygon (simplified)
   */
  private isPointInPolygon(lat: number, lng: number, polygon: Array<{latitude: number, longitude: number}>): boolean {
    let inside = false;
    
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      if (((polygon[i].latitude > lat) !== (polygon[j].latitude > lat)) &&
          (lng < (polygon[j].longitude - polygon[i].longitude) * (lat - polygon[i].latitude) / (polygon[j].latitude - polygon[i].latitude) + polygon[i].longitude)) {
        inside = !inside;
      }
    }
    
    return inside;
  }

  /**
   * Calculate distance between two points in meters
   */
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = lat1 * Math.PI/180;
    const φ2 = lat2 * Math.PI/180;
    const Δφ = (lat2-lat1) * Math.PI/180;
    const Δλ = (lon2-lon1) * Math.PI/180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
  }

  /**
   * Get marker type for incident visualization
   */
  private getMarkerType(alertType: string, severity: string): string {
    if (alertType === 'panic') return 'emergency';
    if (alertType === 'geofence' && severity === 'critical') return 'warning-critical';
    if (alertType === 'geofence') return 'warning';
    if (alertType === 'anomaly' && severity === 'high') return 'anomaly-high';
    if (alertType === 'anomaly') return 'anomaly';
    return 'incident';
  }

  /**
   * Manually trigger a specific map update
   */
  public async triggerMapUpdate(updateType: string): Promise<void> {
    switch (updateType) {
      case 'tourist_locations':
        await this.broadcastTouristLocations();
        break;
      case 'heatmap_data':
        await this.broadcastHeatmapData();
        break;
      case 'geofence_status':
        await this.broadcastGeofenceUpdates();
        break;
      case 'route_progress':
        await this.broadcastRouteProgress();
        break;
      case 'incident_markers':
        await this.broadcastIncidentMarkers();
        break;
      default:
        throw new Error(`Unknown update type: ${updateType}`);
    }
  }
}