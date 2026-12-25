import bcrypt from 'bcryptjs';
import { AppError } from '../../middlewares/errorHandler';
import { PublicUser } from '../auth/auth.types';
import { UsersRepository } from './users.repository';
import { validateAvatarDataUrl } from './users.validation';

const SALT_ROUNDS = 10;

export class UsersService {
  constructor(private readonly repository = new UsersRepository()) {}

  async updateProfile(
    userId: string,
    input: { name?: string; avatarUrl?: string | null }
  ): Promise<PublicUser> {
    const updates: { name?: string; avatarUrl?: string | null } = {};

    if (input.name !== undefined) {
      const trimmedName = input.name.trim();
      if (trimmedName.length < 2) {
        throw new AppError('El nombre debe tener al menos 2 caracteres.', 400);
      }
      updates.name = trimmedName;
    }

    if (input.avatarUrl !== undefined) {
      if (input.avatarUrl === null || input.avatarUrl.trim() === '') {
        updates.avatarUrl = null;
      } else if (input.avatarUrl.trim().startsWith('data:')) {
        updates.avatarUrl = validateAvatarDataUrl(input.avatarUrl);
      } else {
        updates.avatarUrl = input.avatarUrl.trim();
      }
    }

    const updated = await this.repository.updateProfile(userId, updates);
    if (!updated) {
      throw new AppError('Usuario no encontrado.', 404);
    }

    return updated;
  }

  async uploadAvatar(userId: string, dataUrl: string): Promise<PublicUser> {
    const validatedDataUrl = validateAvatarDataUrl(dataUrl);
    const updated = await this.repository.updateAvatar(userId, validatedDataUrl);
    if (!updated) {
      throw new AppError('Usuario no encontrado.', 404);
    }
    return updated;
  }

  async removeAvatar(userId: string): Promise<PublicUser> {
    const updated = await this.repository.updateAvatar(userId, null);
    if (!updated) {
      throw new AppError('Usuario no encontrado.', 404);
    }
    return updated;
  }

  async changePassword(
    userId: string,
    input: { currentPassword: string; newPassword: string }
  ): Promise<PublicUser> {
    const user = await this.repository.findAuthById(userId);
    if (!user) {
      throw new AppError('Usuario no encontrado.', 404);
    }

    if (user.authProvider !== 'local' || !user.passwordHash) {
      throw new AppError(
        'Esta cuenta se gestiona con Google y no permite cambiar la contraseña desde aquí.',
        400
      );
    }

    const isCurrentValid = await bcrypt.compare(
      input.currentPassword,
      user.passwordHash
    );
    if (!isCurrentValid) {
      throw new AppError('La contraseña actual es incorrecta.', 400);
    }

    const isSamePassword = await bcrypt.compare(
      input.newPassword,
      user.passwordHash
    );
    if (isSamePassword) {
      throw new AppError(
        'La nueva contraseña debe ser diferente a la contraseña actual.',
        400
      );
    }

    const newHash = await bcrypt.hash(input.newPassword, SALT_ROUNDS);
    await this.repository.updatePassword(userId, newHash);

    const { passwordHash: _ignored, ...publicUser } = user;
    return publicUser;
  }

  async deleteAccount(userId: string): Promise<void> {
    const deleted = await this.repository.deleteUser(userId);
    if (!deleted) {
      throw new AppError('Usuario no encontrado.', 404);
    }
  }
}
