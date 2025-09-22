'use client';

import React, { useState, useEffect } from 'react';
import { Cloud, CloudRain, Sun, Snowflake, Wind, Eye, Thermometer, AlertTriangle } from 'lucide-react';

interface WeatherData {
  temperature: number;
  condition: string;
  windSpeed: number;
  visibility: number;
  humidity: number;
  description: string;
  severity: 'safe' | 'caution' | 'warning' | 'danger';
}

interface WeatherWidgetProps {
  location?: { lat: number; lng: number };
  className?: string;
}

const WeatherWidget: React.FC<WeatherWidgetProps> = ({ location, className = '' }) => {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Weather API configuration
  const RAPIDAPI_KEY = 'YOUR_RAPIDAPI_KEY_HERE'; // Replace with your actual key
  const WEATHER_API_HOST = 'open-weather13.p.rapidapi.com';

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const processWeatherData = (data: any): WeatherData => {
    const temp = data.main?.temp || 25;
    const condition = data.weather?.[0]?.main || 'Clear';
    const windSpeed = data.wind?.speed || 5;
    const visibility = data.visibility || 10000;
    const humidity = data.main?.humidity || 60;
    const description = data.weather?.[0]?.description || 'Clear sky';

    // Determine severity based on conditions
    let severity: WeatherData['severity'] = 'safe';
    
    if (condition === 'Thunderstorm' || windSpeed > 15 || visibility < 1000) {
      severity = 'danger';
    } else if (condition === 'Rain' || condition === 'Snow' || windSpeed > 10 || temp > 40 || temp < 0) {
      severity = 'warning';
    } else if (windSpeed > 7 || temp > 35 || temp < 5 || visibility < 5000) {
      severity = 'caution';
    }

    return {
      temperature: temp,
      condition,
      windSpeed,
      visibility: visibility / 1000, // Convert to km
      humidity,
      description,
      severity
    };
  };

  const generateMockWeather = (): WeatherData => {
    const conditions = ['Clear', 'Clouds', 'Rain', 'Thunderstorm', 'Snow', 'Mist'];
    const randomCondition = conditions[Math.floor(Math.random() * conditions.length)];
    const temp = 15 + Math.random() * 25;
    const windSpeed = Math.random() * 12;
    
    let severity: WeatherData['severity'] = 'safe';
    if (randomCondition === 'Thunderstorm' || windSpeed > 10) {
      severity = 'danger';
    } else if (randomCondition === 'Rain' || randomCondition === 'Snow') {
      severity = 'warning';
    } else if (windSpeed > 6) {
      severity = 'caution';
    }

    return {
      temperature: temp,
      condition: randomCondition,
      windSpeed,
      visibility: 8 + Math.random() * 7,
      humidity: 40 + Math.random() * 40,
      description: `Mock ${randomCondition.toLowerCase()} conditions`,
      severity
    };
  };

  useEffect(() => {
    const fetchWeatherData = async (lat: number, lng: number) => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(
          `https://${WEATHER_API_HOST}/current?latitude=${lat}&longitude=${lng}&lang=EN`,
          {
            method: 'GET',
            headers: {
              'x-rapidapi-host': WEATHER_API_HOST,
              'x-rapidapi-key': RAPIDAPI_KEY
            }
          }
        );

        if (!response.ok) {
          throw new Error(`Weather API error: ${response.status}`);
        }

        const data = await response.json();
        
        // Process weather data
        const processedWeather = processWeatherData(data);
        setWeather(processedWeather);

      } catch (err) {
        console.error('Failed to fetch weather data:', err);
        setError('Unable to fetch weather data');
        
        // Fallback to mock data for demo
        setWeather(generateMockWeather());
      } finally {
        setLoading(false);
      }
    };

    if (location) {
      fetchWeatherData(location.lat, location.lng);
    } else {
      // Use default location (Delhi) if no location provided
      fetchWeatherData(28.6139, 77.2090);
    }
  }, [location]);

  const getWeatherIcon = (condition: string) => {
    switch (condition.toLowerCase()) {
      case 'thunderstorm':
        return <Cloud className="w-8 h-8 text-purple-400" />;
      case 'rain':
      case 'drizzle':
        return <CloudRain className="w-8 h-8 text-blue-400" />;
      case 'snow':
        return <Snowflake className="w-8 h-8 text-white" />;
      case 'clear':
        return <Sun className="w-8 h-8 text-yellow-400" />;
      case 'clouds':
      case 'mist':
      case 'fog':
      default:
        return <Cloud className="w-8 h-8 text-gray-400" />;
    }
  };

  const getSeverityColor = (severity: WeatherData['severity']) => {
    switch (severity) {
      case 'danger':
        return 'from-red-900/40 via-red-800/40 to-red-900/40 border-red-500/30';
      case 'warning':
        return 'from-orange-900/40 via-amber-800/40 to-orange-900/40 border-orange-500/30';
      case 'caution':
        return 'from-yellow-900/40 via-yellow-800/40 to-yellow-900/40 border-yellow-500/30';
      default:
        return 'from-green-900/40 via-emerald-800/40 to-green-900/40 border-green-500/30';
    }
  };

  const getSeverityText = (severity: WeatherData['severity']) => {
    switch (severity) {
      case 'danger':
        return 'Dangerous Conditions';
      case 'warning':
        return 'Weather Warning';
      case 'caution':
        return 'Exercise Caution';
      default:
        return 'Safe Conditions';
    }
  };

  if (loading) {
    return (
      <div className={`bg-gradient-to-br from-slate-900/40 via-gray-900/40 to-slate-900/40 backdrop-blur-md border border-slate-500/30 rounded-2xl p-6 ${className}`}>
        <div className="animate-pulse">
          <div className="w-8 h-8 bg-gray-400 rounded mb-3"></div>
          <div className="h-4 bg-gray-400 rounded w-3/4 mb-2"></div>
          <div className="h-6 bg-gray-400 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  if (error || !weather) {
    return (
      <div className={`bg-gradient-to-br from-red-900/40 via-red-800/40 to-red-900/40 backdrop-blur-md border border-red-500/30 rounded-2xl p-6 ${className}`}>
        <div className="text-center">
          <AlertTriangle className="w-8 h-8 text-red-400 mx-auto mb-2" />
          <p className="text-red-300 text-sm">Weather Unavailable</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-gradient-to-br ${getSeverityColor(weather.severity)} backdrop-blur-md border rounded-2xl p-6 shadow-xl hover:scale-105 transition-all ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <div className="p-3 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-xl">
          {getWeatherIcon(weather.condition)}
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-white">{weather.temperature.toFixed(1)}°C</p>
          <p className="text-sm text-gray-300 capitalize">{weather.condition}</p>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center space-x-2">
            <Wind className="w-4 h-4 text-blue-400" />
            <span className="text-gray-300">Wind</span>
          </div>
          <span className="text-white font-medium">{weather.windSpeed.toFixed(1)} m/s</span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center space-x-2">
            <Eye className="w-4 h-4 text-blue-400" />
            <span className="text-gray-300">Visibility</span>
          </div>
          <span className="text-white font-medium">{weather.visibility.toFixed(1)} km</span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center space-x-2">
            <Thermometer className="w-4 h-4 text-blue-400" />
            <span className="text-gray-300">Humidity</span>
          </div>
          <span className="text-white font-medium">{weather.humidity}%</span>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-white/20">
        <div className="flex items-center space-x-2">
          <div className={`w-2 h-2 rounded-full ${
            weather.severity === 'danger' ? 'bg-red-400' :
            weather.severity === 'warning' ? 'bg-orange-400' :
            weather.severity === 'caution' ? 'bg-yellow-400' :
            'bg-green-400'
          } animate-pulse`}></div>
          <span className={`text-sm font-medium ${
            weather.severity === 'danger' ? 'text-red-300' :
            weather.severity === 'warning' ? 'text-orange-300' :
            weather.severity === 'caution' ? 'text-yellow-300' :
            'text-green-300'
          }`}>
            {getSeverityText(weather.severity)}
          </span>
        </div>
        <p className="text-xs text-gray-400 mt-1 capitalize">{weather.description}</p>
      </div>
    </div>
  );
};

export default WeatherWidget;