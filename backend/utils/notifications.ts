import { User } from '../models';

export interface EmergencyNotification {
  contactName: string;
  phoneNumber: string;
  email?: string;
  relationship: string;
  message: string;
  alertId: string;
  touristName: string;
  location: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  timestamp: Date;
}

/**
 * Get emergency contacts for a tourist
 */
export const getEmergencyContacts = async (touristId: string): Promise<any[]> => {
  try {
    const tourist = await User.findById(touristId).select('emergencyContacts name email');
    
    if (!tourist) {
      throw new Error('Tourist not found');
    }

    return tourist.emergencyContacts || [];
  } catch (error) {
    console.error('Get emergency contacts error:', error);
    throw error;
  }
};

/**
 * Format emergency notification message
 */
export const formatEmergencyMessage = (
  touristName: string,
  alertType: string,
  location: { latitude: number; longitude: number; address?: string },
  timestamp: Date
): string => {
  const timeStr = timestamp.toLocaleString();
  const locationStr = location.address || `${location.latitude}, ${location.longitude}`;
  
  const messages = {
    panic: `🚨 EMERGENCY ALERT 🚨\n\n${touristName} has triggered a panic button.\n\nTime: ${timeStr}\nLocation: ${locationStr}\n\nPlease contact them immediately or call local emergency services.\n\nThis is an automated message from Tourist Safety System.`,
    
    'geo-fence': `⚠️ SAFETY ALERT ⚠️\n\n${touristName} has entered a restricted or high-risk area.\n\nTime: ${timeStr}\nLocation: ${locationStr}\n\nPlease check on their safety.\n\nThis is an automated message from Tourist Safety System.`,
    
    anomaly: `⚠️ UNUSUAL ACTIVITY ALERT ⚠️\n\nUnusual activity detected for ${touristName}.\n\nTime: ${timeStr}\nLocation: ${locationStr}\n\nPlease verify their safety.\n\nThis is an automated message from Tourist Safety System.`
  };

  return messages[alertType as keyof typeof messages] || `Alert for ${touristName} at ${timeStr}`;
};

/**
 * Send SMS notification (placeholder - integrate with SMS service)
 */
export const sendSMSNotification = async (
  phoneNumber: string,
  message: string
): Promise<{ success: boolean; messageId?: string; error?: string }> => {
  try {
    // Placeholder for SMS service integration (Twilio, AWS SNS, etc.)
    console.log(`📱 SMS to ${phoneNumber}: ${message.substring(0, 50)}...`);
    
    // In production, integrate with SMS service:
    // const result = await smsService.send(phoneNumber, message);
    
    return {
      success: true,
      messageId: `sms_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };
  } catch (error) {
    console.error('SMS notification error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'SMS sending failed'
    };
  }
};

/**
 * Send email notification (placeholder - integrate with email service)
 */
export const sendEmailNotification = async (
  email: string,
  subject: string,
  message: string
): Promise<{ success: boolean; messageId?: string; error?: string }> => {
  try {
    // Placeholder for email service integration (SendGrid, AWS SES, etc.)
    console.log(`📧 Email to ${email}: ${subject}`);
    
    // In production, integrate with email service:
    // const result = await emailService.send(email, subject, message);
    
    return {
      success: true,
      messageId: `email_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };
  } catch (error) {
    console.error('Email notification error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Email sending failed'
    };
  }
};

/**
 * Send notifications to all emergency contacts
 */
export const notifyEmergencyContacts = async (
  notification: EmergencyNotification
): Promise<{ smsResults: any[]; emailResults: any[] }> => {
  try {
    const contacts = await getEmergencyContacts(notification.alertId);
    const smsResults: any[] = [];
    const emailResults: any[] = [];

    // Send SMS notifications
    for (const contact of contacts) {
      if (contact.phoneNumber) {
        const smsResult = await sendSMSNotification(
          contact.phoneNumber,
          notification.message
        );
        
        smsResults.push({
          contact: contact.name,
          phoneNumber: contact.phoneNumber,
          ...smsResult
        });
      }

      // Send email notifications if email is available
      if (contact.email) {
        const emailSubject = `🚨 Emergency Alert - ${notification.touristName}`;
        const emailResult = await sendEmailNotification(
          contact.email,
          emailSubject,
          notification.message
        );
        
        emailResults.push({
          contact: contact.name,
          email: contact.email,
          ...emailResult
        });
      }
    }

    return { smsResults, emailResults };
  } catch (error) {
    console.error('Notify emergency contacts error:', error);
    throw error;
  }
};

/**
 * Format location address (placeholder for reverse geocoding)
 */
export const getLocationAddress = async (
  latitude: number,
  longitude: number
): Promise<string> => {
  try {
    // Placeholder for reverse geocoding service (Google Maps, OpenStreetMap, etc.)
    // const address = await geocodingService.reverseGeocode(latitude, longitude);
    
    // For now, return coordinates
    return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
  } catch (error) {
    console.error('Reverse geocoding error:', error);
    return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
  }
};

/**
 * Log notification attempt for audit trail
 */
export const logNotificationAttempt = async (
  alertId: string,
  contactType: 'sms' | 'email',
  recipient: string,
  success: boolean,
  error?: string
): Promise<void> => {
  try {
    // In production, you might want to store notification logs in database
    console.log(`📋 Notification Log: ${alertId} - ${contactType} to ${recipient} - ${success ? 'SUCCESS' : 'FAILED'}`);
    if (error) {
      console.log(`   Error: ${error}`);
    }
  } catch (logError) {
    console.error('Notification logging error:', logError);
  }
};

/**
 * Validate phone number format (basic validation)
 */
export const validatePhoneNumber = (phoneNumber: string): boolean => {
  // Basic phone number validation - adjust regex based on your requirements
  const phoneRegex = /^\+?[\d\s\-\(\)]{7,15}$/;
  return phoneRegex.test(phoneNumber.trim());
};

/**
 * Validate email format
 */
export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
};