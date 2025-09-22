// scripts/generateSampleData.ts - Sample Data Generation Script
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import User, { IUser } from '../models/User';
import LocationLog, { ILocationLog } from '../models/LocationLog';
import Alert, { IAlert } from '../models/Alert';
import SafetyScore, { ISafetyScore } from '../models/SafetyScore';
import TripItinerary, { ITripItinerary } from '../models/TripItinerary';
import DigitalID, { IDigitalID } from '../models/DigitalID';
import DigitalIDHashingService from '../services/digitalIdHashing';

// Load environment variables
dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/tourist-safety-system';
const hashingService = new DigitalIDHashingService();

// Sample data configurations
const TOURIST_COUNT = 25;
const POLICE_COUNT = 10;
const LOCATION_LOGS_PER_TOURIST = 50;
const ALERTS_COUNT = 15;
const ITINERARIES_COUNT = 20;

// Sample data for tourists
const sampleTourists = [
  {
    name: 'John Doe',
    aadhaarOrPassport: 'P1234567890',
    email: 'john.doe@example.com',
    password: 'password123',
    language: 'English',
    emergencyContacts: [
      {
        name: 'Jane Doe',
        phoneNumber: '+1-555-0102',
        relationship: 'Spouse',
        email: 'jane.doe@example.com'
      }
    ]
  },
  {
    name: 'Alice Johnson',
    aadhaarOrPassport: 'A9876543210',
    email: 'alice.johnson@example.com',
    password: 'password123',
    language: 'English',
    emergencyContacts: [
      {
        name: 'Bob Johnson',
        phoneNumber: '+1-555-0104',
        relationship: 'Father'
      }
    ]
  },
  {
    name: 'Mike Chen',
    aadhaarOrPassport: 'P2345678901',
    email: 'mike.chen@example.com',
    password: 'password123',
    language: 'English',
    emergencyContacts: [
      {
        name: 'Lisa Chen',
        phoneNumber: '+1-555-0106',
        relationship: 'Mother'
      }
    ]
  },
  {
    name: 'Sarah Williams',
    aadhaarOrPassport: 'A8765432109',
    email: 'sarah.williams@example.com',
    password: 'password123',
    language: 'English',
    emergencyContacts: [
      {
        name: 'Tom Williams',
        phoneNumber: '+1-555-0108',
        relationship: 'Brother'
      }
    ]
  },
  {
    name: 'David Lee',
    aadhaarOrPassport: 'P3456789012',
    email: 'david.lee@example.com',
    password: 'password123',
    language: 'English',
    emergencyContacts: [
      {
        name: 'Amy Lee',
        phoneNumber: '+1-555-0110',
        relationship: 'Sister'
      }
    ]
  }
];

// Sample data for police officers
const samplePolice = [
  {
    name: 'Officer Smith',
    aadhaarOrPassport: 'P9876543210',
    email: 'smith@police.gov',
    password: 'password123',
    language: 'English',
    emergencyContacts: [
      {
        name: 'Emergency Control',
        phoneNumber: '911',
        relationship: 'Department'
      }
    ]
  },
  {
    name: 'Officer Brown',
    aadhaarOrPassport: 'P8765432109',
    email: 'brown@police.gov',
    password: 'password123',
    language: 'English',
    emergencyContacts: [
      {
        name: 'Emergency Control',
        phoneNumber: '911',
        relationship: 'Department'
      }
    ]
  },
  {
    name: 'Officer Jones',
    aadhaarOrPassport: 'P7654321098',
    email: 'jones@police.gov',
    password: 'password123',
    language: 'English',
    emergencyContacts: [
      {
        name: 'Emergency Control',
        phoneNumber: '911',
        relationship: 'Department'
      }
    ]
  }
];

// Sample locations
const sampleLocations = [
  { lat: 28.6139, lng: 77.2090, name: 'India Gate, Delhi' },
  { lat: 28.6562, lng: 77.2410, name: 'Red Fort, Delhi' },
  { lat: 27.1751, lng: 78.0421, name: 'Taj Mahal, Agra' },
  { lat: 26.9124, lng: 75.7873, name: 'Hawa Mahal, Jaipur' },
  { lat: 19.0760, lng: 72.8777, name: 'Gateway of India, Mumbai' },
  { lat: 12.9716, lng: 77.5946, name: 'Bangalore Palace, Bangalore' },
  { lat: 13.0827, lng: 80.2707, name: 'Marina Beach, Chennai' },
  { lat: 22.5726, lng: 88.3639, name: 'Victoria Memorial, Kolkata' }
];

