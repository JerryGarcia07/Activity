import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../../config/env';
import { AppError } from '../../middlewares/errorHandler';
import { AuthRepository } from './auth.repository';
import {
  AuthResult,
  JwtPayloadData,
  LoginInput,
  PublicUser,
  RegisterInput,
} from './auth.types';

const SALT_ROUNDS = 10;

function requireJwtSecret(): string {
  if (!env.jwtSecret) {
    throw new AppError(
      'Configuración incompleta del servidor: falta JWT_SECRET.',
      500
    );
  }
  return env.jwtSecret;
}

export class AuthService {
  constructor(private readonly repository = new AuthRepository()) {}

  private signToken(user: PublicUser): string {
    const secret = requireJwtSecret();
    const payload: JwtPayloadData = {
      sub: user.id,
      email: user.email,
    };
    const options: SignOptions = {
      expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
    };
    return jwt.sign(payload, secret, options);
  }

  verifyToken(token: string): { id: string; email: string } {
    const secret = requireJwtSecret();
    try {
      const decoded = jwt.verify(token, secret) as JwtPayloadData;
      if (!decoded?.sub || !decoded?.email) {
        throw new Error('Invalid payload');
      }
      return {
        id: decoded.sub,
        email: decoded.email,
      };
    } catch {
      throw new AppError(
        'Sesión no válida o expirada. Inicia sesión nuevamente.',
        401
      );
    }
  }

  async register(input: RegisterInput): Promise<AuthResult> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await this.repository.findByEmail(normalizedEmail);

    if (existing) {
      throw new AppError(
        'Ya existe una cuenta registrada con este correo electrónico.',
        409
      );
    }

    const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
    const user = await this.repository.create({
      name: input.name.trim(),
      email: normalizedEmail,
      passwordHash,
    });

    const token = this.signToken(user);
    return { token, user };
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const userWithPassword = await this.repository.findByEmail(normalizedEmail);

    if (!userWithPassword) {
      throw new AppError('Correo o contraseña incorrectos.', 401);
    }

    const isMatch = await bcrypt.compare(
      input.password,
      userWithPassword.passwordHash
    );
    if (!isMatch) {
      throw new AppError('Correo o contraseña incorrectos.', 401);
    }

    const user: PublicUser = {
      id: userWithPassword.id,
      name: userWithPassword.name,
      email: userWithPassword.email,
      hasSeenTour: userWithPassword.hasSeenTour,
      createdAt: userWithPassword.createdAt,
    };

    const token = this.signToken(user);
    return { token, user };
  }

  async getCurrentUser(userId: string): Promise<PublicUser> {
    const user = await this.repository.findById(userId);
    if (!user) {
      throw new AppError(
        'La sesión pertenece a una cuenta que ya no existe.',
        401
      );
    }
    return user;
  }

  async markTourCompleted(userId: string): Promise<PublicUser> {
    const user = await this.repository.markTourCompleted(userId);
    if (!user) {
      throw new AppError('Usuario no encontrado.', 404);
    }
    return user;
  }
}
