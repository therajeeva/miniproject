'use client';

import React from 'react';
import Navigation from '../../components/Navigation';
import LiveTrackingDashboard from '../../components/LiveTrackingDashboard';

export default function TrackingPage() {
  return (
    <div className="flex min-h-screen bg-gray-50">
      <Navigation />
      <main className="flex-1">
        <LiveTrackingDashboard />
      </main>
    </div>
  );
}