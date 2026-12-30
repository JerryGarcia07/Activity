import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middlewares/errorHandler';
import { AuthService } from './auth.service';
import {
  forgotPasswordSchema,
  googleAuthSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from './auth.validation';

export class AuthController {
  constructor(private readonly service = new AuthService()) {}

  register = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const payload = registerSchema.parse(req.body);
      const result = await this.service.register(payload);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  login = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const payload = loginSchema.parse(req.body);
      const result = await this.service.login(payload);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  googleAuth = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const payload = googleAuthSchema.parse(req.body);
      const result = await this.service.authenticateWithGoogle(payload);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  me = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user?.id) {
        throw new AppError('No autenticado.', 401);
      }
      const user = await this.service.getCurrentUser(req.user.id);
      res.status(200).json({ user });
    } catch (error) {
      next(error);
    }
  };

  completeTour = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user?.id) {
        throw new AppError('No autenticado.', 401);
      }
      const user = await this.service.markTourCompleted(req.user.id);
      res.status(200).json({ user });
    } catch (error) {
      next(error);
    }
  };

  forgotPassword = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const payload = forgotPasswordSchema.parse(req.body);
      const result = await this.service.requestPasswordReset(payload);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  resetPassword = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const payload = resetPasswordSchema.parse(req.body);
      const result = await this.service.resetPassword(payload);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}