// Sample alert types
const alertTypes = ['panic', 'geo-fence', 'anomaly'] as const;
const alertSeverities = ['low', 'medium', 'high', 'critical'] as const;

/**
 * Generate sample tourist users
 */
const generateTourists = async (): Promise<mongoose.Types.ObjectId[]> => {
  console.log('🧑‍💼 Generating sample tourists...');
  
  const touristIds: mongoose.Types.ObjectId[] = [];
  
  for (let i = 0; i < TOURIST_COUNT; i++) {
    const touristData = sampleTourists[i % sampleTourists.length];
    const hashedPassword = await bcrypt.hash(touristData.password, 10);
    
    const tourist = new User({
      name: `${touristData.name} ${i > sampleTourists.length - 1 ? i : ''}`.trim(),
      aadhaarOrPassport: `${touristData.aadhaarOrPassport}_${i}`,
      email: i === 0 ? touristData.email : `tourist${i}@example.com`,
      password: hashedPassword,
      language: touristData.language,
      emergencyContacts: touristData.emergencyContacts,
      tripItinerary: [],
      isActive: true
    });
    
    const savedTourist = await tourist.save();
    touristIds.push(savedTourist._id as mongoose.Types.ObjectId);
  }
  
  console.log(`✅ Generated ${TOURIST_COUNT} tourists`);
  return touristIds;
};

/**
 * Generate sample police officers
 */
const generatePoliceOfficers = async (): Promise<mongoose.Types.ObjectId[]> => {
  console.log('👮‍♂️ Generating sample police officers...');
  
  const policeIds: mongoose.Types.ObjectId[] = [];
  
  for (let i = 0; i < POLICE_COUNT; i++) {
    const policeData = samplePolice[i % samplePolice.length];
    const hashedPassword = await bcrypt.hash(policeData.password, 10);
    
    const police = new User({
      name: `${policeData.name} ${i > samplePolice.length - 1 ? i : ''}`.trim(),
      aadhaarOrPassport: `${policeData.aadhaarOrPassport}_${i}`,
      email: i === 0 ? policeData.email : `police${i}@police.gov`,
      password: hashedPassword,
      language: policeData.language,
      emergencyContacts: policeData.emergencyContacts,
      tripItinerary: [],
      isActive: true
    });
    
    const savedPolice = await police.save();
    policeIds.push(savedPolice._id as mongoose.Types.ObjectId);
  }
  
  console.log(`✅ Generated ${POLICE_COUNT} police officers`);
  return policeIds;
};

/**
 * Generate sample location logs
 */
const generateLocationLogs = async (touristIds: mongoose.Types.ObjectId[]): Promise<void> => {
  console.log('📍 Generating sample location logs...');
  
  const totalLogs = touristIds.length * LOCATION_LOGS_PER_TOURIST;
  
  for (const touristId of touristIds) {
    for (let i = 0; i < LOCATION_LOGS_PER_TOURIST; i++) {
      const location = sampleLocations[Math.floor(Math.random() * sampleLocations.length)];
      const timestamp = new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000); // Last 30 days
      
      const locationLog = new LocationLog({
        touristId: touristId,
        latitude: location.lat + (Math.random() - 0.5) * 0.01, // Add some variance
        longitude: location.lng + (Math.random() - 0.5) * 0.01,
        timestamp,
        accuracy: Math.random() * 10 + 1, // 1-11 meters
        speed: Math.random() * 5 // 0-5 km/h walking speed
      });
      
      await locationLog.save();
    }
  }
  
  console.log(`✅ Generated ${totalLogs} location logs`);
};

/**
 * Generate sample alerts
 */
