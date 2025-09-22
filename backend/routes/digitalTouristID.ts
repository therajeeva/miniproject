import express, { Request, Response } from 'express';
import DigitalTouristID, { IDigitalTouristID } from '../models/DigitalTouristID';
import crypto from 'crypto';

const router = express.Router();

// Interface for KYC verification request
interface KYCVerificationRequest {
  aadhaarNumber?: string;
  passportNumber?: string;
  name: string;
  nationality: string;
  phoneNumber: string;
  email: string;
  emergencyContacts: {
    name: string;
    relationship: string;
    phoneNumber: string;
  }[];
  tripItinerary: {
    destination: string;
    checkInDate: Date;
    checkOutDate: Date;
    accommodationDetails: string;
  }[];
  entryPoint: string;
  biometricData?: string;
}

// Create new digital tourist ID with KYC
router.post('/create', async (req: Request, res: Response): Promise<void> => {
  try {
    const kycData: KYCVerificationRequest = req.body;
    
    // Validate required fields
    if (!kycData.name || !kycData.nationality || !kycData.phoneNumber || !kycData.email) {
      res.status(400).json({
        success: false,
        message: 'Missing required KYC fields'
      });
      return;
    }
    
    // Check if tourist already exists
    const existingTourist = await DigitalTouristID.findOne({
      $or: [
        { aadhaarNumber: kycData.aadhaarNumber },
        { passportNumber: kycData.passportNumber },
        { email: kycData.email }
      ]
    });
    
    if (existingTourist && existingTourist.isActive) {
      res.status(409).json({
        success: false,
        message: 'Tourist ID already exists and is active'
      });
      return;
    }
    
    // Calculate trip duration for validity
    const maxCheckOutDate = kycData.tripItinerary.reduce((max, trip) => {
      const checkOutDate = new Date(trip.checkOutDate);
      return checkOutDate > max ? checkOutDate : max;
    }, new Date());
    
    // Add 7 days buffer to validity
    const validUntil = new Date(maxCheckOutDate);
    validUntil.setDate(validUntil.getDate() + 7);
    
    // Create new digital tourist ID
    const touristID = new DigitalTouristID({
      ...kycData,
      validUntil,
      biometricHash: kycData.biometricData ? 
        crypto.createHash('sha256').update(kycData.biometricData).digest('hex') : undefined
    });
    
    // Generate blockchain hash
    touristID.blockchainHash = touristID.generateBlockchainHash();
    
    // Calculate initial safety score
    touristID.calculateSafetyScore();
    
    // Save to database
    await touristID.save();
    
    // Simulate KYC verification process
    setTimeout(async () => {
      try {
        await DigitalTouristID.findByIdAndUpdate(touristID._id, {
          kycVerificationStatus: 'verified'
        });
      } catch (error) {
        console.error('KYC verification update failed:', error);
      }
    }, 5000); // 5 seconds delay to simulate verification
    
    res.status(201).json({
      success: true,
      message: 'Digital Tourist ID created successfully',
      data: {
        touristId: touristID.touristId,
        blockchainHash: touristID.blockchainHash,
        kycVerificationStatus: touristID.kycVerificationStatus,
        safetyScore: touristID.safetyScore,
        riskLevel: touristID.riskLevel,
        validUntil: touristID.validUntil
      }
    });
    
  } catch (error: any) {
    console.error('Digital ID creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create digital tourist ID',
      error: error.message
    });
  }
});

// Verify tourist ID
router.get('/verify/:touristId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { touristId } = req.params;
    
    const tourist = await DigitalTouristID.findOne({ 
      touristId,
      isActive: true
    });
    
    if (!tourist) {
      res.status(404).json({
        success: false,
        message: 'Tourist ID not found or inactive'
      });
      return;
    }
    
    // Check if ID is still valid
    if (new Date() > tourist.validUntil) {
      res.status(410).json({
        success: false,
        message: 'Tourist ID has expired'
      });
      return;
    }
    
    res.json({
      success: true,
      data: {
        touristId: tourist.touristId,
        name: tourist.name,
        nationality: tourist.nationality,
        kycVerificationStatus: tourist.kycVerificationStatus,
        safetyScore: tourist.safetyScore,
        riskLevel: tourist.riskLevel,
        validUntil: tourist.validUntil,
        currentLocation: tourist.currentLocation,
        isActive: tourist.isActive
      }
    });
    
  } catch (error: any) {
    console.error('Tourist ID verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify tourist ID',
      error: error.message
    });
  }
});

