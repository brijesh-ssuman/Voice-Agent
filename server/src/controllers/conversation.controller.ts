import type { NextFunction, Request, Response } from 'express';
import { conversationService } from '../services/conversation.service';
import { getConversationOwner } from '../services/supabase.service';
import type { AuthenticatedRequestUser } from '../models/conversation.model';
import { HttpError } from '../utils/http-error';
import type { VoiceStartRequest } from '@shared/index';

function getUser(request: Request & { user?: AuthenticatedRequestUser }) {
  if (!request.user) {
    throw new HttpError(401, 'Authentication required');
  }

  return request.user;
}

export async function startConversation(
  request: Request & { user?: AuthenticatedRequestUser },
  response: Response,
  next: NextFunction,
) {
  try {
    const user = getUser(request);
    const payload = request.body as VoiceStartRequest | undefined;
    const result = await conversationService.startConversation(user.id);

    response.status(201).json({
      conversationId: result.conversationId,
      startedAt: result.startedAt,
      systemPrompt: payload?.systemPrompt ?? null,
    });
  } catch (error) {
    console.error(error);
    next(error);
  }
}

export async function endConversation(
  request: Request & { user?: AuthenticatedRequestUser },
  response: Response,
  next: NextFunction,
) {
  try {
    const user = getUser(request);
    const conversationId = String(request.body?.conversationId ?? '');

    if (!conversationId) {
      throw new HttpError(400, 'conversationId is required');
    }

    const result = await conversationService.stopConversation(conversationId, user.id);
    response.json(result);
  } catch (error) {
    console.error(error);
    next(error);
  }
}

export async function getHistory(
  request: Request & { user?: AuthenticatedRequestUser },
  response: Response,
  next: NextFunction,
) {
  try {
    const user = getUser(request);
    const history = await conversationService.loadHistory(user.id);
    response.json(history);
  } catch (error) {
    console.error(error);
    next(error);
  }
}

export async function getMessages(
  request: Request & { user?: AuthenticatedRequestUser },
  response: Response,
  next: NextFunction,
) {
  try {
    const user = getUser(request);
    const conversationId = String(request.params.conversationId ?? '');
    const ownerId = await getConversationOwner(conversationId);
    if (!ownerId || ownerId !== user.id) {
      throw new HttpError(403, 'Conversation access denied');
    }
    const messages = await conversationService.loadMessages(conversationId);
    response.json({ messages });
  } catch (error) {
    console.error(error);
    next(error);
  }
}