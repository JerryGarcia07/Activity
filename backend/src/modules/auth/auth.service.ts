import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../../config/env';
import { AppError } from '../../middlewares/errorHandler';
import { AuthRepository } from './auth.repository';
import {
  AuthResult,
  GoogleAuthInput,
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
  private readonly googleClient = new OAuth2Client();

  constructor(private readonly repository = new AuthRepository()) {}

  private signToken(user: PublicUser, rememberMe = true): string {
    const secret = requireJwtSecret();
    const payload: JwtPayloadData = {
      sub: user.id,
      email: user.email,
    };
    const options: SignOptions = {
      expiresIn: (rememberMe ? '30d' : '1d') as SignOptions['expiresIn'],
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

    const token = this.signToken(user, input.rememberMe ?? true);
    return { token, user };
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const userWithPassword = await this.repository.findByEmail(normalizedEmail);

    if (!userWithPassword) {
      throw new AppError('Correo o contraseña incorrectos.', 401);
    }

    if (!userWithPassword.passwordHash) {
      throw new AppError(
        'Esta cuenta fue creada con Google. Usa el botón "Continuar con Google".',
        401
      );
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
      authProvider: userWithPassword.authProvider,
      avatarUrl: userWithPassword.avatarUrl,
      hasSeenTour: userWithPassword.hasSeenTour,
      createdAt: userWithPassword.createdAt,
    };

    const token = this.signToken(user, input.rememberMe ?? true);
    return { token, user };
  }

  async authenticateWithGoogle(input: GoogleAuthInput): Promise<AuthResult> {
    const clientId = env.googleClientId || process.env.GOOGLE_CLIENT_ID || '';
    if (!clientId) {
      throw new AppError(
        'El inicio de sesión con Google aún no está configurado en el servidor (falta GOOGLE_CLIENT_ID).',
        503
      );
    }

    let payload;
    try {
      const ticket = await this.googleClient.verifyIdToken({
        idToken: input.credential,
        audience: clientId,
      });
      payload = ticket.getPayload();
    } catch {
      throw new AppError(
        'No se pudo verificar tu cuenta de Google. Inténtalo nuevamente.',
        401
      );
    }

    if (!payload?.sub || !payload.email) {
      throw new AppError(
        'La respuesta de Google no contiene un correo electrónico válido.',
        401
      );
    }

    if (payload.email_verified === false) {
      throw new AppError(
        'Tu correo de Google debe estar verificado para iniciar sesión.',
        401
      );
    }

    const googleId = payload.sub;
    const normalizedEmail = payload.email.trim().toLowerCase();
    const displayName = (payload.name || normalizedEmail.split('@')[0])
      .trim()
      .slice(0, 120);
    const avatarUrl = payload.picture ?? null;

    // 1. Buscar primero por google_id
    let user: PublicUser | null = null;
    const byGoogleId = await this.repository.findByGoogleId(googleId);

    if (byGoogleId) {
      user =
        avatarUrl && avatarUrl !== byGoogleId.avatarUrl
          ? await this.repository.updateAvatarUrl(byGoogleId.id, avatarUrl)
          : {
              id: byGoogleId.id,
              name: byGoogleId.name,
              email: byGoogleId.email,
              authProvider: byGoogleId.authProvider,
              avatarUrl: byGoogleId.avatarUrl,
              hasSeenTour: byGoogleId.hasSeenTour,
              createdAt: byGoogleId.createdAt,
            };
    } else {
      // 2. Si existe cuenta local con ese correo, vincular google_id sin perder sus tareas ni contraseña
      const byEmail = await this.repository.findByEmail(normalizedEmail);
      if (byEmail) {
        user = await this.repository.linkGoogleAccount(byEmail.id, {
          googleId,
          avatarUrl,
        });
      } else {
        // 3. Crear usuario nuevo con auth_provider='google' y has_seen_tour=false
        user = await this.repository.createGoogleUser({
          name: displayName,
          email: normalizedEmail,
          googleId,
          avatarUrl,
        });
      }
    }

    const token = this.signToken(user, input.rememberMe ?? true);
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
