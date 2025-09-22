# 🛡️ Tourist Safety Platform

A comprehensive real-time tourist safety platform that provides intelligent risk assessment, geofencing capabilities, and multi-layered safety monitoring through weather, crime, and court case data integration.

![Platform Overview](https://img.shields.io/badge/Platform-Tourist%20Safety-blue)
![Tech Stack](https://img.shields.io/badge/Tech-Next.js%20%7C%20TypeScript%20%7C%20Leaflet-green)
![API Integration](https://img.shields.io/badge/APIs-Weather%20%7C%20Crime%20%7C%20Court-orange)

## 🌟 Features Overview

### 🗺️ **Real-Time Interactive Map**
- **Interactive Leaflet-based mapping** with real-time location tracking
- **Risk zone visualization** with color-coded danger levels
- **Multi-layered data overlay** (weather, crime, court cases)
- **Dynamic zoom and pan** with responsive design

### 🌤️ **Weather-Based Safety Alerts**
- **Real-time weather data** integration via RapidAPI
- **Condition-based risk assessment** (storms, extreme temperatures, poor visibility)
- **Severity scoring system** (Low, Medium, High, Extreme)
- **Weather icons and visual indicators**
- **Automatic fallback** to mock data for demos

### 🚨 **Crime Data Integration**
- **Live crime statistics** via Crimeometer API
- **Crime type categorization** (violent, property, drug-related)
- **Risk level calculation** based on crime density
- **Visual crime hotspot mapping**
- **Real-time crime incident tracking**

### ⚖️ **Court Case Data Analysis**
- **Legal case data integration** for area assessment
- **Case severity analysis** and risk scoring
- **Court case density mapping**
- **Legal safety indicators**

### 🔒 **Advanced Geofencing System**
- **Admin interface** for creating restricted areas
- **Polygon and circle drawing tools** for area definition
- **Real-time violation detection** using point-in-polygon algorithms
- **Automated alerts** when tourists enter restricted zones
- **Visual boundary indicators** on tourist maps
- **Customizable restriction types** (danger zones, private property, etc.)

### 👮 **Dual Dashboard System**
- **Tourist Portal**: Real-time safety information and navigation
- **Police/Admin Portal**: Area management and monitoring tools
- **Role-based access control**
- **Responsive design** for mobile and desktop

### 🎯 **AI-Powered Risk Assessment**
- **Multi-factor risk scoring** combining weather, crime, and legal data
- **Dynamic risk level calculation**
- **Intelligent alert thresholds**
- **Predictive safety recommendations**

## 🏗️ Technical Architecture

### **Frontend Stack**
- **Framework**: Next.js 15.5.3 with TypeScript
- **Styling**: Tailwind CSS with responsive design
- **Mapping**: Leaflet with React-Leaflet integration
- **Icons**: Lucide React for consistent iconography
- **Animations**: Framer Motion for smooth transitions

### **Backend Integration**
- **Weather API**: RapidAPI OpenWeather integration
- **Crime API**: Crimeometer real-time crime data
- **Court API**: Custom court case data processing
- **Geofencing**: Real-time polygon/circle boundary checking

### **Data Management**
- **State Management**: React hooks with TypeScript interfaces
- **Local Storage**: Geofencing data persistence
- **API Caching**: Optimized data fetching strategies
- **Error Handling**: Comprehensive fallback systems

## 🚀 Quick Start

### Prerequisites
```bash
Node.js (v18 or higher)
npm or yarn package manager
RapidAPI account for weather data
Crimeometer API key
```

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/your-username/tourist-safety-platform.git
cd tourist-safety-platform
```

2. **Install dependencies**
```bash
# Install root dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
```

3. **Environment Setup**
Create `.env.local` in the frontend directory:
```env
# Weather API (RapidAPI)
NEXT_PUBLIC_RAPIDAPI_KEY=your_rapidapi_key_here
NEXT_PUBLIC_WEATHER_API_HOST=open-weather13.p.rapidapi.com

# Crime API (Crimeometer)
NEXT_PUBLIC_CRIMEOMETER_API_KEY=your_crimeometer_key_here

# Court Case API (if available)
NEXT_PUBLIC_COURT_API_ENDPOINT=your_court_api_endpoint
NEXT_PUBLIC_COURT_API_KEY=your_court_api_key
```

4. **Run the development server**
```bash
cd frontend
npm run dev
```

5. **Access the application**
- **Tourist Portal**: http://localhost:3000
- **Admin Dashboard**: http://localhost:3000/admin
- **Geofencing Admin**: http://localhost:3000/admin/geofencing

## 🛠️ Feature Implementation Guide

### 1. **Setting Up the Map Component**
```typescript
// Core mapping setup with Leaflet
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';

const RealTimeMap = () => {
  return (
    <MapContainer
      center={[28.6139, 77.2090]} // Delhi coordinates
      zoom={13}
      className="w-full h-96"
    >
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {/* Add your markers and overlays here */}
    </MapContainer>
  );
};
```

### 2. **Weather Integration**
```typescript
// Weather data fetching
const fetchWeatherData = async (lat: number, lng: number) => {
  const response = await fetch(
    `https://open-weather13.p.rapidapi.com/city/latlon/${lat}/${lng}`,
    {
      headers: {
        'X-RapidAPI-Key': process.env.NEXT_PUBLIC_RAPIDAPI_KEY,
        'X-RapidAPI-Host': 'open-weather13.p.rapidapi.com',
      },
    }
  );
  return response.json();
};
```

### 3. **Geofencing Implementation**
```typescript
// Point-in-polygon detection
const isPointInPolygon = (point: LatLngExpression, polygon: LatLngExpression[]): boolean => {
  const x = typeof point === 'object' && 'lat' in point ? point.lat : point[0];
  const y = typeof point === 'object' && 'lng' in point ? point.lng : point[1];
  
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = typeof polygon[i] === 'object' && 'lat' in polygon[i] ? polygon[i].lat : polygon[i][0];
    const yi = typeof polygon[i] === 'object' && 'lng' in polygon[i] ? polygon[i].lng : polygon[i][1];
    const xj = typeof polygon[j] === 'object' && 'lat' in polygon[j] ? polygon[j].lat : polygon[j][0];
    const yj = typeof polygon[j] === 'object' && 'lng' in polygon[j] ? polygon[j].lng : polygon[j][1];
    
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) {
      inside = !inside;
    }
  }
  return inside;
};
```

### 4. **Crime Data Integration**
```typescript
// Crime statistics fetching
const fetchCrimeData = async (lat: number, lng: number) => {
  const response = await fetch(
    `https://api.crimeometer.com/v1/incidents/stats?lat=${lat}&lon=${lng}&distance=1mi&datetime_ini=2024-01-01&datetime_end=2024-12-31`,
    {
      headers: {
        'x-api-key': process.env.NEXT_PUBLIC_CRIMEOMETER_API_KEY,
      },
    }
  );
  return response.json();
};
```

## 📁 Project Structure

```
tourist-safety-platform/
├── frontend/
│   ├── src/
│   │   ├── app/                    # Next.js 13+ app directory
│   │   │   ├── admin/             # Admin dashboard pages
│   │   │   │   ├── geofencing/    # Geofencing management
│   │   │   │   └── page.tsx
│   │   │   ├── dashboard/         # Tourist dashboard
│   │   │   ├── safety-zones/      # Safety zone visualization
│   │   │   └── layout.tsx
│   │   ├── components/            # React components
│   │   │   ├── AdminGeofencing.tsx    # Admin geofencing interface
│   │   │   ├── RealTimeMap.tsx        # Main map component
│   │   │   ├── WeatherWidget.tsx      # Weather display
│   │   │   ├── Dashboard.tsx          # Tourist dashboard
│   │   │   └── PolicePortal.tsx       # Police interface
│   │   ├── types/                 # TypeScript type definitions
│   │   │   ├── geofencing.ts      # Geofencing interfaces
│   │   │   ├── weather.ts         # Weather data types
│   │   │   └── crime.ts           # Crime data types
│   │   └── utils/                 # Utility functions
├── backend/                       # Backend services (if needed)
├── docs/                         # Additional documentation
└── README.md                     # This file
```

## 🔧 Configuration

### API Keys Setup

1. **RapidAPI (Weather Data)**
   - Sign up at [RapidAPI](https://rapidapi.com/)
   - Subscribe to OpenWeather API
   - Copy your API key to environment variables

2. **Crimeometer API**
   - Register at [Crimeometer](https://www.crimeometer.com/)
   - Get your API key
   - Add to environment variables

3. **Court Case API**
   - Configure based on your local court data provider
   - Update API endpoints in environment variables

### Environment Variables
```env
# Required for weather functionality
NEXT_PUBLIC_RAPIDAPI_KEY=your_rapidapi_key_here
NEXT_PUBLIC_WEATHER_API_HOST=open-weather13.p.rapidapi.com

# Required for crime data
NEXT_PUBLIC_CRIMEOMETER_API_KEY=your_crimeometer_key_here

# Optional for court case data
NEXT_PUBLIC_COURT_API_ENDPOINT=your_court_api_endpoint
NEXT_PUBLIC_COURT_API_KEY=your_court_api_key
```

## 🚀 Deployment

### Vercel Deployment (Recommended)
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy to Vercel
vercel --prod
```

### Docker Deployment
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

### Environment Variables for Production
- Set all environment variables in your deployment platform
- Ensure API keys are properly configured
- Test all integrations before going live

## 🧪 Testing

### Running Tests
```bash
# Run unit tests
npm test

# Run integration tests
npm run test:integration

# Run e2e tests
npm run test:e2e
```

### Manual Testing Checklist
- [ ] Map loads correctly
- [ ] Weather data displays
- [ ] Crime data integration works
- [ ] Geofencing alerts trigger
- [ ] Admin interface functional
- [ ] Mobile responsiveness

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines
- Follow TypeScript best practices
- Maintain responsive design principles
- Write comprehensive tests
- Document new features
- Follow existing code style

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Open an issue on GitHub
- Check the documentation
- Review the implementation guide

## 🚀 Future Enhancements

- [ ] **Machine Learning Integration**: Predictive risk modeling
- [ ] **IoT Sensor Integration**: Real-time environmental monitoring
- [ ] **Social Media Analysis**: Crowd-sourced safety reports
- [ ] **Multi-language Support**: International tourist accessibility
- [ ] **Offline Mode**: Cached safety data for areas with poor connectivity
- [ ] **Emergency Services Integration**: Direct connection to local emergency services

---

**Built with ❤️ for tourist safety and security**

*This platform aims to make travel safer through intelligent data integration and real-time monitoring.*