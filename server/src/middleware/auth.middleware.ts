import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../utils/http-error';
import type { AuthenticatedRequestUser } from '../models/conversation.model';
import type { Socket } from 'socket.io';
import type { SocketAuthPayload } from '../models/conversation.model';
import { getAdminSupabaseClient } from '../services/supabase.service';

function getBearerToken(headerValue: string | undefined): string | null {
  if (!headerValue?.startsWith('Bearer ')) {
    return null;
  }

  return headerValue.slice('Bearer '.length).trim() || null;
}

async function verifyToken(token: string): Promise<AuthenticatedRequestUser> {
  const supabaseAdmin = getAdminSupabaseClient();
  const { data, error } = await supabaseAdmin.auth.getUser(token);

  if (error || !data.user) {
    throw new HttpError(401, error?.message ?? 'Invalid Supabase token');
  }

  const user = data.user;

  return {
    id: user.id,
    email: user.email ?? null,
    fullName:
      typeof user.user_metadata?.['full_name'] === 'string'
        ? user.user_metadata['full_name']
        : typeof user.user_metadata?.['name'] === 'string'
          ? user.user_metadata['name']
          : null,
    avatarUrl: typeof user.user_metadata?.['avatar_url'] === 'string' ? user.user_metadata['avatar_url'] : null,
    accessToken: token,
  };
}

export async function authenticateRequest(request: Request, _response: Response, next: NextFunction) {
  try {
    const token = getBearerToken(request.header('authorization'));
    if (!token) {
      throw new HttpError(401, 'Missing Supabase bearer token');
    }

    const user = await verifyToken(token);
    (request as Request & { user: AuthenticatedRequestUser }).user = user;
    next();
  } catch (error) {
    console.error(error);
    next(error);
  }
}

export async function authenticateSocket(socket: Socket, next: (error?: Error) => void) {
  try {
    const socketAuth = socket.handshake.auth as SocketAuthPayload | undefined;
    const token = socketAuth?.token ?? getBearerToken(socket.handshake.headers.authorization);

    if (!token) {
      throw new HttpError(401, 'Missing Supabase token for websocket connection');
    }

    const user = await verifyToken(token);
    socket.data.user = user;
    next();
  } catch (error) {
    console.error(error);
    next(error instanceof Error ? error : new Error('Socket authentication failed'));
  }
}

export function requireAuth(request: Request & { user?: AuthenticatedRequestUser }, _response: Response, next: NextFunction) {
  if (!request.user) {
    next(new HttpError(401, 'Authentication required'));
    return;
  }

  next();
}