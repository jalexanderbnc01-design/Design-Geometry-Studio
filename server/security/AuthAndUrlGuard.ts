import crypto from 'node:crypto';
import path from 'node:path';
import type { Request, Response, NextFunction } from 'express';

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

function getSigningSecret(): string {
  const envSecret = process.env.AI_CONTROL_SECRET?.trim();
  return envSecret && envSecret.length >= 16 ? envSecret : EPHEMERAL_SECRET;
}

export interface SessionTokenPayload {
  sid: string;
  iat: number;
  exp: number;
}

export function issueSessionToken(sessionId?: string): { token: string; sessionId: string; expiresAt: number } {
  const sid = sessionId || crypto.randomUUID();
  const iat = Date.now();
  const exp = iat + 1000 * 60 * 60 * 4; // 4 hours
  const payload: SessionTokenPayload = { sid, iat, exp };
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSigningSecret()).update(body).digest('base64url');
  return {
    token: `${body}.${sig}`,
    sessionId: sid,
    expiresAt: exp
  };
}

export function verifySessionToken(token: string): SessionTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', getSigningSecret()).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionTokenPayload;
    if (!decoded.sid || typeof decoded.exp !== 'number' || Date.now() > decoded.exp) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function isTrustedRequestOrigin(req: Request): boolean {
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (!origin) return true; // Same-origin fetch without Origin header or server/curl local tool call
  try {
    const parsedOrigin = new URL(origin);
    if (host && parsedOrigin.host === host) return true;
    const allowedOrigins = getApprovedOrigins();
    return allowedOrigins.includes(parsedOrigin.origin);
  } catch {
    return false;
  }
}

export function requireAiAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing AI control Bearer session token' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const verified = verifySessionToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Invalid or expired AI control session token' });
    return;
  }
  (req as Request & { aiSession?: SessionTokenPayload }).aiSession = verified;
  next();
}

export function getApprovedOrigins(): string[] {
  const list = ['http://localhost:3000', 'http://127.0.0.1:3000'];
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl && appUrl !== 'MY_APP_URL') {
    try {
      list.push(new URL(appUrl).origin);
    } catch {
      // ignore malformed env
    }
  }
  const extra = process.env.PLAYWRIGHT_APPROVED_ORIGINS?.trim();
  if (extra) {
    for (const entry of extra.split(',')) {
      const cleaned = entry.trim();
      if (!cleaned) continue;
      try {
        list.push(new URL(cleaned).origin);
      } catch {
        // ignore invalid origin
      }
    }
  }
  return Array.from(new Set(list));
}

export function validateApprovedUrl(rawUrl: string): { ok: true; url: string } | { ok: false; reason: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, reason: 'Invalid URL format' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, reason: `Disallowed URL protocol: ${parsed.protocol}` };
  }

  const host = parsed.hostname.toLowerCase();
  if (host === '169.254.169.254' || host === 'metadata.google.internal' || host.endsWith('.internal')) {
    return { ok: false, reason: 'Blocked cloud metadata or internal host' };
  }

  const approved = getApprovedOrigins();
  if (!approved.includes(parsed.origin)) {
    return {
      ok: false,
      reason: `URL origin ${parsed.origin} is outside approved application origins (${approved.join(', ')})`
    };
  }

  return { ok: true, url: parsed.toString() };
}

export function resolveAuthorizedUploadPath(requestedPath: string): { ok: true; resolved: string } | { ok: false; reason: string } {
  if (!requestedPath || typeof requestedPath !== 'string') {
    return { ok: false, reason: 'File path is required' };
  }

  const allowedRoots = [
    path.resolve(process.cwd(), 'public'),
    path.resolve(process.cwd(), 'test-assets')
  ];

  const candidate = path.isAbsolute(requestedPath)
    ? path.resolve(requestedPath)
    : path.resolve(process.cwd(), requestedPath);

  for (const baseDir of allowedRoots) {
    if (candidate.startsWith(baseDir + path.sep)) {
      return { ok: true, resolved: candidate };
    }
  }

  return {
    ok: false,
    reason: 'Upload path rejected: files must reside strictly inside public/ or test-assets/'
  };
}
