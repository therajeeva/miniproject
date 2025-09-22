import React, { useState } from 'react';

interface CourtCaseTestProps {
  onApiConfigured: (endpoint: string, apiKey: string) => void;
}

export const CourtCaseTest: React.FC<CourtCaseTestProps> = ({ onApiConfigured }) => {
  const [apiEndpoint, setApiEndpoint] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [isConfigured, setIsConfigured] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (apiEndpoint && apiKey) {
      onApiConfigured(apiEndpoint, apiKey);
      setIsConfigured(true);
    }
  };

  const sampleResponse = {
    status: 'success',
    data: {
      cases: [
        {
          case_id: 'CASE_2024_001',
          case_number: 'CR/2024/1001',
          filing_date: '2024-09-15T10:30:00Z',
          case_type: 'Criminal',
          case_status: 'pending',
          crime_category: 'Theft',
          incident_location: {
            latitude: 28.6139,
            longitude: 77.2090,
            address: 'Connaught Place, New Delhi',
            district: 'New Delhi',
            state: 'Delhi'
          },
          parties: {
            complainant: 'John Doe',
            accused: 'Jane Smith'
          },
          court_name: 'District Court, New Delhi',
          severity_level: 'medium'
        }
      ]
    }
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow-lg max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold mb-4 text-gray-800">Court Case API Integration</h2>
      
      {!isConfigured ? (
        <>
          <p className="text-gray-600 mb-4">
            Configure your court case API to extract location data and display crime heat maps.
          </p>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                API Endpoint
              </label>
              <input
                type="url"
                value={apiEndpoint}
                onChange={(e) => setApiEndpoint(e.target.value)}
                placeholder="https://api.courtcases.gov.in/cases"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                API Key
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Your API key"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            
            <button
              type="submit"
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors"
            >
              Configure Court Case API
            </button>
          </form>
        </>
      ) : (
        <div className="space-y-4">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <h3 className="text-green-800 font-semibold">✅ API Configured Successfully!</h3>
            <p className="text-green-600 text-sm">
              Court case data will now be extracted and displayed as heat maps on the map.
            </p>
          </div>
          
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <h3 className="font-semibold text-gray-800 mb-2">How it works:</h3>
            <ul className="space-y-2 text-sm text-gray-600">
              <li>• <strong>Location Extraction:</strong> Extracts latitude/longitude from incident_location</li>
              <li>• <strong>Crime Categorization:</strong> Groups cases by crime_category and severity_level</li>
              <li>• <strong>Heat Map Generation:</strong> Creates risk zones based on case density and severity</li>
              <li>• <strong>Real-time Updates:</strong> Automatically updates when you move to new locations</li>
            </ul>
          </div>
        </div>
      )}
      
      <div className="mt-6">
        <h3 className="font-semibold text-gray-800 mb-2">Expected API Response Format:</h3>
        <pre className="bg-gray-100 p-3 rounded-lg text-xs overflow-x-auto">
          {JSON.stringify(sampleResponse, null, 2)}
        </pre>
      </div>
    </div>
  );
};