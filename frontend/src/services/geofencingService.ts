import { Coordinates, LocationData, GeofenceZone, DangerAssessment, PREDEFINED_DANGER_ZONES } from './gpsService';

export interface GeofenceAlert {
  id: string;
  zoneId: string;
  zoneName: string;
  type: 'entry' | 'exit' | 'proximity';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  timestamp: number;
  location: LocationData;
  zone: GeofenceZone;
}

export interface ProximityWarning {
  zoneId: string;
  zoneName: string;
  distance: number; // meters
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
}

class GeofencingService {
  private dangerZones: GeofenceZone[] = [];
  private currentZones: string[] = []; // IDs of zones tourist is currently in
  private lastKnownLocation: LocationData | null = null;
  private alertCallbacks: ((alert: GeofenceAlert) => void)[] = [];
  private proximityCallbacks: ((warnings: ProximityWarning[]) => void)[] = [];
  private isMonitoring = false;

  constructor() {
    // Initialize with predefined zones
    this.dangerZones = [...PREDEFINED_DANGER_ZONES];
  }

  // Start geofence monitoring
  startMonitoring(): void {
    this.isMonitoring = true;
    console.log('Geofencing monitoring started');
  }

  // Stop geofence monitoring
  stopMonitoring(): void {
    this.isMonitoring = false;
    this.currentZones = [];
    console.log('Geofencing monitoring stopped');
  }

  // Add custom danger zone
  addDangerZone(zone: GeofenceZone): void {
    this.dangerZones.push(zone);
  }

  // Remove danger zone
  removeDangerZone(zoneId: string): void {
    this.dangerZones = this.dangerZones.filter(zone => zone.id !== zoneId);
  }

  // Update location and check geofences
  updateLocation(location: LocationData): GeofenceAlert[] {
    if (!this.isMonitoring) return [];

    this.lastKnownLocation = location;
    const alerts: GeofenceAlert[] = [];
    const previousZones = [...this.currentZones];
    const currentZones: string[] = [];

    // Check each danger zone
    for (const zone of this.dangerZones) {
      const distance = this.calculateDistance(location.coordinates, zone.center);
      const isInZone = distance <= zone.radius;

      if (isInZone) {
        currentZones.push(zone.id);

        // Check if this is a new entry
        if (!previousZones.includes(zone.id)) {
          const alert: GeofenceAlert = {
            id: `${zone.id}_${Date.now()}`,
            zoneId: zone.id,
            zoneName: zone.name,
            type: 'entry',
            severity: zone.severity,
            message: zone.alertMessage,
            timestamp: Date.now(),
            location,
            zone
          };
          alerts.push(alert);
        }
      } else {
        // Check if this is an exit
        if (previousZones.includes(zone.id)) {
          const alert: GeofenceAlert = {
            id: `${zone.id}_exit_${Date.now()}`,
            zoneId: zone.id,
            zoneName: zone.name,
            type: 'exit',
            severity: 'low',
            message: `You have left ${zone.name}`,
            timestamp: Date.now(),
            location,
            zone
          };
          alerts.push(alert);
        }
      }
    }

    this.currentZones = currentZones;

    // Check proximity warnings
    this.checkProximityWarnings(location);

    // Notify alert callbacks
    alerts.forEach(alert => {
      this.alertCallbacks.forEach(callback => callback(alert));
    });

    return alerts;
  }

  // Check proximity warnings for nearby danger zones
  private checkProximityWarnings(location: LocationData): void {
    const warnings: ProximityWarning[] = [];
    const proximityThreshold = 200; // 200 meters warning

    for (const zone of this.dangerZones) {
      if (zone.type !== 'danger') continue; // Only warn about danger zones

      const distance = this.calculateDistance(location.coordinates, zone.center);
      
      // If approaching a danger zone (within proximity but not inside)
      if (distance > zone.radius && distance <= zone.radius + proximityThreshold) {
        warnings.push({
          zoneId: zone.id,
          zoneName: zone.name,
          distance,
          severity: zone.severity,
          message: `Approaching ${zone.name} (${Math.round(distance)}m away). ${zone.description}`
        });
      }
    }

    // Notify proximity callbacks
    if (warnings.length > 0) {
      this.proximityCallbacks.forEach(callback => callback(warnings));
    }
  }

