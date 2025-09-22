// controllers/digitalId.ts - Digital ID Controller
import { Request, Response } from 'express';
import { Types } from 'mongoose';
import { DigitalID, IDigitalID } from '../models/DigitalID';
import User, { IUser } from '../models/User';
import { ITripItinerary } from '../models/TripItinerary';
import DigitalIDHashingService, { DigitalIDData } from '../services/digitalIdHashing';

// Initialize hashing service
const hashingService = new DigitalIDHashingService();

// Request/Response interfaces
export interface CreateDigitalIDRequest {
  name: string;
  idType: 'aadhaar' | 'passport' | 'driver_license' | 'other';
  idNumber: string;
  issueCountry: string;
  expiryDate?: string;
  destination: string;
  purpose: string;
  duration: number;
  startDate: string;
  endDate: string;
  tripId?: string;
  consentGiven: boolean;
  canShare?: boolean;
}

export interface DigitalIDResponse {
  success: boolean;
  data?: {
    id: string;
    hashValue: string;
    publicHash: string;
    metadata: {
      name: string;
      idType: string;
      idNumber: string;
      issueCountry: string;
      verificationStatus: string;
    };
    tripInfo: {
      destination: string;
      purpose: string;
      duration: number;
      startDate: string;
      endDate: string;
    };
    verification: {
      isVerified: boolean;
      trustScore: number;
    };
    blockchain: {
      isOnChain: boolean;
      chainNetwork?: string;
    };
    qrCodeData?: string;
    createdAt: string;
  };
  message?: string;
  error?: string;
}

export interface HashValidationResponse {
  success: boolean;
  data?: {
    isValid: boolean;
    confidence: number;
    matchDetails: {
      hashMatch: boolean;
      metadataMatch: boolean;
      timestampValid: boolean;
    };
  };
  message?: string;
  error?: string;
}

/**
 * Create or update digital ID hash for a tourist
 */
