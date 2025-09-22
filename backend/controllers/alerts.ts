import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Alert, User } from '../models';
import { validateCoordinates } from '../utils/geofencing';
import { 
  formatEmergencyMessage, 
  notifyEmergencyContacts, 
  getLocationAddress,
  EmergencyNotification 
} from '../utils/notifications';
import { calculateSafetyScore } from '../services/safetyScore';
import SocketService from '../services/socket';

// Socket service instance (will be injected from server)
let socketService: SocketService;

export const setSocketService = (service: SocketService) => {
  socketService = service;
};

/**
 * Trigger panic button alert
 * POST /api/alerts/trigger-alert
 */
export const triggerAlert = async (req: Request, res: Response): Promise<void> => {
  try {
    const { 
      touristId, 
      type = 'panic', 
      latitude, 
      longitude, 
      description,
      severity = 'critical'
    } = req.body;

    // Input validation
    if (!touristId || !latitude || !longitude) {
      res.status(400).json({
        success: false,
        message: 'Required fields: touristId, latitude, longitude',
        error: 'MISSING_REQUIRED_FIELDS'
      });
      return;
    }

    // Validate coordinates
    if (!validateCoordinates(latitude, longitude)) {
      res.status(400).json({
        success: false,
        message: 'Invalid GPS coordinates',
        error: 'INVALID_COORDINATES'
      });
      return;
    }

    // Validate alert type
    const validTypes = ['panic', 'geo-fence', 'anomaly'];
    if (!validTypes.includes(type)) {
      res.status(400).json({
        success: false,
        message: 'Invalid alert type. Must be: panic, geo-fence, or anomaly',
        error: 'INVALID_ALERT_TYPE'
      });
      return;
    }

    // Verify tourist exists and is active
    const tourist = await User.findById(touristId);
    if (!tourist || !tourist.isActive) {
      res.status(404).json({
        success: false,
        message: 'Tourist not found or inactive',
        error: 'TOURIST_NOT_FOUND'
      });
      return;
    }

    // Authorization check - tourist can only trigger alerts for themselves
    if (req.user?.userType === 'tourist' && req.user.userId !== touristId) {
      res.status(403).json({
        success: false,
        message: 'You can only trigger alerts for yourself',
        error: 'ACCESS_DENIED'
      });
      return;
    }

    // Get location address for better context
    const address = await getLocationAddress(latitude, longitude);

    // Create alert
    const alertData = {
      touristId,
      type,
      timestamp: new Date(),
      location: {
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        address
      },
      status: 'active' as const,
      severity: type === 'panic' ? 'critical' as const : severity,
      description: description || `${type === 'panic' ? 'Emergency' : 'Safety'} alert triggered by ${tourist.name}`,
      metadata: {
        triggerReason: 'Manual trigger',
        deviceInfo: req.headers['user-agent'] || 'Unknown device',
        ...(type === 'panic' && { anomalyType: 'manual_panic_button' })
      }
    };

    const alert = new Alert(alertData);
    const savedAlert = await alert.save();

    // Calculate safety score after alert creation
    let safetyScore;
    try {
      safetyScore = await calculateSafetyScore(touristId);
      
      // Send safety score update via Socket.io
      if (socketService) {
        socketService.sendSafetyScoreUpdate(touristId, safetyScore);
      }
    } catch (scoreError) {
      console.error('Safety score calculation failed after alert:', scoreError);
      // Continue without safety score update
    }

    // Send real-time alert notification based on type
    if (socketService) {
      if (type === 'panic') {
        // Use specialized panic alert broadcasting
        socketService.broadcastPanicAlert({
          alertId: (savedAlert._id as any).toString(),
          touristId,
          touristName: tourist.name,
          location: {
            latitude: savedAlert.location.latitude,
            longitude: savedAlert.location.longitude,
            address: savedAlert.location.address
          },
          timestamp: savedAlert.timestamp,
          severity: 'critical',
          emergencyContacts: tourist.emergencyContacts?.map(contact => ({
            name: contact.name,
            phone: contact.phoneNumber,
            relationship: contact.relationship
          })) || [],
          metadata: {
            batteryLevel: req.body.batteryLevel,
            networkSignal: req.body.networkSignal,
            lastKnownSafeLocation: req.body.lastKnownSafeLocation
          }
        });
      } else if (type === 'geo-fence') {
        // Use geofence alert broadcasting
        socketService.broadcastGeofenceAlert({
          alertId: (savedAlert._id as any).toString(),
          touristId,
          touristName: tourist.name,
          type: 'geofence_entry', // or 'geofence_exit' based on context
          zoneName: req.body.zoneName || 'Unknown Zone',
          zoneType: req.body.zoneType || 'restricted',
          riskLevel: severity as 'low' | 'medium' | 'high' | 'critical',
          location: {
            latitude: savedAlert.location.latitude,
            longitude: savedAlert.location.longitude
          },
          timestamp: savedAlert.timestamp,
          severity: savedAlert.severity as 'low' | 'medium' | 'high' | 'critical',
          autoNotifyPolice: true
        });
      } else if (type === 'anomaly') {
        // Use anomaly alert broadcasting
        socketService.broadcastAnomalyAlert({
          alertId: (savedAlert._id as any).toString(),
          touristId,
          touristName: tourist.name,
          anomalyType: req.body.anomalyType || 'behavior_anomaly',
          description: savedAlert.description || 'Anomaly detected',
          severity: savedAlert.severity as 'low' | 'medium' | 'high' | 'critical',
          location: {
            latitude: savedAlert.location.latitude,
            longitude: savedAlert.location.longitude
          },
          timestamp: savedAlert.timestamp,
          confidence: req.body.confidence || 0.8,
          mlModelVersion: req.body.mlModelVersion || 'v1.0',
          suggestedActions: req.body.suggestedActions || ['Monitor tourist', 'Verify location'],
          relatedData: {
            safetyScore: safetyScore?.numericScore,
            deviationDistance: req.body.deviationDistance,
            timeDeviation: req.body.timeDeviation,
            riskFactors: req.body.riskFactors || []
          }
        });
      }
      
      // Also send general alert for dashboard
      socketService.broadcastAlert({
        alertId: (savedAlert._id as any).toString(),
        touristId,
        type: savedAlert.type,
        severity: savedAlert.severity,
        location: {
          latitude: savedAlert.location.latitude,
          longitude: savedAlert.location.longitude
        },
        timestamp: savedAlert.timestamp,
        metadata: savedAlert.metadata
      });
    }

    // Prepare emergency notification for contacts
    const emergencyMessage = formatEmergencyMessage(
      tourist.name,
      type,
      {
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        address
      },
      new Date()
    );

    // Send notifications to emergency contacts
    let notificationResults;
    try {
      if (tourist.emergencyContacts && tourist.emergencyContacts.length > 0) {
        const emergencyNotification: EmergencyNotification = {
          contactName: 'Emergency Contact',
          phoneNumber: '',
          email: '',
          relationship: '',
          message: emergencyMessage,
          alertId: (savedAlert._id as any).toString(),
          touristName: tourist.name,
          location: {
            latitude: parseFloat(latitude),
            longitude: parseFloat(longitude),
            address
          },
          timestamp: new Date()
        };

        // Send notifications to all emergency contacts
        const smsResults: any[] = [];
        const emailResults: any[] = [];

        for (const contact of tourist.emergencyContacts) {
          // Send SMS if phone number exists
          if (contact.phoneNumber) {
            // In production, integrate with SMS service
            console.log(`📱 Emergency SMS to ${contact.name} (${contact.phoneNumber}): Alert triggered`);
            smsResults.push({
              contact: contact.name,
              phoneNumber: contact.phoneNumber,
              success: true,
              messageId: `sms_${Date.now()}`
            });
          }

          // Send email if email exists
          if (contact.email) {
            // In production, integrate with email service
            console.log(`📧 Emergency Email to ${contact.name} (${contact.email}): Alert triggered`);
            emailResults.push({
              contact: contact.name,
              email: contact.email,
              success: true,
              messageId: `email_${Date.now()}`
            });
          }
        }

        notificationResults = { smsResults, emailResults };

        // Send notification summary via Socket.io to tourist
        if (socketService) {
          socketService.sendNotificationUpdate(touristId, {
            alertId: (savedAlert._id as any).toString(),
            notificationsSent: smsResults.length + emailResults.length,
            emergencyContactsNotified: tourist.emergencyContacts.length,
            timestamp: new Date()
          });
        }
      }
    } catch (notificationError) {
      console.error('Emergency notification failed:', notificationError);
      // Continue even if notifications fail - alert is still created
    }

    // Log alert creation
    console.log(`🚨 ${type.toUpperCase()} ALERT TRIGGERED:`);
    console.log(`   Tourist: ${tourist.name} (${touristId})`);
    console.log(`   Location: ${address}`);
    console.log(`   Time: ${new Date().toISOString()}`);
    console.log(`   Alert ID: ${savedAlert._id}`);

    // Prepare response
    const response: any = {
      success: true,
      message: `${type === 'panic' ? 'Emergency' : 'Safety'} alert triggered successfully`,
      data: {
        alert: {
          id: savedAlert._id,
          type: savedAlert.type,
          severity: savedAlert.severity,
          status: savedAlert.status,
          timestamp: savedAlert.timestamp,
          location: savedAlert.location,
          description: savedAlert.description
        },
        tourist: {
          id: tourist._id,
          name: tourist.name,
          emergencyContactsCount: tourist.emergencyContacts?.length || 0
        },
        safetyScore: safetyScore ? {
          score: safetyScore.numericScore,
          riskLevel: safetyScore.riskLevel,
          anomalyFlag: safetyScore.anomalyFlag
        } : null
      }
    };

    // Add notification results if available
    if (notificationResults) {
      response.data.notifications = {
        smsNotifications: notificationResults.smsResults,
        emailNotifications: notificationResults.emailResults,
        totalSent: (notificationResults.smsResults?.length || 0) + (notificationResults.emailResults?.length || 0)
      };
    }

    res.status(201).json(response);

  } catch (error) {
    console.error('Trigger alert error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to trigger alert',
      error: 'ALERT_TRIGGER_ERROR'
    });
  }
};

