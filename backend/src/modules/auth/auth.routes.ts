import { Router } from 'express';
import { requireAuth } from '../../middlewares/authMiddleware';
import { AuthController } from './auth.controller';

const authRouter = Router();
const controller = new AuthController();

authRouter.post('/register', controller.register);
authRouter.post('/login', controller.login);
authRouter.post('/google', controller.googleAuth);
authRouter.get('/me', requireAuth, controller.me);
authRouter.patch('/tour-completed', requireAuth, controller.completeTour);

export { authRouter };
