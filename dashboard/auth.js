const crypto = require('crypto');

// ── Sign in with Google ───────────────────────────────────────────────
// The dashboard is locked to the Google accounts listed in ALLOWED_EMAILS.
// Env vars (set in the dashboard's Vercel project):
//   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET  — from a Google Cloud "OAuth client ID" (Web application)
//   ALLOWED_EMAILS                         — comma-separated, e.g. "a@gmail.com,b@gmail.com"
//   SESSION_SECRET                         — signs the session cookie
// Until GOOGLE_CLIENT_ID is set the gate stays OFF and the dashboard is public,
// so deploying this code can never lock the owner out mid-setup.

const COOKIE = 'dash_session';
const STATE_COOKIE = 'dash_oauth_state';
const MAX_AGE_MS = 180 * 24 * 60 * 60 * 1000; // stay signed in ~6 months per device
const DEFAULT_ALLOWED = 'conhudbusiness@gmail.com';

function sign(payloadObj, secret) {
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const mac = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${mac}`;
}

function verify(token, secret) {
  if (!secret || !token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, mac] = token.split('.');
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const a = Buffer.from(mac); const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  let obj;
  try { obj = JSON.parse(Buffer.from(payload, 'base64url').toString()); } catch { return null; }
  if (!obj || typeof obj.exp !== 'number' || obj.exp < Date.now()) return null;
  return obj;
}

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

// In production (Turso configured) require Secure cookies; locally allow http.
function cookieFlags(maxAgeSec) {
  const secure = process.env.TURSO_DATABASE_URL ? ' Secure;' : '';
  return `HttpOnly;${secure} SameSite=Lax; Max-Age=${maxAgeSec}; Path=/`;
}

function gateEnabled() {
  return Boolean(process.env.GOOGLE_CLIENT_ID);
}

function allowedEmails(raw = process.env.ALLOWED_EMAILS || DEFAULT_ALLOWED) {
  return raw.split(',').map(e => e.trim().toLowerCase()).filter(Boolean);
}

// Validates the claims of an ID token that came straight from Google's token
// endpoint over TLS (so the signature check is not required, per OpenID Connect).
// Returns the allowed email, or null.
function checkIdTokenClaims(claims, clientId, allowed) {
  if (!claims) return null;
  if (claims.aud !== clientId) return null;
  if (!['accounts.google.com', 'https://accounts.google.com'].includes(claims.iss)) return null;
  if (typeof claims.exp !== 'number' || claims.exp * 1000 < Date.now()) return null;
  if (claims.email_verified !== true && claims.email_verified !== 'true') return null;
  const email = String(claims.email || '').toLowerCase();
  return allowed.includes(email) ? email : null;
}

function decodeJwtPayload(jwt) {
  try { return JSON.parse(Buffer.from(String(jwt).split('.')[1], 'base64url').toString()); }
  catch { return null; }
}

function originOf(req) {
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  return `${String(proto).split(',')[0]}://${host}`;
}

const page = (body) => `<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Fantasma Dashboard — Sign in</title>
<style>
  body{margin:0;height:100vh;display:flex;align-items:center;justify-content:center;background:#040C14;font-family:system-ui,sans-serif}
  .box{background:#0a1420;padding:32px;border-radius:12px;width:300px;text-align:center;border:1px solid #1d2a3a}
  h1{color:#C5B358;font-size:20px;margin:0 0 20px;letter-spacing:1px}
  a.btn{display:block;padding:12px;border-radius:8px;background:#C5B358;color:#040C14;font-weight:700;text-decoration:none}
  .err{color:#e98a8a;font-size:13px;margin-bottom:14px}
</style></head><body><div class="box"><h1>FANTASMA DASHBOARD</h1>${body}</div></body></html>`;

const LOGIN_PAGE = page('<a class="btn" href="/auth/google">Sign in with Google</a>');
const DENIED_PAGE = page('<div class="err">That Google account isn\'t allowed into this dashboard.</div><a class="btn" href="/auth/google">Try another account</a>');

function requireAuth(req, res, next) {
  if (!gateEnabled()) return next();
  const token = parseCookies(req.headers.cookie)[COOKIE];
  if (verify(token, process.env.SESSION_SECRET)) return next();
  if ((req.headers.accept || '').includes('text/html')) {
    return res.status(200).type('html').send(LOGIN_PAGE);
  }
  return res.status(401).json({ error: 'Unauthorized' });
}

function mountAuth(app) {
  app.get('/auth/google', (req, res) => {
    if (!gateEnabled()) return res.redirect('/');
    const state = crypto.randomBytes(16).toString('base64url');
    const params = new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      redirect_uri: `${originOf(req)}/auth/google/callback`,
      response_type: 'code',
      scope: 'openid email',
      state,
      prompt: 'select_account',
    });
    res.setHeader('Set-Cookie', `${STATE_COOKIE}=${state}; ${cookieFlags(600)}`);
    res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
  });

  app.get('/auth/google/callback', async (req, res) => {
    if (!gateEnabled()) return res.redirect('/');
    const clearState = `${STATE_COOKIE}=; ${cookieFlags(0)}`;
    const expectedState = parseCookies(req.headers.cookie)[STATE_COOKIE];
    if (!req.query.code || !expectedState || req.query.state !== expectedState) {
      res.setHeader('Set-Cookie', clearState);
      return res.status(400).type('html').send(page('<div class="err">Sign-in expired. Please try again.</div><a class="btn" href="/auth/google">Sign in with Google</a>'));
    }
    let claims = null;
    try {
      const r = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code: String(req.query.code),
          client_id: process.env.GOOGLE_CLIENT_ID,
          client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
          redirect_uri: `${originOf(req)}/auth/google/callback`,
          grant_type: 'authorization_code',
        }),
      });
      const data = await r.json();
      claims = r.ok ? decodeJwtPayload(data.id_token) : null;
    } catch { claims = null; }

    const email = checkIdTokenClaims(claims, process.env.GOOGLE_CLIENT_ID, allowedEmails());
    if (!email) {
      res.setHeader('Set-Cookie', clearState);
      return res.status(403).type('html').send(DENIED_PAGE);
    }
    const token = sign({ email, exp: Date.now() + MAX_AGE_MS }, process.env.SESSION_SECRET);
    res.setHeader('Set-Cookie', [clearState, `${COOKIE}=${token}; ${cookieFlags(MAX_AGE_MS / 1000)}`]);
    res.redirect('/');
  });

  app.post('/api/logout', (req, res) => {
    res.setHeader('Set-Cookie', `${COOKIE}=; ${cookieFlags(0)}`);
    res.json({ ok: true });
  });
}

module.exports = {
  sign, verify, parseCookies, requireAuth, mountAuth, COOKIE,
  allowedEmails, checkIdTokenClaims, gateEnabled,
};