const generateAlerts = async (touristIds: mongoose.Types.ObjectId[], policeIds: mongoose.Types.ObjectId[]): Promise<void> => {
  console.log('🚨 Generating sample alerts...');
  
  for (let i = 0; i < ALERTS_COUNT; i++) {
    const location = sampleLocations[Math.floor(Math.random() * sampleLocations.length)];
    const alertType = alertTypes[Math.floor(Math.random() * alertTypes.length)];
    const alertSeverity = alertSeverities[Math.floor(Math.random() * alertSeverities.length)];
    const touristId = touristIds[Math.floor(Math.random() * touristIds.length)];
    const policeId = policeIds[Math.floor(Math.random() * policeIds.length)];
    
    const alert = new Alert({
      touristId: touristId,
      type: alertType,
      timestamp: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000), // Last 7 days
      location: {
        latitude: location.lat,
        longitude: location.lng,
        address: location.name
      },
      status: Math.random() < 0.7 ? 'resolved' : 'active',
      severity: alertSeverity,
      description: `${alertType} alert at ${location.name}`,
      acknowledgedBy: Math.random() < 0.8 ? policeId : undefined,
      acknowledgedAt: Math.random() < 0.8 ? new Date(Date.now() - Math.random() * 6 * 24 * 60 * 60 * 1000) : undefined
    });
    
    await alert.save();
  }
  
  console.log(`✅ Generated ${ALERTS_COUNT} alerts`);
};

/**
 * Generate sample safety scores
 */
const generateSafetyScores = async (touristIds: mongoose.Types.ObjectId[]): Promise<void> => {
  console.log('📊 Generating sample safety scores...');
  
  for (const touristId of touristIds) {
    for (const location of sampleLocations) {
      const numericScore = Math.floor(Math.random() * 100);
      
      const safetyScore = new SafetyScore({
        touristId: touristId,
        timestamp: new Date(),
        numericScore: numericScore,
        riskLevel: numericScore >= 80 ? 'green' : numericScore >= 50 ? 'yellow' : 'red',
        riskCategory: numericScore >= 80 ? 'very_low' : numericScore >= 60 ? 'low' : numericScore >= 40 ? 'moderate' : numericScore >= 20 ? 'elevated' : 'high',
        anomalyFlag: Math.random() < 0.1, // 10% chance of anomaly
        factors: {
          locationRisk: Math.random() * 100,
          timeOfDay: Math.random() * 100,
          crowdDensity: Math.random() * 100,
          weatherConditions: Math.random() * 100,
          historicalIncidents: Math.random() * 100,
          behaviorPattern: Math.random() * 100,
          itineraryDeviation: Math.random() * 100,
          panicAlertHistory: Math.random() * 100,
          inactivityRisk: Math.random() * 100,
          aiAnomalyScore: Math.random() * 100
        }
      });
      
      await safetyScore.save();
    }
  }
  
  console.log(`✅ Generated safety scores for ${sampleLocations.length * touristIds.length} location-tourist combinations`);
};

/**
 * Generate sample trip itineraries
 */
const generateTripItineraries = async (touristIds: mongoose.Types.ObjectId[]): Promise<mongoose.Types.ObjectId[]> => {
  console.log('🗺️ Generating sample trip itineraries...');
  
  const itineraryIds: mongoose.Types.ObjectId[] = [];
  
  for (let i = 0; i < ITINERARIES_COUNT; i++) {
    const touristId = touristIds[Math.floor(Math.random() * touristIds.length)];
    const startLocation = sampleLocations[Math.floor(Math.random() * sampleLocations.length)];
    const endLocation = sampleLocations[Math.floor(Math.random() * sampleLocations.length)];
    
    const itinerary = new TripItinerary({
      touristId: touristId,
      tripName: `Trip to ${endLocation.name}`,
      title: `Explore ${endLocation.name}`,
      destinations: [
        {
          name: startLocation.name,
          latitude: startLocation.lat,
          longitude: startLocation.lng,
          arrivalTime: new Date(Date.now() + Math.random() * 30 * 24 * 60 * 60 * 1000),
          departureTime: new Date(Date.now() + Math.random() * 30 * 24 * 60 * 60 * 1000 + 4 * 60 * 60 * 1000)
        },
        {
          name: endLocation.name,
          latitude: endLocation.lat,
          longitude: endLocation.lng,
          arrivalTime: new Date(Date.now() + Math.random() * 30 * 24 * 60 * 60 * 1000 + 8 * 60 * 60 * 1000),
          departureTime: new Date(Date.now() + Math.random() * 30 * 24 * 60 * 60 * 1000 + 12 * 60 * 60 * 1000)
        }
      ],
      startDate: new Date(Date.now() + Math.random() * 30 * 24 * 60 * 60 * 1000),
      endDate: new Date(Date.now() + Math.random() * 30 * 24 * 60 * 60 * 1000 + 7 * 24 * 60 * 60 * 1000),
      status: Math.random() < 0.5 ? 'active' : 'completed',
      emergencyContacts: [
        {
          name: 'Emergency Services',
          phone: '911',
          relationship: 'Emergency'
        }
      ]
    });
    
    const savedItinerary = await itinerary.save();
    itineraryIds.push(savedItinerary._id as mongoose.Types.ObjectId);
  }
  
  console.log(`✅ Generated ${ITINERARIES_COUNT} trip itineraries`);
  return itineraryIds;
};

