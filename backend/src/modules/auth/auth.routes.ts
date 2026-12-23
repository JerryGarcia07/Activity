import { Router } from 'express';
import { requireAuth } from '../../middlewares/authMiddleware';
import { AuthController } from './auth.controller';

const authRouter = Router();
const controller = new AuthController();

authRouter.post('/register', controller.register);
authRouter.post('/login', controller.login);
authRouter.get('/me', requireAuth, controller.me);

export { authRouter };
