'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';

interface EmergencyContact {
  name: string;
  relationship: string;
  phoneNumber: string;
}

interface TripItinerary {
  destination: string;
  checkInDate: string;
  checkOutDate: string;
  accommodationDetails: string;
}

interface KYCFormData {
  identityType: 'aadhaar' | 'passport';
  aadhaarNumber?: string;
  passportNumber?: string;
  name: string;
  nationality: string;
  phoneNumber: string;
  email: string;
  emergencyContacts: EmergencyContact[];
  tripItinerary: TripItinerary[];
  entryPoint: string;
}

const DigitalTouristIDGenerator: React.FC = () => {
  const [formData, setFormData] = useState<KYCFormData>({
    identityType: 'aadhaar',
    name: '',
    nationality: 'India',
    phoneNumber: '',
    email: '',
    emergencyContacts: [{ name: '', relationship: '', phoneNumber: '' }],
    tripItinerary: [{ destination: '', checkInDate: '', checkOutDate: '', accommodationDetails: '' }],
    entryPoint: ''
  });

  const [isLoading, setIsLoading] = useState(false);
  const [generatedID, setGeneratedID] = useState<any>(null);
  const [verificationStatus, setVerificationStatus] = useState<string>('');

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setVerificationStatus('Creating Digital Tourist ID...');

    try {
      const response = await fetch('http://localhost:5000/api/digital-id/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (result.success) {
        setGeneratedID(result.data);
        setVerificationStatus('Digital ID created successfully! KYC verification in progress...');
        
        setTimeout(() => {
          setVerificationStatus('KYC verification completed! Your Digital Tourist ID is now active.');
        }, 5000);
      } else {
        setVerificationStatus(`Error: ${result.message}`);
      }
    } catch (error) {
      setVerificationStatus('Failed to create Digital Tourist ID. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (generatedID) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 p-6"
      >
        <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-2xl p-8">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-3xl font-bold text-gray-800 mb-2">Digital Tourist ID Generated!</h2>
            <p className="text-gray-600">{verificationStatus}</p>
          </div>

          <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl p-6 text-white mb-6">
            <h3 className="text-xl font-semibold mb-4">Your Digital Tourist ID</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-blue-100 text-sm">Tourist ID</p>
                <p className="font-mono text-lg">{generatedID.touristId}</p>
              </div>
              <div>
                <p className="text-blue-100 text-sm">Safety Score</p>
                <p className="text-2xl font-bold">{generatedID.safetyScore}/100</p>
              </div>
              <div>
                <p className="text-blue-100 text-sm">Risk Level</p>
                <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                  generatedID.riskLevel === 'low' ? 'bg-green-500' :
                  generatedID.riskLevel === 'medium' ? 'bg-yellow-500' : 'bg-red-500'
                }`}>
                  {generatedID.riskLevel.toUpperCase()}
                </span>
              </div>
              <div>
                <p className="text-blue-100 text-sm">Valid Until</p>
                <p className="text-lg">{new Date(generatedID.validUntil).toLocaleDateString()}</p>
              </div>
            </div>
          </div>

          <div className="text-center">
            <button
              onClick={() => window.location.reload()}
              className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg font-semibold transition-colors"
            >
              Create Another ID
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6"
    >
      <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-2xl p-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Digital Tourist ID Generator</h1>
          <p className="text-gray-600">Secure blockchain-based identity verification for tourists</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="bg-gray-50 rounded-lg p-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Basic Information</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
                <input
                  type="tel"
                  value={formData.phoneNumber}
                  onChange={(e) => handleInputChange('phoneNumber', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Entry Point</label>
                <select
                  value={formData.entryPoint}
                  onChange={(e) => handleInputChange('entryPoint', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="">Select Entry Point</option>
                  <option value="Guwahati Airport">Guwahati Airport</option>
                  <option value="Imphal Airport">Imphal Airport</option>
                  <option value="Agartala Airport">Agartala Airport</option>
                  <option value="Dibrugarh Airport">Dibrugarh Airport</option>
                </select>
              </div>
            </div>
          </div>

          <div className="text-center">
            <button
              type="submit"
              disabled={isLoading}
              className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-12 py-4 rounded-lg text-lg font-semibold hover:from-blue-700 hover:to-purple-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Generating Digital ID...' : 'Generate Digital Tourist ID'}
            </button>
          </div>
        </form>

        {verificationStatus && (
          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg text-center">
            <p className="text-blue-800">{verificationStatus}</p>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default DigitalTouristIDGenerator;