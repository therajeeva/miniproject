# 🔌 API Integration Documentation

## Overview
This document details all API integrations used in the Tourist Safety Platform, including setup instructions, data structures, error handling, and implementation examples.

## 🌤️ Weather API Integration

### **Provider: RapidAPI - OpenWeather**

#### Setup & Configuration
```javascript
// Environment Variables
NEXT_PUBLIC_RAPIDAPI_KEY=your_rapidapi_key_here
NEXT_PUBLIC_WEATHER_API_HOST=open-weather13.p.rapidapi.com

// API Configuration
const WEATHER_CONFIG = {
  baseURL: 'https://open-weather13.p.rapidapi.com',
  headers: {
    'X-RapidAPI-Key': process.env.NEXT_PUBLIC_RAPIDAPI_KEY,
    'X-RapidAPI-Host': 'open-weather13.p.rapidapi.com',
  }
};
```

#### API Endpoints Used
```javascript
// Current Weather Data
GET https://open-weather13.p.rapidapi.com/city/latlon/{lat}/{lng}

// Weather by City Name
GET https://open-weather13.p.rapidapi.com/city/{cityname}

// Extended Forecast (if needed)
GET https://open-weather13.p.rapidapi.com/city/fivedaysforcast/{lat}/{lng}
```

#### Implementation Example
```typescript
const fetchWeatherData = async (lat: number, lng: number): Promise<WeatherData> => {
  try {
    const response = await fetch(
      `https://${WEATHER_API_HOST}/city/latlon/${lat}/${lng}`,
      {
        method: 'GET',
        headers: {
          'X-RapidAPI-Key': RAPIDAPI_KEY,
          'X-RapidAPI-Host': WEATHER_API_HOST,
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Weather API error: ${response.status}`);
    }

    const data = await response.json();
    return processWeatherData(data);
  } catch (error) {
    console.error('Weather API error:', error);
    return generateMockWeather(); // Fallback
  }
};
```

#### Response Data Structure
```typescript
interface WeatherAPIResponse {
  coord: {
    lon: number;
    lat: number;
  };
  weather: Array<{
    id: number;
    main: string;
    description: string;
    icon: string;
  }>;
  base: string;
  main: {
    temp: number;
    feels_like: number;
    temp_min: number;
    temp_max: number;
    pressure: number;
    humidity: number;
    sea_level?: number;
    grnd_level?: number;
  };
  visibility: number;
  wind: {
    speed: number;
    deg: number;
    gust?: number;
  };
  clouds: {
    all: number;
  };
  dt: number;
  sys: {
    type?: number;
    id?: number;
    country: string;
    sunrise: number;
    sunset: number;
  };
  timezone: number;
  id: number;
  name: string;
  cod: number;
}
```

#### Risk Assessment Logic
```typescript
const calculateWeatherRisk = (weatherData: WeatherAPIResponse): RiskLevel => {
  const { main, weather, wind, visibility } = weatherData;
  let riskScore = 0;

  // Temperature extremes
  if (main.temp > 35 || main.temp < 5) riskScore += 2;
  else if (main.temp > 30 || main.temp < 10) riskScore += 1;

  // Weather conditions
  const condition = weather[0]?.main.toLowerCase();
  switch (condition) {
    case 'thunderstorm':
      riskScore += 3;
      break;
    case 'rain':
    case 'drizzle':
      riskScore += 2;
      break;
    case 'snow':
      riskScore += 2;
      break;
    case 'mist':
    case 'fog':
      riskScore += 1;
      break;
  }

  // Wind speed
  if (wind.speed > 15) riskScore += 2;
  else if (wind.speed > 10) riskScore += 1;

  // Visibility
  if (visibility < 1000) riskScore += 2;
  else if (visibility < 5000) riskScore += 1;

  // Convert score to risk level
  if (riskScore >= 6) return 'extreme';
  if (riskScore >= 4) return 'high';
  if (riskScore >= 2) return 'medium';
  return 'low';
};
```

## 🚨 Crime API Integration

### **Provider: Crimeometer**

#### Setup & Configuration
```javascript
// Environment Variables
NEXT_PUBLIC_CRIMEOMETER_API_KEY=your_crimeometer_key_here

// API Configuration
const CRIME_CONFIG = {
  baseURL: 'https://api.crimeometer.com/v1',
  headers: {
    'x-api-key': process.env.NEXT_PUBLIC_CRIMEOMETER_API_KEY,
    'Content-Type': 'application/json',
  }
};
```

#### API Endpoints Used
```javascript
// Crime Statistics
GET https://api.crimeometer.com/v1/incidents/stats
?lat={latitude}&lon={longitude}&distance={radius}&datetime_ini={start_date}&datetime_end={end_date}

// Raw Crime Incidents
GET https://api.crimeometer.com/v1/incidents/raw-data
?lat={latitude}&lon={longitude}&distance={radius}&datetime_ini={start_date}&datetime_end={end_date}

// Crime Trends
GET https://api.crimeometer.com/v1/incidents/trends
?lat={latitude}&lon={longitude}&distance={radius}
```

#### Implementation Example
```typescript
const fetchCrimeData = async (lat: number, lng: number): Promise<CrimeData[]> => {
  try {
    const endDate = new Date().toISOString().split('T')[0];
    const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      .toISOString().split('T')[0];

    const response = await fetch(
      `https://api.crimeometer.com/v1/incidents/stats?lat=${lat}&lon=${lng}&distance=1mi&datetime_ini=${startDate}&datetime_end=${endDate}`,
      {
        method: 'GET',
        headers: {
          'x-api-key': CRIMEOMETER_API_KEY,
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Crime API error: ${response.status}`);
    }

    const data = await response.json();
    return processCrimeData(data);
  } catch (error) {
    console.error('Crime API error:', error);
    return generateMockCrimeData(); // Fallback
  }
};
```

#### Response Data Structure
```typescript
interface CrimeAPIResponse {
  stats: {
    total_incidents: number;
    total_pages: number;
    page_size: number;
    current_page: number;
  };
  incidents: Array<{
    incident_id: string;
    incident_datetime: string;
    incident_type_primary: string;
    incident_type_secondary?: string;
    incident_description: string;
    incident_address: string;
    city_key: string;
    incident_source_original_type: string;
    incident_latitude: number;
    incident_longitude: number;
    incident_distance: number;
  }>;
  trends: {
    last_30_days: number;
    last_90_days: number;
    last_365_days: number;
    change_percentage: number;
  };
}
```

#### Crime Risk Calculation
```typescript
const calculateCrimeRisk = (crimeData: CrimeAPIResponse): RiskLevel => {
  const { stats, incidents, trends } = crimeData;
  let riskScore = 0;

  // Total incident count (last 30 days)
  const incidentCount = stats.total_incidents;
  if (incidentCount > 100) riskScore += 3;
  else if (incidentCount > 50) riskScore += 2;
  else if (incidentCount > 20) riskScore += 1;

  // Crime types severity
  const violentCrimes = incidents.filter(incident => 
    ['assault', 'robbery', 'homicide', 'rape'].some(type => 
      incident.incident_type_primary.toLowerCase().includes(type)
    )
  );
  
  if (violentCrimes.length > 10) riskScore += 3;
  else if (violentCrimes.length > 5) riskScore += 2;
  else if (violentCrimes.length > 0) riskScore += 1;

  // Trend analysis
  if (trends.change_percentage > 20) riskScore += 2;
  else if (trends.change_percentage > 10) riskScore += 1;

  // Recent incidents (last 7 days)
  const recentIncidents = incidents.filter(incident => {
    const incidentDate = new Date(incident.incident_datetime);
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    return incidentDate > weekAgo;
  });

  if (recentIncidents.length > 20) riskScore += 2;
  else if (recentIncidents.length > 10) riskScore += 1;

  // Convert score to risk level
  if (riskScore >= 8) return 'extreme';
  if (riskScore >= 6) return 'high';
  if (riskScore >= 3) return 'medium';
  return 'low';
};
```

## ⚖️ Court Case API Integration

### **Provider: Custom/Government Court Data**

#### Setup & Configuration
```javascript
// Environment Variables (Configure based on available court data API)
NEXT_PUBLIC_COURT_API_ENDPOINT=your_court_api_endpoint
NEXT_PUBLIC_COURT_API_KEY=your_court_api_key

// API Configuration
const COURT_CONFIG = {
  baseURL: process.env.NEXT_PUBLIC_COURT_API_ENDPOINT,
  headers: {
    'Authorization': `Bearer ${process.env.NEXT_PUBLIC_COURT_API_KEY}`,
    'Content-Type': 'application/json',
  }
};
```

#### Implementation Example
```typescript
const fetchCourtCaseData = async (lat: number, lng: number): Promise<CourtCase[]> => {
  try {
    // Note: Actual endpoint structure depends on available court data API
    const response = await fetch(
      `${COURT_API_ENDPOINT}/cases/location?lat=${lat}&lng=${lng}&radius=5km`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${COURT_API_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Court API error: ${response.status}`);
    }

    const data = await response.json();
    return processCourtCaseData(data);
  } catch (error) {
    console.error('Court Case API error:', error);
    return generateMockCourtData(); // Fallback
  }
};
```

#### Mock Data Structure (for demonstration)
```typescript
interface CourtCase {
  caseId: string;
  caseNumber: string;
  caseType: 'criminal' | 'civil' | 'traffic' | 'family';
  severity: 'low' | 'medium' | 'high' | 'extreme';
  status: 'pending' | 'ongoing' | 'resolved' | 'appealed';
  location: {
    address: string;
    latitude: number;
    longitude: number;
    jurisdiction: string;
  };
  charges?: string[];
  filingDate: string;
  nextHearing?: string;
  riskFactors: string[];
}

