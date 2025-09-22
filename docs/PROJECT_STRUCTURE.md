# 📁 Project Structure Documentation

## Overview
This document provides a detailed breakdown of the Tourist Safety Platform's architecture, explaining the purpose and organization of each component.

## 🏗️ Root Directory Structure

```
tourist-safety-platform/
├── frontend/                 # Next.js application
├── backend/                  # Backend services (optional)
├── docs/                     # Documentation files
├── README.md                 # Main project documentation
├── package.json             # Root package configuration
└── .gitignore               # Git ignore rules
```

## 🎯 Frontend Application Structure

### `/frontend/src/app/` - Next.js App Router

```
src/app/
├── globals.css              # Global styles and Tailwind imports
├── layout.tsx               # Root layout component
├── page.tsx                 # Home page (Tourist Portal)
├── admin/                   # Admin dashboard routes
│   ├── layout.tsx           # Admin layout wrapper
│   ├── page.tsx             # Admin dashboard home
│   └── geofencing/          # Geofencing management
│       └── page.tsx         # Geofencing admin interface
├── dashboard/               # Tourist dashboard
│   └── page.tsx             # Tourist main dashboard
└── safety-zones/           # Safety zone visualization
    └── page.tsx             # Safety zones display page
```

**Key Components:**
- **`layout.tsx`**: Provides consistent navigation and styling
- **Admin routes**: Protected routes for administrative functions
- **Tourist routes**: Public-facing safety information

### `/frontend/src/components/` - React Components

```
src/components/
├── RealTimeMap.tsx          # Core mapping component
├── AdminGeofencing.tsx      # Admin geofencing interface
├── WeatherWidget.tsx        # Weather data display
├── Dashboard.tsx            # Tourist dashboard layout
├── PolicePortal.tsx         # Police monitoring interface
├── ProfilePage.tsx          # User profile management
├── SettingsPage.tsx         # Application settings
└── ui/                      # Reusable UI components
    ├── Button.tsx           # Custom button component
    ├── Card.tsx             # Card layout component
    └── Modal.tsx            # Modal dialog component
```

#### 🗺️ **RealTimeMap.tsx** - Core Map Component
```typescript
// Key Features:
- Leaflet map integration
- Real-time location tracking
- Multi-layer data visualization
- Geofencing boundary display
- Risk zone visualization
- Interactive markers and popups

// Dependencies:
- react-leaflet
- leaflet
- Weather API integration
- Crime API integration
- Geofencing types
```

#### 🔒 **AdminGeofencing.tsx** - Geofencing Admin Interface
```typescript
// Key Features:
- Interactive area drawing (polygons/circles)
- Geofence management (create, edit, delete)
- Area configuration forms
- Real-time boundary preview
- Restriction type selection

// Dependencies:
- react-leaflet-draw (conceptually)
- Geofencing types
- Local storage integration
```

#### 🌤️ **WeatherWidget.tsx** - Weather Integration
```typescript
// Key Features:
- Real-time weather data fetching
- Weather condition analysis
- Risk level calculation
- Visual weather indicators
- Fallback to mock data

// API Integration:
- RapidAPI OpenWeather
- Weather data processing
- Error handling and fallbacks
```

### `/frontend/src/types/` - TypeScript Definitions

```
src/types/
├── geofencing.ts            # Geofencing data structures
├── weather.ts               # Weather API interfaces
├── crime.ts                 # Crime data types
├── court.ts                 # Court case data types
└── common.ts                # Shared type definitions
```

#### **geofencing.ts** - Geofencing Types
```typescript
export interface GeofenceArea {
  id: string;
  name: string;
  description: string;
  type: 'polygon' | 'circle';
  coordinates: LatLngExpression[];
  radius?: number; // For circle type
  restrictionType: 'danger_zone' | 'private_property' | 'restricted_area';
  severity: 'low' | 'medium' | 'high' | 'extreme';
  createdAt: Date;
  createdBy: string;
  isActive: boolean;
}

export interface GeofenceEvent {
  id: string;
  userId: string;
  geofenceId: string;
  eventType: 'entry' | 'exit' | 'violation';
  timestamp: Date;
  location: LatLngExpression;
  notificationSent: boolean;
}
```

#### **weather.ts** - Weather Data Types
```typescript
export interface WeatherData {
  temperature: number;
  condition: string;
  humidity: number;
  windSpeed: number;
  visibility: number;
  riskLevel: 'low' | 'medium' | 'high' | 'extreme';
  alerts: string[];
  lastUpdated: Date;
}

export interface WeatherAlert {
  type: 'storm' | 'heat' | 'cold' | 'visibility' | 'wind';
  severity: 'low' | 'medium' | 'high' | 'extreme';
  message: string;
  isActive: boolean;
}
```

