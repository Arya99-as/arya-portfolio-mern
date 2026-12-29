/**
 * Portfolio contact form: saves each message in this Google Sheet and emails you.
 *
 * Paste this into Extensions > Apps Script of the Sheet, then run setup() once.
 * Set-up steps are in the project README. No secrets belong in this file.
 */
const NOTIFY_EMAIL = 'sutararya.6336@gmail.com';
const SHEET_NAME = 'Messages';
const HEADERS = ['Date / Time', 'Name', 'Email', 'Subject', 'Message', 'Email notification'];
const TIME_ZONE = 'Asia/Kolkata';

const VISITOR_LIMIT = 5;          // messages per visitor ...
const VISITOR_WINDOW = 10 * 60;   // ... in 10 minutes
const TOTAL_LIMIT = 60;           // messages from everyone ...
const TOTAL_WINDOW = 60 * 60;     // ... in 1 hour
const REMEMBER_ID = 6 * 60 * 60;  // ignore a repeated send for 6 hours

/** Run once by hand. Prepares the sheet and prints the secret for Vercel. */
function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  book.setSpreadsheetTimeZone(TIME_ZONE);
  getSheet_(book);

  const props = PropertiesService.getScriptProperties();
  let secret = props.getProperty('SHARED_SECRET');
  if (!secret) {
    secret = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
    props.setProperty('SHARED_SECRET', secret);
  }
  console.log('Emails left today: ' + MailApp.getRemainingDailyQuota());
  console.log('Copy this into Vercel as APPS_SCRIPT_SECRET: ' + secret);
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const secret = PropertiesService.getScriptProperties().getProperty('SHARED_SECRET');
    if (!secret || data.secret !== secret) return json_({ ok: false, code: 'unauthorized' });
    return json_(saveMessage_(data));
  } catch (err) {
    console.error(err);
    return json_({ ok: false, code: 'error' });
  }
}

function saveMessage_(data) {
  const cache = CacheService.getScriptCache();
  const lock = LockService.getScriptLock();
  let sheet;
  let row;

  // One at a time, so two messages can never land on the same row.
  lock.waitLock(15000);
  try {
    if (data.id && cache.get('id:' + data.id)) return { ok: true };
    if (!allow_(cache, 'visitor:' + data.visitor, VISITOR_LIMIT, VISITOR_WINDOW) ||
        !allow_(cache, 'total', TOTAL_LIMIT, TOTAL_WINDOW)) {
      return { ok: false, code: 'rate_limited' };
    }

    sheet = getSheet_(SpreadsheetApp.getActiveSpreadsheet());
    row = sheet.getLastRow() + 1;
    sheet.getRange(row, 1, 1, HEADERS.length).setValues([[
      new Date(), asText_(data.name), asText_(data.email),
      asText_(data.subject), asText_(data.message), 'Sending...'
    ]]);
    SpreadsheetApp.flush();
    if (data.id) cache.put('id:' + data.id, '1', REMEMBER_ID);
  } finally {
    lock.releaseLock();
  }

  // The message is already safe in the sheet, so an email problem is only noted there.
  let status = 'Sent';
  try {
    MailApp.sendEmail({
      to: NOTIFY_EMAIL,
      replyTo: data.email,
      name: 'Portfolio Contact Form',
      subject: 'Portfolio message: ' + data.subject,
      body: 'Name: ' + data.name + '\nEmail: ' + data.email + '\nSubject: ' + data.subject +
        '\n\n' + data.message + '\n\n---\nReply to this email to answer the visitor.'
    });
  } catch (err) {
    console.error(err);
    status = 'NOT SENT: ' + err.message;
  }
  try {
    sheet.getRange(row, HEADERS.length).setValue(status);
  } catch (err) {
    console.error(err);
  }
  return { ok: true };
}

/** Counts uses of a key in fixed time windows. Returns false once over the limit. */
function allow_(cache, name, limit, seconds) {
  const key = name + ':' + Math.floor(Date.now() / 1000 / seconds);
  const count = Number(cache.get(key) || 0);
  if (count >= limit) return false;
  cache.put(key, String(count + 1), seconds);
  return true;
}

/**
 * A leading ' makes Sheets store plain text, never a formula. Risky first
 * characters get a second, visible ' so a CSV opened in Excel is safe too.
 */
function asText_(value) {
  const text = String(value);
  return (/^\s*[=+\-@]/.test(text) ? "''" : "'") + text;
}

function getSheet_(book) {
  let sheet = book.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = book.insertSheet(SHEET_NAME, 0);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.getRange('A2:A').setNumberFormat('dd mmm yyyy, hh:mm am/pm');
    sheet.setColumnWidth(5, 420);
  }
  return sheet;
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