  // Calculate distance between two coordinates
  private calculateDistance(coord1: Coordinates, coord2: Coordinates): number {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = coord1.latitude * Math.PI / 180;
    const φ2 = coord2.latitude * Math.PI / 180;
    const Δφ = (coord2.latitude - coord1.latitude) * Math.PI / 180;
    const Δλ = (coord2.longitude - coord1.longitude) * Math.PI / 180;

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Distance in meters
  }

  // Assess overall danger level at current location
  assessDangerLevel(location: LocationData): DangerAssessment {
    let overallScore = 100; // Start with maximum safety
    const factors = {
      geofence: 100,
      movement: 100,
      timeOfDay: 100,
      crowdDensity: 100,
      weatherConditions: 100
    };
    const alerts: string[] = [];
    const recommendations: string[] = [];

    // Geofence factor
    const currentHour = new Date().getHours();
    for (const zoneId of this.currentZones) {
      const zone = this.dangerZones.find(z => z.id === zoneId);
      if (zone && zone.type === 'danger') {
        let zoneScore = 0;
        switch (zone.severity) {
          case 'critical': zoneScore = 0; break;
          case 'high': zoneScore = 20; break;
          case 'medium': zoneScore = 50; break;
          case 'low': zoneScore = 70; break;
        }
        factors.geofence = Math.min(factors.geofence, zoneScore);
        alerts.push(`In danger zone: ${zone.name}`);
        recommendations.push(zone.alertMessage);
      }
    }

    // Time of day factor
    if (currentHour >= 22 || currentHour <= 5) { // Night time
      factors.timeOfDay = 60;
      alerts.push('Traveling during night hours');
      recommendations.push('Exercise extra caution during night time');
    } else if (currentHour >= 18 || currentHour <= 7) { // Evening/Early morning
      factors.timeOfDay = 80;
    }

    // Check proximity to danger zones
    for (const zone of this.dangerZones) {
      if (zone.type !== 'danger') continue;
      
      const distance = this.calculateDistance(location.coordinates, zone.center);
      if (distance <= zone.radius + 100) { // Within 100m of danger zone
        factors.geofence = Math.min(factors.geofence, 40);
        alerts.push(`Near danger zone: ${zone.name}`);
        recommendations.push(`Avoid approaching ${zone.name}`);
      }
    }

    // Weather conditions (mock - in real app would use weather API)
    const weatherCondition = this.getMockWeatherCondition();
    switch (weatherCondition) {
      case 'storm':
        factors.weatherConditions = 30;
        alerts.push('Severe weather conditions');
        recommendations.push('Seek indoor shelter immediately');
        break;
      case 'heavy-rain':
        factors.weatherConditions = 60;
        alerts.push('Heavy rain conditions');
        recommendations.push('Stay indoors or in covered areas');
        break;
      case 'fog':
        factors.weatherConditions = 70;
        alerts.push('Low visibility due to fog');
        recommendations.push('Use well-lit main roads only');
        break;
    }

    // Calculate overall score (weighted average)
    overallScore = Math.round(
      (factors.geofence * 0.4) +
      (factors.movement * 0.2) +
      (factors.timeOfDay * 0.2) +
      (factors.crowdDensity * 0.1) +
      (factors.weatherConditions * 0.1)
    );

    return {
      overallScore,
      factors,
      alerts,
      recommendations
    };
  }

