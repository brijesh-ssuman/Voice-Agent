import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import path from 'node:path';
import { authRouter } from './routes/auth.routes';
import { conversationRouter } from './routes/conversation.routes';
import { env } from './config/env';
import { HttpError } from './utils/http-error';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.APP_BASE_URL,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));

  app.get('/healthz', (_request, response) => {
    response.json({ ok: true });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/conversation', conversationRouter);

  const clientDistPath = path.resolve(process.cwd(), 'client/dist');
  app.use(express.static(clientDistPath));

  app.get(/^(?!\/api|\/ws).*/, (request, response, next) => {
    response.sendFile(path.join(clientDistPath, 'index.html'), (error) => {
      if (error) {
        next();
      }
    });
  });

  app.use((request, _response, next) => {
    next(new HttpError(404, `Route not found: ${request.method} ${request.path}`));
  });

  app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
    console.error(error);
    if (error instanceof Error && error.stack) {
      console.error(error.stack);
    }

    const statusCode = error instanceof HttpError ? error.statusCode : 500;
    const message = error instanceof Error ? error.message : 'Unexpected server error';

    if (env.NODE_ENV === 'development') {
      response.status(statusCode).json({
        error: message,
        stack: error instanceof Error ? error.stack : undefined,
      });
      return;
    }

    response.status(statusCode).json({ error: 'Unexpected server error' });
  });

  return app;
}