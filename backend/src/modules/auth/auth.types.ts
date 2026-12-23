export type AuthProvider = 'local' | 'google';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  authProvider: AuthProvider;
  avatarUrl: string | null;
  hasSeenTour: boolean;
  createdAt: string;
}

export interface UserWithPassword extends PublicUser {
  googleId: string | null;
  passwordHash: string | null;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface GoogleAuthInput {
  credential: string;
}

export interface AuthResult {
  token: string;
  user: PublicUser;
}

export interface JwtPayloadData {
  sub: string;
  email: string;
}
