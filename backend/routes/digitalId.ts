// routes/digitalId.ts - Digital ID Routes
import express, { Request, Response } from 'express';
import {
  createDigitalIDHash,
  getDigitalIDHash,
  validateDigitalIDHash,
  getAllDigitalIDs,
  verifyDigitalID,
  getDigitalIDStatistics
} from '../controllers/digitalId';
import { authenticate } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { body, param, query } from 'express-validator';

const router = express.Router();

/**
 * @route POST /api/digital-id-hash
 * @desc Create digital ID hash for authenticated tourist
 * @access Private (Tourist only)
 */
router.post('/',
  authenticate,
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Name must be between 2 and 100 characters'),
    body('idType')
      .isIn(['aadhaar', 'passport', 'driver_license', 'other'])
      .withMessage('Invalid ID type'),
    body('idNumber')
      .trim()
      .isLength({ min: 4, max: 20 })
      .withMessage('ID number must be between 4 and 20 characters'),
    body('issueCountry')
      .trim()
      .isLength({ min: 2, max: 3 })
      .withMessage('Issue country must be 2-3 character country code'),
    body('expiryDate')
      .optional()
      .isISO8601()
      .withMessage('Expiry date must be a valid ISO date'),
    body('destination')
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Destination must be between 2 and 100 characters'),
    body('purpose')
      .isIn(['tourism', 'business', 'education', 'medical', 'family', 'transit', 'other'])
      .withMessage('Invalid trip purpose'),
    body('duration')
      .isInt({ min: 1, max: 365 })
      .withMessage('Duration must be between 1 and 365 days'),
    body('startDate')
      .isISO8601()
      .withMessage('Start date must be a valid ISO date'),
    body('endDate')
      .isISO8601()
      .withMessage('End date must be a valid ISO date'),
    body('tripId')
      .optional()
      .isMongoId()
      .withMessage('Trip ID must be a valid MongoDB ObjectId'),
    body('consentGiven')
      .isBoolean()
      .withMessage('Consent must be a boolean value'),
    body('canShare')
      .optional()
      .isBoolean()
      .withMessage('Can share must be a boolean value')
  ],
  validateRequest,
  createDigitalIDHash
);

/**
 * @route GET /api/digital-id-hash
 * @desc Get digital ID hash for authenticated tourist
 * @access Private (Tourist only)
 */
router.get('/',
  authenticate,
  getDigitalIDHash
);

/**
 * @route POST /api/digital-id-hash/validate
 * @desc Validate a digital ID hash against provided data
 * @access Private (Police/Admin only)
 */
router.post('/validate',
  authenticate,
  [
    body('hashValue')
      .trim()
      .isLength({ min: 64, max: 128 })
      .withMessage('Hash value must be between 64 and 128 characters'),
    body('touristData')
      .isObject()
      .withMessage('Tourist data must be an object'),
    body('touristData.name')
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Name must be between 2 and 100 characters'),
    body('touristData.idType')
      .isIn(['aadhaar', 'passport', 'driver_license', 'other'])
      .withMessage('Invalid ID type'),
    body('touristData.issueCountry')
      .trim()
      .isLength({ min: 2, max: 3 })
      .withMessage('Issue country must be 2-3 character country code')
  ],
  validateRequest,
  validateDigitalIDHash
);

/**
 * @route GET /api/digital-id-hash/all
 * @desc Get all digital IDs with filtering and pagination
 * @access Private (Police/Admin only)
 */
router.get('/all',
  authenticate,
  [
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100'),
    query('verified')
      .optional()
      .isIn(['true', 'false'])
      .withMessage('Verified must be true or false'),
    query('country')
      .optional()
      .isLength({ min: 2, max: 3 })
      .withMessage('Country must be 2-3 character country code'),
    query('idType')
      .optional()
      .isIn(['aadhaar', 'passport', 'driver_license', 'other'])
      .withMessage('Invalid ID type')
  ],
  validateRequest,
  getAllDigitalIDs
);

/**
 * @route PUT /api/digital-id-hash/:digitalIdId/verify
 * @desc Verify a digital ID
 * @access Private (Police/Admin only)
 */
router.put('/:digitalIdId/verify',
  authenticate,
  [
    param('digitalIdId')
      .isMongoId()
      .withMessage('Digital ID must be a valid MongoDB ObjectId'),
    body('notes')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Notes must be less than 500 characters')
  ],
  validateRequest,
  verifyDigitalID
);

/**
 * @route PUT /api/digital-id-hash/:digitalIdId/reject
 * @desc Reject a digital ID
 * @access Private (Police/Admin only)
 */
