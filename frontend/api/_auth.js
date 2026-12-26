import crypto from 'node:crypto';

export const COOKIE_NAME = 'portfolio_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

const base64UrlEncode = (input) =>
  Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

const base64UrlDecode = (input) => {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(padded, 'base64').toString('utf8');
};

export const getMissingEnvVars = ({ requireGitHub = false } = {}) => {
  const missing = [];
  if (!process.env.ADMIN_USERNAME) missing.push('ADMIN_USERNAME');
  if (!process.env.ADMIN_PASSWORD && !process.env.ADMIN_PASSWORD_HASH) {
    missing.push('ADMIN_PASSWORD (or ADMIN_PASSWORD_HASH)');
  }
  if (!process.env.SESSION_SECRET) missing.push('SESSION_SECRET');
  if (requireGitHub && !process.env.GITHUB_DISPATCH_TOKEN) {
    missing.push('GITHUB_DISPATCH_TOKEN');
  }
  return missing;
};

const sign = (payloadB64, secret) =>
  base64UrlEncode(crypto.createHmac('sha256', secret).update(payloadB64).digest());

export const safeEqual = (a, b) => {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

export const verifyPassword = (inputPassword) => {
  const hashEnv = process.env.ADMIN_PASSWORD_HASH;
  if (hashEnv && hashEnv.includes(':')) {
    const [salt, expectedHex] = hashEnv.split(':');
    const derived = crypto.scryptSync(String(inputPassword), salt, 64).toString('hex');
    return safeEqual(derived, expectedHex);
  }
  const plainEnv = process.env.ADMIN_PASSWORD;
  if (!plainEnv) return false;
  return safeEqual(inputPassword, plainEnv);
};

export const createSessionToken = (username) => {
  const secret = process.env.SESSION_SECRET;
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    sub: username,
    role: 'ADMIN',
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };
  const payloadB64 = base64UrlEncode(JSON.stringify(payload));
  const signature = sign(payloadB64, secret);
  return `${payloadB64}.${signature}`;
};

export const parseCookies = (cookieHeader = '') => {
  const out = {};
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx === -1) return;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  });
  return out;
};

export const verifySessionRequest = (req) => {
  const secret = process.env.SESSION_SECRET;
  if (!secret) return null;

  const cookies = parseCookies(req.headers?.cookie || '');
  const token = cookies[COOKIE_NAME];
  if (!token || !token.includes('.')) return null;

  const [payloadB64, signature] = token.split('.');
  const expectedSig = sign(payloadB64, secret);
  if (!safeEqual(signature, expectedSig)) return null;

  try {
    const payload = JSON.parse(base64UrlDecode(payloadB64));
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    if (payload.role !== 'ADMIN') return null;
    return payload;
  } catch {
    return null;
  }
};

export const setSessionCookie = (res, token) => {
  const isProd = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
  const attrs = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ];
  if (isProd) attrs.push('Secure');
  res.setHeader('Set-Cookie', attrs.join('; '));
};

export const clearSessionCookie = (res) => {
  const isProd = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
  const attrs = [
    `${COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    'Max-Age=0',
  ];
  if (isProd) attrs.push('Secure');
  res.setHeader('Set-Cookie', attrs.join('; '));
};

export const readJsonBody = async (req) => {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body);
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
};
