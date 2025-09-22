import express from 'express';
import { authenticate } from '../middleware/auth';
import {
  getDashboardTourists,
  getDashboardAlerts,
  getDashboardHeatmap,
  getDashboard3DData
} from '../controllers/dashboard';

const router = express.Router();

/**
 * All dashboard routes require authentication and police role
 * Routes are protected by authenticate middleware
 */

/**
 * @route   GET /api/dashboard/tourists
 * @desc    Get all active tourists with locations, safety scores, and alerts
 * @access  Private (Police only)
 * @params  
 *   - riskLevel?: string - Filter by risk level ('low', 'medium', 'high', 'critical')
 *   - anomalyOnly?: boolean - Show only tourists with anomaly flags
 *   - limit?: number - Maximum number of tourists to return (default: 100)
 *   - sortBy?: string - Sort order ('riskScore', 'alerts', 'lastSeen', 'name')
 *   - includeInactive?: boolean - Include inactive tourists (default: false)
 */
router.get('/tourists', authenticate, getDashboardTourists);

/**
 * @route   GET /api/dashboard/alerts
 * @desc    Get recent alerts with tourist information and current locations
 * @access  Private (Police only)
 * @params  
 *   - status?: string - Filter by alert status ('active', 'acknowledged', 'resolved', 'all')
 *   - type?: string - Filter by alert type ('panic', 'geofence', 'inactivity', etc.)
 *   - severity?: string - Filter by severity ('low', 'medium', 'high', 'critical')
 *   - limit?: number - Maximum number of alerts to return (default: 50)
 *   - timeframe?: string - Time range ('1h', '6h', '24h', '7d')
 *   - includeResolved?: boolean - Include resolved alerts (default: false)
 */
router.get('/alerts', authenticate, getDashboardAlerts);

/**
 * @route   GET /api/dashboard/heatmap
 * @desc    Get heatmap data for tourist density and risk zones
 * @access  Private (Police only)
 * @params  
 *   - gridSize?: number - Grid size for density calculation (default: 0.01 ≈ 1km)
 *   - timeframe?: string - Time range ('1h', '6h', '24h', '7d')
 *   - includeAlerts?: boolean - Include alert data in heatmap (default: true)
 *   - minDensity?: number - Minimum density threshold (default: 1)
 */
router.get('/heatmap', authenticate, getDashboardHeatmap);

/**
 * @route   GET /api/dashboard/3d-data
 * @desc    Get formatted data for 3D globe and heatmap visualization
 * @access  Private (Police only)
 * @params  
 *   - timeframe?: string - Time range ('1h', '6h', '24h', '7d')
 *   - includeTrails?: boolean - Include movement trails (default: true)
 *   - includePredictions?: boolean - Include predictive data (default: false)
 *   - detail?: string - Level of detail ('low', 'medium', 'high')
 */
router.get('/3d-data', authenticate, getDashboard3DData);

export default router;