/**
 * Get all alerts (with filtering options)
 * GET /api/alerts
 */
export const getAlerts = async (req: Request, res: Response): Promise<void> => {
  try {
    const { 
      status, 
      type, 
      severity, 
      touristId, 
      limit = 50, 
      page = 1,
      startDate,
      endDate
    } = req.query;

    // Build query
    const query: any = {};
    
    if (status) query.status = status;
    if (type) query.type = type;
    if (severity) query.severity = severity;
    if (touristId) query.touristId = touristId;
    
    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate as string);
      if (endDate) query.timestamp.$lte = new Date(endDate as string);
    }

    // Authorization check
    if (req.user?.userType === 'tourist') {
      // Tourists can only see their own alerts
      query.touristId = req.user.userId;
    }

    // Pagination
    const limitNum = parseInt(limit as string);
    const pageNum = parseInt(page as string);
    const skip = (pageNum - 1) * limitNum;

    // Get alerts with population
    const [alerts, total] = await Promise.all([
      Alert.find(query)
        .sort({ timestamp: -1 })
        .limit(limitNum)
        .skip(skip)
        .populate('touristId', 'name email profilePicture emergencyContacts')
        .populate('acknowledgedBy', 'name role')
        .populate('resolvedBy', 'name role'),
      Alert.countDocuments(query)
    ]);

    res.status(200).json({
      success: true,
      data: {
        alerts,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum)
        }
      }
    });

  } catch (error) {
    console.error('Get alerts error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve alerts',
      error: 'GET_ALERTS_ERROR'
    });
  }
};

