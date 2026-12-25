import { Router } from 'express';
import { UsersController } from './users.controller';

const usersRouter = Router();
const controller = new UsersController();

usersRouter.patch('/me', controller.updateProfile);
usersRouter.post('/me/avatar', controller.uploadAvatar);
usersRouter.delete('/me/avatar', controller.removeAvatar);
usersRouter.patch('/me/password', controller.changePassword);
usersRouter.delete('/me', controller.deleteAccount);

export { usersRouter };
