import { Router } from 'express';
import { authenticateRequest } from '../middleware/auth.middleware';
import { endConversation, getHistory, startConversation, getMessages } from '../controllers/conversation.controller';

export const conversationRouter = Router();

conversationRouter.post('/start', authenticateRequest, startConversation);
conversationRouter.post('/end', authenticateRequest, endConversation);
conversationRouter.get('/:conversationId/messages', authenticateRequest, getMessages);
conversationRouter.get('/history', authenticateRequest, getHistory);