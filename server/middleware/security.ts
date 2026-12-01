import cors from 'cors';
import type { CorsOptions } from 'cors';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';

export function buildAllowedOrigins(): string[] {
  const origins = new Set<string>([
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'https://localhost:3000',
  ]);
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl && appUrl !== 'MY_APP_URL') {
    origins.add(appUrl.replace(/\/+$/, ''));
  }
  return Array.from(origins);
}

export function isOriginAllowed(origin: string | undefined): boolean {
  if (!origin) return true; // Same-origin, curl, or server-to-server requests
  const allowed = buildAllowedOrigins();
  if (allowed.includes(origin)) return true;
  try {
    const parsed = new URL(origin);
    if (parsed.protocol === 'https:' && parsed.hostname.endsWith('.run.app')) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export const corsOptions: CorsOptions = {
  origin(origin, callback) {
    if (isOriginAllowed(origin)) {
      callback(null, true);
    } else {
      callback(new Error('CORS_ORIGIN_NOT_ALLOWED'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
};

export const strictCorsMiddleware = cors(corsOptions);

export const helmetSecurityMiddleware = helmet({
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
      frameAncestors: ["'self'", 'https://aistudio.google.com', 'https://*.google.com'],
    },
  },
  xFrameOptions: false,
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
});

export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'RATE_LIMIT_EXCEEDED',
    message: 'Too many API requests from this client. Please wait before retrying.',
  },
});

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'AUTH_RATE_LIMIT_EXCEEDED',
    message: 'Too many authentication attempts. Please try again later.',
  },
});

export const analyzeRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'ANALYZE_RATE_LIMIT_EXCEEDED',
    message:
      'AI analysis rate limit reached. Please wait before submitting another frame.',
  },
});
