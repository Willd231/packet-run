// Packet Run: shared auth helpers for the API functions. The leading underscore keeps Vercel from
// turning this file into an endpoint.
//
// Sign-in flow
//   1. GET  /api/auth hands the page a one-time nonce (also set as an HttpOnly cookie).
//   2. The page shows Google's button with that nonce. Google returns a signed ID token.
//   3. POST /api/auth verifies the token's signature against Google's public keys, its audience
//      (GOOGLE_CLIENT_ID), issuer, expiry, verified email and nonce, then issues our own session cookie.
//   4. The session cookie is HMAC-signed with SESSION_SECRET, HttpOnly, Secure, SameSite=Lax, and
//      __Host- prefixed, so page scripts can't read it and other sites can't set or send it.
//
// Environment variables
//   GOOGLE_CLIENT_ID   OAuth 2.0 Web client ID from Google Cloud Console. Turns sign-in on.
//   SESSION_SECRET     at least 32 random characters. Signs session cookies; changing it signs everyone out.
//   ALLOWED_EMAILS     comma-separated Gmail addresses allowed to use Claude features (they spend your
//                      API credit). Anyone can sign in to sync their own progress.

const crypto = require('crypto');

const SESSION_COOKIE = '__Host-pr_session';
const NONCE_COOKIE = '__Host-pr_nonce';
const SESSION_DAYS = 30;
const GOOGLE_ISSUERS = new Set(['accounts.google.com', 'https://accounts.google.com']);

const clientId = () => process.env.GOOGLE_CLIENT_ID || '';
const secret = () => process.env.SESSION_SECRET || '';
const loginConfigured = () => Boolean(clientId() && secret().length >= 32);
const allowedEmails = () => new Set((process.env.ALLOWED_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean));
const isAllowed = email => Boolean(email) && allowedEmails().has(String(email).toLowerCase());

const b64u = buf => Buffer.from(buf).toString('base64url');
const hmac = data => crypto.createHmac('sha256', secret()).update(data).digest();

function parseCookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
function cookie(name, value, maxAge) {
  return `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}

/* ---------- our session token: v1.<payload>.<hmac> ---------- */
function signSession(user) {
  const now = Math.floor(Date.now() / 1000);
  const body = b64u(JSON.stringify({sub: user.sub, email: user.email, name: user.name || '', picture: user.picture || '', iat: now, exp: now + SESSION_DAYS * 86400}));
  return `v1.${body}.${b64u(hmac('v1.' + body))}`;
}
function readSession(req) {
  if (!loginConfigured()) return null;
  const tok = parseCookies(req)[SESSION_COOKIE];
  if (!tok) return null;
  const [v, body, sig] = tok.split('.');
  if (v !== 'v1' || !body || !sig) return null;
  const want = hmac('v1.' + body), got = Buffer.from(sig, 'base64url');
  if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) return null;
  try {
    const s = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    return s && s.sub && s.exp > Date.now() / 1000 ? s : null;
  } catch { return null; }
}
const sessionCookie = user => cookie(SESSION_COOKIE, signSession(user), SESSION_DAYS * 86400);
const clearSessionCookie = () => cookie(SESSION_COOKIE, '', 0);

/* ---------- one-time nonce, bound to the browser by cookie ---------- */
function newNonce() { return crypto.randomBytes(18).toString('base64url'); }
const nonceCookie = n => cookie(NONCE_COOKIE, n, 600);
const clearNonceCookie = () => cookie(NONCE_COOKIE, '', 0);
const readNonce = req => parseCookies(req)[NONCE_COOKIE] || '';

/* ---------- Google ID token verification (RS256 against Google's published keys) ---------- */
let jwks = null, jwksUntil = 0;
async function googleKeys(force) {
  if (jwks && !force && Date.now() < jwksUntil) return jwks;
  const r = await fetch('https://www.googleapis.com/oauth2/v3/certs');
  if (!r.ok) throw new Error('could not fetch Google signing keys');
  const age = Number((r.headers.get('cache-control') || '').match(/max-age=(\d+)/)?.[1] || 3600);
  jwks = (await r.json()).keys || [];
  jwksUntil = Date.now() + age * 1000;
  return jwks;
}
async function verifyGoogleIdToken(token, expectedNonce) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) throw new Error('malformed token');
  const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
  if (header.alg !== 'RS256' || !header.kid) throw new Error('unexpected token algorithm');
  let jwk = (await googleKeys()).find(k => k.kid === header.kid);
  if (!jwk) jwk = (await googleKeys(true)).find(k => k.kid === header.kid); // keys rotate
  if (!jwk) throw new Error('unknown signing key');
  const ok = crypto.verify('RSA-SHA256', Buffer.from(parts[0] + '.' + parts[1]), crypto.createPublicKey({key: jwk, format: 'jwk'}), Buffer.from(parts[2], 'base64url'));
  if (!ok) throw new Error('bad signature');
  const p = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  const now = Date.now() / 1000;
  if (!GOOGLE_ISSUERS.has(p.iss)) throw new Error('wrong issuer');
  if (p.aud !== clientId()) throw new Error('token was issued for a different app');
  if (!(p.exp > now - 60) || !(p.iat < now + 300)) throw new Error('token expired');
  if (p.email_verified !== true || !p.email) throw new Error('email not verified');
  const got = Buffer.from(String(p.nonce || '')), want = Buffer.from(String(expectedNonce || ''));
  if (!want.length || got.length !== want.length || !crypto.timingSafeEqual(got, want)) throw new Error('nonce mismatch');
  return {sub: String(p.sub), email: String(p.email).toLowerCase(), name: p.name || '', picture: p.picture || ''};
}

/* ---------- request guards ---------- */
// Cookies are SameSite=Lax already; this also refuses cross-site POSTs that carry an Origin header.
function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try { return new URL(origin).host === req.headers.host; } catch { return false; }
}
function readJson(req) {
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  return body && typeof body === 'object' ? body : null;
}
const publicUser = s => s && {email: s.email, name: s.name, picture: s.picture, allowed: isAllowed(s.email)};

module.exports = {
  loginConfigured, clientId, isAllowed, readSession, sessionCookie, clearSessionCookie,
  newNonce, nonceCookie, clearNonceCookie, readNonce, verifyGoogleIdToken, sameOrigin, readJson, publicUser
};
