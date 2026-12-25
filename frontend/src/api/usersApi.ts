import { AuthUser } from '../types/auth';
import { apiRequest } from './httpClient';

export interface UpdateProfilePayload {
  name?: string;
  avatarUrl?: string | null;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export const usersApi = {
  updateProfile(payload: UpdateProfilePayload): Promise<{ user: AuthUser }> {
    return apiRequest<{ user: AuthUser }>('/users/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  uploadAvatar(dataUrl: string): Promise<{ user: AuthUser }> {
    return apiRequest<{ user: AuthUser }>('/users/me/avatar', {
      method: 'POST',
      body: JSON.stringify({ dataUrl }),
    });
  },

  removeAvatar(): Promise<{ user: AuthUser }> {
    return apiRequest<{ user: AuthUser }>('/users/me/avatar', {
      method: 'DELETE',
    });
  },

  changePassword(
    payload: ChangePasswordPayload
  ): Promise<{ user: AuthUser; message: string }> {
    return apiRequest<{ user: AuthUser; message: string }>('/users/me/password', {
      method: 'PATCH',
      body: JSON.stringify(payload),
      suppressUnauthorizedEvent: true,
    });
  },

  deleteAccount(): Promise<void> {
    return apiRequest<void>('/users/me', {
      method: 'DELETE',
    });
  },
};
