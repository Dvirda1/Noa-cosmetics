// Noa Cosmetics - כתובת אחת לכל האתר: /api
// GET  ?action=content  → טקסטים ומחירים לאתר
// GET  ?action=photo&id= → תמונה שהועלתה מדף הניהול
// GET  (בלי action)     → שעות תפוסות וימים סגורים
// POST {…פרטי תור}      → קביעת תור
// POST {action:hold|release}   → שמירת השעה בזמן מילוי הטופס
// POST {action:signinfo|sign}  → חתימה מקישור שנעה שלחה
// POST {action:login|session|pwlogin|admin}  → דף הניהול
import * as K from '../lib/core.js';
import * as F from '../lib/form.js';
const { db, eq, inList, hit, send } = K;

const NAME_RE = /^[֐-׿a-zA-Z][֐-׿a-zA-Z '\-\.׳״"]{1,39}$/;
const EMAIL_RE = /^[^\s@<>()"',;:]{1,64}@[A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,24}$/;

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') return await get(req, res);
    if (req.method === 'POST') return await post(req, res);
    res.setHeader('Allow', 'GET, POST');
    return send(res, { ok: false }, 405);
  } catch (e) {
    console.error(e && e.stack || e);
    return send(res, { ok: false, reason: 'error' }, 500);
  }
}

async function get(req, res) {
  if (req.query.action === 'content') {
    const c = await K.cfg();
    K.PRIVATE_KEYS.forEach(k => delete c[k]);
    const photos = c.photos ? K.parsePhotos(c.photos) : null;      // null = התמונות המקוריות
    delete c.photos;
    return send(res, { content: c, photos }, 200, 'public, max-age=0, s-maxage=20, stale-while-revalidate=60');
  }
  if (req.query.action === 'photo') {
    if (!K.upId(req.query.id)) return send(res, { ok: false }, 404);
    const p = await K.readPhoto(req.query.id);
    if (p.status !== 200) return send(res, { ok: false }, p.status);
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
    return res.status(200).send(p.buf);
  }
  const today = K.ilNow().date;
  const [bk, b, held] = await Promise.all([db.sel('bookings', 'select=key&key=gte.' + today), K.blocks(),
    db.sel('counters', 'select=k&k=like.hold:*&n=gte.1&reset_at=gt.' + new Date().toISOString())]);
  return send(res, { taken: bk.map(r => r.key).concat(b.hours, held.map(r => r.k.slice(5))), closed: b.days });
}

async function post(req, res) {
  const raw = K.body(req);
  if (!raw || typeof raw !== 'object') return send(res, { ok: false, reason: 'invalid' });
  if (raw.action === 'login') return send(res, await adminLogin());
  if (raw.action === 'session') return send(res, await adminSession(raw.t));
  if (raw.action === 'pwlogin') return send(res, await pwLogin(raw.email, raw.pw));
  if (raw.action === 'hold') return send(res, await hold(raw));
  if (raw.action === 'release') { const h = await holdOf(raw.key); if (h && F.same(raw.t, h.t)) await dropHold(raw.key); return send(res, { ok: true }); }
  if (raw.action === 'signinfo') return send(res, await signInfo(raw));
  if (raw.action === 'sign') return send(res, await sign(raw));
  if (raw.action === 'admin') return send(res, await admin(raw));
  return send(res, await book(raw));
}

