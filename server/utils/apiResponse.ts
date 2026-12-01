import type { Response } from 'express';

export interface ApiResponseMeta {
  requestId: string | null;
  timestamp: string;
}

export function sendSuccess<T extends Record<string, unknown>>(
  res: Response,
  payload: T,
  statusCode = 200
): void {
  const meta: ApiResponseMeta = {
    requestId:
      typeof res.locals.requestId === 'string' ? res.locals.requestId : null,
    timestamp: new Date().toISOString(),
  };

  res.status(statusCode).json({
    ...payload,
    meta,
  });
}

export function sendError(
  res: Response,
  statusCode: number,
  error: string,
  message: string,
  details?: unknown
): void {
  const meta: ApiResponseMeta = {
    requestId:
      typeof res.locals.requestId === 'string' ? res.locals.requestId : null,
    timestamp: new Date().toISOString(),
  };

  res.status(statusCode).json({
    error,
    message,
    ...(details !== undefined ? { details } : {}),
    meta,
  });
}
