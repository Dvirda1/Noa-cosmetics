-- טפסים חתומים (26.12.2026). מריצים פעם אחת ב-Supabase: SQL Editor → מדביקים → Run. לא נוגע בתורים קיימים.
create table if not exists forms (
  id        text primary key check (id ~ '^[0-9a-f]{32}$'),
  key       text not null,                       -- מועד התור
  service   text not null,
  name      text not null,
  phone     text not null default '',
  flags     int  not null default 0,             -- כמה מצבים סומנו
  data      jsonb not null,                      -- נוסח הטופס, תשובות וחתימות
  signed    timestamptz not null default now(),
  cancelled boolean not null default false
);
create index if not exists forms_signed on forms (signed desc);
alter table bookings add column if not exists form_id text;

-- נעול: רק השרת קורא וכותב
alter table forms enable row level security;
revoke all on forms from anon, authenticated;
grant all on forms to service_role;
notify pgrst, 'reload schema';
