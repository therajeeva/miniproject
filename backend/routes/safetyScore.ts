import express from 'express';
import { authenticate } from '../middleware/auth';
import {
  getCurrentSafetyScore,
  getSafetyScoreHistory,
  recalculateSafetyScore,
  getSafetyScoreTrends,
  getSafetyScoreDashboard
} from '../controllers/safetyScore';

const router = express.Router();

// Apply authentication middleware to all routes
router.use(authenticate);

/**
 * @route   GET /api/safety-score/dashboard
 * @desc    Get safety score dashboard summary for police
 * @access  Police only
 * @query   limit
 */
router.get('/dashboard', getSafetyScoreDashboard);

/**
 * @route   GET /api/safety-score/:touristId/current
 * @desc    Get current safety score for a tourist
 * @access  Tourist (own score only) | Police (all scores)
 */
router.get('/:touristId/current', getCurrentSafetyScore);

/**
 * @route   GET /api/safety-score/:touristId/history
 * @desc    Get safety score history for a tourist
 * @access  Tourist (own history only) | Police (all histories)
 * @query   limit, page, startDate, endDate, riskLevel, anomalyOnly
 */
router.get('/:touristId/history', getSafetyScoreHistory);

/**
 * @route   GET /api/safety-score/:touristId/trends
 * @desc    Get safety score trends and analytics
 * @access  Tourist (own trends only) | Police (all trends)
 * @query   timeframe (24h|7d|30d)
 */
router.get('/:touristId/trends', getSafetyScoreTrends);

/**
 * @route   POST /api/safety-score/:touristId/recalculate
 * @desc    Trigger manual safety score recalculation
 * @access  Tourist (own score only) | Police (all scores)
 * @body    { force? }
 */
router.post('/:touristId/recalculate', recalculateSafetyScore);

export default router;