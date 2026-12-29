// Vercel serverless function: POST /api/contact
// Checks the message, then hands it to the Google Apps Script that saves it
// in the Sheet and emails the notification. See google-apps-script/Code.gs.
import { createHmac } from 'node:crypto';

const LIMITS = { name: 100, email: 254, subject: 200, message: 5000 };
const LABELS = { name: 'Name', email: 'Email', subject: 'Subject', message: 'Message' };
const EMAIL_PATTERN = /^[^\s@<>"',;:]+@[^\s@<>"',;:]+\.[^\s@<>"',;:]+$/;
const ID_PATTERN = /^[a-zA-Z0-9-]{16,64}$/;
const UPSTREAM_TIMEOUT_MS = 25000;

const TRY_LATER = 'Your message could not be sent right now. Please try again, or email me directly.';

export function validate(body) {
  const fields = {};
  for (const key of Object.keys(LIMITS)) {
    if (typeof body[key] !== 'string' || !body[key].trim()) {
      return { error: 'Please fill in all fields before sending.' };
    }
    let value = body[key].trim();
    // Only the message may span several lines.
    if (key !== 'message') value = value.replace(/[\u0000-\u001f\u007f]+/g, ' ');
    if (value.length > LIMITS[key]) {
      return { error: `${LABELS[key]} is too long (maximum ${LIMITS[key]} characters).` };
    }
    fields[key] = value;
  }
  if (!EMAIL_PATTERN.test(fields.email)) {
    return { error: 'Please enter a valid email address.' };
  }
  return { fields };
}

function isCrossSite(req) {
  const { origin, host } = req.headers;
  if (!origin) return false;
  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}

export default async function handler(req, res) {
  const reply = (status, success, message) => res.status(status).json({ success, message });
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return reply(405, false, 'Method not allowed.');
  }
  if (isCrossSite(req)) return reply(403, false, 'Request not allowed.');
  if (!String(req.headers['content-type'] || '').startsWith('application/json')) {
    return reply(415, false, 'Invalid request.');
  }

  let body;
  try {
    body = req.body; // Vercel parses JSON lazily and throws here if it is malformed.
  } catch {
    body = null;
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return reply(400, false, 'Invalid request.');
  }

  // Honeypot: people never see this field, so only bots fill it in.
  if (body.contact_ref) return reply(200, true, 'Message sent successfully!');

  const { fields, error } = validate(body);
  if (error) return reply(400, false, error);

  const { APPS_SCRIPT_URL: url, APPS_SCRIPT_SECRET: secret } = process.env;
  if (!secret || !url?.startsWith('https://script.google.com/')) {
    console.error('[contact] APPS_SCRIPT_URL or APPS_SCRIPT_SECRET is missing or invalid.');
    return reply(503, false, TRY_LATER);
  }

  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const ip = req.headers['x-real-ip'] || forwarded || 'unknown';

  try {
    const upstream = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...fields,
        secret,
        // Lets the script count messages per visitor without seeing the IP address.
        visitor: createHmac('sha256', secret).update(String(ip)).digest('hex').slice(0, 32),
        id: ID_PATTERN.test(body.id) ? body.id : ''
      }),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS)
    });
    // Apps Script always answers 200, so the JSON body carries the real result.
    const result = JSON.parse(await upstream.text());
    if (result.ok === true) return reply(200, true, 'Message sent successfully!');
    if (result.code === 'rate_limited') {
      return reply(429, false, 'Too many messages in a short time. Please try again in 10 minutes.');
    }
    console.error('[contact] Apps Script refused the message:', result.code);
  } catch (err) {
    // Never log the message itself, the URL or the secret.
    console.error('[contact] Apps Script call failed:', err.name);
  }
  return reply(502, false, TRY_LATER);
}
