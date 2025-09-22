import express, { Request, Response } from 'express';
import DigitalTouristID from '../models/DigitalTouristID';
import mongoose from 'mongoose';

const router = express.Router();

// Interface for geo-fence zone
interface GeoFenceZone {
  name: string;
  type: 'restricted' | 'danger' | 'safe' | 'border';
  coordinates: {
    latitude: number;
    longitude: number;
  }[];
  radius: number; // in meters
  riskLevel: number; // 0-100
  alertMessage: string;
  isActive: boolean;
}

// Mock geo-fence zones for Northeast India
const mockGeoFenceZones: GeoFenceZone[] = [
  {
    name: "Restricted Military Zone - Arunachal Pradesh",
    type: "restricted",
    coordinates: [
      { latitude: 27.0844, longitude: 93.6053 }
    ],
    radius: 5000,
    riskLevel: 95,
    alertMessage: "You are entering a restricted military zone. Immediate exit required.",
    isActive: true
  },
  {
    name: "High Altitude Danger Zone - Tawang",
    type: "danger",
    coordinates: [
      { latitude: 27.5856, longitude: 91.8573 }
    ],
    radius: 10000,
    riskLevel: 80,
    alertMessage: "High altitude danger zone. Weather conditions can change rapidly.",
    isActive: true
  },
  {
    name: "Border Area - India-China",
    type: "border",
    coordinates: [
      { latitude: 27.7000, longitude: 92.1000 }
    ],
    radius: 15000,
    riskLevel: 90,
    alertMessage: "International border area. Special permits required.",
    isActive: true
  },
  {
    name: "Dense Forest Zone - Kaziranga",
    type: "danger",
    coordinates: [
      { latitude: 26.5775, longitude: 93.1714 }
    ],
    radius: 8000,
    riskLevel: 70,
    alertMessage: "Dense forest area. Stay on marked trails. Wild animal activity reported.",
    isActive: true
  },
  {
    name: "Tourist Safe Zone - Shillong City",
    type: "safe",
    coordinates: [
      { latitude: 25.5788, longitude: 91.8933 }
    ],
    radius: 20000,
    riskLevel: 20,
    alertMessage: "Welcome to Shillong safe tourist zone. Emergency services available.",
    isActive: true
  }
];

// Function to calculate distance between two coordinates
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c; // Distance in meters
}

// Check geo-fence violations
router.post('/check', async (req: Request, res: Response) => {
  try {
    const { touristId, latitude, longitude } = req.body;
    
    if (!touristId || !latitude || !longitude) {
      return res.status(400).json({
        success: false,
        message: 'Tourist ID, latitude, and longitude are required'
      });
    }
    
    // Find tourist
    const tourist = await DigitalTouristID.findOne({ 
      touristId,
      isActive: true
    });
    
    if (!tourist) {
      return res.status(404).json({
        success: false,
        message: 'Tourist ID not found or inactive'
      });
    }
    
    const violations = [];
    const alerts = [];
    
    // Check each geo-fence zone
    for (const zone of mockGeoFenceZones) {
      if (!zone.isActive) continue;
      
      for (const coordinate of zone.coordinates) {
        const distance = calculateDistance(
          latitude,
          longitude,
          coordinate.latitude,
          coordinate.longitude
        );
        
        if (distance <= zone.radius) {
          violations.push({
            zoneName: zone.name,
            zoneType: zone.type,
            riskLevel: zone.riskLevel,
            distance: Math.round(distance),
            alertMessage: zone.alertMessage
          });
          
          // Add alert to tourist history if it's a high-risk zone
          if (zone.riskLevel >= 70) {
            tourist.alertHistory.push({
              alertType: `geo_fence_${zone.type}`,
              location: zone.name,
              timestamp: new Date(),
              resolved: false
            });
            
            alerts.push({
              type: 'geo_fence_violation',
              severity: zone.riskLevel >= 90 ? 'critical' : 'high',
              message: zone.alertMessage,
              zoneName: zone.name,
              riskLevel: zone.riskLevel
            });
          }
        }
      }
    }
    
    // Update tourist location and recalculate safety score
    tourist.updateLocation(latitude, longitude);
    if (violations.length > 0) {
      tourist.calculateSafetyScore();
    }
    await tourist.save();
    
    res.json({
      success: true,
      data: {
        touristId,
        location: { latitude, longitude },
        violations,
        alerts,
        safetyScore: tourist.safetyScore,
        riskLevel: tourist.riskLevel,
        hasViolations: violations.length > 0,
        criticalAlerts: alerts.filter(alert => alert.severity === 'critical').length
      }
    });
    
  } catch (error: any) {
    console.error('Geo-fence check error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check geo-fence violations',
      error: error.message
    });
  }
});

