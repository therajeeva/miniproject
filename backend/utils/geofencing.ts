import { GeoFenceZone, Alert } from '../models';
import { IGeoFenceZoneModel, IGeoFenceZone } from '../models/GeoFenceZone';

/**
 * Check if a point is inside any geofence zones
 */
export const checkGeofenceViolation = async (
  latitude: number, 
  longitude: number
): Promise<{ isViolation: boolean; zones: any[] }> => {
  try {
    // Find all active geofence zones that contain this point
    const violatedZones = await (GeoFenceZone as IGeoFenceZoneModel).findZonesContainingPoint(longitude, latitude);
    
    // Filter zones that should trigger alerts
    const alertZones = violatedZones.filter((zone: IGeoFenceZone) => 
      zone.isActive && 
      zone.alertSettings.entryAlert && 
      (zone.riskLevel === 'medium' || zone.riskLevel === 'high')
    );

    return {
      isViolation: alertZones.length > 0,
      zones: alertZones
    };
  } catch (error) {
    console.error('Geofence check error:', error);
    return {
      isViolation: false,
      zones: []
    };
  }
};

/**
 * Create geofence alert for a tourist
 */
export const createGeofenceAlert = async (
  touristId: string,
  latitude: number,
  longitude: number,
  zone: any
): Promise<any> => {
  try {
    const alertData = {
      touristId,
      type: 'geo-fence' as const,
      timestamp: new Date(),
      location: {
        latitude,
        longitude,
        address: `Near ${zone.name}`
      },
      status: 'active' as const,
      severity: zone.riskLevel === 'high' ? 'high' as const : 'medium' as const,
      description: `Tourist entered ${zone.riskLevel} risk zone: ${zone.name}`,
      metadata: {
        geoFenceZoneId: zone._id,
        triggerReason: 'Zone entry detection',
        anomalyType: 'geofence_violation'
      }
    };

    const alert = new Alert(alertData);
    const savedAlert = await alert.save();

    // Update zone statistics
    await zone.recordEntry();

    return savedAlert;
  } catch (error) {
    console.error('Create geofence alert error:', error);
    throw error;
  }
};

/**
 * Check for zone exit and update statistics
 */
export const checkGeofenceExit = async (
  touristId: string,
  currentLat: number,
  currentLng: number,
  previousLat?: number,
  previousLng?: number
): Promise<void> => {
  if (!previousLat || !previousLng) return;

  try {
    // Find zones that contained the previous location
    const previousZones = await (GeoFenceZone as IGeoFenceZoneModel).findZonesContainingPoint(previousLng, previousLat);
    
    // Find zones that contain the current location
    const currentZones = await (GeoFenceZone as IGeoFenceZoneModel).findZonesContainingPoint(currentLng, currentLat);
    
    // Find zones that the tourist has exited
    const exitedZones = previousZones.filter((prevZone: IGeoFenceZone) => 
      !currentZones.some((currZone: IGeoFenceZone) => (currZone._id as any).equals(prevZone._id))
    );

    // Update statistics for exited zones
    for (const zone of exitedZones) {
      if (zone.alertSettings.exitAlert) {
        // Could create exit alerts here if needed
        console.log(`Tourist ${touristId} exited zone: ${zone.name}`);
      }
      
      // Record exit in statistics
      await zone.recordExit();
    }
  } catch (error) {
    console.error('Geofence exit check error:', error);
  }
};

/**
 * Calculate distance between two points (Haversine formula)
 */
export const calculateDistance = (
  lat1: number, 
  lng1: number, 
  lat2: number, 
  lng2: number
): number => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in kilometers
};

/**
 * Convert degrees to radians
 */
const toRadians = (degrees: number): number => {
  return degrees * (Math.PI / 180);
};

/**
 * Validate GPS coordinates
 */
export const validateCoordinates = (latitude: number, longitude: number): boolean => {
  return (
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    latitude >= -90 && latitude <= 90 &&
    longitude >= -180 && longitude <= 180 &&
    !isNaN(latitude) && !isNaN(longitude)
  );
};