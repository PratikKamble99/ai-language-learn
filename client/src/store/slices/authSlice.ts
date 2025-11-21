import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { AuthState, User, LoginForm, RegisterForm } from '../../types';
import api from '../../services/api';

const initialState: AuthState = {
  user: null,
  token: localStorage.getItem('token'),
  isLoading: false,
  error: null,
};

// Async thunks
export const login = createAsyncThunk<
  { user: User; token: string },
  LoginForm,
  { rejectValue: string }
>(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await api.postWithResponse<{ user: User; token: string }>(
        '/auth/login',
        credentials
      );
      
      if (response.success && response.data) {
        localStorage.setItem('token', response.data.token);
        return response.data;
      }
      
      return rejectWithValue(response.error || 'Login failed');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Login failed');
    }
  }
);

export const register = createAsyncThunk<
  { user: User; token: string },
  RegisterForm,
  { rejectValue: string }
>(
  'auth/register',
  async (userData, { rejectWithValue }) => {
    try {
      const response = await api.postWithResponse<{ user: User; token: string }>(
        '/auth/register',
        userData
      );
      
      if (response.success && response.data) {
        localStorage.setItem('token', response.data.token);
        return response.data;
      }
      
      return rejectWithValue(response.error || 'Registration failed');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Registration failed');
    }
  }
);

export const checkAuth = createAsyncThunk<
  User | null,
  void,
  { rejectValue: string }
>(
  'auth/checkAuth',
  async (_, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        // No token is not an error - user just isn't logged in
        return null;
      }

      const response = await api.get<User>('/auth/me');
      
      if (response) {
        return response;
      }
      
      // If token is invalid, remove it and return null (not an error)
      localStorage.removeItem('token');
      return null;
    } catch (error: any) {
      // If there's an authentication error, remove invalid token
      localStorage.removeItem('token');
      
      // Only reject with error if it's a server error, not auth failure
      if (error.response?.status === 500) {
        return rejectWithValue('Server error occurred');
      }
      
      // For auth failures (401, 403), just return null (user not authenticated)
      return null;
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.error = null;
      localStorage.removeItem('token');
    },
    clearError: (state) => {
      state.error = null;
    },
    clearAuthState: (state) => {
      state.user = null;
      state.token = null;
      state.error = null;
      state.isLoading = false;
      localStorage.removeItem('token');
    },
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(login.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.error = null;
      })
      .addCase(login.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || 'Login failed';
      })
      
      // Register
      .addCase(register.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.error = null;
      })
      .addCase(register.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || 'Registration failed';
      })
      
      // Check auth
      .addCase(checkAuth.pending, (state) => {
        state.isLoading = true;
        state.error = null; // Clear any previous errors
      })
      .addCase(checkAuth.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload; // Can be null if not authenticated
        state.error = null;
        // If payload is null, clear the token
        if (!action.payload) {
          state.token = null;
        }
      })
      .addCase(checkAuth.rejected, (state, action) => {
        state.isLoading = false;
        state.user = null;
        state.token = null;
        // Only set error for actual server errors, not auth failures
        state.error = action.payload || null;
      });
  },
});

export const { logout, clearError, clearAuthState } = authSlice.actions;
export default authSlice.reducer;