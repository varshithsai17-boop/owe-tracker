/**
 * Tiny signed-session helper built on the Web Crypto API so it runs in BOTH
 * the Edge middleware and Node route handlers. The cookie value is
 * `<expiry>.<hmac>` — tamper-proof without any DB lookup.
 */
const enc = new TextEncoder();

async function getKey(secret) {
  return crypto.subtle.importKey(
    'raw',
    enc.encode(secret || ''),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

function toB64Url(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const THIRTY_DAYS_MS = 1000 * 60 * 60 * 24 * 30;

export async function signSession(secret, ttlMs = THIRTY_DAYS_MS, now = Date.now()) {
  const payload = String(now + ttlMs);
  const key = await getKey(secret);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
  return `${payload}.${toB64Url(sig)}`;
}

export async function verifySession(secret, token, now = Date.now()) {
  if (!token || typeof token !== 'string') return false;
  const dot = token.indexOf('.');
  if (dot <= 0) return false;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const key = await getKey(secret);
  const expected = toB64Url(await crypto.subtle.sign('HMAC', key, enc.encode(payload)));
  if (expected !== sig) return false;
  const exp = Number(payload);
  if (!Number.isFinite(exp) || now > exp) return false;
  return true;
}

export const SESSION_COOKIE = 'owe_session';
