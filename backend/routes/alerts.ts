import express from 'express';
import { authenticate as auth } from '../middleware/auth';
import {
  triggerAlert,
  getAlerts,
  getActiveAlerts,
  acknowledgeAlert,
  resolveAlert
} from '../controllers/alerts';

const router = express.Router();

// Apply authentication middleware to all routes
router.use(auth);

/**
 * @route   POST /api/alerts/trigger-alert
 * @desc    Trigger emergency/panic button alert
 * @access  Tourist (own alerts only) | Police
 * @body    { touristId, type?, latitude, longitude, description?, severity? }
 */
router.post('/trigger-alert', triggerAlert);

/**
 * @route   GET /api/alerts
 * @desc    Get alerts with filtering options
 * @access  Tourist (own alerts only) | Police (all alerts)
 * @query   status, type, severity, touristId, limit, page, startDate, endDate
 */
router.get('/', getAlerts);

/**
 * @route   GET /api/alerts/active
 * @desc    Get all active alerts (Police dashboard)
 * @access  Police only
 */
router.get('/active', getActiveAlerts);

/**
 * @route   PUT /api/alerts/:alertId/acknowledge
 * @desc    Acknowledge an alert (mark as seen by police)
 * @access  Police only
 * @body    { notes? }
 */
router.put('/:alertId/acknowledge', acknowledgeAlert);

/**
 * @route   PUT /api/alerts/:alertId/resolve
 * @desc    Resolve an alert (mark as handled)
 * @access  Police only
 * @body    { notes? }
 */
router.put('/:alertId/resolve', resolveAlert);

export default router;