export const createDigitalIDHash = async (req: Request, res: Response): Promise<void> => {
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

    const body = req.body as CreateDigitalIDRequest;

    // Validate required fields
    if (!body.name || !body.idType || !body.idNumber || !body.issueCountry || 
        !body.destination || !body.purpose || !body.duration || 
        !body.startDate || !body.endDate) {
      res.status(400).json({
        success: false,
        error: 'MISSING_REQUIRED_FIELDS',
        message: 'All required fields must be provided'
      });
      return;
    }

    // Validate consent
    if (!body.consentGiven) {
      res.status(400).json({
        success: false,
        error: 'CONSENT_REQUIRED',
        message: 'User consent is required for digital ID creation'
      });
      return;
    }

    // Verify tourist exists
    const tourist = await User.findById(touristId);
    if (!tourist || tourist.role !== 'tourist') {
      res.status(404).json({
        success: false,
        error: 'TOURIST_NOT_FOUND',
        message: 'Tourist user not found'
      });
      return;
    }

    // Check if digital ID already exists
    const existingDigitalID = await DigitalID.findOne({ tourist: touristId });
    if (existingDigitalID) {
      res.status(409).json({
        success: false,
        error: 'DIGITAL_ID_EXISTS',
        message: 'Digital ID already exists for this tourist',
        data: {
          existingId: existingDigitalID._id,
          publicHash: hashingService.generatePublicHash(existingDigitalID.hashValue)
        }
      });
      return;
    }

    // Prepare data for hashing
    const digitalIDData: DigitalIDData = {
      name: body.name,
      idType: body.idType,
      idNumber: body.idNumber,
      issueCountry: body.issueCountry,
      expiryDate: body.expiryDate ? new Date(body.expiryDate) : undefined,
      destination: body.destination,
      purpose: body.purpose,
      duration: body.duration,
      startDate: new Date(body.startDate),
      endDate: new Date(body.endDate),
      touristId: touristId,
      timestamp: new Date()
    };

    // Validate data
    const validation = hashingService.validateData(digitalIDData);
    if (!validation.isValid) {
      res.status(400).json({
        success: false,
        error: 'INVALID_DATA',
        message: 'Digital ID data validation failed',
        errors: validation.errors
      });
      return;
    }

    // Generate hash
    const hashResult = hashingService.generateHash(digitalIDData);
    const hashMetadata = hashingService.generateHashMetadata(digitalIDData);

    // Create digital ID document
    const digitalID = new DigitalID({
      tourist: touristId,
      hashValue: hashResult.hashValue,
      hashAlgorithm: hashResult.algorithm,
      salt: hashResult.salt,
      originalDataHash: hashResult.originalDataHash,
      metadata: {
        name: body.name,
        idType: body.idType,
        idNumber: hashMetadata.idNumberLast4,
        issueCountry: body.issueCountry.toUpperCase(),
        expiryDate: body.expiryDate ? new Date(body.expiryDate) : undefined,
        verificationStatus: 'pending',
        lastUpdated: new Date()
      },
      tripInfo: {
        tripId: body.tripId ? new Types.ObjectId(body.tripId) : undefined,
        destination: body.destination,
        purpose: body.purpose,
        duration: body.duration,
        startDate: new Date(body.startDate),
        endDate: new Date(body.endDate)
      },
      blockchain: {
        isOnChain: false
      },
      security: {
        encryptionLevel: 'AES-256',
        keyDerivation: 'PBKDF2',
        hashIterations: hashResult.iterations,
        createdAt: new Date(),
        lastAccessed: new Date(),
        accessCount: 0
      },
      verification: {
        isVerified: false,
        trustScore: hashMetadata.confidenceScore
      },
      privacy: {
        dataMinimization: true,
        consentGiven: body.consentGiven,
        consentDate: new Date(),
        dataRetentionDays: 365,
        canShare: body.canShare || false
      }
    });

    await digitalID.save();

    // Generate QR code data
    const qrCodeData = hashingService.generateQRCodeData(
      hashResult.hashValue,
      digitalID.metadata
    );

    // Prepare response
    const response: DigitalIDResponse = {
      success: true,
      data: {
        id: digitalID._id.toString(),
        hashValue: hashResult.hashValue,
        publicHash: hashingService.generatePublicHash(hashResult.hashValue),
        metadata: {
          name: digitalID.metadata.name,
          idType: digitalID.metadata.idType,
          idNumber: digitalID.metadata.idNumber,
          issueCountry: digitalID.metadata.issueCountry,
          verificationStatus: digitalID.metadata.verificationStatus
        },
        tripInfo: {
          destination: digitalID.tripInfo.destination,
          purpose: digitalID.tripInfo.purpose,
          duration: digitalID.tripInfo.duration,
          startDate: digitalID.tripInfo.startDate.toISOString(),
          endDate: digitalID.tripInfo.endDate.toISOString()
        },
        verification: {
          isVerified: digitalID.verification.isVerified,
          trustScore: digitalID.verification.trustScore
        },
        blockchain: {
          isOnChain: digitalID.blockchain.isOnChain,
          chainNetwork: digitalID.blockchain.chainNetwork
        },
        qrCodeData,
        createdAt: digitalID.createdAt.toISOString()
      },
      message: 'Digital ID hash created successfully'
    };

    res.status(201).json(response);

  } catch (error) {
    console.error('Error creating digital ID hash:', error);
    res.status(500).json({
      success: false,
      error: 'INTERNAL_SERVER_ERROR',
      message: 'Failed to create digital ID hash'
    });
  }
};

/**
 * Get digital ID hash for a tourist
 */
