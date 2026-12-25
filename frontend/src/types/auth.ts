export type AuthProviderType = 'local' | 'google';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  authProvider: AuthProviderType;
  avatarUrl: string | null;
  hasSeenTour: boolean;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface LoginPayload {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface GoogleAuthPayload {
  credential: string;
  rememberMe?: boolean;
}
