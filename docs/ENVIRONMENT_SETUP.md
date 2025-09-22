# 🔧 Environment Configuration Guide

## Overview
This guide explains how to set up environment variables and configuration for the Tourist Safety Platform.

## 📝 Environment Variables Setup

### 1. Create Environment Files

Create the following files in your `frontend/` directory:

#### `.env.local` (for local development)
```bash
# Weather API Configuration (RapidAPI)
NEXT_PUBLIC_RAPIDAPI_KEY=your_rapidapi_key_here
NEXT_PUBLIC_WEATHER_API_HOST=open-weather13.p.rapidapi.com

# Crime Data API (Crimeometer)
NEXT_PUBLIC_CRIMEOMETER_API_KEY=your_crimeometer_key_here

# Court Case API (Optional - configure based on available API)
NEXT_PUBLIC_COURT_API_ENDPOINT=your_court_api_endpoint
NEXT_PUBLIC_COURT_API_KEY=your_court_api_key

# Application Configuration
NEXT_PUBLIC_APP_NAME=Tourist Safety Platform
NEXT_PUBLIC_DEFAULT_LAT=28.6139
NEXT_PUBLIC_DEFAULT_LNG=77.2090
NEXT_PUBLIC_DEFAULT_ZOOM=13

# Feature Flags
NEXT_PUBLIC_ENABLE_GEOFENCING=true
NEXT_PUBLIC_ENABLE_WEATHER_ALERTS=true
NEXT_PUBLIC_ENABLE_CRIME_DATA=true
NEXT_PUBLIC_ENABLE_COURT_DATA=false
```

#### `.env.example` (template for others)
```bash
# Copy this file to .env.local and fill in your actual API keys

# Weather API Configuration (RapidAPI)
NEXT_PUBLIC_RAPIDAPI_KEY=your_rapidapi_key_here
NEXT_PUBLIC_WEATHER_API_HOST=open-weather13.p.rapidapi.com

# Crime Data API (Crimeometer)
NEXT_PUBLIC_CRIMEOMETER_API_KEY=your_crimeometer_key_here

# Court Case API (Optional)
NEXT_PUBLIC_COURT_API_ENDPOINT=your_court_api_endpoint
NEXT_PUBLIC_COURT_API_KEY=your_court_api_key

# Application Configuration
NEXT_PUBLIC_APP_NAME=Tourist Safety Platform
NEXT_PUBLIC_DEFAULT_LAT=28.6139
NEXT_PUBLIC_DEFAULT_LNG=77.2090
NEXT_PUBLIC_DEFAULT_ZOOM=13

# Feature Flags
NEXT_PUBLIC_ENABLE_GEOFENCING=true
NEXT_PUBLIC_ENABLE_WEATHER_ALERTS=true
NEXT_PUBLIC_ENABLE_CRIME_DATA=true
NEXT_PUBLIC_ENABLE_COURT_DATA=false
```

## 🔑 API Keys Setup Guide

### 1. Weather API (RapidAPI)

