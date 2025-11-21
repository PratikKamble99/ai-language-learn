// Simple auth - no classes, just functions
import { AxiosError } from 'axios';
import { postFull, get } from './fetchApi';

export interface User {
  id: number;
  email: string;
  name: string;
  nativeLanguage?: string;
  targetLanguage?: string;
  proficiencyLevel?: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  name: string;
  nativeLanguage?: string;
  targetLanguage?: string;
  proficiencyLevel?: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

// Helper to extract error message
function getErrorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    // Check for specific error messages from backend
    const errorData = error.response?.data;
    
    if (errorData?.error) return errorData.error;
    if (errorData?.message) return errorData.message;
    
    // Handle common HTTP status codes
    if (error.response?.status === 401) {
      return 'Invalid email or password';
    }
    if (error.response?.status === 404) {
      return 'Service not available';
    }
    if (error.response?.status === 500) {
      return 'Server error. Please try again later';
    }
    
    return error.message || 'An error occurred';
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'An error occurred';
}

// Login
export async function login(credentials: LoginData): Promise<AuthResponse> {
  try {
    const response = await postFull<{ success: boolean; data: AuthResponse }>(
      '/auth/login',
      credentials
    );

    if (response.success && response.data) {
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      return response.data;
    }

    throw new Error('Login failed - Invalid response from server');
  } catch (error) {
    // Check for network errors
    if (error instanceof AxiosError && !error.response) {
      throw new Error('Cannot connect to server. Please check your internet connection.');
    }
    throw new Error(getErrorMessage(error));
  }
}

// Register
export async function register(userData: RegisterData): Promise<AuthResponse> {
  try {
    const response = await postFull<{ success: boolean; data: AuthResponse }>(
      '/auth/register',
      userData
    );

    if (response.success && response.data) {
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      return response.data;
    }

    throw new Error('Registration failed - Invalid response from server');
  } catch (error) {
    // Check for network errors
    if (error instanceof AxiosError && !error.response) {
      throw new Error('Cannot connect to server. Please check your internet connection.');
    }
    throw new Error(getErrorMessage(error));
  }
}

// Logout
export function logout(): void {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = '/login';
}

// Get current user
export function getCurrentUser(): User | null {
  try {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  } catch {
    return null;
  }
}

// Get token
export function getToken(): string | null {
  return localStorage.getItem('token');
}

// Check if authenticated
export function isAuthenticated(): boolean {
  return !!(getToken() && getCurrentUser());
}

// Refresh user data
export async function refreshUser(): Promise<User> {
  try {
    const user = await get<User>('/auth/me');
    localStorage.setItem('user', JSON.stringify(user));
    return user;
  } catch (error) {
    logout();
    throw new Error(getErrorMessage(error));
  }
}
