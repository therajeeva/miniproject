'use client';

import React from 'react';
import Navigation from '../components/Navigation';
import ModernDashboard from '../components/ModernDashboard';

export default function Home() {
  return (
    <div className="flex min-h-screen bg-gray-50">
      <Navigation />
      <main className="flex-1">
        <ModernDashboard />
      </main>
    </div>
  );
}