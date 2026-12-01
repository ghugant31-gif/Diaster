import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import { getEnvConfig } from '../config/env';
import { logServerEvent } from '../middleware/requestLogger';
import { sendError, sendSuccess } from '../utils/apiResponse';

const SESSION_SECRET = getEnvConfig().sessionSecret;

export interface PublicAuthUser {
  id: string;
  name: string;
  email: string;
  role: 'Incident Commander' | 'GIS Analyst' | 'Field Responder' | 'Relief Coordinator';
  organization: string;
  authMode: 'local-server';
}

interface StoredUser {
  id: string;
  name: string;
  email: string;
  role: PublicAuthUser['role'];
  organization: string;
  salt: string;
  passwordHash: string;
}

const usersByEmail = new Map<string, StoredUser>();
const activeTokens = new Map<string, PublicAuthUser>();

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function issueToken(user: PublicAuthUser): string {
  const raw = crypto.randomBytes(24).toString('hex');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(raw).digest('hex');
  const token = `${raw}.${sig}`;
  activeTokens.set(token, user);
  return token;
}

export function getAuthUserFromRequest(req: Request): PublicAuthUser | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return activeTokens.get(token) ?? null;
}

export function clearAuthStateForTests(): void {
  usersByEmail.clear();
  activeTokens.clear();
}

export function registerOperator(req: Request, res: Response): void {
  const { name, email, password, role, organization } = req.body as {
    name: string;
    email: string;
    password: string;
    role: PublicAuthUser['role'];
    organization: string;
  };

  if (usersByEmail.has(email)) {
    sendError(
      res,
      409,
      'ACCOUNT_EXISTS',
      'An operator account with this email already exists.'
    );
    return;
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(password, salt);
  const newUser: StoredUser = {
    id: `OP-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    name,
    email,
    role,
    organization,
    salt,
    passwordHash,
  };
  usersByEmail.set(email, newUser);

  const publicUser: PublicAuthUser = {
    id: newUser.id,
    name: newUser.name,
    email: newUser.email,
    role: newUser.role,
    organization: newUser.organization,
    authMode: 'local-server',
  };
  const token = issueToken(publicUser);
  logServerEvent('info', 'operator_registered', {
    requestId: res.locals.requestId ?? null,
    operatorId: publicUser.id,
    role: publicUser.role,
  });
  sendSuccess(res, { user: publicUser, token }, 201);
}

export function loginOperator(req: Request, res: Response): void {
  const { email, password } = req.body as { email: string; password: string };
  const stored = usersByEmail.get(email);
  if (!stored) {
    sendError(res, 401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    return;
  }

  const candidateHash = Buffer.from(hashPassword(password, stored.salt), 'hex');
  const storedHash = Buffer.from(stored.passwordHash, 'hex');
  if (
    candidateHash.length !== storedHash.length ||
    !crypto.timingSafeEqual(candidateHash, storedHash)
  ) {
    sendError(res, 401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    return;
  }

  const publicUser: PublicAuthUser = {
    id: stored.id,
    name: stored.name,
    email: stored.email,
    role: stored.role,
    organization: stored.organization,
    authMode: 'local-server',
  };
  const token = issueToken(publicUser);
  sendSuccess(res, { user: publicUser, token });
}

export function demoOperatorLogin(_req: Request, res: Response): void {
  const demoUser: PublicAuthUser = {
    id: 'OP-DEMO-01',
    name: 'Sarah Jenkins',
    email: 's.jenkins@disasterx-demo.org',
    role: 'Incident Commander',
    organization: 'Coastal Rapid Response Command (Demo)',
    authMode: 'local-server',
  };
  const token = issueToken(demoUser);
  sendSuccess(res, { user: demoUser, token });
}

export function getCurrentOperator(req: Request, res: Response): void {
  const user = getAuthUserFromRequest(req);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'No active session.');
    return;
  }
  sendSuccess(res, { user });
}

export function logoutOperator(req: Request, res: Response): void {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    activeTokens.delete(header.slice('Bearer '.length).trim());
  }
  sendSuccess(res, { ok: true });
}