export const getDigitalIDHash = async (req: Request, res: Response): Promise<void> => {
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

    const digitalID = await DigitalID.findOne({ tourist: touristId });
    if (!digitalID) {
      res.status(404).json({
        success: false,
        error: 'DIGITAL_ID_NOT_FOUND',
        message: 'Digital ID not found for this tourist'
      });
      return;
    }

    // Update access time
    digitalID.security.lastAccessed = new Date();
    digitalID.security.accessCount += 1;
    await digitalID.save();

    // Generate QR code data
    const qrCodeData = hashingService.generateQRCodeData(
      digitalID.hashValue,
      digitalID.metadata
    );

    const response: DigitalIDResponse = {
      success: true,
      data: {
        id: digitalID._id.toString(),
        hashValue: digitalID.hashValue,
        publicHash: hashingService.generatePublicHash(digitalID.hashValue),
        metadata: {
          name: digitalID.metadata.name,
          idType: digitalID.metadata.idType,
          idNumber: digitalID.metadata.idNumber,
          issueCountry: digitalID.metadata.issueCountry,
          verificationStatus: digitalID.metadata.verificationStatus
        },
        tripInfo: {
          destination: digitalID.tripInfo.destination,
          purpose: digitalID.tripInfo.purpose,
          duration: digitalID.tripInfo.duration,
          startDate: digitalID.tripInfo.startDate.toISOString(),
          endDate: digitalID.tripInfo.endDate.toISOString()
        },
        verification: {
          isVerified: digitalID.verification.isVerified,
          trustScore: digitalID.verification.trustScore
        },
        blockchain: {
          isOnChain: digitalID.blockchain.isOnChain,
          chainNetwork: digitalID.blockchain.chainNetwork
        },
        qrCodeData,
        createdAt: digitalID.createdAt.toISOString()
      },
      message: 'Digital ID hash retrieved successfully'
    };

    res.status(200).json(response);

  } catch (error) {
    console.error('Error retrieving digital ID hash:', error);
    res.status(500).json({
      success: false,
      error: 'INTERNAL_SERVER_ERROR',
      message: 'Failed to retrieve digital ID hash'
    });
  }
};

/**
 * Validate a digital ID hash (for authorities)
 */
export const validateDigitalIDHash = async (req: Request, res: Response): Promise<void> => {
  try {
    const { hashValue, touristData } = req.body;

    if (!hashValue || !touristData) {
      res.status(400).json({
        success: false,
        error: 'MISSING_REQUIRED_FIELDS',
        message: 'Hash value and tourist data are required'
      });
      return;
    }

    // Find digital ID by hash
    const digitalID = await DigitalID.findOne({ hashValue }).populate('tourist', 'firstName lastName email');
    if (!digitalID) {
      res.status(404).json({
        success: false,
        error: 'DIGITAL_ID_NOT_FOUND',
        message: 'Digital ID not found'
      });
      return;
    }

    // Prepare verification data
    const verificationData = {
      inputHash: hashValue,
      storedHash: digitalID.hashValue,
      salt: digitalID.salt,
      algorithm: digitalID.hashAlgorithm,
      iterations: digitalID.security.hashIterations
    };

    // Verify hash
    const isValid = hashingService.verifyHash(touristData, verificationData);

    // Check metadata match
    const metadataMatch = (
      touristData.name.toLowerCase() === digitalID.metadata.name.toLowerCase() &&
      touristData.idType === digitalID.metadata.idType &&
      touristData.issueCountry.toUpperCase() === digitalID.metadata.issueCountry
    );

    // Check if still valid (not expired)
    const now = new Date();
    const timestampValid = digitalID.tripInfo.endDate > now;

    const confidence = isValid && metadataMatch && timestampValid ? 95 : 
                     isValid && metadataMatch ? 75 :
                     isValid ? 50 : 0;

    const response: HashValidationResponse = {
      success: true,
      data: {
        isValid,
        confidence,
        matchDetails: {
          hashMatch: isValid,
          metadataMatch,
          timestampValid
        }
      },
      message: isValid ? 'Digital ID hash is valid' : 'Digital ID hash validation failed'
    };

    res.status(200).json(response);

  } catch (error) {
    console.error('Error validating digital ID hash:', error);
    res.status(500).json({
      success: false,
      error: 'INTERNAL_SERVER_ERROR',
      message: 'Failed to validate digital ID hash'
    });
  }
};

/**
 * Get all digital IDs (for authorities)
 */
