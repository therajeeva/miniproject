// Export all database models
export { default as User, IUser } from './User';
export { default as LocationLog, ILocationLog } from './LocationLog';
export { default as Alert, IAlert } from './Alert';
export { default as SafetyScore, ISafetyScore } from './SafetyScore';
export { default as PoliceUser, IPoliceUser } from './PoliceUser';
export { default as GeoFenceZone, IGeoFenceZone } from './GeoFenceZone';
export { default as TripItinerary, ITripItinerary } from './TripItinerary';
export { default as DigitalID, IDigitalID } from './DigitalID';

// Re-export mongoose for convenience
export { default as mongoose } from 'mongoose';