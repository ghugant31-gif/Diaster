import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '../..');

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

export interface ServerEnvConfig {
  nodeEnv: string;
  port: number;
  appUrl: string | null;
  sessionSecret: string;
  geminiApiKey: string | null;
  edgeGpuEndpoint: string | null;
  rateLimitWindowMs: number;
  rateLimitMax: number;
  firebaseConfigured: boolean;
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function getEnvConfig(): ServerEnvConfig {
  const rawGemini = process.env.GEMINI_API_KEY?.trim();
  const geminiApiKey =
    rawGemini && rawGemini !== 'MY_GEMINI_API_KEY' && rawGemini.length > 10
      ? rawGemini
      : null;

  const rawAppUrl = process.env.APP_URL?.trim();
  const appUrl =
    rawAppUrl && rawAppUrl !== 'MY_APP_URL' ? rawAppUrl.replace(/\/+$/, '') : null;

  const rawEdge = process.env.EDGE_GPU_ENDPOINT?.trim();
  const edgeGpuEndpoint = rawEdge && rawEdge.length > 0 ? rawEdge : null;

  const rawSecret = process.env.SESSION_SECRET?.trim();
  const sessionSecret =
    rawSecret && rawSecret.length >= 16 ? rawSecret : EPHEMERAL_FALLBACK_SECRET;

  const firebaseConfigured = fs.existsSync(
    path.resolve(PROJECT_ROOT, 'firebase-applet-config.json')
  );

  return {
    nodeEnv: process.env.NODE_ENV?.trim() || 'development',
    port: parsePositiveInt(process.env.PORT, 3000),
    appUrl,
    sessionSecret,
    geminiApiKey,
    edgeGpuEndpoint,
    rateLimitWindowMs: parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
    rateLimitMax: parsePositiveInt(process.env.RATE_LIMIT_MAX, 200),
    firebaseConfigured,
  };
}
