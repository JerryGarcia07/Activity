import { NextFunction, Request, Response } from 'express';
import { AppError } from '../middlewares/errorHandler';
import { AuthService } from '../modules/auth/auth.service';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
      };
    }
  }
}

const authService = new AuthService();

export function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw new AppError(
        'Debes iniciar sesión para acceder a este recurso.',
        401
      );
    }

    const token = header.slice('Bearer '.length).trim();
    if (!token) {
      throw new AppError(
        'Token de autenticación ausente.',
        401
      );
    }

    req.user = authService.verifyToken(token);
    next();
  } catch (error) {
    next(error);
  }
}
