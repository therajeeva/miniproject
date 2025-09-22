import express from 'express';
import {
  registerTourist,
  loginTourist,
  getTouristProfile,
  updateTouristProfile
} from '../controllers/touristAuth';
import {
  registerPoliceUser,
  loginPoliceUser,
  getPoliceProfile,
  updatePoliceProfile,
  getPoliceByRegion
} from '../controllers/policeAuth';
import {
  authenticate,
  requireTourist,
  requirePolice,
  requirePoliceRole
} from '../middleware/auth';

const router = express.Router();

// ========================================
// TOURIST ROUTES
// ========================================

/**
 * @route   POST /api/auth/tourist/register
 * @desc    Register a new tourist
 * @access  Public
 */
router.post('/tourist/register', registerTourist);

/**
 * @route   POST /api/auth/tourist/login
 * @desc    Login tourist
 * @access  Public
 */
router.post('/tourist/login', loginTourist);

/**
 * @route   GET /api/auth/tourist/profile
 * @desc    Get current tourist profile
 * @access  Private (Tourist only)
 */
router.get('/tourist/profile', authenticate, requireTourist, getTouristProfile);

/**
 * @route   PUT /api/auth/tourist/profile
 * @desc    Update tourist profile
 * @access  Private (Tourist only)
 */
router.put('/tourist/profile', authenticate, requireTourist, updateTouristProfile);

// ========================================
// POLICE ROUTES
// ========================================

/**
 * @route   POST /api/auth/police/register
 * @desc    Register a new police user
 * @access  Public (in production, this should be restricted to admin only)
 */
router.post('/police/register', registerPoliceUser);

/**
 * @route   POST /api/auth/police/login
 * @desc    Login police user
 * @access  Public
 */
router.post('/police/login', loginPoliceUser);

/**
 * @route   GET /api/auth/police/profile
 * @desc    Get current police user profile
 * @access  Private (Police only)
 */
router.get('/police/profile', authenticate, requirePolice, getPoliceProfile);

/**
 * @route   PUT /api/auth/police/profile
 * @desc    Update police user profile
 * @access  Private (Police only)
 */
router.put('/police/profile', authenticate, requirePolice, updatePoliceProfile);

/**
 * @route   GET /api/auth/police/region/:region
 * @desc    Get police users by region
 * @access  Private (Supervisor, Commander, Admin only)
 */
router.get(
  '/police/region/:region', 
  authenticate, 
  requirePolice, 
  requirePoliceRole(['supervisor', 'commander', 'admin']), 
  getPoliceByRegion
);

// ========================================
// GENERAL ROUTES
// ========================================

/**
 * @route   POST /api/auth/refresh-token
 * @desc    Refresh access token using refresh token
 * @access  Public
 */
router.post('/refresh-token', async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      res.status(400).json({
        success: false,
        message: 'Refresh token is required',
        error: 'MISSING_REFRESH_TOKEN'
      });
      return;
    }

    // Import here to avoid circular dependencies
    const { verifyRefreshToken, generateToken } = require('../utils/auth');
    
    // Verify refresh token
    const decoded = verifyRefreshToken(refreshToken);

    // Generate new access token
    const newAccessToken = generateToken({
      userId: decoded.userId,
      userType: decoded.userType,
      email: decoded.email,
      role: decoded.role
    });

    res.status(200).json({
      success: true,
      message: 'Token refreshed successfully',
      data: {
        accessToken: newAccessToken
      }
    });

  } catch (error) {
    console.error('Token refresh error:', error);
    
    if (error instanceof Error) {
      if (error.message.includes('expired') || error.message.includes('invalid')) {
        res.status(401).json({
          success: false,
          message: 'Invalid or expired refresh token',
          error: 'INVALID_REFRESH_TOKEN'
        });
        return;
      }
    }

    res.status(500).json({
      success: false,
      message: 'Token refresh failed',
      error: 'REFRESH_ERROR'
    });
  }
});

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user (in a real application, you might want to blacklist the token)
 * @access  Private
 */
router.post('/logout', authenticate, (req, res) => {
  // In a production application, you might want to:
  // 1. Add the token to a blacklist/Redis store
  // 2. Clear any session data
  // 3. Log the logout event
  
  res.status(200).json({
    success: true,
    message: 'Logged out successfully'
  });
});

/**
 * @route   GET /api/auth/verify
 * @desc    Verify if the current token is valid
 * @access  Private
 */
router.get('/verify', authenticate, (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Token is valid',
    data: {
      user: {
        userId: req.user?.userId,
        userType: req.user?.userType,
        email: req.user?.email,
        role: req.user?.role
      }
    }
  });
});

export default router;