// Get all geo-fence zones
router.get('/zones', async (req: Request, res: Response) => {
  try {
    const { type, isActive } = req.query;
    
    let zones = mockGeoFenceZones;
    
    if (type) {
      zones = zones.filter(zone => zone.type === type);
    }
    
    if (isActive !== undefined) {
      zones = zones.filter(zone => zone.isActive === (isActive === 'true'));
    }
    
    res.json({
      success: true,
      data: zones
    });
    
  } catch (error: any) {
    console.error('Geo-fence zones error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve geo-fence zones',
      error: error.message
    });
  }
});

// Get tourists in specific geo-fence zone
router.get('/zone/:zoneName/tourists', async (req: Request, res: Response) => {
  try {
    const { zoneName } = req.params;
    
    const zone = mockGeoFenceZones.find(z => z.name === zoneName);
    if (!zone) {
      return res.status(404).json({
        success: false,
        message: 'Geo-fence zone not found'
      });
    }
    
    // Get all active tourists
    const tourists = await DigitalTouristID.find({ isActive: true });
    
    const touristsInZone = [];
    
    for (const tourist of tourists) {
      if (!tourist.currentLocation) continue;
      
      for (const coordinate of zone.coordinates) {
        const distance = calculateDistance(
          tourist.currentLocation.latitude,
          tourist.currentLocation.longitude,
          coordinate.latitude,
          coordinate.longitude
        );
        
        if (distance <= zone.radius) {
          touristsInZone.push({
            touristId: tourist.touristId,
            name: tourist.name,
            nationality: tourist.nationality,
            safetyScore: tourist.safetyScore,
            riskLevel: tourist.riskLevel,
            currentLocation: tourist.currentLocation,
            distanceFromCenter: Math.round(distance),
            timeInZone: Date.now() - tourist.currentLocation.lastUpdated.getTime()
          });
          break;
        }
      }
    }
    
    res.json({
      success: true,
      data: {
        zoneName: zone.name,
        zoneType: zone.type,
        zoneRiskLevel: zone.riskLevel,
        touristCount: touristsInZone.length,
        tourists: touristsInZone
      }
    });
    
  } catch (error: any) {
    console.error('Zone tourists error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve tourists in zone',
      error: error.message
    });
  }
});

