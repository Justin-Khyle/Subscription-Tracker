// Emails renewal reminders each morning. Runs in Google Apps Script under the account that
// owns the Firebase project, so it works even when nobody opens the website.
// Setup: see README.md. Run setup() once, and again after changing anything here.

// Other people to email, besides the account running this. Do not commit real addresses.
const ALSO_EMAIL = [];

const PROJECT = 'subscription-tracker-d118f';
const SITE = 'https://justin-khyle.github.io/Subscription-Tracker/';
const HOUR = 9; // Google runs it at some point within this hour.

/** Starts the daily check and sends a test email, so you know straight away that it works. */
function setup() {
  const plans = readPlans();
  const today = todayIso();
  const next = plans.filter(isTracked).map((p) => rollForward(p, today)).sort((a, b) => (a.nextRenewal < b.nextRenewal ? -1 : 1)).slice(0, 5);
  send('Subscription reminders are on', next.length ? 'You will get an email like this before each renewal. Coming up next:' : 'You will get an email like this before each renewal. There are no upcoming renewals in your list yet.', next, today);
  ScriptApp.getProjectTriggers().filter((t) => t.getHandlerFunction() === 'sendReminders').forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sendReminders').timeBased().everyDays(1).atHour(HOUR).create();
}

/** The daily check. If it fails, Google emails the owner of the script. */
function sendReminders() {
  const today = todayIso();
  const store = PropertiesService.getScriptProperties();
  const sent = JSON.parse(store.getProperty('sent') || '{}');
  const plans = readPlans().filter(isTracked).map((p) => rollForward(p, today));
  // Anything inside its reminder window that has not been sent for this renewal, so a
  // missed morning is caught up the next day and nothing is sent twice.
  const due = plans.filter((p) => p.reminderOn && daysBetween(today, p.nextRenewal) <= p.reminderDays && sent[p.id] !== p.nextRenewal)
    .sort((a, b) => (a.nextRenewal < b.nextRenewal ? -1 : 1));
  if (!due.length) return;
  const subject = due.length === 1 ? `${due[0].name} ${when(due[0], today)}` : `${due.length} subscriptions renew soon`;
  send(subject, due.length === 1 ? 'A renewal is coming up:' : 'These renewals are coming up:', due, today);
  const keep = {};
  plans.forEach((p) => { if (sent[p.id]) keep[p.id] = sent[p.id]; });
  due.forEach((p) => { keep[p.id] = p.nextRenewal; });
  store.setProperty('sent', JSON.stringify(keep));
}

const isTracked = (p) => (p.status === 'active' || p.status === 'trial') && p.cycle !== 'lifetime';

function readPlans() {
  const plans = [];
  let page = '';
  do {
    const url = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/subscriptions?pageSize=300${page && `&pageToken=${encodeURIComponent(page)}`}`;
    const reply = UrlFetchApp.fetch(url, {
      headers: { Authorization: `Bearer ${ScriptApp.getOAuthToken()}`, 'X-Goog-User-Project': PROJECT },
      muteHttpExceptions: true,
    });
    if (reply.getResponseCode() !== 200) throw new Error(`Could not read the list (${reply.getResponseCode()}): ${reply.getContentText().slice(0, 500)}`);
    const body = JSON.parse(reply.getContentText());
    (body.documents || []).forEach((d) => plans.push(plain(d.fields)));
    page = body.nextPageToken || '';
  } while (page);
  return plans;
}

/** Firestore wraps every value in its type. Only the simple ones are needed here. */
function plain(fields) {
  const out = {};
  Object.keys(fields || {}).forEach((key) => {
    const v = fields[key];
    if ('stringValue' in v) out[key] = v.stringValue;
    else if ('integerValue' in v) out[key] = Number(v.integerValue);
    else if ('doubleValue' in v) out[key] = v.doubleValue;
    else if ('booleanValue' in v) out[key] = v.booleanValue;
  });
  return out;
}

// The date rules match src/domain/dates.ts and subscriptions.ts; reminders.test.ts checks that.
const CYCLES = { weekly: ['week', 0], monthly: ['month', 1], quarterly: ['3 months', 3], semiannual: ['6 months', 6], yearly: ['year', 12] };
const DAY_MS = 86400000;
const toUtc = (iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
const fromUtc = (ms) => new Date(ms).toISOString().slice(0, 10);
const daysBetween = (from, to) => Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
const todayIso = () => Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');

function nextDate(p, from) {
  const months = CYCLES[p.cycle][1];
  if (!months) return fromUtc(toUtc(from) + 7 * DAY_MS);
  const first = new Date(Date.UTC(+from.slice(0, 4), +from.slice(5, 7) - 1 + months, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return fromUtc(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(p.billingDay, last)));
}

/** The website only stores a passed renewal with the next edit, so work out the current one. */
function rollForward(p, today) {
  let date = p.nextRenewal;
  let status = p.status;
  while (date < today) {
    status = 'active';
    date = nextDate(p, date);
  }
  return Object.assign({}, p, { nextRenewal: date, status });
}

function when(p, today) {
  const days = daysBetween(today, p.nextRenewal);
  const verb = p.status === 'trial' ? 'free trial ends' : 'renews';
  return `${verb} ${days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`}`;
}

function describe(p, today) {
  const date = Utilities.formatDate(new Date(toUtc(p.nextRenewal)), 'UTC', 'EEE, MMM d, yyyy');
  const price = `$${(p.priceCents / 100).toFixed(2)}`;
  return `${when(p, today)}, on ${date}. ${p.status === 'trial' ? `Then ${price}` : price} every ${CYCLES[p.cycle][0]}.`;
}

function send(subject, intro, plans, today) {
  const safe = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const footer = 'To cancel a plan or change its reminder, open your tracker:';
  MailApp.sendEmail({
    to: [Session.getEffectiveUser().getEmail()].concat(ALSO_EMAIL).join(','),
    name: 'Subscription tracker',
    subject,
    body: [intro, '', ...plans.map((p) => `- ${p.name} ${describe(p, today)}`), '', footer, SITE].join('\n'),
    htmlBody: `<div style="font:16px/1.5 sans-serif;color:#1d1b18"><p>${intro}</p>${plans.map((p) => `<p style="margin:0 0 12px;padding:12px 16px;background:#eef4f4;border-radius:8px"><b>${safe(p.name)}</b> ${safe(describe(p, today))}</p>`).join('')}<p>${footer} <a href="${SITE}">open the tracker</a>.</p></div>`,
  });
}
