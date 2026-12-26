# Noa Cosmetics site — how we work

The user speaks Hebrew and is not a developer: answer in Hebrew, keep explanations simple, avoid jargon.

## Layout
- `site/` — the live website (`index.html` + `images/`). Vercel serves this folder as static files (`vercel.json` → `outputDirectory: site`) plus the functions in `api/`.
- Backend (since 2026-11-19): Vercel functions `api/index.js` (site + admin API at `/api`, same protocol as the old Apps Script) and `api/cron.js` (daily 16:00 UTC: reminders, Noa's summary, cleanup), shared code in `lib/core.js`. Data in Supabase (project `fdxypadepjhosdxszjyl`, Frankfurt, schema in `supabase/schema.sql`, RLS on, only service_role). Mail via Gmail SMTP app password; bookings go to Google Calendar via service account `noa-calendar@noa-cosmetics-515211.iam.gserviceaccount.com` (calendar shared with it, "make changes").
- Vercel env vars (Production): SUPABASE_URL, SUPABASE_SERVICE_KEY, SITE_URL, ADMIN_EMAIL, GMAIL_USER, GMAIL_APP_PASSWORD, GOOGLE_SA_JSON, CALENDAR_ID. Since 2026-12-27 ADMIN_EMAIL, CALENDAR_ID and the `content` row `notify_email` are Noa's; GMAIL_USER + GMAIL_APP_PASSWORD (the sender) are still Dvir's until Noa creates an app password (change BOTH together). The user wants Dvir's own mail fully out of the site. Client mails carry reply-to = notify email. Env changes need a redeploy (empty commit works).
- Site text/settings now live in the Supabase `content` table, edited from the admin "הגדרות" tab (the Google Sheet is no longer read).
- The built-in browser can't download files or reliably copy from Supabase's copy button: secrets are copied in the user's Chrome.
- `apps-script/` — OLD Google Apps Script backend, no longer used by the site (kept for reference; its deployments can be archived).
- `assets/` — not published: `originals/` (original WhatsApp photos), `design-mockup.jpg`, `old/` (older versions kept for reference).
- The only copy of the project on this Mac is `~/Projects/noa-project`. Do not create copies in Downloads.

## Publishing flow (user's standing instruction)
GitHub: https://github.com/Dvirda1/Noa-cosmetics (branch `main`) → Vercel auto-deploys to https://noa-cosmetics.vercel.app

After making a change the user asked for:
1. Show it in the local preview (`.claude/launch.json`, server "site", http://localhost:5500).
2. Commit with a clear message and `git push origin main` directly — no VS Code needed. Git auth is via GitHub CLI at `~/.local/bin/gh` (credential helper set by `gh auth setup-git`).
3. Wait ~1–2 minutes and check the live site loads (curl https://noa-cosmetics.vercel.app/).

(Legacy) Changes to `apps-script/Code.gs` took effect only after updating the script in Google: the clasp login on this Mac sees no scripts (Nov 2026), so the user pastes Code.gs into the sheet's Extensions → Apps Script editor, then Deploy → Manage deployments → edit → New version (keeps the same /exec URL that is in `site/index.html`).

## Notes
- Admin page: `site/admin.html` → https://noa-cosmetics.vercel.app/admin. Login = one-time link emailed to the sheet owner (or `notify_email`). Blocks live in the sheet tab `Blocks` (day `2026-12-25` or hour `2026-12-25_14:00`), cancelled bookings move to `Cancelled`.
- The Apps Script project has 4 ACTIVE web-app deployments (main AKfycbw3n…, plus old AKfycbwesLO0…, AKfycbxXEyeh…, AKfycbyzYrOF…). When deploying a new version, move ALL of them to it (or have the user archive the old three), otherwise old code without protections stays reachable.
- Site JS lives in `site/app.js` and `site/admin.js` (CSP is `script-src 'self'`, no inline scripts). Bump `?v=` in the HTML when changing them.
- Updating Code.gs in the browser: open the project editor, set the Monaco model from the pinned raw GitHub file of the pushed commit, save, then Deploy → Manage deployments → edit → New version.
- Repo is public: never commit secrets, tokens or private data.
- Commit identity is set locally to Dvirda1 / GitHub noreply email.
- Fridays and Saturdays are always closed in code (`OFF_DAYS` in `lib/core.js`, `w===5||w===6` in app.js, `getDay()>=5` in admin.js); the `closed_weekdays` setting is `5,6`. Reopening Fridays needs all three changed.
- Admin "💗 תודה" button opens WhatsApp with the sheet's `thanks_text` (sent in the admin `list` response as `thanks`); the "sent" mark is stored per phone in localStorage only.
- Apps Script: main deployment is on v17 (Fridays + thanks); the 3 old deployments are still on v16.
- Admin login lasts 180 days per device and renews itself on use (`authed()` in `api/index.js`); deploys never log anyone out. An iPhone home-screen app keeps its own login, separate from Safari. With a password set, log in with email + password — "שכחתי סיסמה" is only for a forgotten password.
- Local previews: open them in a NEW browser tab, never in the tab where the user is logged in to the live admin.

- Legal (added 2026-12-17): accessibility.html (IS 5568 AA statement, contact = business owner) and privacy.html, linked from the footer; privacy note under forms; "skip to content" link and <main id="main">. Keep these on every change. Not lawyer-reviewed.
- Reviews ("מה אומרים עליי", 2026-12-22): entered in the admin settings as `review1..6_name` ("שם · טיפול") and `review1..6_text`; until one real review exists the section shows an invitation card (5 stars, "היית אצלי?", WhatsApp button; `invite()` in app.js). As soon as real reviews exist they replace it automatically in the side-to-side slider the user approved and asked to remember (`draw()`/`slide()` in app.js, `.rvs`/`.rvc`/`.rvnav` CSS: white cards, gold stars, name + treatment, arrows, dots, swipe). When the user sends reviews, use that design; do not redesign. Sample reviews live only in the git-ignored `site/reviews-demo.json` and show only on `localhost:5500/?demo`. Never publish invented reviews.
- Admin settings must always match the site (user's standing request, 2026-12-22): whenever a text/section is added, changed or removed on the site, update `FIELDS` in `lib/core.js` in the same change (editable text = `data-c="key"` in index.html + a FIELDS row; removed text = remove the row). Run `node scripts/check-fields.mjs` before every publish. Values saved in the Supabase `content` table override the text in index.html, so changing only the HTML of a connected text does nothing on the live site: change it in the admin settings, or tell the user to. FAQ, gold small titles and buttons are not editable in the admin.
- Photos are managed in the admin ("📷 תמונות באתר"): add/delete/reorder per treatment, replace the main photo with a focus point. Stored as JSON in the `content` row `photos` (`b7` = original `images/img07.jpg`, `u…` = uploaded); files are in the private Supabase Storage bucket `photos` (created on first upload), served by `/api?action=photo&id=`. JPEG only, shrunk on the phone, max 3MB, 24 per treatment. The original order lives in both `DEF_PHOTOS` (`lib/core.js`) and `GAL` (`site/app.js`): keep them equal.
- Admin navigation (2026-12-26): opens on a home page (`homeHtml()` in admin.js: next booking + 4 tiles); every screen goes through `go(tab)` and has a "→ לדף הבית" button (`head()`); top bar = refresh icon + menu. A new admin screen needs a tile, a menu row, an entry in `TABS` and `head()`. The site's link to the admin is only a small dim lock in the footer corner (`.f-admin`); the user wants it discreet.
- Consent form (2026-12-26): needed for every service except the first (`needsForm`, `AREA` in `lib/form.js`, `needForm()` in app.js: by position in `SVC`). Booking = `hold` (7 min + 30s grace, kept in the `counters` table as `hold:<key>`), fill and sign, then book; no booking without a signed form. Bookings Noa adds get a `/sign#…` link (site/sign.html) sent from the admin by WhatsApp. Signed forms live in the `forms` table with a full copy of the wording; `bookings.form_id` links to it. `supabase/forms.sql` must be run in Supabase BEFORE the code is deployed. Shared UI/PDF code: `site/form.js`, `site/form.css` (bump `?v=` in index, admin and sign). When the wording changes, change `VERSION`. Emails carry only a link (`/admin#f=<id>`), never medical details (user was told). Therapist ID + signature are saved from the admin into `secrets` (`therapist`), never in the repo. Kept `form_keep_years` (7) years; the number is also written in privacy.html.