const generateMockCourtData = (): CourtCase[] => [
  {
    caseId: 'CC-2024-001',
    caseNumber: 'CR-2024-0001',
    caseType: 'criminal',
    severity: 'high',
    status: 'ongoing',
    location: {
      address: 'District Court, Central Delhi',
      latitude: 28.6139,
      longitude: 77.2090,
      jurisdiction: 'Central Delhi'
    },
    charges: ['assault', 'public disturbance'],
    filingDate: '2024-01-15',
    nextHearing: '2024-02-15',
    riskFactors: ['violent offense', 'repeat offender']
  }
  // More mock cases...
];
```

## 🔄 Error Handling & Fallbacks

### Unified Error Handling Strategy
```typescript
class APIError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public apiType: 'weather' | 'crime' | 'court'
  ) {
    super(message);
    this.name = 'APIError';
  }
}

const handleAPIError = (error: Error, apiType: string): void => {
  console.error(`${apiType} API Error:`, {
    message: error.message,
    timestamp: new Date().toISOString(),
    apiType
  });

  // Log to monitoring service (if available)
  // sendErrorToMonitoring(error, apiType);
};
```

### Fallback Data Generators
```typescript
// Weather Fallback
const generateMockWeather = (): WeatherData => ({
  temperature: 25,
  condition: 'Clear',
  humidity: 60,
  windSpeed: 5,
  visibility: 10000,
  riskLevel: 'low',
  alerts: [],
  lastUpdated: new Date()
});

