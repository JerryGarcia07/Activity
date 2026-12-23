export interface PublicUser {
  id: string;
  name: string;
  email: string;
  hasSeenTour: boolean;
  createdAt: string;
}

export interface UserWithPassword extends PublicUser {
  passwordHash: string;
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

export interface AuthResult {
  token: string;
  user: PublicUser;
}

export interface JwtPayloadData {
  sub: string;
  email: string;
}