// ================= קביעת תור מהאתר =================
async function validate(d, c) {
  if (d.website) return null;                                   // מלכודת לבוטים
  const key = String(d.key || '');
  if (!K.slotKey(key) || !K.realDate(key.slice(0, 10))) return null;
  const name = String(d.name || '').trim().replace(/\s+/g, ' ');
  if (!NAME_RE.test(name)) return null;
  const phone = String(d.phone || '').replace(/\D/g, '').replace(/^972/, '0');
  if (!/^05\d{8}$/.test(phone)) return null;
  const email = String(d.email || '').trim();
  if (email && (email.length > 120 || !EMAIL_RE.test(email))) return null;
  const service = String(d.service || '');
  if (!K.services(c).concat(K.SVC.map(s => s[0])).includes(service)) return null;
  const now = K.ilNow(), w = K.when(key);
  if (key <= now.stamp || w.date > K.addDays(now.date, 45)) return null;      // רק בעתיד, עד 45 יום
  const wd = K.weekday(w.date);
  if (K.OFF_DAYS.includes(wd) || String(c.closed_weekdays || '').split(/[,\s]+/).includes(String(wd))) return null;
  if (String(c.closed_dates || '').split(/[,\s]+/).includes(w.date)) return null;
  if (w.h < +(c.open || 9) || w.h >= +(c.close || 18)) return null;
  const b = await K.blocks();
  if (b.days.includes(w.date) || b.hours.includes(key)) return null;
  return { key, name, phone, email, service };
}

async function tooMany(d) { return (await db.sel('bookings', 'select=key&phone=' + eq(d.phone) + '&key=gte.' + K.ilNow().date)).length >= 2; }

async function book(raw) {
  const c = await K.cfg();
  const d = await validate(raw, c);
  if (!d) return { ok: false, reason: 'invalid' };
  const h = await holdOf(d.key), mine = !!h && F.same(raw.hold, h.t);
  let ans = null;
  if (F.needsForm(c, d.service)) {                              // הרמת ריסים / גבות: אין תור בלי טופס חתום
    if (!raw.form) return { ok: false, reason: 'form' };
    if (!mine) return { ok: false, reason: 'expired' };
    ans = F.readAnswers(raw.form, F.formDef(c, d.service), d.name);
    if (!ans) return { ok: false, reason: 'formbad' };
  }
  if (await tooMany(d)) return { ok: false, reason: 'limit' };
  if ((h && !mine) || (await db.sel('bookings', 'select=key&key=' + eq(d.key))).length) return { ok: false, reason: 'taken' };
  if (!(await hit('book_10m', 8, 600)) || !(await hit('book_day', 25, 86400))) return { ok: false, reason: 'busy' };
  if (ans) d.form_id = await saveForm(d, ans);
  try { await db.ins('bookings', [{ ...d, source: 'site' }], 'return=minimal'); }
  catch (e) {
    if (d.form_id) await db.del('forms', 'id=' + eq(d.form_id)).catch(() => {});       // אין תור = לא נשאר טופס
    if (e.status === 409) return { ok: false, reason: 'taken' }; throw e;                 // מישהי תפסה את השעה באותה שנייה
  }
  if (mine) await dropHold(d.key).catch(() => {});
  await notify(d, c, ans);
  return { ok: true };
}

// ================= טופס הסכמה =================
const HOLD = 600, GRACE = 30;                                   // 10 דקות, ועוד חצי דקה לשליחה עצמה
async function holdOf(key) {
  if (!K.slotKey(key)) return null;
  const r = await db.sel('counters', 'select=n,reset_at&k=' + eq('hold:' + key));
  return r.length && r[0].n >= 1 && new Date(r[0].reset_at) > new Date() ? { t: F.holdToken(key, r[0].reset_at), left: Math.max(0, Math.floor((new Date(r[0].reset_at) - Date.now()) / 1000) - GRACE) } : null;
}
const dropHold = key => db.del('counters', 'k=' + eq('hold:' + key));
async function hold(raw) {
  const c = await K.cfg(), d = await validate(raw, c);
  if (!d || !F.needsForm(c, d.service)) return { ok: false, reason: 'invalid' };
  if (await tooMany(d)) return { ok: false, reason: 'limit' };
  if ((await db.sel('bookings', 'select=key&key=' + eq(d.key))).length || await holdOf(d.key)) return { ok: false, reason: 'taken' };
  if (!(await hit('holdp:' + d.phone, 8, 3600)) || !(await hit('hold_10m', 15, 600))) return { ok: false, reason: 'busy' };
  if (!(await hit('hold:' + d.key, 1, HOLD + GRACE))) return { ok: false, reason: 'taken' };     // פעולה אחת שלמה: רק אחת מצליחה
  const h = await holdOf(d.key);
  return { ok: true, t: h.t, left: h.left, form: F.formDef(c, d.service) };
}
async function saveForm(b, ans) {
  const id = F.newId(), t = await therapist();
  if (t) { ans.tid = t.id; ans.tsig = t.sig; }
  await db.ins('forms', [{ id, key: b.key, service: b.service, name: ans.name, phone: b.phone || '', flags: ans.health.length, data: ans }], 'return=minimal');
  return id;
}
async function therapist() { const r = await db.sel('secrets', 'select=value&key=eq.therapist'); try { return r.length ? JSON.parse(r[0].value) : null; } catch (e) { return null; } }

