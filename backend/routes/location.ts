import express from 'express';
import {
  updateLocation,
  getLocationHistory,
  getCurrentLocations,
  getLocationStatistics
} from '../controllers/location';
import {
  authenticate,
  requireTourist,
  requirePolice,
  requireAnyUser
} from '../middleware/auth';

const router = express.Router();

/**
 * @route   POST /api/location/update-location
 * @desc    Update tourist location with geofencing and safety score calculation
 * @access  Private (Tourist only)
 */
router.post('/update-location', authenticate, requireTourist, updateLocation);

/**
 * @route   GET /api/location/history/:touristId
 * @desc    Get location history for a specific tourist
 * @access  Private (Tourist can access own data, Police can access any)
 */
router.get('/history/:touristId', authenticate, requireAnyUser, getLocationHistory);

/**
 * @route   GET /api/location/current-locations
 * @desc    Get current locations of all active tourists
 * @access  Private (Police only)
 */
router.get('/current-locations', authenticate, requirePolice, getCurrentLocations);

/**
 * @route   GET /api/location/statistics
 * @desc    Get location tracking statistics
 * @access  Private (Police only)
 */
router.get('/statistics', authenticate, requirePolice, getLocationStatistics);

/**
 * @route   GET /api/location/my-history
 * @desc    Get current user's location history
 * @access  Private (Tourist only)
 */
router.get('/my-history', authenticate, requireTourist, async (req, res) => {
  // Redirect to history endpoint with user's own ID
  req.params.touristId = req.user!.userId;
  return getLocationHistory(req, res);
});

/**
 * @route   GET /api/location/my-current
 * @desc    Get current user's latest location
 * @access  Private (Tourist only)
 */
router.get('/my-current', authenticate, requireTourist, async (req, res): Promise<void> => {
  try {
    const { LocationLog } = require('../models');
    
    const latestLocation = await LocationLog.findOne({ 
      touristId: req.user!.userId 
    })
    .sort({ timestamp: -1 })
    .populate('touristId', 'name email');

    if (!latestLocation) {
      res.status(404).json({
        success: false,
        message: 'No location data found',
        error: 'NO_LOCATION_DATA'
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        location: latestLocation
      }
    });

  } catch (error) {
    console.error('Get current location error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve current location',
      error: 'CURRENT_LOCATION_ERROR'
    });
  }
});

export default router;