// Simple API using axios - no classes, just functions
import axios, { AxiosError } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

// Get auth token
const getToken = (): string | null => localStorage.getItem('token');

// Create axios instance with defaults
const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
axiosInstance.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 errors (but not for login/register endpoints)
axiosInstance.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    // Don't redirect on login/register failures
    const isAuthEndpoint = error.config?.url?.includes('/auth/login') || 
                          error.config?.url?.includes('/auth/register');
    
    if (error.response?.status === 401 && !isAuthEndpoint) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// GET request
export async function get<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await axiosInstance.get(url, { signal });
  return response.data.data || response.data;
}

// POST request
export async function post<T>(url: string, data?: any, signal?: AbortSignal): Promise<T> {
  const response = await axiosInstance.post(url, data, { signal });
  return response.data.data || response.data;
}

// POST with full response (for auth)
export async function postFull<T>(url: string, data?: any, signal?: AbortSignal): Promise<T> {
  const response = await axiosInstance.post(url, data, { signal });
  return response.data;
}

// PUT request
export async function put<T>(url: string, data?: any, signal?: AbortSignal): Promise<T> {
  const response = await axiosInstance.put(url, data, { signal });
  return response.data.data || response.data;
}

// DELETE request
export async function del<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await axiosInstance.delete(url, { signal });
  return response.data.data || response.data;
}

// POST with FormData (for file uploads)
export async function postFormData<T>(url: string, formData: FormData, signal?: AbortSignal): Promise<T> {
  const response = await axiosInstance.post(url, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    signal,
  });
  return response.data;
}