  // Mock weather condition (in real app, integrate with weather API)
  private getMockWeatherCondition(): 'clear' | 'cloudy' | 'rain' | 'heavy-rain' | 'fog' | 'storm' {
    const conditions: ('clear' | 'cloudy' | 'rain' | 'heavy-rain' | 'fog' | 'storm')[] = ['clear', 'cloudy', 'rain', 'heavy-rain', 'fog', 'storm'];
    const weights = [0.4, 0.3, 0.15, 0.08, 0.05, 0.02]; // Probability weights
    
    const random = Math.random();
    let cumulative = 0;
    
    for (let i = 0; i < conditions.length; i++) {
      cumulative += weights[i];
      if (random <= cumulative) {
        return conditions[i];
      }
    }
    
    return 'clear';
  }

  // Get all danger zones
  getDangerZones(): GeofenceZone[] {
    return [...this.dangerZones];
  }

  // Get zones tourist is currently in
  getCurrentZones(): GeofenceZone[] {
    return this.dangerZones.filter(zone => this.currentZones.includes(zone.id));
  }

  // Subscribe to geofence alerts
  onAlert(callback: (alert: GeofenceAlert) => void): void {
    this.alertCallbacks.push(callback);
  }

  // Subscribe to proximity warnings
  onProximityWarning(callback: (warnings: ProximityWarning[]) => void): void {
    this.proximityCallbacks.push(callback);
  }

  // Check if location is in any danger zone
  isInDangerZone(location?: LocationData): boolean {
    const loc = location || this.lastKnownLocation;
    if (!loc) return false;

    return this.dangerZones.some(zone => {
      if (zone.type !== 'danger') return false;
      const distance = this.calculateDistance(loc.coordinates, zone.center);
      return distance <= zone.radius;
    });
  }

  // Get nearest danger zones
  getNearestDangerZones(location: LocationData, maxDistance: number = 1000): Array<GeofenceZone & { distance: number }> {
    return this.dangerZones
      .filter(zone => zone.type === 'danger')
      .map(zone => ({
        ...zone,
        distance: this.calculateDistance(location.coordinates, zone.center)
      }))
      .filter(zone => zone.distance <= maxDistance)
      .sort((a, b) => a.distance - b.distance);
  }

  // Get monitoring status
  isCurrentlyMonitoring(): boolean {
    return this.isMonitoring;
  }

  // Emergency zone check - immediate danger assessment
  checkEmergencyConditions(location: LocationData): {
    isEmergency: boolean;
    severity: 'low' | 'medium' | 'high' | 'critical';
    reasons: string[];
    immediateActions: string[];
  } {
    const reasons: string[] = [];
    const immediateActions: string[] = [];
    let maxSeverity: 'low' | 'medium' | 'high' | 'critical' = 'low';

    // Check if in critical danger zones
    for (const zone of this.dangerZones) {
      if (zone.type !== 'danger') continue;
      
      const distance = this.calculateDistance(location.coordinates, zone.center);
      if (distance <= zone.radius && zone.severity === 'critical') {
        maxSeverity = 'critical';
        reasons.push(`In critical danger zone: ${zone.name}`);
        immediateActions.push('Contact emergency services immediately');
        immediateActions.push('Move to nearest safe location');
      } else if (distance <= zone.radius && zone.severity === 'high') {
        maxSeverity = maxSeverity === 'critical' ? 'critical' : 'high';
        reasons.push(`In high-risk area: ${zone.name}`);
        immediateActions.push('Exercise extreme caution');
        immediateActions.push('Consider leaving the area');
      }
    }

    // Time-based emergency conditions
    const currentHour = new Date().getHours();
    if ((currentHour >= 23 || currentHour <= 4) && this.isInDangerZone(location)) {
      maxSeverity = maxSeverity === 'critical' ? 'critical' : 'high';
      reasons.push('In danger zone during high-risk hours');
      immediateActions.push('Find well-lit, populated area');
    }

    const isEmergency = maxSeverity === 'critical' || maxSeverity === 'high';

    return {
      isEmergency,
      severity: maxSeverity,
      reasons,
      immediateActions
    };
  }
}

// Export singleton instance
export const geofencingService = new GeofencingService();
export default geofencingService;