// Get danger zone heatmap data
router.get('/heatmap', async (req: Request, res: Response) => {
  try {
    const { bounds } = req.query;
    
    // Get all active tourists with recent locations
    const tourists = await DigitalTouristID.find({
      isActive: true,
      'currentLocation.lastUpdated': {
        $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
      }
    });
    
    // Generate heatmap points
    const heatmapData = [];
    
    // Add geo-fence zones as heat points
    for (const zone of mockGeoFenceZones) {
      if (!zone.isActive) continue;
      
      for (const coordinate of zone.coordinates) {
        heatmapData.push({
          latitude: coordinate.latitude,
          longitude: coordinate.longitude,
          intensity: zone.riskLevel / 100,
          type: 'zone',
          name: zone.name,
          riskLevel: zone.riskLevel
        });
      }
    }
    
    // Add tourist density points
    const touristClusters: { [key: string]: any } = {};
    
    for (const tourist of tourists) {
      if (!tourist.currentLocation) continue;
      
      const lat = Math.round(tourist.currentLocation.latitude * 100) / 100;
      const lng = Math.round(tourist.currentLocation.longitude * 100) / 100;
      const key = `${lat},${lng}`;
      
      if (!touristClusters[key]) {
        touristClusters[key] = {
          latitude: lat,
          longitude: lng,
          count: 0,
          tourists: [],
          avgSafetyScore: 0
        };
      }
      
      touristClusters[key].count++;
      touristClusters[key].tourists.push({
        touristId: tourist.touristId,
        safetyScore: tourist.safetyScore,
        riskLevel: tourist.riskLevel
      });
    }
    
    // Convert clusters to heatmap points
    for (const key in touristClusters) {
      const cluster = touristClusters[key];
      const avgSafetyScore = cluster.tourists.reduce((sum: number, t: any) => sum + t.safetyScore, 0) / cluster.count;
      
      heatmapData.push({
        latitude: cluster.latitude,
        longitude: cluster.longitude,
        intensity: Math.min(cluster.count / 10, 1), // Normalize tourist density
        type: 'tourist_cluster',
        touristCount: cluster.count,
        avgSafetyScore: Math.round(avgSafetyScore),
        riskDensity: (100 - avgSafetyScore) / 100
      });
    }
    
    res.json({
      success: true,
      data: {
        heatmapPoints: heatmapData,
        totalTourists: tourists.length,
        activeZones: mockGeoFenceZones.filter(z => z.isActive).length,
        clusters: Object.keys(touristClusters).length,
        lastUpdated: new Date()
      }
    });
    
  } catch (error: any) {
    console.error('Heatmap data error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate heatmap data',
      error: error.message
    });
  }
});

// Emergency alert for tourists in danger zones
router.post('/emergency-alert', async (req: Request, res: Response) => {
  try {
    const { zoneNames, alertMessage, severity = 'high' } = req.body;
    
    if (!zoneNames || !Array.isArray(zoneNames) || !alertMessage) {
      return res.status(400).json({
        success: false,
        message: 'Zone names (array) and alert message are required'
      });
    }
    
    const affectedTourists = [];
    
    for (const zoneName of zoneNames) {
      const zone = mockGeoFenceZones.find(z => z.name === zoneName);
      if (!zone) continue;
      
      const tourists = await DigitalTouristID.find({ isActive: true });
      
      for (const tourist of tourists) {
        if (!tourist.currentLocation) continue;
        
        for (const coordinate of zone.coordinates) {
          const distance = calculateDistance(
            tourist.currentLocation.latitude,
            tourist.currentLocation.longitude,
            coordinate.latitude,
            coordinate.longitude
          );
          
          if (distance <= zone.radius) {
            // Add emergency alert to tourist history
            tourist.alertHistory.push({
              alertType: `emergency_${severity}`,
              location: zoneName,
              timestamp: new Date(),
              resolved: false
            });
            
            tourist.calculateSafetyScore();
            await tourist.save();
            
            affectedTourists.push({
              touristId: tourist.touristId,
              name: tourist.name,
              phoneNumber: tourist.phoneNumber,
              currentLocation: tourist.currentLocation,
              emergencyContacts: tourist.emergencyContacts
            });
            
            break;
          }
        }
      }
    }
    
    res.json({
      success: true,
      message: 'Emergency alert sent successfully',
      data: {
        alertMessage,
        severity,
        affectedZones: zoneNames,
        affectedTourists: affectedTourists.length,
        touristDetails: affectedTourists
      }
    });
    
  } catch (error: any) {
    console.error('Emergency alert error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send emergency alert',
      error: error.message
    });
  }
});

export default router;