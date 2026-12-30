import {
  AuthResponse,
  AuthUser,
  GoogleAuthPayload,
  LoginPayload,
  RegisterPayload,
} from '../types/auth';
import { apiRequest } from './httpClient';

export const authApi = {
  register(payload: RegisterPayload): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuth: true,
    });
  },

  login(payload: LoginPayload): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuth: true,
    });
  },

  google(payload: GoogleAuthPayload): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/auth/google', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuth: true,
    });
  },

  me(): Promise<{ user: AuthUser }> {
    return apiRequest<{ user: AuthUser }>('/auth/me', {
      suppressUnauthorizedEvent: true,
    });
  },

  markTourCompleted(): Promise<{ user: AuthUser }> {
    return apiRequest<{ user: AuthUser }>('/auth/tour-completed', {
      method: 'PATCH',
    });
  },

  forgotPassword(payload: { email: string }): Promise<{ message: string }> {
    return apiRequest<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuth: true,
    });
  },

  resetPassword(payload: {
    token: string;
    password: string;
  }): Promise<{ message: string }> {
    return apiRequest<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuth: true,
    });
  },
};