// קישור לתור שנעה רשמה: /sign#2026122514<אישור>
const signLink = b => K.siteUrl() + '/sign#' + b.key.slice(0, 13).replace(/\D/g, '') + F.signToken(b);
async function signBooking(raw) {
  if (!K.slotKey(raw.key)) return null;
  const r = await db.sel('bookings', 'select=key,service,name,phone,created,form_id&key=' + eq(raw.key));
  return r.length && F.same(raw.t, F.signToken(r[0])) ? r[0] : null;
}
async function signInfo(raw) {
  const b = await signBooking(raw), c = await K.cfg();
  if (!b || !F.needsForm(c, b.service)) return { ok: false, reason: 'gone', whatsapp: c.whatsapp };
  return { ok: true, signed: !!b.form_id, name: b.name, service: b.service, when: K.when(b.key).label, form: F.formDef(c, b.service), whatsapp: c.whatsapp };
}
async function sign(raw) {
  const b = await signBooking(raw), c = await K.cfg();
  if (!b || !F.needsForm(c, b.service)) return { ok: false, reason: 'gone' };
  if (b.form_id) return { ok: true };
  const name = String(raw.name || '').trim().replace(/\s+/g, ' '), ans = NAME_RE.test(name) && F.readAnswers(raw.form, F.formDef(c, b.service), name);
  if (!ans) return { ok: false, reason: 'formbad' };
  if (!(await hit('sign_10m', 15, 600))) return { ok: false, reason: 'busy' };
  const id = await saveForm(b, ans);
  await db.upd('bookings', 'key=' + eq(b.key) + '&created=' + eq(b.created) + '&form_id=is.null', { form_id: id });
  const now = await db.sel('bookings', 'select=form_id&key=' + eq(b.key));
  if (!now.length || now[0].form_id !== id) { await db.del('forms', 'id=' + eq(id)); return now.length ? { ok: true } : { ok: false, reason: 'gone' }; }   // נחתם פעמיים באותו רגע
  const m = formMail(id, ans);
  await K.mail({ to: K.notifyEmail(c), subject: 'נחתם טופס: ' + b.name + ' · ' + K.when(b.key).label, text: 'הטופס נחתם.\n\nשם: ' + b.name + '\nטיפול: ' + b.service + '\nמועד: ' + K.when(b.key).label + m.text,
    html: '<div dir="rtl" style="font-family:Arial,sans-serif;font-size:16px"><h3>נחתם טופס ✍️</h3><p><b>שם:</b> ' + K.esc(b.name) + '<br><b>טיפול:</b> ' + K.esc(b.service) + '<br><b>מועד:</b> ' + K.when(b.key).label + '</p>' + m.html + '</div>' });
  return { ok: true };
}
// במייל רק קישור: פרטים רפואיים לא יוצאים מהמערכת
function formMail(id, ans) {
  const url = K.siteUrl() + '/admin#f=' + id, warn = ans.health.length ? 'יש בטופס סימונים בשאלות הבריאות. כדאי לקרוא לפני הטיפול.' : ans.cnotes ? 'הלקוחה כתבה הערה בטופס. כדאי לקרוא לפני הטיפול.' : '';
  return { text: '\n\nהטופס החתום (נפתח אחרי כניסה לניהול): ' + url + (warn ? '\n' + warn : ''),
    html: (warn ? '<p><b>⚠️ ' + warn + '</b></p>' : '') + '<p><a href="' + url + '" style="background:#3d0c1b;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;display:inline-block">צפייה בטופס החתום 📄</a></p><p style="color:#777;font-size:13px">הטופס נפתח רק אחרי כניסה לדף הניהול.</p>' };
}

