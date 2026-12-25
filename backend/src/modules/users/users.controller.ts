import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middlewares/errorHandler';
import { UsersService } from './users.service';
import {
  changePasswordSchema,
  updateProfileSchema,
  uploadAvatarSchema,
} from './users.validation';

export class UsersController {
  constructor(private readonly service = new UsersService()) {}

  updateProfile = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user?.id) {
        throw new AppError('No autenticado.', 401);
      }
      const parsed = updateProfileSchema.parse(req.body);
      const avatarUrl =
        parsed.avatarUrl !== undefined ? parsed.avatarUrl : parsed.avatar_url;
      const user = await this.service.updateProfile(req.user.id, {
        name: parsed.name,
        avatarUrl,
      });
      res.status(200).json({ user });
    } catch (error) {
      next(error);
    }
  };

  uploadAvatar = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user?.id) {
        throw new AppError('No autenticado.', 401);
      }
      const parsed = uploadAvatarSchema.parse(req.body);
      const user = await this.service.uploadAvatar(req.user.id, parsed.dataUrl);
      res.status(200).json({ user });
    } catch (error) {
      next(error);
    }
  };

  removeAvatar = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user?.id) {
        throw new AppError('No autenticado.', 401);
      }
      const user = await this.service.removeAvatar(req.user.id);
      res.status(200).json({ user });
    } catch (error) {
      next(error);
    }
  };

  changePassword = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user?.id) {
        throw new AppError('No autenticado.', 401);
      }
      const parsed = changePasswordSchema.parse(req.body);
      const user = await this.service.changePassword(req.user.id, parsed);
      res.status(200).json({ user, message: 'Contraseña actualizada correctamente.' });
    } catch (error) {
      next(error);
    }
  };

  deleteAccount = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user?.id) {
        throw new AppError('No autenticado.', 401);
      }
      await this.service.deleteAccount(req.user.id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}