/**
 * Generate sample digital IDs
 */
const generateDigitalIDs = async (touristIds: mongoose.Types.ObjectId[]): Promise<void> => {
  console.log('🔐 Generating sample digital IDs...');
  
  const sampleCount = Math.min(15, touristIds.length);
  
  for (let i = 0; i < sampleCount; i++) {
    const touristId = touristIds[i];
    const tourist = await User.findById(touristId);
    
    if (!tourist) continue;
    
    // Generate hash for tourist data
    const touristData = {
      name: tourist.name,
      idType: tourist.aadhaarOrPassport.startsWith('P') ? 'passport' : 'aadhaar' as 'passport' | 'aadhaar',
      idNumber: tourist.aadhaarOrPassport,
      issueCountry: 'India',
      destination: 'India Tourism',
      purpose: 'Tourism',
      duration: 7,
      startDate: new Date(),
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      touristId: touristId.toString(),
      timestamp: new Date()
    };
    
    const hashResult = await hashingService.generateHash(touristData);
    
    const digitalId = new DigitalID({
      userId: touristId,
      hash: hashResult.hashValue,
      salt: hashResult.salt,
      metadata: {
        name: tourist.name,
        documentType: tourist.aadhaarOrPassport.startsWith('P') ? 'passport' : 'aadhaar',
        issueDate: new Date(),
        expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) // 1 year
      },
      tripInfo: {
        currentLocation: 'Delhi, India',
        plannedDestinations: ['Mumbai', 'Goa', 'Bangalore'],
        emergencyContacts: tourist.emergencyContacts
      },
      verificationStatus: 'verified',
      privacySettings: {
        shareLocation: true,
        shareItinerary: Math.random() < 0.7,
        allowEmergencyAccess: true
      },
      blockchainTransactionId: `0x${Math.random().toString(16).substring(2, 18)}`
    });
    
    await digitalId.save();
  }
  
  console.log(`✅ Generated ${sampleCount} digital IDs`);
};

/**
 * Main function to generate all sample data
 */
const generateSampleData = async (): Promise<void> => {
  try {
    console.log('🚀 Starting sample data generation...');
    
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('📊 Connected to MongoDB');
    
    // Clear existing data (optional - comment out to preserve existing data)
    console.log('🧹 Clearing existing data...');
    await User.deleteMany({});
    await LocationLog.deleteMany({});
    await Alert.deleteMany({});
    await SafetyScore.deleteMany({});
    await TripItinerary.deleteMany({});
    await DigitalID.deleteMany({});
    
    // Generate sample data
    const touristIds = await generateTourists();
    const policeIds = await generatePoliceOfficers();
    
    await generateLocationLogs(touristIds);
    await generateAlerts(touristIds, policeIds);
    await generateSafetyScores(touristIds);
    const itineraryIds = await generateTripItineraries(touristIds);
    await generateDigitalIDs(touristIds);
    
    console.log('\n🎉 Sample data generation completed successfully!');
    console.log(`📊 Generated:`);
    console.log(`   - ${TOURIST_COUNT} tourists`);
    console.log(`   - ${POLICE_COUNT} police officers`);
    console.log(`   - ${touristIds.length * LOCATION_LOGS_PER_TOURIST} location logs`);
    console.log(`   - ${ALERTS_COUNT} alerts`);
    console.log(`   - ${sampleLocations.length} safety scores`);
    console.log(`   - ${ITINERARIES_COUNT} trip itineraries`);
    console.log(`   - ${Math.min(15, touristIds.length)} digital IDs`);
    
  } catch (error) {
    console.error('❌ Error generating sample data:', error);
    throw error;
  } finally {
    await mongoose.disconnect();
    console.log('📊 Disconnected from MongoDB');
  }
};

// Run the script if called directly
if (require.main === module) {
  generateSampleData()
    .then(() => {
      console.log('✅ Sample data generation script completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Sample data generation script failed:', error);
      process.exit(1);
    });
}

export default generateSampleData;