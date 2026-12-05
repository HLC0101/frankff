-- ============ QR Ticketing: schema + RLS + secure functions ============
-- شغّل هذا الملف في Supabase SQL Editor.
-- قبل أول تسجيل دخول: عدّل بريد Super Admin في قسم Settings أدناه.

create extension if not exists pgcrypto with schema extensions;

create type user_role as enum ('user','admin','super_admin');
create type ticket_status as enum ('valid','used');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  role user_role not null default 'user',
  created_at timestamptz not null default now()
);

create table events (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null references profiles(id),
  created_at timestamptz not null default now()
);

create table tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_number bigint generated always as identity unique,
  event_id uuid not null references events(id),
  qr_token text not null unique,
  holder_name text not null,
  holder_phone text not null,
  holder_email text not null,
  email_status text not null default 'pending',
  status ticket_status not null default 'valid',
  created_by uuid not null references profiles(id),
  created_at timestamptz not null default now(),
  used_at timestamptz,
  used_by uuid references profiles(id)
);
create index on tickets(created_by);

create table scans (
  id bigint generated always as identity primary key,
  ticket_id uuid references tickets(id) on delete set null,
  scanned_by uuid not null references profiles(id),
  result text not null check (result in ('valid','used','invalid')),
  scanned_at timestamptz not null default now()
);

