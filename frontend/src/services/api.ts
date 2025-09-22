// services/api.ts - API Service for Backend Communication
import axios, { AxiosResponse } from 'axios';
import { 
  User, 
  Alert, 
  LocationLog, 
  SafetyScore, 
  TripItinerary, 
  DigitalID,
  ApiResponse,
  DashboardStats,
  HeatmapData
} from '@/types/api';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests if available
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle responses and errors
api.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Authentication APIs
export const authAPI = {
  login: async (email: string, password: string): Promise<ApiResponse<{ user: User; token: string }>> => {
    const response = await api.post('/auth/tourist/login', { email, password });
    // Transform backend response to expected format
    if (response.data.success && response.data.data) {
      return {
        success: response.data.success,
        message: response.data.message,
        data: {
          user: response.data.data.user,
          token: response.data.data.tokens?.accessToken || response.data.data.token
        }
      };
    }
    return response.data;
  },

  register: async (userData: {
    name: string;
    email: string;
    password: string;
    aadhaarOrPassport: string;
  }): Promise<ApiResponse<{ user: User; token: string }>> => {
    const response = await api.post('/auth/tourist/register', {
      ...userData,
      confirmPassword: userData.password // Backend expects confirmPassword
    });
    // Transform backend response to expected format
    if (response.data.success && response.data.data) {
      return {
        success: response.data.success,
        message: response.data.message,
        data: {
          user: response.data.data.user,
          token: response.data.data.tokens?.accessToken || response.data.data.token
        }
      };
    }
    return response.data;
  },

  logout: async (): Promise<void> => {
    localStorage.removeItem('token');
    window.location.href = '/login';
  },

  getCurrentUser: async (): Promise<ApiResponse<User>> => {
    const response = await api.get('/auth/tourist/profile');
    return response.data;
  },
};

// Dashboard APIs
export const dashboardAPI = {
  getStats: async (): Promise<ApiResponse<DashboardStats>> => {
    const response = await api.get('/dashboard/stats');
    return response.data;
  },

  getTouristStats: async (): Promise<ApiResponse<any>> => {
    const response = await api.get('/dashboard/tourist');
    return response.data;
  },

  getPoliceStats: async (): Promise<ApiResponse<any>> => {
    const response = await api.get('/dashboard/police');
    return response.data;
  },

  getHeatmapData: async (): Promise<ApiResponse<HeatmapData[]>> => {
    const response = await api.get('/dashboard/heatmap');
    return response.data;
  },
};

// Location APIs
export const locationAPI = {
  updateLocation: async (locationData: {
    latitude: number;
    longitude: number;
    accuracy?: number;
    speed?: number;
    heading?: number;
  }): Promise<ApiResponse<LocationLog>> => {
    const response = await api.post('/location/update', locationData);
    return response.data;
  },

  getLocationHistory: async (touristId?: string): Promise<ApiResponse<LocationLog[]>> => {
    const url = touristId ? `/location/history/${touristId}` : '/location/history';
    const response = await api.get(url);
    return response.data;
  },

  getCurrentLocations: async (): Promise<ApiResponse<LocationLog[]>> => {
    const response = await api.get('/location/current');
    return response.data;
  },
};

// Alert APIs
export const alertAPI = {
  triggerAlert: async (alertData: {
    type: 'panic' | 'geo-fence' | 'anomaly';
    severity: 'low' | 'medium' | 'high' | 'critical';
    description?: string;
    location: {
      latitude: number;
      longitude: number;
    };
  }): Promise<ApiResponse<Alert>> => {
    const response = await api.post('/alerts/trigger', alertData);
    return response.data;
  },

  getAlerts: async (filters?: {
    status?: string;
    severity?: string;
    type?: string;
    limit?: number;
  }): Promise<ApiResponse<Alert[]>> => {
    const response = await api.get('/alerts', { params: filters });
    return response.data;
  },

  acknowledgeAlert: async (alertId: string): Promise<ApiResponse<Alert>> => {
    const response = await api.put(`/alerts/${alertId}/acknowledge`);
    return response.data;
  },

  resolveAlert: async (alertId: string, notes?: string): Promise<ApiResponse<Alert>> => {
    const response = await api.put(`/alerts/${alertId}/resolve`, { notes });
    return response.data;
  },
};

// Safety Score APIs
export const safetyAPI = {
  getSafetyScores: async (touristId?: string): Promise<ApiResponse<SafetyScore[]>> => {
    const url = touristId ? `/safety/scores/${touristId}` : '/safety/scores';
    const response = await api.get(url);
    return response.data;
  },

  getCurrentSafetyScore: async (touristId?: string): Promise<ApiResponse<SafetyScore>> => {
    const url = touristId ? `/safety/current/${touristId}` : '/safety/current';
    const response = await api.get(url);
    return response.data;
  },
};

// Itinerary APIs
export const itineraryAPI = {
  getItineraries: async (touristId?: string): Promise<ApiResponse<TripItinerary[]>> => {
    const url = touristId ? `/itinerary/${touristId}` : '/itinerary';
    const response = await api.get(url);
    return response.data;
  },

  createItinerary: async (itineraryData: Omit<TripItinerary, '_id'>): Promise<ApiResponse<TripItinerary>> => {
    const response = await api.post('/itinerary', itineraryData);
    return response.data;
  },

  updateItinerary: async (
    itineraryId: string, 
    itineraryData: Partial<TripItinerary>
  ): Promise<ApiResponse<TripItinerary>> => {
    const response = await api.put(`/itinerary/${itineraryId}`, itineraryData);
    return response.data;
  },

  deleteItinerary: async (itineraryId: string): Promise<ApiResponse<void>> => {
    const response = await api.delete(`/itinerary/${itineraryId}`);
    return response.data;
  },
};

// Digital ID APIs
export const digitalIdAPI = {
  createDigitalId: async (userData: {
    name: string;
    idType: 'passport' | 'aadhaar';
    idNumber: string;
    destination: string;
    purpose: string;
    duration: number;
    startDate: string;
    endDate: string;
  }): Promise<ApiResponse<DigitalID>> => {
    const response = await api.post('/digital-id', userData);
    return response.data;
  },

  getDigitalIdHash: async (userId?: string): Promise<ApiResponse<DigitalID>> => {
    const url = userId ? `/digital-id-hash/${userId}` : '/digital-id-hash';
    const response = await api.get(url);
    return response.data;
  },

  validateDigitalId: async (hash: string): Promise<ApiResponse<{ valid: boolean; data?: any }>> => {
    const response = await api.post('/digital-id/validate', { hash });
    return response.data;
  },

  verifyDigitalId: async (digitalIdId: string, action: 'verify' | 'reject'): Promise<ApiResponse<DigitalID>> => {
    const response = await api.put(`/digital-id/${digitalIdId}/${action}`);
    return response.data;
  },
};

// Users APIs
export const usersAPI = {
  getAllUsers: async (filters?: {
    role?: string;
    isActive?: boolean;
    limit?: number;
  }): Promise<ApiResponse<User[]>> => {
    const response = await api.get('/users', { params: filters });
    return response.data;
  },

  getUserById: async (userId: string): Promise<ApiResponse<User>> => {
    const response = await api.get(`/users/${userId}`);
    return response.data;
  },

  updateUser: async (userId: string, userData: Partial<User>): Promise<ApiResponse<User>> => {
    const response = await api.put(`/users/${userId}`, userData);
    return response.data;
  },
};

export default api;