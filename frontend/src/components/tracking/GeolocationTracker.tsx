'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Navigation, Shield, AlertTriangle, Users, Activity } from 'lucide-react';

interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: Date;
  speed?: number;
  heading?: number;
}

interface GeolocationTrackerProps {
  onLocationUpdate?: (location: LocationData) => void;
}

export default function GeolocationTracker({ onLocationUpdate }: GeolocationTrackerProps) {
  const [location, setLocation] = useState<LocationData | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [error, setError] = useState<string>('');
  const [permission, setPermission] = useState<PermissionState | 'unknown'>('unknown');
  const [watchId, setWatchId] = useState<number | null>(null);

  // Check geolocation permission
  useEffect(() => {
    const checkPermission = async () => {
      if ('permissions' in navigator) {
        try {
          const result = await navigator.permissions.query({ name: 'geolocation' });
          setPermission(result.state);
          
          result.addEventListener('change', () => {
            setPermission(result.state);
          });
        } catch (error) {
          console.log('Permission API not supported');
        }
      }
    };

    checkPermission();
  }, []);

  // Start real-time location tracking
  const startTracking = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser');
      return;
    }

    setError('');
    setIsTracking(true);

    const options: PositionOptions = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 5000 // Cache for 5 seconds
    };

    const successCallback = (position: GeolocationPosition) => {
      const newLocation: LocationData = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        timestamp: new Date(),
        speed: position.coords.speed || undefined,
        heading: position.coords.heading || undefined
      };

      setLocation(newLocation);
      onLocationUpdate?.(newLocation);

      // Send to backend for real-time tracking
      sendLocationToBackend(newLocation);
    };

    const errorCallback = (error: GeolocationPositionError) => {
      let errorMessage = '';
      switch (error.code) {
        case error.PERMISSION_DENIED:
          errorMessage = 'Location access denied by user';
          break;
        case error.POSITION_UNAVAILABLE:
          errorMessage = 'Location information unavailable';
          break;
        case error.TIMEOUT:
          errorMessage = 'Location request timed out';
          break;
        default:
          errorMessage = 'Unknown error occurred';
      }
      setError(errorMessage);
      setIsTracking(false);
    };

    // Start watching position
    const id = navigator.geolocation.watchPosition(
      successCallback,
      errorCallback,
      options
    );

    setWatchId(id);
  };

  // Stop tracking
  const stopTracking = () => {
    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId);
      setWatchId(null);
    }
    setIsTracking(false);
  };

  // Send location to backend
  const sendLocationToBackend = async (locationData: LocationData) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await fetch('http://localhost:5000/api/location/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          latitude: locationData.latitude,
          longitude: locationData.longitude,
          accuracy: locationData.accuracy,
          speed: locationData.speed,
          heading: locationData.heading,
          timestamp: locationData.timestamp
        })
      });

      if (!response.ok) {
        console.error('Failed to send location to backend');
      }
    } catch (error) {
      console.error('Error sending location:', error);
    }
  };

  // Get current location once
  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser');
      return;
    }

    setError('');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const newLocation: LocationData = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: new Date(),
          speed: position.coords.speed || undefined,
          heading: position.coords.heading || undefined
        };

        setLocation(newLocation);
        onLocationUpdate?.(newLocation);
        sendLocationToBackend(newLocation);
      },
      (error) => {
        let errorMessage = '';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Location access denied by user';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Location information unavailable';
            break;
          case error.TIMEOUT:
            errorMessage = 'Location request timed out';
            break;
          default:
            errorMessage = 'Unknown error occurred';
        }
        setError(errorMessage);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 5000
      }
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-white flex items-center">
          <Navigation className="w-5 h-5 mr-2" />
          Live GPS Tracking
        </h3>
        <div className={`flex items-center space-x-2 ${
          isTracking ? 'text-green-400' : 'text-gray-400'
        }`}>
          <div className={`w-2 h-2 rounded-full ${
            isTracking ? 'bg-green-400 animate-pulse' : 'bg-gray-400'
          }`} />
          <span className="text-sm">
            {isTracking ? 'Tracking' : 'Stopped'}
          </span>
        </div>
      </div>

      {/* Permission Status */}
      {permission !== 'unknown' && (
        <div className={`mb-4 p-3 rounded-lg ${
          permission === 'granted' ? 'bg-green-500/20 border border-green-500/30' :
          permission === 'denied' ? 'bg-red-500/20 border border-red-500/30' :
          'bg-yellow-500/20 border border-yellow-500/30'
        }`}>
          <div className="flex items-center space-x-2">
            <Shield className={`w-4 h-4 ${
              permission === 'granted' ? 'text-green-400' :
              permission === 'denied' ? 'text-red-400' :
              'text-yellow-400'
            }`} />
            <span className={`text-sm ${
              permission === 'granted' ? 'text-green-300' :
              permission === 'denied' ? 'text-red-300' :
              'text-yellow-300'
            }`}>
              Location Permission: {permission}
            </span>
          </div>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="mb-4 p-4 bg-red-500/20 border border-red-500/30 rounded-lg flex items-center space-x-3"
        >
          <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
          <span className="text-red-200 text-sm">{error}</span>
        </motion.div>
      )}

      {/* Location Display */}
      {location && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-6 space-y-3"
        >
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/5 rounded-lg p-3">
              <div className="flex items-center space-x-2 mb-1">
                <MapPin className="w-4 h-4 text-blue-400" />
                <span className="text-gray-300 text-sm">Latitude</span>
              </div>
              <span className="text-white font-mono text-sm">
                {location.latitude.toFixed(6)}
              </span>
            </div>
            <div className="bg-white/5 rounded-lg p-3">
              <div className="flex items-center space-x-2 mb-1">
                <MapPin className="w-4 h-4 text-blue-400" />
                <span className="text-gray-300 text-sm">Longitude</span>
              </div>
              <span className="text-white font-mono text-sm">
                {location.longitude.toFixed(6)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white/5 rounded-lg p-3">
              <div className="flex items-center space-x-2 mb-1">
                <Activity className="w-3 h-3 text-green-400" />
                <span className="text-gray-300 text-xs">Accuracy</span>
              </div>
              <span className="text-white text-sm">
                ±{location.accuracy.toFixed(0)}m
              </span>
            </div>
            {location.speed && (
              <div className="bg-white/5 rounded-lg p-3">
                <div className="flex items-center space-x-2 mb-1">
                  <Navigation className="w-3 h-3 text-purple-400" />
                  <span className="text-gray-300 text-xs">Speed</span>
                </div>
                <span className="text-white text-sm">
                  {(location.speed * 3.6).toFixed(1)} km/h
                </span>
              </div>
            )}
            <div className="bg-white/5 rounded-lg p-3">
              <div className="flex items-center space-x-2 mb-1">
                <Users className="w-3 h-3 text-orange-400" />
                <span className="text-gray-300 text-xs">Updated</span>
              </div>
              <span className="text-white text-sm">
                {location.timestamp.toLocaleTimeString()}
              </span>
            </div>
          </div>
        </motion.div>
      )}

      {/* Control Buttons */}
      <div className="flex space-x-3">
        <motion.button
          onClick={getCurrentLocation}
          disabled={isTracking}
          className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white py-2 px-4 rounded-lg font-medium transition-colors flex items-center justify-center space-x-2"
          whileHover={{ scale: isTracking ? 1 : 1.02 }}
          whileTap={{ scale: isTracking ? 1 : 0.98 }}
        >
          <MapPin className="w-4 h-4" />
          <span>Get Current Location</span>
        </motion.button>

        <motion.button
          onClick={isTracking ? stopTracking : startTracking}
          className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors flex items-center justify-center space-x-2 ${
            isTracking 
              ? 'bg-red-600 hover:bg-red-700 text-white' 
              : 'bg-green-600 hover:bg-green-700 text-white'
          }`}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <Navigation className="w-4 h-4" />
          <span>{isTracking ? 'Stop Tracking' : 'Start Live Tracking'}</span>
        </motion.button>
      </div>

      {/* Real-time Status */}
      {isTracking && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mt-4 p-3 bg-green-500/10 border border-green-500/20 rounded-lg"
        >
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            <span className="text-green-300 text-sm">
              Real-time tracking active - Location updating every 5 seconds
            </span>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}