// API service for making HTTP requests with offline support
import axios, { AxiosInstance, AxiosResponse, AxiosError } from 'axios';
import { ApiResponse } from '../types';
import { offlineStorage } from '../utils/serviceWorker';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

class ApiService {
  private axiosInstance: AxiosInstance;
  private offlineQueue: Array<{
    method: string;
    endpoint: string;
    data?: any;
    resolve: (value: any) => void;
    reject: (error: any) => void;
  }> = [];

  constructor(baseURL: string) {
    this.axiosInstance = axios.create({
      baseURL,
      // timeout: 10000,÷
      headers: {
        'Content-Type': 'application/json',
      },
      withCredentials: true,
    });

    // Request interceptor to add auth token
    this.axiosInstance.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor for error handling
    this.axiosInstance.interceptors.response.use(
      (response: AxiosResponse) => {
        return response;
      },
      (error: AxiosError) => {
        if (error.response?.status === 401) {
          // Token expired or invalid, remove it
          localStorage.removeItem('token');
          // Optionally redirect to login
          if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
            window.location.href = '/login';
          }
        }

        // Extract error message from response
        const errorData = error.response?.data as any;
        const errorMessage = errorData?.error || error.message || 'An error occurred';
        return Promise.reject(new Error(errorMessage));
      }
    );