// Update tourist location
router.post('/location/:touristId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { touristId } = req.params;
    const { latitude, longitude, locationName } = req.body;
    
    if (!latitude || !longitude) {
      res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required'
      });
      return;
    }
    
    const tourist = await DigitalTouristID.findOne({ 
      touristId,
      isActive: true
    });
    
    if (!tourist) {
      res.status(404).json({
        success: false,
        message: 'Tourist ID not found or inactive'
      });
      return;
    }
    
    // Update location
    tourist.updateLocation(latitude, longitude, locationName);
    await tourist.save();
    
    res.json({
      success: true,
      message: 'Location updated successfully',
      data: {
        currentLocation: tourist.currentLocation,
        safetyScore: tourist.safetyScore,
        riskLevel: tourist.riskLevel
      }
    });
    
  } catch (error: any) {
    console.error('Location update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update location',
      error: error.message
    });
  }
});

// Get tourist profile
router.get('/profile/:touristId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { touristId } = req.params;
    
    const tourist = await DigitalTouristID.findOne({ 
      touristId,
      isActive: true
    });
    
    if (!tourist) {
      res.status(404).json({
        success: false,
        message: 'Tourist ID not found or inactive'
      });
      return;
    }
    
    res.json({
      success: true,
      data: {
        touristId: tourist.touristId,
        name: tourist.name,
        nationality: tourist.nationality,
        phoneNumber: tourist.phoneNumber,
        email: tourist.email,
        emergencyContacts: tourist.emergencyContacts,
        tripItinerary: tourist.tripItinerary,
        entryPoint: tourist.entryPoint,
        entryDate: tourist.entryDate,
        validUntil: tourist.validUntil,
        kycVerificationStatus: tourist.kycVerificationStatus,
        safetyScore: tourist.safetyScore,
        riskLevel: tourist.riskLevel,
        currentLocation: tourist.currentLocation,
        alertHistory: tourist.alertHistory.slice(-10), // Last 10 alerts
        travelHistory: tourist.travelHistory.slice(-20) // Last 20 locations
      }
    });
    
  } catch (error: any) {
    console.error('Profile retrieval error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve tourist profile',
      error: error.message
    });
  }
});

// Add alert to tourist history
router.post('/alert/:touristId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { touristId } = req.params;
    const { alertType, location, resolved = false } = req.body;
    
    if (!alertType || !location) {
      res.status(400).json({
        success: false,
        message: 'Alert type and location are required'
      });
      return;
    }
    
    const tourist = await DigitalTouristID.findOne({ 
      touristId,
      isActive: true
    });
    
    if (!tourist) {
      res.status(404).json({
        success: false,
        message: 'Tourist ID not found or inactive'
      });
      return;
    }
    
    // Add alert to history
    tourist.alertHistory.push({
      alertType,
      location,
      timestamp: new Date(),
      resolved
    });
    
    // Recalculate safety score
    tourist.calculateSafetyScore();
    await tourist.save();
    
    res.json({
      success: true,
      message: 'Alert added successfully',
      data: {
        safetyScore: tourist.safetyScore,
        riskLevel: tourist.riskLevel,
        alertCount: tourist.alertHistory.length
      }
    });
    
  } catch (error: any) {
    console.error('Alert addition error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add alert',
      error: error.message
    });
  }
});

// Get all active tourists (for dashboard)
router.get('/dashboard/active', async (req: Request, res: Response) => {
  try {
    const { riskLevel, limit = 50 } = req.query;
    
    const filter: any = { isActive: true };
    if (riskLevel) {
      filter.riskLevel = riskLevel;
    }
    
    const tourists = await DigitalTouristID.find(filter)
      .select('touristId name nationality safetyScore riskLevel currentLocation kycVerificationStatus')
      .sort({ safetyScore: 1 }) // Lowest safety scores first
      .limit(Number(limit));
    
    res.json({
      success: true,
      data: tourists
    });
    
  } catch (error: any) {
    console.error('Dashboard data error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve dashboard data',
      error: error.message
    });
  }
});

// Deactivate tourist ID (checkout)
router.patch('/deactivate/:touristId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { touristId } = req.params;
    
    const tourist = await DigitalTouristID.findOneAndUpdate(
      { touristId, isActive: true },
      { isActive: false, updatedAt: new Date() },
      { new: true }
    );
    
    if (!tourist) {
      res.status(404).json({
        success: false,
        message: 'Tourist ID not found or already inactive'
      });
      return;
    }
    
    res.json({
      success: true,
      message: 'Tourist ID deactivated successfully'
    });
    
  } catch (error: any) {
    console.error('Deactivation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to deactivate tourist ID',
      error: error.message
    });
  }
});

export default router;