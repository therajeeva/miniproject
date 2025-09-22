import express from 'express';
import { authenticate } from '../middleware/auth';
import {
  getTouristItinerary,
  updateWaypointStatus,
  handleDeviationAlert
} from '../controllers/itinerary';

const router = express.Router();

/**
 * All itinerary routes require authentication
 * Routes are protected by authenticate middleware
 */

/**
 * @route   GET /api/tourist/itinerary
 * @desc    Get tourist's current active itinerary with progress and deviation analysis
 * @access  Private (Tourist only)
 * @params  
 *   - includeHistory?: boolean - Include past completed itineraries (default: false)
 *   - includeDeviations?: boolean - Include recent deviation alerts (default: true)
 *   - includeAnalytics?: boolean - Include trip analytics and performance metrics (default: true)
 * @returns 
 *   - itinerary: Current active itinerary with waypoints and progress
 *   - currentPosition: Analysis of current location vs planned route
 *   - recentDeviations: Unresolved deviation alerts
 *   - analytics: Trip performance metrics and statistics
 *   - historicalItineraries: Past completed trips (if requested)
 */
router.get('/', authenticate, getTouristItinerary);

/**
 * @route   PUT /api/tourist/itinerary/waypoint/:waypointIndex
 * @desc    Update waypoint status (mark as visited, skipped, etc.)
 * @access  Private (Tourist only)
 * @params  
 *   - waypointIndex: number - Index of the waypoint to update
 * @body    
 *   - status: 'pending' | 'current' | 'visited' | 'skipped' | 'delayed'
 *   - arrivalTime?: Date - Actual arrival time
 *   - departureTime?: Date - Actual departure time  
 *   - notes?: string - Additional notes about the visit
 * @returns 
 *   - waypointIndex: Updated waypoint index
 *   - oldStatus: Previous status
 *   - newStatus: New status
 *   - currentWaypointIndex: Updated current waypoint index
 *   - progressPercentage: Updated progress percentage
 */
router.put('/waypoint/:waypointIndex', authenticate, updateWaypointStatus);

/**
 * @route   POST /api/tourist/itinerary/deviation
 * @desc    Handle deviation alerts (acknowledge existing or report new)
 * @access  Private (Tourist only)
 * @body    
 *   For acknowledging:
 *   - action: 'acknowledge'
 *   - alertId: string - ID of the deviation alert to acknowledge
 *   
 *   For reporting:
 *   - action: 'report'
 *   - deviation: {
 *       type: 'route_deviation' | 'schedule_delay' | 'unplanned_stop' | 'extended_stay' | 'skipped_waypoint'
 *       severity?: 'low' | 'medium' | 'high' | 'critical'
 *       description: string
 *       location: { latitude: number, longitude: number }
 *       waypointIndex?: number
 *       distance?: number - Deviation distance in meters
 *       timeDeviation?: number - Time deviation in minutes
 *     }
 * @returns 
 *   - For acknowledge: alertId and acknowledgedAt timestamp
 *   - For report: alertType, severity, and timestamp
 */
router.post('/deviation', authenticate, handleDeviationAlert);

export default router;