    // Setup offline queue processing
    this.setupOfflineHandling();
  }

  private setupOfflineHandling(): void {
    // Process offline queue when coming back online
    window.addEventListener('online', () => {
      this.processOfflineQueue();
    });
  }

  private async processOfflineQueue(): Promise<void> {
    console.log('Processing offline queue:', this.offlineQueue.length, 'items');
    
    while (this.offlineQueue.length > 0) {
      const request = this.offlineQueue.shift();
      if (!request) continue;

      try {
        let result;
        switch (request.method) {
          case 'GET':
            result = await this.get(request.endpoint);
            break;
          case 'POST':
            result = await this.post(request.endpoint, request.data);
            break;
          case 'PUT':
            result = await this.put(request.endpoint, request.data);
            break;
          case 'DELETE':
            result = await this.delete(request.endpoint);
            break;
          case 'PATCH':
            result = await this.patch(request.endpoint, request.data);
            break;
          default:
            throw new Error(`Unsupported method: ${request.method}`);
        }
        request.resolve(result);
      } catch (error) {
        request.reject(error);
      }
    }
  }

  private async handleOfflineRequest<T>(
    method: string,
    endpoint: string,
    data?: any
  ): Promise<T> {
    // Try to get cached data for GET requests
    if (method === 'GET') {
      try {
        const cached = await this.getCachedResponse<T>(endpoint);
        if (cached) {
          return cached;
        }
      } catch (error) {
        console.log('No cached data available for:', endpoint);
      }
    }

    // For lesson progress updates, store offline
    if (method === 'PUT' && endpoint.includes('/progress')) {
      const lessonId = endpoint.match(/\/lessons\/(\d+)\/progress/)?.[1];
      const userId = localStorage.getItem('userId'); // Assuming you store user ID
      
      if (lessonId && userId) {
        await offlineStorage.storeLessonProgress(lessonId, userId, data);
        return data as T; // Return the data as if it was saved
      }
    }

    // Queue the request for when online
    return new Promise<T>((resolve, reject) => {
      this.offlineQueue.push({
        method,
        endpoint,
        data,
        resolve,
        reject
      });

      // Show offline message
      console.log('Request queued for when online:', method, endpoint);
    });
  }

  private async getCachedResponse<T>(endpoint: string): Promise<T | null> {
    // Try to get from service worker cache first
    if ('caches' in window) {
      try {
        const cache = await caches.open('ai-language-tutor-v1');
        const response = await cache.match(endpoint);
        
        if (response) {
          const data = await response.json();
          return data.data || data;
        }
      } catch (error) {
        console.log('Cache lookup failed:', error);
      }
    }

    // Try IndexedDB for lesson content
    if (endpoint.includes('/lessons/') && endpoint.includes('/content')) {
      const lessonId = endpoint.match(/\/lessons\/(\d+)\/content/)?.[1];
      if (lessonId) {
        return await offlineStorage.getCachedLesson(lessonId);
      }
    }

    return null;
  }

  async get<T>(endpoint: string, headers?: Record<string, string>, signal?: AbortSignal): Promise<T> {
    try {
      const response = await this.axiosInstance.get<ApiResponse<T>>(endpoint, { 
        headers,
        signal 
      });
      
      // Cache successful responses for offline use
      if (response.data.success && endpoint.includes('/lessons/')) {
        this.cacheResponse(endpoint, response.data.data);
      }
      
      return response.data.data as T;
    } catch (error) {
      // Don't handle offline if request was aborted
      if (axios.isCancel(error) || (error as any).name === 'CanceledError') {
        throw new Error('Request cancelled');
      }
      
      // Handle offline scenario
      if (!navigator.onLine || (error as any).code === 'NETWORK_ERROR') {
        return await this.handleOfflineRequest<T>('GET', endpoint);
      }
      throw error;
    }
  }

  async post<T>(endpoint: string, data?: any, headers?: Record<string, string>, signal?: AbortSignal): Promise<T> {
    try {
      const response = await this.axiosInstance.post<ApiResponse<T>>(endpoint, data, { 
        headers,
        signal 
      });
      return response.data.data as T;
    } catch (error) {
      // Don't handle offline if request was aborted
      if (axios.isCancel(error) || (error as any).name === 'CanceledError') {
        throw new Error('Request cancelled');
      }
      
      // Handle offline scenario
      if (!navigator.onLine || (error as any).code === 'NETWORK_ERROR') {
        return await this.handleOfflineRequest<T>('POST', endpoint, data);
      }
      throw error;
    }
  }

  async put<T>(endpoint: string, data?: any, headers?: Record<string, string>, signal?: AbortSignal): Promise<T> {
    try {
      const response = await this.axiosInstance.put<ApiResponse<T>>(endpoint, data, { 
        headers,
        signal 
      });
      return response.data.data as T;
    } catch (error) {
      // Don't handle offline if request was aborted
      if (axios.isCancel(error) || (error as any).name === 'CanceledError') {
        throw new Error('Request cancelled');
      }
      
      // Handle offline scenario
      if (!navigator.onLine || (error as any).code === 'NETWORK_ERROR') {
        return await this.handleOfflineRequest<T>('PUT', endpoint, data);
      }
      throw error;
    }
  }

  async delete<T>(endpoint: string, headers?: Record<string, string>, signal?: AbortSignal): Promise<T> {
    try {
      const response = await this.axiosInstance.delete<ApiResponse<T>>(endpoint, { 
        headers,
        signal 
      });
      return response.data.data as T;
    } catch (error) {
      // Don't handle offline if request was aborted
      if (axios.isCancel(error) || (error as any).name === 'CanceledError') {
        throw new Error('Request cancelled');
      }
      
      // Handle offline scenario
      if (!navigator.onLine || (error as any).code === 'NETWORK_ERROR') {
        return await this.handleOfflineRequest<T>('DELETE', endpoint);
      }
      throw error;
    }
  }

  async patch<T>(endpoint: string, data?: any, headers?: Record<string, string>, signal?: AbortSignal): Promise<T> {
    try {
      const response = await this.axiosInstance.patch<ApiResponse<T>>(endpoint, data, { 
        headers,
        signal 
      });
      return response.data.data as T;
    } catch (error) {
      // Don't handle offline if request was aborted
      if (axios.isCancel(error) || (error as any).name === 'CanceledError') {
        throw new Error('Request cancelled');
      }
      
      // Handle offline scenario
      if (!navigator.onLine || (error as any).code === 'NETWORK_ERROR') {
        return await this.handleOfflineRequest<T>('PATCH', endpoint, data);
      }
      throw error;
    }
  }

  private async cacheResponse(endpoint: string, data: any): Promise<void> {
    try {
      // Cache lesson content in IndexedDB
      if (endpoint.includes('/lessons/') && endpoint.includes('/content')) {
        const lessonId = endpoint.match(/\/lessons\/(\d+)\/content/)?.[1];
        if (lessonId) {
          await offlineStorage.storeCachedLesson(lessonId, data);
        }
      }
    } catch (error) {
      console.log('Failed to cache response:', error);
    }
  }

  // Method to check if offline
  isOffline(): boolean {
    return !navigator.onLine;
  }

  // Method to get offline queue size
  getOfflineQueueSize(): number {
    return this.offlineQueue.length;
  }

  // Special method for endpoints that return full ApiResponse
  async postWithResponse<T>(endpoint: string, data?: any, headers?: Record<string, string>, signal?: AbortSignal): Promise<ApiResponse<T>> {
    try {
      const response = await this.axiosInstance.post<ApiResponse<T>>(endpoint, data, { 
        headers,
        signal 
      });
      return response.data;
    } catch (error) {
      // Don't handle offline if request was aborted
      if (axios.isCancel(error) || (error as any).name === 'CanceledError') {
        throw new Error('Request cancelled');
      }
      throw error;
    }
  }
}


const api = new ApiService(API_BASE_URL);

export default api;