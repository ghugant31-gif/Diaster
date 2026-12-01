import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { getEnvConfig } from '../config/env';

export type LogLevel = 'info' | 'warn' | 'error';

export function logServerEvent(
  level: LogLevel,
  event: string,
  details: Record<string, unknown> = {}
): void {
  const { nodeEnv } = getEnvConfig();
  if (nodeEnv === 'test' && level !== 'error') {
    return;
  }

  const entry = {
    timestamp: new Date().toISOString(),
    level,
    service: 'disasterx-api',
    event,
    ...details,
  };

  const line = JSON.stringify(entry);
  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.info(line);
  }
}

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const incomingId = req.header('x-request-id')?.trim();
  const requestId =
    incomingId && incomingId.length <= 64 ? incomingId : crypto.randomUUID();

  res.locals.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  const startedAt = process.hrtime.bigint();

  res.on('finish', () => {
    const path = req.originalUrl || req.url;
    const statusCode = res.statusCode;
    if (!path.startsWith('/api') && statusCode < 400) {
      return;
    }

    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    const level: LogLevel =
      statusCode >= 500 ? 'error' : statusCode >= 400 ? 'warn' : 'info';

    logServerEvent(level, 'http_request', {
      requestId,
      method: req.method,
      path,
      statusCode,
      durationMs: Number(durationMs.toFixed(2)),
      ip: req.ip,
      userAgent: req.get('user-agent') || 'unknown',
    });
  });

  next();
}