// Crime Fallback
const generateMockCrimeData = (): CrimeData[] => [
  {
    id: 'mock-1',
    type: 'theft',
    severity: 'medium',
    location: { lat: 28.6139, lng: 77.2090 },
    timestamp: new Date(),
    description: 'Mock crime data for demo'
  }
];
```

## 📊 API Rate Limiting & Optimization

### Rate Limiting Strategy
```typescript
class RateLimiter {
  private requests: Map<string, number[]> = new Map();
  
  canMakeRequest(apiKey: string, maxRequests: number, timeWindow: number): boolean {
    const now = Date.now();
    const requests = this.requests.get(apiKey) || [];
    
    // Remove old requests outside time window
    const validRequests = requests.filter(time => now - time < timeWindow);
    
    if (validRequests.length >= maxRequests) {
      return false;
    }
    
    validRequests.push(now);
    this.requests.set(apiKey, validRequests);
    return true;
  }
}

// Usage
const rateLimiter = new RateLimiter();
const canFetch = rateLimiter.canMakeRequest('weather', 60, 60000); // 60 requests per minute
```

### Caching Strategy
```typescript
class APICache {
  private cache: Map<string, { data: any; timestamp: number; ttl: number }> = new Map();
  
  set(key: string, data: any, ttl: number = 300000): void { // 5 minutes default
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    });
  }
  
  get(key: string): any | null {
    const cached = this.cache.get(key);
    if (!cached) return null;
    
    if (Date.now() - cached.timestamp > cached.ttl) {
      this.cache.delete(key);
      return null;
    }
    
    return cached.data;
  }
}

// Usage
const apiCache = new APICache();
const cacheKey = `weather_${lat}_${lng}`;
let weatherData = apiCache.get(cacheKey);

if (!weatherData) {
  weatherData = await fetchWeatherData(lat, lng);
  apiCache.set(cacheKey, weatherData, 300000); // Cache for 5 minutes
}
```

## 🔐 Security Best Practices

### API Key Protection
```typescript
// ✅ Good: Environment variables
const apiKey = process.env.NEXT_PUBLIC_RAPIDAPI_KEY;

// ❌ Bad: Hardcoded keys
// const apiKey = 'sk-1234567890abcdef';

// ✅ Good: Validate API keys
if (!apiKey) {
  throw new Error('Weather API key not configured');
}
```

### Request Validation
```typescript
const validateCoordinates = (lat: number, lng: number): boolean => {
  return (
    lat >= -90 && lat <= 90 &&
    lng >= -180 && lng <= 180
  );
};

const fetchWeatherDataSafe = async (lat: number, lng: number) => {
  if (!validateCoordinates(lat, lng)) {
    throw new Error('Invalid coordinates provided');
  }
  
  return fetchWeatherData(lat, lng);
};
```

## 📈 Monitoring & Analytics

### API Performance Monitoring
```typescript
const monitorAPICall = async (apiType: string, operation: () => Promise<any>) => {
  const startTime = Date.now();
  let success = false;
  
  try {
    const result = await operation();
    success = true;
    return result;
  } catch (error) {
    console.error(`${apiType} API call failed:`, error);
    throw error;
  } finally {
    const duration = Date.now() - startTime;
    
    // Log metrics
    console.log(`${apiType} API call completed:`, {
      duration,
      success,
      timestamp: new Date().toISOString()
    });
    
    // Send to analytics service if available
    // analytics.track('api_call', { apiType, duration, success });
  }
};
```

This comprehensive API documentation provides all the necessary information for implementing and maintaining the API integrations in the Tourist Safety Platform.