create table logs (
  id bigint generated always as identity primary key,
  actor_id uuid references profiles(id),
  action text not null,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table settings (
  key text primary key,
  value jsonb not null
);
insert into settings values
  ('ticket_limit', 'null'::jsonb),                         -- null = بلا حد
  ('super_admin_email', '"CHANGE_ME@example.com"'::jsonb); -- عدّله قبل أول دخول

-- ---------- Helpers ----------
create function app_role() returns user_role
language sql stable security definer set search_path = public as
$$ select role from profiles where id = auth.uid() $$;

create function require_role(allowed user_role[]) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if app_role() is null or not (app_role() = any(allowed)) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
end $$;

-- ---------- إنشاء ملف المستخدم عند أول دخول ----------
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare sa text;
begin
  select value #>> '{}' into sa from settings where key = 'super_admin_email';
  insert into profiles (id, email, full_name, avatar_url, role)
  values (new.id, new.email,
          new.raw_user_meta_data->>'full_name',
          new.raw_user_meta_data->>'avatar_url',
          case when lower(new.email) = lower(sa) then 'super_admin'::user_role else 'user' end);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
for each row execute function handle_new_user();

-- ---------- منع تعديل/حذف السجل ----------
create function logs_immutable() returns trigger language plpgsql as
$$ begin raise exception 'logs are append-only'; end $$;
create trigger logs_no_update before update or delete on logs
for each row execute function logs_immutable();

-- ---------- RLS: لا كتابة مباشرة من العميل على الجداول الحساسة ----------
alter table profiles enable row level security;
alter table events   enable row level security;
alter table tickets  enable row level security;
alter table scans    enable row level security;
alter table logs     enable row level security;
alter table settings enable row level security;

create policy "own profile or super" on profiles for select
  using (id = auth.uid() or app_role() = 'super_admin');
create policy "staff read events" on events for select
  using (app_role() in ('admin','super_admin'));
create policy "staff create events" on events for insert
  with check (app_role() in ('admin','super_admin') and created_by = auth.uid());
create policy "staff read tickets" on tickets for select
  using (app_role() in ('admin','super_admin'));
create policy "super read scans" on scans for select using (app_role() = 'super_admin');
create policy "super read logs"  on logs  for select using (app_role() = 'super_admin');
-- settings: لا توجد سياسات = لا وصول مباشر لأحد (الدوال فقط)

revoke insert, update, delete on tickets, scans, logs, profiles from anon, authenticated;
revoke all on settings from anon, authenticated;

-- ---------- الدوال الآمنة (المنطق الحقيقي) ----------
create function create_ticket(p_event_id uuid, p_name text, p_phone text, p_email text) returns tickets
language plpgsql security definer set search_path = public, extensions as $$
declare lim int; cnt bigint; t tickets;
begin
  perform require_role(array['admin','super_admin']::user_role[]);
  p_name := btrim(p_name); p_phone := btrim(p_phone); p_email := lower(btrim(p_email));
  if length(p_name) not between 2 and 120
     or p_phone !~ '^\+?[0-9 ()-]{6,20}$'
     or p_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(p_email) > 254 then
    raise exception 'INVALID_HOLDER';
  end if;
  -- قفل صف الإعدادات: يمنع تجاوز الحد عند الإنشاء المتزامن
  select (value #>> '{}')::int into lim from settings where key = 'ticket_limit' for update;
  select count(*) into cnt from tickets;
  if lim is not null and cnt >= lim then
    raise exception 'TICKET_LIMIT_REACHED';
  end if;
  insert into tickets (event_id, qr_token, created_by, holder_name, holder_phone, holder_email)
  values (p_event_id, encode(gen_random_bytes(24), 'hex'), auth.uid(), p_name, p_phone, p_email)
  returning * into t;
  insert into logs (actor_id, action, details)
  values (auth.uid(), 'ticket_created', jsonb_build_object('ticket_id', t.id, 'number', t.ticket_number));
  return t;
end $$;

create function scan_ticket(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare tid uuid; prev timestamptz; res text; tnum bigint; hname text;
begin
  perform require_role(array['admin','super_admin']::user_role[]);
  -- UPDATE واحد ذري: ينجح مسح واحد فقط حتى مع التزامن
  update tickets set status = 'used', used_at = now(), used_by = auth.uid()
  where qr_token = p_token and status = 'valid'
  returning id, ticket_number, holder_name into tid, tnum, hname;
  if found then
    res := 'valid';
  else
    select id, used_at, ticket_number, holder_name into tid, prev, tnum, hname from tickets where qr_token = p_token;
    res := case when tid is null then 'invalid' else 'used' end;
  end if;
  insert into scans (ticket_id, scanned_by, result) values (tid, auth.uid(), res);
  insert into logs (actor_id, action, details)
  values (auth.uid(), 'ticket_scanned', jsonb_build_object('ticket_id', tid, 'result', res));
  return jsonb_build_object('result', res, 'ticket_number', tnum, 'used_at', prev, 'holder_name', hname);
end $$;

create function delete_ticket(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform require_role(array['super_admin']::user_role[]);
  delete from tickets where id = p_id;
  insert into logs (actor_id, action, details)
  values (auth.uid(), 'ticket_deleted', jsonb_build_object('ticket_id', p_id));
end $$;

create function set_user_role(p_user uuid, p_role user_role) returns void
language plpgsql security definer set search_path = public as $$
declare cur user_role;
begin
  perform require_role(array['super_admin']::user_role[]);
  if p_role = 'super_admin' then raise exception 'CANNOT_GRANT_SUPER_ADMIN'; end if;
  select role into cur from profiles where id = p_user;
  if cur = 'super_admin' then raise exception 'CANNOT_MODIFY_SUPER_ADMIN'; end if;
  update profiles set role = p_role where id = p_user;
  insert into logs (actor_id, action, details)
  values (auth.uid(), 'role_changed', jsonb_build_object('user', p_user, 'from', cur, 'to', p_role));
end $$;

create function set_ticket_limit(p_limit int) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform require_role(array['super_admin']::user_role[]);
  update settings set value = to_jsonb(p_limit) where key = 'ticket_limit';
  insert into logs (actor_id, action, details)
  values (auth.uid(), 'limit_changed', jsonb_build_object('limit', p_limit));
end $$;

create function dashboard_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform require_role(array['super_admin']::user_role[]);
  return jsonb_build_object(
    'total', (select count(*) from tickets),
    'leaderboard', coalesce((
      select jsonb_agg(r order by r.tickets desc) from (
        select p.id, p.full_name, p.avatar_url, count(t.id) as tickets
        from profiles p join tickets t on t.created_by = p.id
        group by p.id
      ) r), '[]'::jsonb));
end $$;

revoke all on function create_ticket(uuid, text, text, text), scan_ticket(text), delete_ticket(uuid),
  set_user_role(uuid, user_role), set_ticket_limit(int), dashboard_stats() from public, anon;
grant execute on function create_ticket(uuid, text, text, text), scan_ticket(text), delete_ticket(uuid),
  set_user_role(uuid, user_role), set_ticket_limit(int), dashboard_stats() to authenticated;

-- ---------- إضافات للواجهة ----------
-- المسؤولون يرون أسماء المسؤولين فقط (لعرض منشئ التذكرة)
create policy "staff read staff profiles" on profiles for select
  using (app_role() in ('admin','super_admin') and role in ('admin','super_admin'));

create function get_ticket_limit() returns int
language plpgsql stable security definer set search_path = public as $$
declare v int;
begin
  perform require_role(array['super_admin']::user_role[]);
  select (value #>> '{}')::int into v from settings where key = 'ticket_limit';
  return v;
end $$;
revoke all on function get_ticket_limit() from public, anon;
grant execute on function get_ticket_limit() to authenticated;

-- ---------- حالة إرسال البريد ----------
create function set_email_status(p_ticket uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform require_role(array['admin','super_admin']::user_role[]);
  if p_status not in ('pending','sent','failed') then raise exception 'BAD_STATUS'; end if;
  update tickets set email_status = p_status where id = p_ticket;
end $$;
revoke all on function set_email_status(uuid, text) from public, anon;
grant execute on function set_email_status(uuid, text) to authenticated;