export const getAllDigitalIDs = async (req: Request, res: Response): Promise<void> => {
  try {
    // Check if user is authorized (police/admin)
    const userRole = req.user?.role;
    if (!userRole || !['police', 'admin'].includes(userRole)) {
      res.status(403).json({
        success: false,
        error: 'INSUFFICIENT_PERMISSIONS',
        message: 'Only police and admin users can access this endpoint'
      });
      return;
    }

    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    const filter: any = {};

    // Apply filters
    if (req.query.verified) {
      filter['verification.isVerified'] = req.query.verified === 'true';
    }
    if (req.query.country) {
      filter['metadata.issueCountry'] = (req.query.country as string).toUpperCase();
    }
    if (req.query.idType) {
      filter['metadata.idType'] = req.query.idType;
    }

    const digitalIDs = await DigitalID.find(filter)
      .populate('tourist', 'firstName lastName email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await DigitalID.countDocuments(filter);

    const formattedDigitalIDs = digitalIDs.map(digitalID => ({
      id: digitalID._id,
      publicHash: hashingService.generatePublicHash(digitalID.hashValue),
      tourist: digitalID.tourist,
      metadata: digitalID.metadata,
      tripInfo: digitalID.tripInfo,
      verification: digitalID.verification,
      blockchain: digitalID.blockchain,
      createdAt: digitalID.createdAt
    }));

    res.status(200).json({
      success: true,
      data: {
        digitalIDs: formattedDigitalIDs,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
          hasMore: skip + digitalIDs.length < total
        }
      },
      message: 'Digital IDs retrieved successfully'
    });

  } catch (error) {
    console.error('Error retrieving digital IDs:', error);
    res.status(500).json({
      success: false,
      error: 'INTERNAL_SERVER_ERROR',
      message: 'Failed to retrieve digital IDs'
    });
  }
};

/**
 * Verify a digital ID (for authorities)
 */
export const verifyDigitalID = async (req: Request, res: Response): Promise<void> => {
  try {
    const { digitalIdId } = req.params;
    const { notes } = req.body;

    // Check if user is authorized (police/admin)
    const userRole = req.user?.role;
    const userId = req.user?.userId;
    if (!userRole || !['police', 'admin'].includes(userRole) || !userId) {
      res.status(403).json({
        success: false,
        error: 'INSUFFICIENT_PERMISSIONS',
        message: 'Only police and admin users can verify digital IDs'
      });
      return;
    }

    const digitalID = await DigitalID.findById(digitalIdId);
    if (!digitalID) {
      res.status(404).json({
        success: false,
        error: 'DIGITAL_ID_NOT_FOUND',
        message: 'Digital ID not found'
      });
      return;
    }

    digitalID.verification.isVerified = true;
    digitalID.verification.verifiedBy = new Types.ObjectId(userId);
    digitalID.verification.verificationDate = new Date();
    if (notes) {
      digitalID.verification.verificationNotes = notes;
    }
    digitalID.verification.trustScore = 95; // High trust score for police verification
    await digitalID.save();

    res.status(200).json({
      success: true,
      data: {
        id: digitalID._id,
        verificationStatus: digitalID.metadata.verificationStatus,
        trustScore: digitalID.verification.trustScore,
        verifiedBy: digitalID.verification.verifiedBy,
        verificationDate: digitalID.verification.verificationDate
      },
      message: 'Digital ID verified successfully'
    });

  } catch (error) {
    console.error('Error verifying digital ID:', error);
    res.status(500).json({
      success: false,
      error: 'INTERNAL_SERVER_ERROR',
      message: 'Failed to verify digital ID'
    });
  }
};

/**
 * Get digital ID statistics (for authorities)
 */
export const getDigitalIDStatistics = async (req: Request, res: Response): Promise<void> => {
  try {
    // Check if user is authorized (police/admin)
    const userRole = req.user?.role;
    if (!userRole || !['police', 'admin'].includes(userRole)) {
      res.status(403).json({
        success: false,
        error: 'INSUFFICIENT_PERMISSIONS',
        message: 'Only police and admin users can access statistics'
      });
      return;
    }

    const statistics = await DigitalID.aggregate([
      {
        $group: {
          _id: null,
          totalIds: { $sum: 1 },
          verifiedIds: { $sum: { $cond: ['$verification.isVerified', 1, 0] } },
          pendingIds: { $sum: { $cond: [{ $eq: ['$metadata.verificationStatus', 'pending'] }, 1, 0] } },
          averageTrustScore: { $avg: '$verification.trustScore' }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: statistics[0] || {
        totalIds: 0,
        verifiedIds: 0,
        onChainIds: 0,
        verificationRate: 0,
        blockchainAdoptionRate: 0,
        avgTrustScore: 0
      },
      message: 'Digital ID statistics retrieved successfully'
    });

  } catch (error) {
    console.error('Error retrieving digital ID statistics:', error);
    res.status(500).json({
      success: false,
      error: 'INTERNAL_SERVER_ERROR',
      message: 'Failed to retrieve digital ID statistics'
    });
  }
};