#### Step 1: Create RapidAPI Account
1. Visit [RapidAPI](https://rapidapi.com/)
2. Sign up for a free account
3. Navigate to the dashboard

#### Step 2: Subscribe to OpenWeather API
1. Search for "OpenWeather" in the API marketplace
2. Choose the "OpenWeatherMap" API
3. Subscribe to the free tier (usually includes 1000 requests/month)
4. Copy your API key from the dashboard

#### Step 3: Configure Environment
```bash
NEXT_PUBLIC_RAPIDAPI_KEY=your_actual_rapidapi_key
NEXT_PUBLIC_WEATHER_API_HOST=open-weather13.p.rapidapi.com
```

### 2. Crime Data API (Crimeometer)

#### Step 1: Create Crimeometer Account
1. Visit [Crimeometer](https://www.crimeometer.com/)
2. Sign up for an API account
3. Choose the appropriate plan (free tier available)

#### Step 2: Get API Key
1. Access your dashboard
2. Generate an API key
3. Note the rate limits for your plan

#### Step 3: Configure Environment
```bash
NEXT_PUBLIC_CRIMEOMETER_API_KEY=your_crimeometer_api_key
```

### 3. Court Case API (Optional)

Since court case APIs vary by jurisdiction, you'll need to:
1. Contact your local court system's IT department
2. Check for public API availability
3. Obtain proper authorization and API keys
4. Configure based on their documentation

## 🏗️ Deployment Environment Setup

### Vercel Deployment
1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Import your GitHub repository
3. Go to Project Settings → Environment Variables
4. Add all environment variables from your `.env.local`

### Netlify Deployment
1. Go to [Netlify Dashboard](https://app.netlify.com/)
2. Deploy from GitHub
3. Go to Site Settings → Environment Variables
4. Add all required environment variables

### Docker Deployment
Create a `docker-compose.yml`:
```yaml
version: '3.8'
services:
  tourist-safety:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_RAPIDAPI_KEY=${RAPIDAPI_KEY}
      - NEXT_PUBLIC_WEATHER_API_HOST=open-weather13.p.rapidapi.com
      - NEXT_PUBLIC_CRIMEOMETER_API_KEY=${CRIMEOMETER_KEY}
      # Add other environment variables as needed
```

## 🔒 Security Best Practices

### Environment Variable Security
```bash
# ✅ DO: Use NEXT_PUBLIC_ prefix for client-side variables
NEXT_PUBLIC_API_KEY=your_key

# ❌ DON'T: Use private keys on client-side
SECRET_API_KEY=your_secret  # This would be exposed

# ✅ DO: Use different keys for different environments
NEXT_PUBLIC_RAPIDAPI_KEY_DEV=dev_key
NEXT_PUBLIC_RAPIDAPI_KEY_PROD=prod_key
```

### Key Rotation Strategy
1. **Regular Rotation**: Change API keys every 90 days
2. **Emergency Rotation**: Have a process for immediate key changes
3. **Monitoring**: Track API usage for unusual patterns
4. **Backup Keys**: Keep secondary keys ready for emergencies

## 🧪 Testing Configuration

### Test Environment Variables
Create `.env.test`:
```bash
# Test environment - use mock data
NEXT_PUBLIC_RAPIDAPI_KEY=test_key
NEXT_PUBLIC_WEATHER_API_HOST=mock.weather.api
NEXT_PUBLIC_CRIMEOMETER_API_KEY=test_key

# Enable mock modes
NEXT_PUBLIC_USE_MOCK_WEATHER=true
NEXT_PUBLIC_USE_MOCK_CRIME=true
NEXT_PUBLIC_USE_MOCK_COURT=true
```

### Development vs Production
```bash
# Development
NODE_ENV=development
NEXT_PUBLIC_API_DEBUG=true
NEXT_PUBLIC_ENABLE_CONSOLE_LOGS=true

# Production
NODE_ENV=production
NEXT_PUBLIC_API_DEBUG=false
NEXT_PUBLIC_ENABLE_CONSOLE_LOGS=false
```

## 🔍 Troubleshooting

### Common Issues

#### 1. API Key Not Working
```bash
# Check if key is loaded
console.log('API Key loaded:', !!process.env.NEXT_PUBLIC_RAPIDAPI_KEY);

# Verify environment file location
# Make sure .env.local is in the frontend/ directory
```

#### 2. CORS Issues
```javascript
// Check if API endpoint allows your domain
// Most APIs require domain registration for production
```

#### 3. Rate Limiting
```javascript
// Monitor API usage
// Implement caching to reduce requests
// Consider upgrading API plans if needed
```

### Debug Environment Loading
```javascript
// Add to your component for debugging
useEffect(() => {
  console.log('Environment Debug:', {
    rapidApiKey: !!process.env.NEXT_PUBLIC_RAPIDAPI_KEY,
    weatherHost: process.env.NEXT_PUBLIC_WEATHER_API_HOST,
    crimeKey: !!process.env.NEXT_PUBLIC_CRIMEOMETER_API_KEY,
    nodeEnv: process.env.NODE_ENV,
  });
}, []);
```

## 📋 Environment Checklist

Before deploying, ensure:

- [ ] All required API keys are obtained
- [ ] Environment files are created and configured
- [ ] API keys are tested and working
- [ ] Production environment variables are set
- [ ] Sensitive data is not committed to Git
- [ ] .env.local is in .gitignore
- [ ] Feature flags are configured appropriately
- [ ] Rate limits are understood and planned for
- [ ] Monitoring is set up for API usage
- [ ] Backup/fallback strategies are implemented

## 🚀 Quick Setup Script

Create a setup script for new developers:

```bash
#!/bin/bash
# setup.sh

echo "Setting up Tourist Safety Platform..."

# Copy environment template
cp frontend/.env.example frontend/.env.local

echo "Environment template created!"
echo "Please edit frontend/.env.local with your actual API keys"
echo ""
echo "Required API keys:"
echo "1. RapidAPI key for weather data"
echo "2. Crimeometer API key for crime data"
echo "3. (Optional) Court case API credentials"
echo ""
echo "After updating .env.local, run:"
echo "cd frontend && npm install && npm run dev"
```

This comprehensive environment configuration guide ensures proper setup and security for your Tourist Safety Platform deployment.