async function notify(d, c, ans) {
  const m = ans ? formMail(d.form_id, ans) : { text: '', html: '' };
  const w = K.when(d.key);
  const msg = K.fill(c.thanks_text || K.THANKS, { name: d.name, service: d.service, when: w.label, address: c.address || '', map: K.mapLink(c.address) });
  const link = 'https://wa.me/' + K.wa(d.phone) + '?text=' + encodeURIComponent(msg);
  const jobs = [
    K.calAdd(d).then(id => id && db.upd('bookings', 'key=' + eq(d.key), { event_id: id })),
    K.mail({ to: K.notifyEmail(c), subject: 'תור חדש: ' + d.name + ' · ' + w.label,
      text: 'נקבע תור חדש\n\nשם: ' + d.name + '\nטלפון: ' + d.phone + '\nטיפול: ' + d.service + '\nמועד: ' + w.label + '\n\nלשליחת הודעת תודה בוואטסאפ: ' + link + m.text,
      html: '<div dir="rtl" style="font-family:Arial,sans-serif;font-size:16px"><h3>נקבע תור חדש ✨</h3><p><b>שם:</b> ' + K.esc(d.name) + '<br><b>טלפון:</b> ' + K.esc(d.phone) + '<br><b>טיפול:</b> ' + K.esc(d.service) + '<br><b>מועד:</b> ' + w.label + '</p><p><a href="' + K.esc(link) + '" style="background:#25D366;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;display:inline-block">שליחת הודעת תודה בוואטסאפ 💬</a></p>' + m.html + '</div>' })
  ];
  if (d.email) jobs.push(K.mail({ to: d.email, replyTo: K.notifyEmail(c), subject: 'התור שלך נקבע ✨',
    text: 'היי ' + d.name + ',\nהתור שלך ל' + d.service + ' נקבע ל' + w.label + '.\nכתובת: ' + (c.address || '') + '\nניווט: ' + K.mapLink(c.address) + '\nלשינוי או ביטול אפשר לכתוב בוואטסאפ: https://wa.me/' + c.whatsapp + '\n\nנתראה! Noa Cosmetics' }));
  await Promise.allSettled(jobs);
}

// ================= כניסה לדף הניהול =================
async function newSession() {
  const s = K.token();
  await db.ins('sessions', [{ hash: K.sha(s), exp: new Date(Date.now() + 180 * 864e5).toISOString() }], 'return=minimal');
  return s;
}
async function authed(s) {
  if (!/^[0-9a-f]{64}$/.test(String(s || ''))) return false;
  const r = await db.sel('sessions', 'select=exp&hash=' + eq(K.sha(s)));
  if (!r.length || new Date(r[0].exp) <= new Date()) return false;
  // כל שימוש מאריך: נשאר מחובר כל עוד נכנסים לפחות פעם ב-180 יום
  if (new Date(r[0].exp) - Date.now() < 150 * 864e5)
    await db.upd('sessions', 'hash=' + eq(K.sha(s)), { exp: new Date(Date.now() + 180 * 864e5).toISOString() });
  return true;
}
async function locked() {
  const r = await db.sel('counters', 'select=n,reset_at&k=eq.pw_fail');
  return !!r.length && r[0].n >= 5 && new Date(r[0].reset_at) > new Date();
}