/**
 * Get active alerts (Police only)
 * GET /api/alerts/active
 */
export const getActiveAlerts = async (req: Request, res: Response): Promise<void> => {
  try {
    // Only police can access this endpoint
    if (req.user?.userType !== 'police') {
      res.status(403).json({
        success: false,
        message: 'Access denied. Police access required',
        error: 'ACCESS_DENIED'
      });
      return;
    }

    const activeAlerts = await Alert.find({ resolved: false }).populate('touristId', 'name email phone');

    res.status(200).json({
      success: true,
      data: {
        alerts: activeAlerts,
        total: activeAlerts.length,
        timestamp: new Date()
      }
    });

  } catch (error) {
    console.error('Get active alerts error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve active alerts',
      error: 'ACTIVE_ALERTS_ERROR'
    });
  }
};

/**
 * Acknowledge alert (Police only)
 * PUT /api/alerts/:alertId/acknowledge
 */
export const acknowledgeAlert = async (req: Request, res: Response): Promise<void> => {
  try {
    const { alertId } = req.params;
    const { notes } = req.body;

    // Only police can acknowledge alerts
    if (req.user?.userType !== 'police') {
      res.status(403).json({
        success: false,
        message: 'Access denied. Police access required',
        error: 'ACCESS_DENIED'
      });
      return;
    }

    const alert = await Alert.findById(alertId);
    if (!alert) {
      res.status(404).json({
        success: false,
        message: 'Alert not found',
        error: 'ALERT_NOT_FOUND'
      });
      return;
    }

    // Acknowledge the alert
    alert.acknowledgedBy = new mongoose.Types.ObjectId(req.user.userId);
    alert.acknowledgedAt = new Date();
    await alert.save();
    
    if (notes) {
      alert.notes = notes;
      await alert.save();
    }

    // Send real-time update
    if (socketService) {
      socketService.broadcastAlertUpdate(alertId, 'acknowledged', req.user.userId);
    }

    const updatedAlert = await Alert.findById(alertId)
      .populate('touristId', 'name email')
      .populate('acknowledgedBy', 'name role');

    res.status(200).json({
      success: true,
      message: 'Alert acknowledged successfully',
      data: {
        alert: updatedAlert
      }
    });

  } catch (error) {
    console.error('Acknowledge alert error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to acknowledge alert',
      error: 'ACKNOWLEDGE_ERROR'
    });
  }
};

