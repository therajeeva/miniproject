'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Shield, AlertTriangle, TrendingUp, TrendingDown, Minus, BarChart3, MapPin } from 'lucide-react';

interface CrimeStatistics {
  totalIncidents: number;
  crimeTypes: { [key: string]: number };
  severityDistribution: { [key: string]: number };
  recentIncidents: Array<{
    incident_id: string;
    incident_date: string;
    incident_type_primary: string;
    latitude: number;
    longitude: number;
    address: string;
  }>;
  averageSafetyScore: number;
  trendDirection: 'increasing' | 'decreasing' | 'stable';
}

interface CrimeStatsWidgetProps {
  location?: { lat: number; lng: number };
  className?: string;
  onCrimeTypeFilter?: (crimeType: string) => void;
}

const CrimeStatsWidget: React.FC<CrimeStatsWidgetProps> = ({ 
  location, 
  className = '',
  onCrimeTypeFilter 
}) => {
  const [crimeStats, setCrimeStats] = useState<CrimeStatistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTimeframe, setSelectedTimeframe] = useState<'24h' | '7d' | '30d'>('7d');

  // Crime API configuration
  const CRIME_API_KEY = 'k3RAzKN1Ag14xTPlculT39RZb38LGgsG8n27ZycG';
  const CRIME_API_HOST = 'crimeometer.p.rapidapi.com';

  const fetchCrimeStats = useCallback(async (lat: number, lng: number) => {
    try {
      setLoading(true);
      setError(null);

      // Calculate date range based on selected timeframe
      const endDate = new Date();
      const startDate = new Date();
      
      switch (selectedTimeframe) {
        case '24h':
          startDate.setDate(endDate.getDate() - 1);
          break;
        case '7d':
          startDate.setDate(endDate.getDate() - 7);
          break;
        case '30d':
          startDate.setDate(endDate.getDate() - 30);
          break;
      }

      const response = await fetch(
        `https://${CRIME_API_HOST}/raw-data?lat=${lat}&lon=${lng}&distance=2mi&datetime_ini=${startDate.toISOString().split('T')[0]}&datetime_end=${endDate.toISOString().split('T')[0]}`,
        {
          method: 'GET',
          headers: {
            'x-api-key': CRIME_API_KEY,
            'x-rapidapi-host': CRIME_API_HOST,
            'x-rapidapi-key': CRIME_API_KEY
          }
        }
      );

      if (!response.ok) {
        throw new Error(`Crime API error: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.status === 'success' && data.data?.incidents) {
        const processedStats = processCrimeData(data.data.incidents);
        setCrimeStats(processedStats);
      } else {
        // Generate mock data for demo
        setCrimeStats(generateMockCrimeStats());
      }

    } catch (err) {
      console.error('Failed to fetch crime statistics:', err);
      setError('Unable to fetch crime data');
      setCrimeStats(generateMockCrimeStats());
    } finally {
      setLoading(false);
    }
  }, [selectedTimeframe]);

  const processCrimeData = (incidents: Array<{
    incident_id: string;
    incident_date: string;
    incident_type_primary: string;
    latitude: number;
    longitude: number;
    address: string;
  }>): CrimeStatistics => {
    const crimeTypes: { [key: string]: number } = {};
    const severityDistribution = { low: 0, medium: 0, high: 0, critical: 0 };

    incidents.forEach(incident => {
      const crimeType = incident.incident_type_primary;
      crimeTypes[crimeType] = (crimeTypes[crimeType] || 0) + 1;

      // Categorize severity
      if (['HOMICIDE', 'SEXUAL ASSAULT'].includes(crimeType.toUpperCase())) {
        severityDistribution.critical++;
      } else if (['ROBBERY', 'ASSAULT', 'BURGLARY'].includes(crimeType.toUpperCase())) {
        severityDistribution.high++;
      } else if (['THEFT', 'BATTERY', 'MOTOR VEHICLE THEFT'].includes(crimeType.toUpperCase())) {
        severityDistribution.medium++;
      } else {
        severityDistribution.low++;
      }
    });

    const totalIncidents = incidents.length;
    const averageSafetyScore = Math.max(10, 100 - (totalIncidents * 2));

    // Simplified trend calculation
    const recentHalf = incidents.slice(0, Math.floor(incidents.length / 2));
    const olderHalf = incidents.slice(Math.floor(incidents.length / 2));
    
    const trendDirection: 'increasing' | 'decreasing' | 'stable' = 
      recentHalf.length > olderHalf.length * 1.2 ? 'increasing' :
      recentHalf.length < olderHalf.length * 0.8 ? 'decreasing' : 'stable';

    return {
      totalIncidents,
      crimeTypes,
      severityDistribution,
      recentIncidents: incidents.slice(0, 5),
      averageSafetyScore,
      trendDirection
    };
  };

  const generateMockCrimeStats = (): CrimeStatistics => {
    const mockCrimeTypes = {
      'THEFT': 12 + Math.floor(Math.random() * 8),
      'BURGLARY': 5 + Math.floor(Math.random() * 5),
      'ASSAULT': 3 + Math.floor(Math.random() * 4),
      'VANDALISM': 8 + Math.floor(Math.random() * 6),
      'DRUG ACTIVITY': 4 + Math.floor(Math.random() * 3)
    };

    const totalIncidents = Object.values(mockCrimeTypes).reduce((sum, count) => sum + count, 0);
    
    return {
      totalIncidents,
      crimeTypes: mockCrimeTypes,
      severityDistribution: { low: 15, medium: 10, high: 6, critical: 2 },
      recentIncidents: [
        {
          incident_id: '1',
          incident_date: new Date().toISOString(),
          incident_type_primary: 'THEFT',
          latitude: 28.6139,
          longitude: 77.2090,
          address: 'Mock Address 1'
        }
      ],
      averageSafetyScore: 65 + Math.floor(Math.random() * 20),
      trendDirection: (['increasing', 'decreasing', 'stable'] as const)[Math.floor(Math.random() * 3)]
    };
  };

  useEffect(() => {
    const getCrimeStats = async () => {
      if (location) {
        await fetchCrimeStats(location.lat, location.lng);
      } else {
        // Use default location (Delhi) if no location provided
        await fetchCrimeStats(28.6139, 77.2090);
      }
    };
    
    getCrimeStats();
  }, [location, selectedTimeframe, fetchCrimeStats]);

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'increasing':
        return <TrendingUp className="w-5 h-5 text-red-400" />;
      case 'decreasing':
        return <TrendingDown className="w-5 h-5 text-green-400" />;
      default:
        return <Minus className="w-5 h-5 text-yellow-400" />;
    }
  };

  const getSafetyScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-400';
    if (score >= 60) return 'text-yellow-400';
    if (score >= 40) return 'text-orange-400';
    return 'text-red-400';
  };

  const getSafetyScoreGradient = (score: number) => {
    if (score >= 80) return 'from-green-900/40 via-emerald-900/40 to-green-900/40 border-green-500/30';
    if (score >= 60) return 'from-yellow-900/40 via-amber-900/40 to-yellow-900/40 border-yellow-500/30';
    if (score >= 40) return 'from-orange-900/40 via-amber-900/40 to-orange-900/40 border-orange-500/30';
    return 'from-red-900/40 via-rose-900/40 to-red-900/40 border-red-500/30';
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

  if (error || !crimeStats) {
    return (
      <div className={`bg-gradient-to-br from-red-900/40 via-red-800/40 to-red-900/40 backdrop-blur-md border border-red-500/30 rounded-2xl p-6 ${className}`}>
        <div className="text-center">
          <AlertTriangle className="w-8 h-8 text-red-400 mx-auto mb-2" />
          <p className="text-red-300 text-sm">Crime Data Unavailable</p>
        </div>
      </div>
    );
  }

  const topCrimeTypes = Object.entries(crimeStats.crimeTypes)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 3);

  return (
    <div className={`bg-gradient-to-br ${getSafetyScoreGradient(crimeStats.averageSafetyScore)} backdrop-blur-md border rounded-2xl p-6 shadow-xl ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-gradient-to-br from-red-500/20 to-orange-500/20 rounded-xl">
            <Shield className="w-6 h-6 text-red-400" />
          </div>
          <div>
            <h3 className="text-white font-bold text-lg">Crime Statistics</h3>
            <p className="text-gray-300 text-sm">Local area analysis</p>
          </div>
        </div>
        
        {/* Timeframe Selector */}
        <div className="flex bg-black/20 rounded-lg p-1">
          {(['24h', '7d', '30d'] as const).map((timeframe) => (
            <button
              key={timeframe}
              onClick={() => setSelectedTimeframe(timeframe)}
              className={`px-3 py-1 rounded text-xs font-medium transition-all ${
                selectedTimeframe === timeframe
                  ? 'bg-white/20 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {timeframe}
            </button>
          ))}
        </div>
      </div>

      {/* Safety Score */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-gray-300 text-sm font-medium">Safety Score</span>
          <div className="flex items-center space-x-2">
            {getTrendIcon(crimeStats.trendDirection)}
            <span className="text-xs text-gray-400 capitalize">{crimeStats.trendDirection}</span>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <div className="flex-1 bg-black/30 rounded-full h-2">
            <div 
              className={`h-2 rounded-full bg-gradient-to-r ${
                crimeStats.averageSafetyScore >= 80 ? 'from-green-500 to-emerald-500' :
                crimeStats.averageSafetyScore >= 60 ? 'from-yellow-500 to-amber-500' :
                crimeStats.averageSafetyScore >= 40 ? 'from-orange-500 to-red-500' :
                'from-red-500 to-red-600'
              }`}
              style={{ width: `${crimeStats.averageSafetyScore}%` }}
            ></div>
          </div>
          <span className={`text-xl font-bold ${getSafetyScoreColor(crimeStats.averageSafetyScore)}`}>
            {crimeStats.averageSafetyScore}
          </span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="bg-black/20 rounded-lg p-3 text-center">
          <BarChart3 className="w-5 h-5 text-blue-400 mx-auto mb-1" />
          <p className="text-2xl font-bold text-white">{crimeStats.totalIncidents}</p>
          <p className="text-xs text-gray-400">Total Incidents</p>
        </div>
        <div className="bg-black/20 rounded-lg p-3 text-center">
          <MapPin className="w-5 h-5 text-purple-400 mx-auto mb-1" />
          <p className="text-2xl font-bold text-white">{Object.keys(crimeStats.crimeTypes).length}</p>
          <p className="text-xs text-gray-400">Crime Types</p>
        </div>
      </div>

      {/* Top Crime Types */}
      <div>
        <h4 className="text-white font-semibold text-sm mb-3">Most Common</h4>
        <div className="space-y-2">
          {topCrimeTypes.map(([crimeType, count], index) => (
            <div 
              key={crimeType}
              className="flex items-center justify-between p-2 bg-black/20 rounded-lg hover:bg-black/30 transition-colors cursor-pointer"
              onClick={() => onCrimeTypeFilter && onCrimeTypeFilter(crimeType)}
            >
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${
                  index === 0 ? 'bg-red-400' :
                  index === 1 ? 'bg-orange-400' : 'bg-yellow-400'
                }`}></div>
                <span className="text-gray-300 text-sm capitalize">
                  {crimeType.toLowerCase().replace('_', ' ')}
                </span>
              </div>
              <span className="text-white font-medium text-sm">{count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="mt-4 pt-4 border-t border-white/20">
        <p className="text-xs text-gray-400 text-center">
          Data from last {selectedTimeframe} • Click crime types to filter map
        </p>
      </div>
    </div>
  );
};

export default CrimeStatsWidget;