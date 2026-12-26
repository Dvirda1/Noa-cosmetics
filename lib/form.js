// טופס ההסכמה להרמת ריסים / הרמת גבות: הנוסח, הבדיקות והקישור לחתימה.
// הנוסח של הרמת ריסים הוא מילה במילה מהטופס של נעה. בגבות ובחבילה משתנות רק המילים של האזור המטופל.
// כל טופס חתום שומר עותק מלא של הנוסח, ולכן שינוי כאן לא משנה טפסים שכבר נחתמו.
import crypto from 'node:crypto';
import { SVC, services } from './core.js';

const VERSION = '2026-12-26';
const AREA = { 1: ['הרמת ריסים', 'הריסים'], 2: ['הרמת גבות', 'הגבות'], 3: ['הרמת ריסים וגבות', 'הריסים והגבות'] };   // המספר = מיקום הטיפול ב-SVC
const area = (c, service) => { let i = services(c).indexOf(service); if (i < 0) i = SVC.findIndex(s => s[0] === service); return AREA[i]; };
export const needsForm = (c, service) => !!area(c, service);

export function formDef(c, service) {
  const [act, part] = area(c, service);
  return {
    v: VERSION, therapist: 'נעה דהרי',
    intro: ['בכדי לבצע הליך ' + act + ' יש למלא את שאלות הבריאות הבא באמינות.',
      'אם ידוע לך על מחלה או מצב גופני שאינו מפורט להלך, אנא נהגי באחריות ועדכני את המטפלת.',
      'המטפלת מסירה כל אחריות במקרה בו מסרת מידע כוזב או העלמת מידע חיוני. המידע ישאר חסוי.'],
    healthTitle: 'סמנ/י וי ליד המקומות המתאימים:',
    health: ['אלרגיות שונות', 'קטרקט', 'רטינופתיה סוכרתית', 'עדשות מגע', 'אלרגיה ללטקס', 'עין יבשה', 'התקרחות', 'גלאוקומה',
      'דלקות עיניים', 'טריכוטילומניה', 'רגישות בעיניים', 'אקזמה', 'אם את בהריון', 'אם צבעת את הריסים לאחרונה', 'אם עברת הלחמת ריסים'],
    none: 'אף אחד מאלה לא מתאים לי',
    note: '* חשוב לציין כי למרות השימוש בחומרים היפואלרגניים באיכות גבוה, תגובה אלרגית נדירה אך אפשרית.',
    careTitle: 'הנחיות לאחר טיפול של ' + act + ' במהלך ה-24 שעות לאחר הטיפול:',
    care: ['אין להרטיב את ' + part, 'אין למרוח משחות באזור העיניים', 'אין להתאפר במסקרה', 'יש להימנע משהייה בסאונה', 'אין להיכנס לבריכה/לים', 'יש להבריש את ' + part + ' פעמיים ביום'],
    declare: ['הנני מאשרת בזאת למטפל המוסמך לטפל בי. הנני לוקחת אחריות מלאה על תוצאות ותופעות הטיפול.',
      'קראתי והבנתי את ההנחיות המוציינות "לאחר הטיפול" שנמסר לי ולוקחת אחריות על תחזוקת ' + part + ' לאחר הטיפול. אני החתומה מטה, מצהירה שכל תשובותי בטופס זה תואמות את האמת.'],
    photo: '* אני מאשרת כי הטיפול יצולם לשם בניית תיק עבודות וחומר שיווקי אשר יקדם אותי במדיה או בכל ערוץ שיווק אחר:'
  };
}

export function validId(v) {                       // תעודת זהות: 9 ספרות עם ספרת ביקורת
  const s = String(v || '').replace(/\D/g, '').padStart(9, '0');
  if (s.length !== 9 || /^0+$/.test(s)) return null;
  const sum = [...s].reduce((a, ch, i) => { const n = +ch * (i % 2 + 1); return a + (n > 9 ? n - 9 : n); }, 0);
  return sum % 10 === 0 ? s : null;
}
export const sigOk = s => typeof s === 'string' && s.length > 300 && s.length < 200000 && /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+=*$/.test(s);

// תשובות הלקוחה → הרשומה שנשמרת, או null אם משהו חסר
export function readAnswers(a, def, name) {
  if (!a || typeof a !== 'object' || !Array.isArray(a.health)) return null;
  const health = [...new Set(a.health)].filter(i => Number.isInteger(i) && i >= 0 && i < def.health.length).sort((x, y) => x - y);
  const id = validId(a.id);
  if (health.length !== a.health.length || !health.length !== (a.none === true)) return null;
  if (!id || typeof a.photo !== 'boolean' || a.agree !== true || !sigOk(a.sig)) return null;
  const cnotes = String(a.cnotes || '').replace(/[^\S\n]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, 400);
  return { def, name, id, health, photo: a.photo, sig: a.sig, typed: a.typed === true, cnotes, notes: '', tid: '', tsig: '' };
}

// ---- קישורים ואישורים בלי טבלה נוספת: חתימה של השרת ----
const mac = s => crypto.createHmac('sha256', 'noa-forms|' + (process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '').trim()).update(s).digest('hex').slice(0, 40);
export const same = (a, b) => typeof a === 'string' && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
export const holdToken = (key, until) => mac('hold|' + key + '|' + until);
export const signToken = b => mac('sign|' + b.key + '|' + b.created);     // תור אחר באותה שעה = קישור אחר
export const newId = () => crypto.randomBytes(16).toString('hex');
