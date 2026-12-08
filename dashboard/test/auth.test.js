const { test } = require('node:test');
const assert = require('node:assert');
const auth = require('../auth');

const SECRET = 'test-secret';

test('sign then verify round-trips and returns payload', () => {
  const token = auth.sign({ exp: Date.now() + 10000 }, SECRET);
  const payload = auth.verify(token, SECRET);
  assert.ok(payload && payload.exp);
});

test('verify rejects tampered token, wrong secret, and expired token', () => {
  const good = auth.sign({ exp: Date.now() + 10000 }, SECRET);
  assert.strictEqual(auth.verify(good, 'other-secret'), null);
  assert.strictEqual(auth.verify(good.slice(0, -2) + 'xx', SECRET), null);
  const expired = auth.sign({ exp: Date.now() - 1 }, SECRET);
  assert.strictEqual(auth.verify(expired, SECRET), null);
  assert.strictEqual(auth.verify(undefined, SECRET), null);
});

test('parseCookies handles multiple cookies', () => {
  const c = auth.parseCookies('a=1; dash_session=xyz; b=2');
  assert.strictEqual(c.dash_session, 'xyz');
});

test('allowedEmails parses a comma list, lowercased', () => {
  assert.deepStrictEqual(auth.allowedEmails(' A@Gmail.com, b@x.com ,'), ['a@gmail.com', 'b@x.com']);
});

test('checkIdTokenClaims only admits verified, allowed emails for our client', () => {
  const ok = { aud: 'cid', iss: 'https://accounts.google.com', exp: Date.now() / 1000 + 60, email: 'Owner@Gmail.com', email_verified: true };
  const allowed = ['owner@gmail.com'];
  assert.strictEqual(auth.checkIdTokenClaims(ok, 'cid', allowed), 'owner@gmail.com');
  assert.strictEqual(auth.checkIdTokenClaims({ ...ok, email: 'stranger@gmail.com' }, 'cid', allowed), null);
  assert.strictEqual(auth.checkIdTokenClaims({ ...ok, aud: 'other' }, 'cid', allowed), null);
  assert.strictEqual(auth.checkIdTokenClaims({ ...ok, iss: 'evil.com' }, 'cid', allowed), null);
  assert.strictEqual(auth.checkIdTokenClaims({ ...ok, email_verified: false }, 'cid', allowed), null);
  assert.strictEqual(auth.checkIdTokenClaims({ ...ok, exp: Date.now() / 1000 - 60 }, 'cid', allowed), null);
  assert.strictEqual(auth.checkIdTokenClaims(null, 'cid', allowed), null);
});

function fakeRes() {
  return { code: 200, body: null, status(c) { this.code = c; return this; }, type() { return this; },
    send(b) { this.body = b; return this; }, json(b) { this.body = b; return this; } };
}

test('requireAuth is open until GOOGLE_CLIENT_ID is set, then gates', () => {
  const saved = { id: process.env.GOOGLE_CLIENT_ID, s: process.env.SESSION_SECRET };
  try {
    delete process.env.GOOGLE_CLIENT_ID;
    let passed = false;
    auth.requireAuth({ headers: {} }, fakeRes(), () => { passed = true; });
    assert.ok(passed, 'open when not configured');

    process.env.GOOGLE_CLIENT_ID = 'cid'; process.env.SESSION_SECRET = SECRET;
    passed = false;
    const res = fakeRes();
    auth.requireAuth({ headers: { accept: 'application/json' } }, res, () => { passed = true; });
    assert.ok(!passed); assert.strictEqual(res.code, 401);

    const html = fakeRes();
    auth.requireAuth({ headers: { accept: 'text/html' } }, html, () => {});
    assert.match(html.body, /Sign in with Google/);

    const tok = auth.sign({ email: 'owner@gmail.com', exp: Date.now() + 10000 }, SECRET);
    passed = false;
    auth.requireAuth({ headers: { cookie: `dash_session=${tok}` } }, fakeRes(), () => { passed = true; });
    assert.ok(passed, 'valid session passes');
  } finally {
    if (saved.id === undefined) delete process.env.GOOGLE_CLIENT_ID; else process.env.GOOGLE_CLIENT_ID = saved.id;
    if (saved.s === undefined) delete process.env.SESSION_SECRET; else process.env.SESSION_SECRET = saved.s;
  }
});