/**
 * Resolve alert (Police only)
 * PUT /api/alerts/:alertId/resolve
 */
export const resolveAlert = async (req: Request, res: Response): Promise<void> => {
  try {
    const { alertId } = req.params;
    const { notes } = req.body;

    // Only police can resolve alerts
    if (req.user?.userType !== 'police') {
      res.status(403).json({
        success: false,
        message: 'Access denied. Police access required',
        error: 'ACCESS_DENIED'
      });
      return;
    }

    const alert = await Alert.findById(alertId);
    if (!alert) {
      res.status(404).json({
        success: false,
        message: 'Alert not found',
        error: 'ALERT_NOT_FOUND'
      });
      return;
    }

    // Resolve the alert
    alert.status = 'resolved';
    alert.resolvedBy = new mongoose.Types.ObjectId(req.user.userId);
    alert.resolvedAt = new Date();
    if (notes) {
      alert.notes = notes;
    }
    await alert.save();

    // Send real-time update
    if (socketService) {
      socketService.broadcastAlertUpdate(alertId, 'resolved', req.user.userId);
    }

    const updatedAlert = await Alert.findById(alertId)
      .populate('touristId', 'name email')
      .populate('resolvedBy', 'name role');

    res.status(200).json({
      success: true,
      message: 'Alert resolved successfully',
      data: {
        alert: updatedAlert
      }
    });

  } catch (error) {
    console.error('Resolve alert error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to resolve alert',
      error: 'RESOLVE_ERROR'
    });
  }
};