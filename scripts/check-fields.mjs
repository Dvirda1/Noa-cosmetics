// Checks that every field in the admin settings really affects the site, and the other way round.
// Run before every publish: node scripts/check-fields.mjs
import { readFileSync } from 'node:fs';
import { FIELDS, PRIVATE_KEYS } from '../lib/core.js';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const body = read('site/index.html').split('</head>')[1], js = read('site/app.js');
const keys = FIELDS.map(f => f[0]);
const onPage = [...new Set([...body.matchAll(/data-(?:c|img)="([a-z0-9_]+)"/g)].map(m => m[1]))];
const used = k => PRIVATE_KEYS.includes(k) || onPage.includes(k) || new RegExp('CFG\\.' + k + '\\b').test(js)
  || (/^review\d_(name|text)$/.test(k) && js.includes("CFG['review'+n+'_" + k.split('_')[1] + "']"));
const dead = keys.filter(k => !used(k));
const missing = onPage.filter(k => !keys.includes(k) && !/^svc\d_image$/.test(k)); // svcN_image: old leftover, not editable
if (dead.length) console.log('In admin but does nothing on the site:', dead.join(', '));
if (missing.length) console.log('On the site but missing from admin:', missing.join(', '));
if (dead.length || missing.length) process.exit(1);
console.log('OK: ' + keys.length + ' admin fields match the site');
