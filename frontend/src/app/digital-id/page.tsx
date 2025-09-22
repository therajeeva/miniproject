'use client';

import React from 'react';
import Navigation from '../../components/Navigation';
import DigitalTouristIDGenerator from '../../components/DigitalTouristIDGenerator';

export default function DigitalIDPage() {
  return (
    <div className="flex min-h-screen bg-gray-50">
      <Navigation />
      <main className="flex-1">
        <DigitalTouristIDGenerator />
      </main>
    </div>
  );
}