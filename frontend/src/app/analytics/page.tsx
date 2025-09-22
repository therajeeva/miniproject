'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Navigation from '../../components/Navigation';

interface AnalyticsData {
  period: string;
  totalTourists: number;
  safeZoneVisits: number;
  dangerZoneIncidents: number;
  emergencyAlerts: number;
  responseTime: number;
  touristSatisfaction: number;
}

interface LocationData {
  name: string;
  visits: number;
  incidents: number;
  riskScore: number;
  coordinates: [number, number];
}

interface TrendData {
  date: string;
  tourists: number;
  incidents: number;
  alerts: number;
}

const AnalyticsPage: React.FC = () => {
  const [selectedPeriod, setSelectedPeriod] = useState<'day' | 'week' | 'month' | 'year'>('month');
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [locationData, setLocationData] = useState<LocationData[]>([]);
  const [trendData, setTrendData] = useState<TrendData[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simulate loading analytics data
    setTimeout(() => {
      const mockAnalytics: AnalyticsData = {
        period: selectedPeriod,
        totalTourists: selectedPeriod === 'day' ? 142 : selectedPeriod === 'week' ? 987 : selectedPeriod === 'month' ? 4234 : 51408,
        safeZoneVisits: selectedPeriod === 'day' ? 128 : selectedPeriod === 'week' ? 896 : selectedPeriod === 'month' ? 3876 : 47123,
        dangerZoneIncidents: selectedPeriod === 'day' ? 3 : selectedPeriod === 'week' ? 21 : selectedPeriod === 'month' ? 89 : 1067,
        emergencyAlerts: selectedPeriod === 'day' ? 2 : selectedPeriod === 'week' ? 14 : selectedPeriod === 'month' ? 56 : 672,
        responseTime: selectedPeriod === 'day' ? 6.2 : selectedPeriod === 'week' ? 7.8 : selectedPeriod === 'month' ? 8.4 : 9.1,
        touristSatisfaction: selectedPeriod === 'day' ? 94 : selectedPeriod === 'week' ? 92 : selectedPeriod === 'month' ? 88 : 91
      };

      const mockLocationData: LocationData[] = [
        { name: 'Shillong', visits: 1234, incidents: 12, riskScore: 15, coordinates: [25.5788, 91.8933] },
        { name: 'Tawang', visits: 567, incidents: 23, riskScore: 75, coordinates: [27.5856, 91.8573] },
        { name: 'Kaziranga', visits: 892, incidents: 18, riskScore: 45, coordinates: [26.5775, 93.1714] },
        { name: 'Guwahati', visits: 1567, incidents: 8, riskScore: 20, coordinates: [26.1445, 91.7362] },
        { name: 'Imphal', visits: 345, incidents: 15, riskScore: 60, coordinates: [24.8170, 93.9368] },
        { name: 'Kohima', visits: 289, incidents: 6, riskScore: 25, coordinates: [25.6751, 94.1086] }
      ];

      const mockTrendData: TrendData[] = Array.from({ length: 30 }, (_, i) => ({
        date: new Date(Date.now() - (29 - i) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        tourists: Math.floor(Math.random() * 200) + 100,
        incidents: Math.floor(Math.random() * 10) + 1,
        alerts: Math.floor(Math.random() * 5) + 1
      }));

      setAnalyticsData(mockAnalytics);
      setLocationData(mockLocationData);
      setTrendData(mockTrendData);
      setIsLoading(false);
    }, 1000);
  }, [selectedPeriod]);

  const getRiskColor = (riskScore: number) => {
    if (riskScore >= 70) return 'text-red-600 bg-red-100';
    if (riskScore >= 40) return 'text-orange-600 bg-orange-100';
    return 'text-green-600 bg-green-100';
  };

  const getRiskLevel = (riskScore: number) => {
    if (riskScore >= 70) return 'High Risk';
    if (riskScore >= 40) return 'Medium Risk';
    return 'Low Risk';
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Navigation />
        <main className="flex-1 flex items-center justify-center">
          <motion.div
            className="text-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <motion.div
              className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full mx-auto mb-4"
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            />
            <h2 className="text-xl font-semibold text-gray-700">Loading Analytics...</h2>
          </motion.div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Navigation />
      <main className="flex-1">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Analytics Dashboard</h1>
              <p className="text-gray-600 mt-1">Comprehensive insights into tourist safety and system performance</p>
            </div>
            <div className="flex space-x-2">
              {(['day', 'week', 'month', 'year'] as const).map((period) => (
                <button
                  key={period}
                  onClick={() => setSelectedPeriod(period)}
                  className={`px-4 py-2 rounded-lg font-medium transition-all capitalize ${
                    selectedPeriod === period
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {period}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-6">
          {analyticsData && (
            <>
              {/* Key Metrics */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6 mb-8">
                {[
                  {
                    title: 'Total Tourists',
                    value: analyticsData.totalTourists.toLocaleString(),
                    change: '+12.5%',
                    positive: true,
                    icon: (
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                    ),
                    color: 'from-blue-500 to-blue-600'
                  },
                  {
                    title: 'Safe Zone Visits',
                    value: analyticsData.safeZoneVisits.toLocaleString(),
                    change: '+8.2%',
                    positive: true,
                    icon: (
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                    ),
                    color: 'from-green-500 to-green-600'
                  },
                  {
                    title: 'Incidents',
                    value: analyticsData.dangerZoneIncidents.toLocaleString(),
                    change: '-5.4%',
                    positive: true,
                    icon: (
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.861-.833-2.631 0L4.268 16.5c-.77.833.192 2.5 1.732 2.5z" />
                      </svg>
                    ),
                    color: 'from-orange-500 to-red-500'
                  },
                  {
                    title: 'Emergency Alerts',
                    value: analyticsData.emergencyAlerts.toLocaleString(),
                    change: '-12.1%',
                    positive: true,
                    icon: (
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5v-5zM4 12h16M4 7h7m0 10v3a1 1 0 001 1h3m-6-1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 011 1v3" />
                      </svg>
                    ),
                    color: 'from-red-500 to-red-600'
                  },
                  {
                    title: 'Avg Response Time',
                    value: `${analyticsData.responseTime}m`,
                    change: '-15.3%',
                    positive: true,
                    icon: (
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    ),
                    color: 'from-purple-500 to-purple-600'
                  },
                  {
                    title: 'Satisfaction',
                    value: `${analyticsData.touristSatisfaction}%`,
                    change: '+2.1%',
                    positive: true,
                    icon: (
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    ),
                    color: 'from-yellow-500 to-orange-500'
                  }
                ].map((metric, index) => (
                  <motion.div
                    key={metric.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6"
                  >
                    <div className="flex items-center justify-between">
                      <div className={`p-3 rounded-xl bg-gradient-to-r ${metric.color} text-white`}>
                        {metric.icon}
                      </div>
                      <div className={`text-xs font-semibold px-2 py-1 rounded-full ${
                        metric.positive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {metric.change}
                      </div>
                    </div>
                    <div className="mt-4">
                      <h3 className="text-sm font-medium text-gray-600">{metric.title}</h3>
                      <p className="text-2xl font-bold text-gray-900 mt-1">{metric.value}</p>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Charts and Data */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                {/* Trend Chart */}
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6"
                >
                  <h2 className="text-xl font-bold text-gray-900 mb-6">30-Day Trend Analysis</h2>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-600">Daily Averages:</span>
                      <div className="flex space-x-4">
                        <span className="flex items-center space-x-1">
                          <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                          <span>Tourists</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                          <span>Incidents</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                          <span>Alerts</span>
                        </span>
                      </div>
                    </div>
                    
                    {/* Simple trend visualization */}
                    <div className="h-64 bg-gray-50 rounded-lg flex items-end justify-center p-4">
                      <div className="flex items-end space-x-1 h-full w-full">
                        {trendData.slice(-14).map((data, index) => (
                          <div key={index} className="flex-1 flex flex-col items-end justify-end space-y-1">
                            <div 
                              className="w-full bg-blue-500 rounded-t-sm"
                              style={{ height: `${(data.tourists / 300) * 100}%` }}
                            ></div>
                            <div 
                              className="w-full bg-red-500 rounded-t-sm"
                              style={{ height: `${(data.incidents / 10) * 30}%` }}
                            ></div>
                            <div 
                              className="w-full bg-orange-500 rounded-t-sm"
                              style={{ height: `${(data.alerts / 5) * 20}%` }}
                            ></div>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div>
                        <p className="text-2xl font-bold text-blue-600">
                          {Math.round(trendData.reduce((sum, d) => sum + d.tourists, 0) / trendData.length)}
                        </p>
                        <p className="text-sm text-gray-600">Avg Daily Tourists</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-red-600">
                          {Math.round(trendData.reduce((sum, d) => sum + d.incidents, 0) / trendData.length)}
                        </p>
                        <p className="text-sm text-gray-600">Avg Daily Incidents</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-orange-600">
                          {Math.round(trendData.reduce((sum, d) => sum + d.alerts, 0) / trendData.length)}
                        </p>
                        <p className="text-sm text-gray-600">Avg Daily Alerts</p>
                      </div>
                    </div>
                  </div>
                </motion.div>

                {/* Risk Distribution */}
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6"
                >
                  <h2 className="text-xl font-bold text-gray-900 mb-6">Risk Distribution by Location</h2>
                  <div className="space-y-4">
                    {locationData.map((location) => (
                      <div key={location.name} className="border border-gray-100 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="font-semibold text-gray-900">{location.name}</h3>
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${getRiskColor(location.riskScore)}`}>
                            {getRiskLevel(location.riskScore)}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-sm">
                          <div>
                            <p className="text-gray-600">Visits</p>
                            <p className="font-bold text-blue-600">{location.visits.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="text-gray-600">Incidents</p>
                            <p className="font-bold text-red-600">{location.incidents}</p>
                          </div>
                          <div>
                            <p className="text-gray-600">Risk Score</p>
                            <p className="font-bold">{location.riskScore}/100</p>
                          </div>
                        </div>
                        <div className="mt-2">
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className={`h-2 rounded-full ${
                                location.riskScore >= 70 ? 'bg-red-500' :
                                location.riskScore >= 40 ? 'bg-orange-500' : 'bg-green-500'
                              }`}
                              style={{ width: `${location.riskScore}%` }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              </div>

              {/* Detailed Analytics */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Response Time Analysis */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6"
                >
                  <h2 className="text-xl font-bold text-gray-900 mb-6">Response Time Breakdown</h2>
                  <div className="space-y-4">
                    {[
                      { type: 'Medical Emergency', time: '4.2 min', target: '5 min', status: 'good' },
                      { type: 'Security Alert', time: '6.8 min', target: '8 min', status: 'good' },
                      { type: 'Natural Disaster', time: '12.5 min', target: '15 min', status: 'good' },
                      { type: 'Lost Tourist', time: '15.2 min', target: '10 min', status: 'warning' }
                    ].map((item) => (
                      <div key={item.type} className="border border-gray-100 rounded-lg p-4">
                        <div className="flex justify-between items-center mb-2">
                          <h3 className="font-medium text-gray-900">{item.type}</h3>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            item.status === 'good' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {item.status === 'good' ? 'On Target' : 'Above Target'}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">Actual: <span className="font-semibold">{item.time}</span></span>
                          <span className="text-gray-600">Target: <span className="font-semibold">{item.target}</span></span>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>

                {/* Tourist Demographics */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6"
                >
                  <h2 className="text-xl font-bold text-gray-900 mb-6">Tourist Demographics</h2>
                  <div className="space-y-4">
                    {[
                      { label: 'Domestic Tourists', percentage: 68, count: 2876 },
                      { label: 'International Tourists', percentage: 32, count: 1358 },
                      { label: 'Solo Travelers', percentage: 45, count: 1905 },
                      { label: 'Group Tours', percentage: 55, count: 2329 }
                    ].map((demo) => (
                      <div key={demo.label}>
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-sm font-medium text-gray-700">{demo.label}</span>
                          <span className="text-sm text-gray-600">{demo.count.toLocaleString()}</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-gradient-to-r from-purple-500 to-purple-600 h-2 rounded-full"
                            style={{ width: `${demo.percentage}%` }}
                          ></div>
                        </div>
                        <div className="text-right text-xs text-gray-500 mt-1">{demo.percentage}%</div>
                      </div>
                    ))}
                  </div>
                </motion.div>

                {/* System Performance */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6"
                >
                  <h2 className="text-xl font-bold text-gray-900 mb-6">System Performance</h2>
                  <div className="space-y-4">
                    {[
                      { metric: 'GPS Tracking Accuracy', value: '98.7%', status: 'excellent' },
                      { metric: 'Alert Delivery Time', value: '1.2s', status: 'excellent' },
                      { metric: 'System Uptime', value: '99.9%', status: 'excellent' },
                      { metric: 'False Alert Rate', value: '2.1%', status: 'good' },
                      { metric: 'User App Rating', value: '4.6/5', status: 'excellent' }
                    ].map((perf) => (
                      <div key={perf.metric} className="flex justify-between items-center">
                        <span className="text-sm text-gray-700">{perf.metric}</span>
                        <div className="flex items-center space-x-2">
                          <span className="font-semibold">{perf.value}</span>
                          <div className={`w-2 h-2 rounded-full ${
                            perf.status === 'excellent' ? 'bg-green-500' : 'bg-yellow-500'
                          }`}></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default AnalyticsPage;