// מייל + סיסמה. 5 טעויות = נעילה ל-15 דקות + מייל אזהרה
async function pwLogin(email, pw) {
  if (await locked()) return { ok: false, reason: 'locked' };
  const row = await db.sel('secrets', 'select=value&key=eq.pw');
  const good = !!row.length && !!K.adminEmail() && String(email || '').trim().toLowerCase() === K.adminEmail()
    && typeof pw === 'string' && pw.length <= 200 && K.pwCheck(pw, row[0].value);
  if (!good) {
    await hit('pw_fail', 5, 900);
    if (await locked() && await hit('alert_day', 1, 86400)) await K.mail({ to: K.adminEmail(), subject: '⚠️ ניסיונות כניסה שגויים לדף הניהול',
      text: 'היו 5 ניסיונות כניסה שגויים לדף הניהול, והכניסה ננעלה ל-15 דקות.\nאם זה לא היית אתה, מומלץ להחליף סיסמה מתוך דף הניהול.' });
    return { ok: false, reason: 'wrong' };
  }
  await db.del('counters', 'k=eq.pw_fail');
  return { ok: true, s: await newSession() };
}

// "שכחתי סיסמה": קישור חד-פעמי למייל המנהל, תקף 15 דקות
async function adminLogin() {
  if (!(await hit('login_15m', 3, 900)) || !(await hit('login_day', 6, 86400))) return { ok: true };   // לא מגלים שיש הגבלה
  const t = K.token();
  await db.ins('login_tokens', [{ hash: K.sha(t), exp: new Date(Date.now() + 15 * 60e3).toISOString() }], 'return=minimal');
  const url = K.siteUrl() + '/admin#t=' + t;
  await K.mail({ to: K.adminEmail(), subject: 'קישור כניסה לדף הניהול',
    text: 'לכניסה לדף הניהול (הקישור תקף ל-15 דקות):\n' + url + '\n\nאם לא ביקשת להיכנס, אפשר להתעלם מהמייל.',
    html: '<div dir="rtl" style="font-family:Arial,sans-serif;font-size:16px"><p><a href="' + url + '" style="background:#86695e;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;display:inline-block">כניסה לדף הניהול</a></p><p style="color:#777;font-size:13px">הקישור תקף ל-15 דקות ולשימוש אחד. אם לא ביקשת להיכנס, אפשר להתעלם מהמייל.</p></div>' });
  return { ok: true };
}
async function adminSession(t) {
  if (!/^[0-9a-f]{64}$/.test(String(t || ''))) return { ok: false };
  const r = await db.del('login_tokens', 'hash=' + eq(K.sha(t)));       // נמחק מיד = שימוש אחד
  if (!r.length || new Date(r[0].exp) < new Date()) return { ok: false };
  return { ok: true, s: await newSession() };
}

