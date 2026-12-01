import cors from 'cors';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { getEnvConfig } from './config/env';
import { getMapTile } from './controllers/tileController';
import { logServerEvent, requestLogger } from './middleware/requestLogger';
import { corsOptions } from './middleware/security';
import { createApiRouter } from './routes/apiRoutes';
import { sendError } from './utils/apiResponse';

export function createApp() {
  const app = express();
  const env = getEnvConfig();

  app.set('trust proxy', 1);

  // Structured request tracing & latency logging
  app.use(requestLogger);

  // Security headers via Helmet (iframe-safe for AI Studio preview + Leaflet tiles)
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: [
            "'self'",
            'data:',
            'blob:',
            'https://*.basemaps.cartocdn.com',
            'https://basemaps.cartocdn.com',
            'https://server.arcgisonline.com',
            'https://*.arcgisonline.com',
            'https://tile.openstreetmap.org',
            'https://*.tile.openstreetmap.org',
          ],
          mediaSrc: ["'self'", 'blob:', 'data:'],
          connectSrc: [
            "'self'",
            'https://*.basemaps.cartocdn.com',
            'https://basemaps.cartocdn.com',
            'https://server.arcgisonline.com',
            'https://*.arcgisonline.com',
            'https://tile.openstreetmap.org',
            'https://*.tile.openstreetmap.org',
          ],
          frameAncestors: [
            "'self'",
            'https://aistudio.google.com',
            'https://*.google.com',
          ],
        },
      },
      xFrameOptions: false,
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  // Strict origin allowlist via CORS
  app.use(cors(corsOptions));

  app.use(express.json({ limit: '30mb' }));

  // Same-origin map tile fallback route (exempt from strict API JSON rate limit)
  app.get('/api/tiles/:provider/:z/:x/:y', getMapTile);

  // API rate limiter protecting all /api/* routes with safe env fallbacks
  const apiLimiter = rateLimit({
    windowMs: env.rateLimitWindowMs,
    max: env.rateLimitMax,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many API requests from this client. Please wait before retrying.',
    },
  });

  app.use('/api', apiLimiter, createApiRouter());

  // Centralized error handler for CORS rejections and malformed JSON payloads
  app.use((err: unknown, req: Request, res: Response, _next: NextFunction): void => {
    if (err instanceof Error && err.message === 'CORS_ORIGIN_NOT_ALLOWED') {
      sendError(
        res,
        403,
        'CORS_FORBIDDEN',
        'Origin is not permitted by DisasterX CORS policy.'
      );
      return;
    }

    const message = err instanceof Error ? err.message : 'Internal server error.';
    logServerEvent('error', 'unhandled_server_error', {
      requestId: res.locals.requestId ?? null,
      path: req.originalUrl,
      error: message,
    });
    sendError(res, 500, 'INTERNAL_ERROR', message);
  });

  return app;
}