router.put('/:digitalIdId/reject',
  authenticate,
  [
    param('digitalIdId')
      .isMongoId()
      .withMessage('Digital ID must be a valid MongoDB ObjectId'),
    body('reason')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Reason must be less than 500 characters')
  ],
  validateRequest,
  async (req: Request, res: Response) => {
    try {
      const { digitalIdId } = req.params;
      const { reason } = req.body;

      // Check authorization
      const userRole = req.user?.role;
      const userId = req.user?.userId;
      if (!userRole || !['police', 'admin'].includes(userRole) || !userId) {
        res.status(403).json({
          success: false,
          error: 'INSUFFICIENT_PERMISSIONS',
          message: 'Only police and admin users can reject digital IDs'
        });
        return;
      }

      // Import here to avoid circular dependency
      const { DigitalID } = await import('../models/DigitalID');
      const { Types } = await import('mongoose');

      const digitalID = await DigitalID.findById(digitalIdId);
      if (!digitalID) {
        res.status(404).json({
          success: false,
          error: 'DIGITAL_ID_NOT_FOUND',
          message: 'Digital ID not found'
        });
        return;
      }

      await digitalID.reject(new Types.ObjectId(userId), reason);

      res.status(200).json({
        success: true,
        data: {
          id: digitalID._id,
          verificationStatus: digitalID.metadata.verificationStatus,
          trustScore: digitalID.verification.trustScore,
          rejectedBy: digitalID.verification.verifiedBy,
          rejectionDate: digitalID.verification.verificationDate,
          rejectionReason: digitalID.verification.verificationNotes
        },
        message: 'Digital ID rejected successfully'
      });

    } catch (error) {
      console.error('Error rejecting digital ID:', error);
      res.status(500).json({
        success: false,
        error: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to reject digital ID'
      });
    }
  }
);

/**
 * @route GET /api/digital-id-hash/statistics
 * @desc Get digital ID statistics
 * @access Private (Police/Admin only)
 */
router.get('/statistics',
  authenticate,
  getDigitalIDStatistics
);

/**
 * @route GET /api/digital-id-hash/:digitalIdId
 * @desc Get specific digital ID by ID
 * @access Private (Police/Admin only)
 */
router.get('/:digitalIdId',
  authenticate,
  [
    param('digitalIdId')
      .isMongoId()
      .withMessage('Digital ID must be a valid MongoDB ObjectId')
  ],
  validateRequest,
  async (req: Request, res: Response) => {
    try {
      const { digitalIdId } = req.params;

      // Check authorization
      const userRole = req.user?.role;
      if (!userRole || !['police', 'admin'].includes(userRole)) {
        res.status(403).json({
          success: false,
          error: 'INSUFFICIENT_PERMISSIONS',
          message: 'Only police and admin users can access this endpoint'
        });
        return;
      }

      // Import here to avoid circular dependency
      const { DigitalID } = await import('../models/DigitalID');
      const DigitalIDHashingService = (await import('../services/digitalIdHashing')).default;
      const hashingService = new DigitalIDHashingService();

      const digitalID = await DigitalID.findById(digitalIdId)
        .populate('tourist', 'firstName lastName email')
        .populate('verification.verifiedBy', 'firstName lastName email');

      if (!digitalID) {
        res.status(404).json({
          success: false,
          error: 'DIGITAL_ID_NOT_FOUND',
          message: 'Digital ID not found'
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: {
          id: digitalID._id,
          publicHash: hashingService.generatePublicHash(digitalID.hashValue),
          tourist: digitalID.tourist,
          metadata: digitalID.metadata,
          tripInfo: digitalID.tripInfo,
          verification: digitalID.verification,
          blockchain: digitalID.blockchain,
          security: {
            algorithm: digitalID.hashAlgorithm,
            iterations: digitalID.security.hashIterations,
            accessCount: digitalID.security.accessCount,
            lastAccessed: digitalID.security.lastAccessed
          },
          privacy: digitalID.privacy,
          createdAt: digitalID.createdAt,
          updatedAt: digitalID.updatedAt
        },
        message: 'Digital ID retrieved successfully'
      });

    } catch (error) {
      console.error('Error retrieving digital ID:', error);
      res.status(500).json({
        success: false,
        error: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to retrieve digital ID'
      });
    }
  }
);

/**
 * @route DELETE /api/digital-id-hash
 * @desc Delete digital ID for authenticated tourist
 * @access Private (Tourist only)
 */
router.delete('/',
  authenticate,
  async (req, res) => {
    try {
      const touristId = req.user?.userId;
      if (!touristId) {
        res.status(401).json({
          success: false,
          error: 'AUTHENTICATION_REQUIRED',
          message: 'User authentication required'
        });
        return;
      }

      // Import here to avoid circular dependency
      const { DigitalID } = await import('../models/DigitalID');

      const digitalID = await DigitalID.findOne({ tourist: touristId });
      if (!digitalID) {
        res.status(404).json({
          success: false,
          error: 'DIGITAL_ID_NOT_FOUND',
          message: 'Digital ID not found for this tourist'
        });
        return;
      }

      await DigitalID.findByIdAndDelete(digitalID._id);

      res.status(200).json({
        success: true,
        message: 'Digital ID deleted successfully'
      });

    } catch (error) {
      console.error('Error deleting digital ID:', error);
      res.status(500).json({
        success: false,
        error: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to delete digital ID'
      });
    }
  }
);

export default router;