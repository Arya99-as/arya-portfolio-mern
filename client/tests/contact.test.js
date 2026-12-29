import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/contact.js';

const good = { name: 'Asha', email: 'asha@example.com', subject: 'Hello', message: 'Line 1\nLine 2' };

async function call({ body = good, method = 'POST', headers = {}, upstream, env = {} } = {}) {
  process.env.APPS_SCRIPT_URL = env.url ?? 'https://script.google.com/macros/s/test/exec';
  process.env.APPS_SCRIPT_SECRET = env.secret ?? 'test-secret';
  const sent = [];
  globalThis.fetch = async (url, options) => {
    sent.push(JSON.parse(options.body));
    if (upstream instanceof Error) throw upstream;
    return new Response(upstream ?? '{"ok":true}');
  };
  const out = { headers: {}, sent };
  const res = {
    setHeader: (k, v) => { out.headers[k] = v; },
    status(code) { out.status = code; return this; },
    json(data) { out.body = data; return this; }
  };
  const req = {
    method, body,
    headers: { host: 'site.test', origin: 'https://site.test', 'content-type': 'application/json', 'x-real-ip': '1.2.3.4', ...headers }
  };
  await handler(req, res);
  return out;
}

test.before(() => { console.error = () => {}; });

test('forwards a valid message without exposing the IP address', async () => {
  const r = await call();
  assert.equal(r.status, 200);
  assert.equal(r.sent[0].message, good.message);
  assert.equal(r.sent[0].secret, 'test-secret');
  assert.ok(!JSON.stringify(r.sent[0]).includes('1.2.3.4'));
});

test('rejects bad input before calling Google', async () => {
  const bad = [
    { ...good, name: '  ' }, { ...good, email: 'nope' }, { ...good, message: 'x'.repeat(5001) },
    { ...good, subject: 'x'.repeat(201) }, { ...good, name: { a: 1 } }, null, []
  ];
  for (const body of bad) {
    const r = await call({ body });
    assert.equal(r.status, 400);
    assert.equal(r.sent.length, 0);
  }
});

test('removes line breaks from single-line fields', async () => {
  const r = await call({ body: { ...good, subject: 'Hi\r\nBcc: x@example.com' } });
  assert.equal(r.sent[0].subject, 'Hi Bcc: x@example.com');
});

test('drops honeypot messages quietly', async () => {
  const r = await call({ body: { ...good, contact_ref: 'spam' } });
  assert.equal(r.status, 200);
  assert.equal(r.sent.length, 0);
});

test('refuses other methods, sites and content types', async () => {
  assert.equal((await call({ method: 'GET' })).status, 405);
  assert.equal((await call({ headers: { origin: 'https://evil.test' } })).status, 403);
  assert.equal((await call({ headers: { 'content-type': 'text/plain' } })).status, 415);
});

test('never reports success when Google fails', async () => {
  assert.equal((await call({ upstream: '<html>Sign in</html>' })).status, 502);
  assert.equal((await call({ upstream: new Error('timeout') })).status, 502);
  assert.equal((await call({ upstream: '{"ok":false,"code":"unauthorized"}' })).status, 502);
  assert.equal((await call({ upstream: '{"ok":false,"code":"rate_limited"}' })).status, 429);
  assert.equal((await call({ env: { secret: '' } })).status, 503);
  assert.equal((await call({ env: { url: 'https://evil.test/' } })).status, 503);
});