### `/frontend/src/utils/` - Utility Functions

```
src/utils/
├── geofencing.ts            # Geofencing calculations
├── riskCalculation.ts       # Risk assessment algorithms
├── apiHelpers.ts            # API integration utilities
└── constants.ts             # Application constants
```

#### **geofencing.ts** - Geofencing Utilities
```typescript
// Point-in-polygon detection
export const isPointInPolygon = (point: LatLngExpression, polygon: LatLngExpression[]): boolean => {
  // Ray casting algorithm implementation
};

// Distance calculations
export const calculateDistance = (point1: LatLngExpression, point2: LatLngExpression): number => {
  // Haversine formula implementation
};

// Circle boundary checking
export const isPointInCircle = (point: LatLngExpression, center: LatLngExpression, radius: number): boolean => {
  // Circle boundary detection
};
```

## 🔌 API Integration Architecture

### Weather API Integration
```
Weather Service Flow:
1. Frontend requests weather data for coordinates
2. RapidAPI OpenWeather endpoint called
3. Raw weather data processed and normalized
4. Risk level calculated based on conditions
5. Weather widget updated with processed data
6. Fallback to mock data if API fails
```

### Crime API Integration
```
Crime Data Flow:
1. Crimeometer API called with location coordinates
2. Crime statistics retrieved for area
3. Crime density and types analyzed
4. Risk level calculated based on crime data
5. Map overlay updated with crime hotspots
6. Visual indicators displayed on map
```

### Geofencing System Architecture
```
Geofencing Flow:
1. Admin creates restricted areas via drawing tools
2. Area coordinates stored in local storage
3. Tourist location tracked in real-time
4. Point-in-polygon calculations performed
5. Violations detected and alerts triggered
6. Notifications sent to tourists and admins
```

## 📱 Component Interaction Flow

```
User Journey - Tourist:
1. Access Tourist Portal (/)
2. Location permission requested
3. RealTimeMap loads with user location
4. Weather data fetched and displayed
5. Crime data overlay applied
6. Geofenced areas shown as boundaries
7. Real-time violation checking active
8. Alerts shown for dangerous areas

User Journey - Admin:
1. Access Admin Portal (/admin)
2. Navigate to Geofencing (/admin/geofencing)
3. View existing restricted areas
4. Create new geofenced areas using drawing tools
5. Configure area properties and restrictions
6. Save areas to local storage
7. Monitor tourist violations
8. Manage area updates and deletions
```

## 🎨 Styling Architecture

### Tailwind CSS Organization
```
Styling Structure:
├── globals.css              # Base styles and Tailwind imports
├── Component-level styles   # Tailwind classes in JSX
├── Responsive design        # Mobile-first approach
└── Dark/Light mode          # Theme variations
```

### Design System
```
Color Palette:
- Primary: Blue (#3B82F6)
- Danger: Red (#EF4444)
- Warning: Yellow (#F59E0B)
- Success: Green (#10B981)
- Info: Cyan (#06B6D4)

Typography:
- Headings: Font weights 600-800
- Body: Font weight 400-500
- Interactive: Font weight 500-600

Spacing:
- Consistent 4px base unit
- Component padding: 16px-24px
- Section margins: 32px-48px
```

## 🔒 Security Considerations

### API Key Management
```
Security Measures:
1. Environment variables for API keys
2. Public keys only in frontend
3. Server-side API calls for sensitive data
4. API rate limiting and error handling
5. CORS configuration for API endpoints
```

### Data Protection
```
Privacy Measures:
1. Location data processed client-side
2. No persistent location storage
3. User consent for location tracking
4. Anonymous usage analytics
5. Geofencing data stored locally
```

## 🚀 Performance Optimizations

### Map Performance
```
Optimization Strategies:
1. Lazy loading of map tiles
2. Marker clustering for large datasets
3. Debounced API calls for movement
4. Cached weather and crime data
5. Optimized re-rendering with React.memo
```

### Bundle Optimization
```
Build Optimizations:
1. Code splitting by routes
2. Dynamic imports for heavy components
3. Tree shaking for unused code
4. Image optimization with Next.js
5. CSS purging with Tailwind
```

## 🧪 Testing Structure

```
Testing Organization:
├── __tests__/
│   ├── components/          # Component unit tests
│   ├── utils/              # Utility function tests
│   ├── integration/        # API integration tests
│   └── e2e/               # End-to-end tests
├── __mocks__/             # Mock data and services
└── setupTests.ts          # Test configuration
```

This structure provides a scalable, maintainable foundation for the Tourist Safety Platform with clear separation of concerns and robust feature organization.