// ================= פעולות דף הניהול =================
async function admin(d) {
  if (!(await authed(d.s))) return { ok: false, reason: 'auth' };
  const op = String(d.op || ''), today = K.ilNow().date;

  if (op === 'list') {
    const [c, bk, b, pw] = await Promise.all([K.cfg(), db.sel('bookings', 'select=key,service,name,phone,email,created,form_id&key=gte.' + today + '&order=key'), K.blocks(), db.sel('secrets', 'select=key&key=eq.pw')]);
    return { ok: true, admin: K.adminEmail(), hasPw: !!pw.length,
      bookings: bk.map(({ created, form_id, ...b }) => (form_id ? { ...b, form: form_id } : F.needsForm(c, b.service) ? { ...b, sign: signLink({ ...b, created }) } : b)),
      blocks: { days: b.days.filter(k => k >= today), hours: b.hours.filter(k => k >= today) },
      cfg: { open: c.open, close: c.close, closed_weekdays: c.closed_weekdays, closed_dates: c.closed_dates, whatsapp: c.whatsapp },
      thanks: K.fill(c.thanks_text || K.THANKS, { address: c.address || '', map: K.mapLink(c.address) }),
      services: K.services(c) };
  }
  if (op === 'logout') { await db.del('sessions', 'hash=' + eq(K.sha(d.s))); return { ok: true }; }
  if (op === 'setpw') {
    const pw = d.pw;
    if (typeof pw !== 'string' || pw.length < 8 || pw.length > 200) return { ok: false, reason: 'weak' };
    await db.upsert('secrets', [{ key: 'pw', value: K.pwHash(pw) }]);
    await db.del('sessions', 'hash=neq.' + encodeURIComponent(K.sha(d.s)));   // מנתק את שאר המכשירים
    return { ok: true };
  }
  if (op === 'content') {
    const c = await K.cfg();
    return { ok: true, fields: K.FIELDS.map(f => ({ key: f[0], label: f[2], group: f[3], value: c[f[0]] ?? '' })) };
  }
  if (op === 'setcontent') {
    const allowed = new Set(K.FIELDS.map(f => f[0]));
    const rows = Object.entries(d.values || {}).filter(([k, v]) => allowed.has(k) && typeof v === 'string' && v.length <= 2000).map(([key, value]) => ({ key, value }));
    if (rows.length) await db.upsert('content', rows);
    return { ok: true };
  }
  if (op.startsWith('form')) return forms(op, d);
  if (op.startsWith('photo')) return photos(op, d);
  if (op === 'block' || op === 'unblock') {
    const keys = [].concat(d.keys || []).map(String).filter(k => (K.dayKey(k) || K.slotKey(k)) && K.realDate(k.slice(0, 10)) && k >= today).slice(0, 120);
    if (!keys.length) return { ok: true };
    if (op === 'block') await db.upsert('blocks', keys.map(key => ({ key, note: String(d.note || '').slice(0, 80) })));
    else await db.del('blocks', 'key=' + inList(keys));
    return { ok: true };
  }
  if (op === 'cancel') {
    if (!K.slotKey(d.key)) return { ok: false, reason: 'invalid' };
    const r = await db.del('bookings', 'key=' + eq(d.key));
    if (!r.length) return { ok: false, reason: 'notfound' };
    const b = r[0];
    await db.ins('cancelled', [{ key: b.key, service: b.service, name: b.name, phone: b.phone, email: b.email, created: b.created }], 'return=minimal');
    if (b.form_id) await db.upd('forms', 'id=' + eq(b.form_id), { cancelled: true });
    await K.calDel(b.event_id);
    return { ok: true };
  }
  if (op === 'add') {
    if (!K.slotKey(d.key) || !K.realDate(d.key.slice(0, 10)) || d.key.slice(0, 10) < today) return { ok: false, reason: 'invalid' };
    const name = String(d.name || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    const phone = String(d.phone || '').replace(/\D/g, '').replace(/^972/, '0');
    if (name.length < 2 || (phone && !/^0\d{8,9}$/.test(phone))) return { ok: false, reason: 'invalid' };
    if (await holdOf(d.key)) return { ok: false, reason: 'held' };
    const b = { key: d.key, name, phone, service: String(d.service || '').slice(0, 60) || 'טיפול', source: 'admin' };
    try { await db.ins('bookings', [b], 'return=minimal'); }
    catch (e) { if (e.status === 409) return { ok: false, reason: 'taken' }; throw e; }
    const id = await K.calAdd(b);
    if (id) await db.upd('bookings', 'key=' + eq(b.key), { event_id: id });
    return { ok: true };
  }
  return { ok: false, reason: 'invalid' };
}

// ================= טפסים חתומים (רק אחרי כניסה) =================
async function forms(op, d) {
  if (op === 'forms') {
    const q = String(d.q || '').replace(/[^֐-׿a-zA-Z0-9 ]/g, '').trim().slice(0, 40), like = encodeURIComponent('*' + q + '*');
    const rows = await db.sel('forms', 'select=id,key,service,name,flags,signed,cancelled&order=signed.desc&limit=200' + (q ? '&or=(name.ilike.' + like + ',phone.like.' + like + ')' : ''));
    return { ok: true, forms: rows, me: !!(await therapist()) };
  }
  if (op === 'formme') {                                           // תעודת הזהות והחתימה של נעה, נשמרות פעם אחת
    const id = F.validId(d.id);
    if (!id) return { ok: false, reason: 'id' };
    if (!F.sigOk(d.sig)) return { ok: false, reason: 'sig' };
    await db.upsert('secrets', [{ key: 'therapist', value: JSON.stringify({ id, sig: d.sig }) }]);
    return { ok: true };
  }
  if (!/^[0-9a-f]{32}$/.test(String(d.id || ''))) return { ok: false, reason: 'invalid' };
  const r = await db.sel('forms', 'select=*&id=' + eq(d.id));
  if (!r.length) return { ok: false, reason: 'notfound' };
  const f = r[0];
  if (op === 'formget') return { ok: true, form: f, me: !!(await therapist()) };
  if (op === 'formnote') { f.data.notes = String(d.notes || '').trim().slice(0, 600); await db.upd('forms', 'id=' + eq(f.id), { data: f.data }); return { ok: true, form: f }; }
  if (op === 'formcosign') {
    const t = await therapist(); if (!t) return { ok: false, reason: 'nome' };
    f.data.tid = t.id; f.data.tsig = t.sig; await db.upd('forms', 'id=' + eq(f.id), { data: f.data }); return { ok: true, form: f };
  }
  if (op === 'formdel') { await db.del('forms', 'id=' + eq(f.id)); await db.upd('bookings', 'form_id=' + eq(f.id), { form_id: null }); return { ok: true }; }
  return { ok: false, reason: 'invalid' };
}

// ================= תמונות באתר =================
const MAX_PHOTOS = 24;
async function photos(op, d) {
  const old = await K.getPhotos(), p = structuredClone(old);
  const done = async () => { await K.savePhotos(old, p); return { ok: true, photos: p }; };
  if (op === 'photos') return { ok: true, photos: p };
  if (op === 'photohero') {
    if (d.reset) { p.hero = null; return done(); }
    const x = Number(d.x), y = Number(d.y);
    if (!(x >= 0 && x <= 100 && y >= 0 && y <= 100)) return { ok: false, reason: 'invalid' };
    if (!d.data) { if (!p.hero) return { ok: false, reason: 'invalid' }; p.hero = { id: p.hero.id, x: Math.round(x), y: Math.round(y) }; return done(); }
    return upload(d, id => { p.hero = { id, x: Math.round(x), y: Math.round(y) }; return done(); });
  }
  if (op === 'photorestore') { K.DEF_PHOTOS.forEach((a, i) => a.forEach(id => { if (!p.g[i].includes(id)) p.g[i].push(id); })); return done(); }
  const list = Number.isInteger(d.svc) && p.g[d.svc];
  if (!list) return { ok: false, reason: 'invalid' };
  if (op === 'photoadd') {
    if (list.length >= MAX_PHOTOS) return { ok: false, reason: 'full' };
    return upload(d, id => { list.unshift(id); return done(); });
  }
  if (op === 'photodel') {
    if (!list.includes(d.id)) return { ok: false, reason: 'notfound' };
    p.g[d.svc] = list.filter(x => x !== d.id);
    return done();
  }
  if (op === 'photosort') {
    const ids = Array.isArray(d.ids) ? d.ids.map(String) : [];
    if (ids.length !== list.length || [...ids].sort().join() !== [...list].sort().join()) return { ok: false, reason: 'changed', photos: p };
    p.g[d.svc] = ids;
    return done();
  }
  return { ok: false, reason: 'invalid' };
}
async function upload(d, then) {
  const buf = K.jpeg(d.data);
  if (!buf) return { ok: false, reason: 'file' };
  if (!(await hit('photo_day', 150, 86400))) return { ok: false, reason: 'limit' };
  const id = await K.putPhoto(buf);
  try { return await then(id); } catch (e) { await K.delPhoto(id).catch(() => {}); throw e; }
}
