import { Router } from 'express';
import { authenticateRequest } from '../middleware/auth.middleware';
import { getSession, logout } from '../controllers/auth.controller';

export const authRouter = Router();

authRouter.get('/session', authenticateRequest, getSession);
authRouter.post('/logout', authenticateRequest, logout);