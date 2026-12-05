-- شغّله فقط إذا كنت قد نفّذت schema.sql القديم من قبل.
alter table tickets
  add column holder_name text, add column holder_phone text, add column holder_email text,
  add column email_status text not null default 'pending';
update tickets set holder_name = '—', holder_phone = '—', holder_email = '—' where holder_name is null;
alter table tickets alter column holder_name set not null, alter column holder_phone set not null, alter column holder_email set not null;

drop function create_ticket(uuid);
drop function scan_ticket(text);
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
revoke all on function create_ticket(uuid, text, text, text), scan_ticket(text) from public, anon;
grant execute on function create_ticket(uuid, text, text, text), scan_ticket(text) to authenticated;
create function set_email_status(p_ticket uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform require_role(array['admin','super_admin']::user_role[]);
  if p_status not in ('pending','sent','failed') then raise exception 'BAD_STATUS'; end if;
  update tickets set email_status = p_status where id = p_ticket;
end $$;
revoke all on function set_email_status(uuid, text) from public, anon;
grant execute on function set_email_status(uuid, text) to authenticated;
