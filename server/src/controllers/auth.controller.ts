import type { Request, Response } from 'express';
import type { AuthenticatedRequestUser } from '../models/conversation.model';

export function getSession(request: Request & { user?: AuthenticatedRequestUser }, response: Response) {
  response.json({
    user: request.user
      ? {
          id: request.user.id,
          email: request.user.email,
          fullName: request.user.fullName,
          avatarUrl: request.user.avatarUrl,
        }
      : null,
  });
}

export function logout(_request: Request, response: Response) {
  response.status(204).send();
}