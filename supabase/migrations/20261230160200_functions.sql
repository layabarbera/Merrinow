-- Server API. Functions marked "service" are executable by service_role only and are called
-- by the Next.js server. Functions marked "owner" run as the signed-in user, under RLS.
-- None of these are SECURITY DEFINER.

-- ================================================================ helpers
create function private.phase(opens timestamptz, closes timestamptz) returns text
language sql stable set search_path = '' as $$
  select case when private.app_now() < opens then 'before' when private.app_now() < closes then 'live' else 'after' end
$$;

create function private.is_adult(d date) returns boolean
language sql stable set search_path = '' as $$ select d <= (private.today_utc() - interval '18 years')::date $$;

create function private.like_escape(q text) returns text
language sql immutable set search_path = '' as $$
  select replace(replace(replace(q, '\', '\\'), '%', '\%'), '_', '\_')
$$;

-- Links and admin-listed terms are held for review rather than shown.
create function private.needs_review(body text) returns boolean
language sql stable set search_path = '' as $$
  select s.hold_all_for_review
      or coalesce(body, '') ~* '(https?://|www\.|[a-z0-9-]+\.(com|net|org|xyz|ru|top|click|shop|link|io|me|ly)(/|\s|$))'
      or exists (select 1 from unnest(s.blocked_terms) t where btrim(t) <> '' and position(lower(btrim(t)) in lower(coalesce(body, ''))) > 0)
    from public.platform_settings s
$$;

create view private.live_profiles as
  select p.id, p.username, p.display_name, p.is_featured, p.created_at,
         e.effective_date, e.opens_at, e.closes_at, e.birth_date,
         f.page_public, f.discoverable, f.featured_opt_in, f.wishback_visible, f.gift_requests_enabled,
         f.instagram_username, f.instagram_reveal, f.instagram_keep_visible
    from public.profiles p
    join public.birthday_events e on e.profile_id = p.id
    join public.profile_preferences f on f.profile_id = p.id
   where p.status = 'active' and not p.page_removed;
grant select on private.live_profiles to service_role;

create function private.assert_admin(p_admin uuid) returns text
language plpgsql stable set search_path = '' as $$
declare u text;
begin
  select p.username into u from public.admin_memberships m join public.profiles p on p.id = m.profile_id
   where m.profile_id = p_admin and p.status = 'active';
  if u is null then raise exception 'not_admin' using errcode = '42501'; end if;
  return u;
end $$;

create function private.audit(p_admin uuid, p_action text, p_type text, p_target text, p_details jsonb default '{}') returns void
language sql set search_path = '' as $$
  insert into public.admin_audit_logs (admin_id, admin_username, action, target_type, target_id, details)
  select p_admin, p.username, p_action, p_type, p_target, coalesce(p_details, '{}') from public.profiles p where p.id = p_admin
$$;

create function private.card(p private.live_profiles) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('username', p.username, 'name', p.display_name, 'date', p.effective_date,
                            'phase', private.phase(p.opens_at, p.closes_at))
$$;

-- ================================================================ service: operations
create function public.get_settings() returns jsonb
language sql stable set search_path = '' as $$
  select to_jsonb(s) || jsonb_build_object('today', private.today_utc(), 'now', private.app_now()) from public.platform_settings s
$$;

create function public.hit_rate_limit(p_bucket text, p_limit int, p_window int) returns boolean
language plpgsql set search_path = '' as $$
declare w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window) * p_window); n int;
begin
  insert into public.submission_rate_limits as r (bucket, window_start) values (p_bucket, w)
  on conflict (bucket, window_start) do update set hits = r.hits + 1 returning hits into n;
  if random() < 0.01 then
    delete from public.submission_rate_limits where window_start < now() - interval '2 days';
  end if;
  return n <= p_limit;
end $$;

create function public.bump_metric(p_metric text) returns void
language sql set search_path = '' as $$
  insert into public.daily_metrics as m (day, metric, count) values (private.today_utc(), left(p_metric, 60), 1)
  on conflict (day, metric) do update set count = m.count + 1
$$;

create function public.log_error(p_source text, p_message text) returns void
language sql set search_path = '' as $$
  insert into public.platform_errors (source, message) values (left(p_source, 80), left(p_message, 500))
$$;

-- ================================================================ service: accounts
create function public.username_status(p_username text) returns text
language sql stable set search_path = '' as $$
  select case
    when lower(p_username) !~ '^[a-z0-9_]{3,24}$' then 'invalid'
    when exists (select 1 from public.reserved_usernames where username = lower(p_username)) then 'reserved'
    when exists (select 1 from public.profiles where username = lower(p_username)) then 'taken'
    else 'free' end
$$;

create function public.register_profile(p_user uuid, p_username text, p_name text, p_birth date, p_alias text,
                                        p_discoverable boolean, p_wishback boolean, p_tz text) returns jsonb
language plpgsql set search_path = '' as $$
declare s public.platform_settings;
begin
  select * into s from public.platform_settings;
  if not s.registration_enabled then return jsonb_build_object('ok', false, 'code', 'registration_closed'); end if;
  if p_birth > private.today_utc() or p_birth < date '1900-01-01' then return jsonb_build_object('ok', false, 'code', 'bad_date'); end if;
  if p_birth > (private.today_utc() - make_interval(years => s.minimum_age))::date then
    return jsonb_build_object('ok', false, 'code', 'too_young');
  end if;
  begin
    if abs(extract(epoch from (private.app_now() at time zone p_tz) - (private.app_now() at time zone 'UTC'))) > 14 * 3600 then
      return jsonb_build_object('ok', false, 'code', 'bad_zone'); end if;
  exception when invalid_parameter_value then return jsonb_build_object('ok', false, 'code', 'bad_zone'); end;
  insert into public.profiles (id, username, display_name) values (p_user, lower(p_username), btrim(p_name));
  insert into public.login_identities values (p_user, p_alias);
  insert into public.birthday_events (profile_id, birth_date, time_zone) values (p_user, p_birth, p_tz);
  insert into public.profile_preferences (profile_id, discoverable, wishback_visible) values (p_user, p_discoverable, p_wishback);
  insert into public.instagram_consents (profile_id) values (p_user);
  return jsonb_build_object('ok', true);
exception
  when unique_violation then return jsonb_build_object('ok', false, 'code', 'username_taken');
  when raise_exception then return jsonb_build_object('ok', false, 'code', 'username_reserved');
  when check_violation then return jsonb_build_object('ok', false, 'code', 'invalid');
end $$;

create function public.login_alias(p_username text) returns text
language sql stable set search_path = '' as $$
  select i.auth_alias from public.login_identities i join public.profiles p on p.id = i.profile_id
   where p.username = lower(p_username)
$$;

create function public.viewer(p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'username', p.username, 'name', p.display_name, 'status', p.status,
    'is_admin', exists (select 1 from public.admin_memberships m where m.profile_id = p.id))
  from public.profiles p where p.id = p_user
$$;

-- Links wishes a guest sent earlier to the account they have now. The caller proves it sent
-- them by holding the claim token; anonymous items never have one.
create function public.claim_submissions(p_user uuid, p_hashes text[]) returns int
language plpgsql set search_path = '' as $$
declare n int; total int := 0;
begin
  update public.wishes set sender_profile_id = p_user, claim_hash = null
   where claim_hash = any (p_hashes) and sender_profile_id is null and recipient_id <> p_user;
  get diagnostics n = row_count; total := total + n;
  update public.letters set sender_profile_id = p_user, claim_hash = null
   where claim_hash = any (p_hashes) and sender_profile_id is null and recipient_id <> p_user;
  get diagnostics n = row_count; total := total + n;
  update public.gift_receipts set sender_profile_id = p_user, claim_hash = null
   where claim_hash = any (p_hashes) and sender_profile_id is null and recipient_id <> p_user;
  get diagnostics n = row_count; total := total + n;
  return total;
end $$;

-- ================================================================ service: public reads
-- p_live also includes anyone whose own day is under way somewhere else in the world.
create function public.list_birthdays(p_date date, p_q text default null, p_after text default null, p_limit int default 24, p_live boolean default false) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(private.card(x) order by x.username), '[]') from (
    select v.* from private.live_profiles v, public.platform_settings s
     where s.discovery_enabled and v.discoverable and v.page_public
       and v.effective_date between p_date - p_live::int and p_date + p_live::int
       and (v.effective_date = p_date or (p_live and private.phase(v.opens_at, v.closes_at) = 'live'))
       and (p_after is null or v.username > p_after)
       and (coalesce(p_q, '') = '' or v.display_name ilike '%' || private.like_escape(p_q) || '%'
            or v.username ilike private.like_escape(p_q) || '%')
     order by v.username limit least(greatest(p_limit, 1), 48)) x
$$;

-- The homepage lanterns: the first people to register for the day, in the order they joined.
create function public.first_birthdays(p_date date, p_limit int default 10) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(private.card(x) order by x.created_at, x.id), '[]') from (
    select v.* from private.live_profiles v, public.platform_settings s
     where s.discovery_enabled and v.discoverable and v.page_public and v.effective_date = p_date
     order by v.created_at, v.id limit least(greatest(p_limit, 1), 24)) x
$$;

create function public.search_people(p_q text, p_after text default null, p_limit int default 24) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(private.card(x) order by x.username), '[]') from (
    select v.* from private.live_profiles v, public.platform_settings s
     where s.discovery_enabled and v.discoverable and v.page_public
       and (coalesce(p_q, '') = '' or v.display_name ilike '%' || private.like_escape(p_q) || '%'
            or v.username ilike '%' || private.like_escape(p_q) || '%')
       and (p_after is null or v.username > p_after)
     order by v.username limit least(greatest(p_limit, 1), 48)) x
$$;

create function public.calendar_counts() returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_object_agg(d, n), '{}') from (
    select v.effective_date d, count(*) n from private.live_profiles v, public.platform_settings s
     where s.discovery_enabled and v.discoverable and v.page_public group by 1) c
$$;

-- p_today is the visitor's own date, so it only chooses what to show and never opens a window.
create function public.home_data(p_today date) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'today', p_today,
    'next_drop', (select min(g.drop_date) from public.gift_catalog g where g.is_active and g.drop_date > p_today),
    'featured', (select coalesce(jsonb_agg(private.card(x) order by x.effective_date), '[]') from (
        select v.* from private.live_profiles v where s.featured_enabled and s.discovery_enabled and v.is_featured
           and v.featured_opt_in and v.discoverable and v.page_public order by v.effective_date limit 6) x),
    'people', (select count(*) from public.profiles where status = 'active'),
    'sent', (select count(*) from public.wishes where status = 'active') + (select count(*) from public.letters where status = 'active')
          + (select count(*) from public.gift_receipts where status = 'active'))
  from public.platform_settings s
$$;

create function private.gift_json(g public.gift_catalog) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', g.id, 'slug', g.slug, 'name', g.name, 'description', g.description, 'scene', g.scene,
    'thumbnail', g.thumbnail_url, 'category', (select c.name from public.gift_categories c where c.id = g.category_id),
    'rarity', g.rarity, 'edition', g.edition_size, 'made', case when g.rarity <> 'everyday' then g.minted end, 'drop', g.drop_date, 'finishes', to_jsonb(g.finishes), 'engravable', g.engravable)
$$;
-- A gift as one person received it.
create function private.given_json(p_gift uuid, p_serial int, p_finish text, p_engraving text, p_date date) returns jsonb
language sql stable set search_path = '' as $$
  select private.gift_json(g) || jsonb_build_object('given', jsonb_build_object('serial', p_serial, 'finish', p_finish, 'engraving', p_engraving, 'date', p_date))
    from public.gift_catalog g where g.id = p_gift
$$;


create function public.get_birthday_page(p_username text, p_viewer uuid default null) returns jsonb
language sql stable set search_path = '' as $$
  select private.card(v) || jsonb_build_object(
    'id', v.id, 'opens_at', v.opens_at, 'closes_at', v.closes_at,
    'is_owner', coalesce(v.id = p_viewer, false), 'page_public', v.page_public,
    'instagram', case when v.instagram_reveal and v.instagram_username is not null
        and (private.phase(v.opens_at, v.closes_at) = 'live'
             or (private.phase(v.opens_at, v.closes_at) = 'after' and v.instagram_keep_visible))
        then v.instagram_username end,
    'gift_requests', v.gift_requests_enabled and private.is_adult(v.birth_date),
    'items', (select coalesce(jsonb_agg(jsonb_build_object('kind', i.kind, 'id', i.id, 'from', i.sender_name, 'message', i.message,
                 'to', i.addressed_to, 'paper', i.paper,
                 'gift', private.given_json(i.gift_id, i.serial, i.finish, i.engraving, v.effective_date)) order by i.created_at desc), '[]')
              from (select * from public.received_items r where r.recipient_id = v.id and r.visibility = 'public'
                      and r.status = 'active' and not r.owner_hidden order by r.created_at desc limit 40) i))
  from private.live_profiles v
  where v.username = lower(p_username) and (v.page_public or v.id = p_viewer)
$$;


create function public.get_shared_item(p_id uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('kind', i.kind, 'id', i.id, 'from', i.sender_name, 'message', i.message, 'to', i.addressed_to,
      'paper', i.paper, 'recipient', v.display_name, 'username', v.username, 'date', v.effective_date,
      'gift', private.given_json(i.gift_id, i.serial, i.finish, i.engraving, v.effective_date))
    from public.received_items i join private.live_profiles v on v.id = i.recipient_id
   where i.id = p_id and i.visibility = 'public' and i.status = 'active' and not i.owner_hidden and v.page_public
$$;

create function public.list_gifts() returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(private.gift_json(g) order by g.display_order, g.name), '[]') from public.gift_catalog g
   where g.is_active and not g.is_paid
     and (g.available_from is null or g.available_from <= private.app_now())
     and (g.available_until is null or g.available_until > private.app_now())
     -- A one-day item stays secret until its day has begun somewhere on Earth.
     and (g.drop_date is null or g.drop_date <= ((private.app_now() at time zone 'UTC') + interval '14 hours')::date)
$$;

-- What can be given to this person: their day's one-off item, and which limited ones have run out.
create function public.gifts_for(p_username text) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(private.gift_json(g) || jsonb_build_object('state', case when g.minted >= g.edition_size then 'gone' else 'open' end) order by g.display_order, g.name), '[]')
    from private.live_profiles v join public.gift_catalog g on g.is_active and not g.is_paid
     and (g.available_from is null or g.available_from <= private.app_now()) and (g.available_until is null or g.available_until > private.app_now())
     and (g.drop_date is null or g.drop_date = v.effective_date)
   where v.username = lower(p_username) and v.page_public and private.phase(v.opens_at, v.closes_at) = 'live'
$$;

create function public.list_templates() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'wishes', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'label', label, 'body', body) order by display_order, id), '[]') from public.wish_templates where is_active),
    'letters', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'category', category, 'title', title, 'body', body) order by display_order, id), '[]') from public.letter_templates where is_active))
$$;

-- ================================================================ service: submissions
create function public.submit_item(p_kind text, p_username text, p_sender uuid, p_name text, p_anonymous boolean,
    p_message text, p_visitor text, p_claim text, p_extra jsonb default '{}') returns jsonb
language plpgsql set search_path = '' as $$
declare
  s public.platform_settings; r private.live_profiles; g public.gift_catalog;
  v_serial int; v_finish text; v_engraving text := nullif(btrim(regexp_replace(coalesce(p_extra ->> 'engraving', ''), '\s+', ' ', 'g')), '');
  v_status text; v_hash text; v_id uuid; v_count int; v_phase text;
  v_msg text := nullif(btrim(coalesce(p_message, '')), '');
  v_name text := nullif(btrim(coalesce(p_name, '')), '');
begin
  select * into s from public.platform_settings;
  if p_kind not in ('wish', 'letter', 'gift') then return jsonb_build_object('ok', false, 'code', 'invalid'); end if;
  if s.maintenance_mode or not s.guest_submissions_enabled or (p_kind = 'gift' and not s.gift_submissions_enabled) then
    return jsonb_build_object('ok', false, 'code', 'paused');
  end if;
  select * into r from private.live_profiles v where v.username = lower(p_username) and v.page_public;
  if r.id is null then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  v_phase := private.phase(r.opens_at, r.closes_at);
  if v_phase = 'before' then return jsonb_build_object('ok', false, 'code', 'too_early'); end if;
  if v_phase = 'after' then return jsonb_build_object('ok', false, 'code', 'too_late'); end if;
  if p_sender = r.id then return jsonb_build_object('ok', false, 'code', 'self'); end if;
  if p_sender is not null and not exists (select 1 from public.profiles p where p.id = p_sender and p.status = 'active') then
    return jsonb_build_object('ok', false, 'code', 'blocked');
  end if;
  if exists (select 1 from public.blocked_visitors b where b.visitor_hash = p_visitor) then
    return jsonb_build_object('ok', false, 'code', 'blocked');
  end if;
  if (v_name is null and not p_anonymous) or char_length(coalesce(v_name, '')) > 50
     or (v_msg is null and p_kind <> 'gift')
     or char_length(coalesce(v_msg, '')) > (case p_kind when 'wish' then 500 when 'letter' then 5000 else 300 end) then
    return jsonb_build_object('ok', false, 'code', 'invalid');
  end if;

  perform pg_advisory_xact_lock(hashtextextended(r.id::text || p_visitor, 0));
  select count(*) into v_count from (
    select 1 from public.wishes where p_kind = 'wish' and recipient_id = r.id and visitor_hash = p_visitor
    union all select 1 from public.letters where p_kind = 'letter' and recipient_id = r.id and visitor_hash = p_visitor
    union all select 1 from public.gift_receipts where p_kind = 'gift' and recipient_id = r.id and visitor_hash = p_visitor) c;
  if v_count >= s.per_recipient_limit then return jsonb_build_object('ok', false, 'code', 'limit'); end if;

  v_status := case when private.needs_review(concat_ws(' ', v_name, v_msg, p_extra ->> 'addressed_to', v_engraving)) then 'pending' else 'active' end;
  v_hash := md5(lower(concat_ws('|', v_msg, p_extra ->> 'gift_id')));
  if p_anonymous then v_name := null; p_sender := null; p_claim := null; end if;
  if p_sender is not null then p_claim := null; end if;

  if p_kind = 'wish' then
    insert into public.wishes (recipient_id, sender_profile_id, sender_name, is_anonymous, message, status, visitor_hash, content_hash, claim_hash)
    values (r.id, p_sender, v_name, p_anonymous, v_msg, v_status, p_visitor, v_hash, p_claim) returning id into v_id;
  elsif p_kind = 'letter' then
    insert into public.letters (recipient_id, sender_profile_id, sender_name, is_anonymous, addressed_to, message, paper, status, visitor_hash, content_hash, claim_hash)
    values (r.id, p_sender, v_name, p_anonymous, coalesce(nullif(btrim(p_extra ->> 'addressed_to'), ''), r.display_name), v_msg,
            coalesce(p_extra ->> 'paper', 'frosting'), v_status, p_visitor, v_hash, p_claim) returning id into v_id;
  else
    select * into g from public.gift_catalog c where c.id = (p_extra ->> 'gift_id')::uuid and c.is_active and not c.is_paid
       and (c.available_from is null or c.available_from <= private.app_now())
       and (c.available_until is null or c.available_until > private.app_now()) and (c.drop_date is null or c.drop_date = r.effective_date);
    if g.id is null then return jsonb_build_object('ok', false, 'code', 'gift_unavailable'); end if;
    v_finish := case when p_extra ->> 'finish' = any (g.finishes) then p_extra ->> 'finish' else g.finishes[1] end;
    if not g.engravable then v_engraving := null; end if;
    if g.rarity <> 'everyday' then
      -- One sender at a time per item, so numbers never repeat or skip and an edition can never run over.
      select * into g from public.gift_catalog c where c.id = g.id for update;
      if g.minted >= g.edition_size then return jsonb_build_object('ok', false, 'code', 'gift_gone'); end if;
      update public.gift_catalog c set minted = c.minted + 1 where c.id = g.id returning c.minted into v_serial;
    end if;
    insert into public.gift_receipts (recipient_id, sender_profile_id, gift_id, sender_name, is_anonymous, message, serial, finish, engraving, status, visitor_hash, content_hash, claim_hash)
    values (r.id, p_sender, g.id, v_name, p_anonymous, v_msg, v_serial, v_finish, v_engraving, v_status, p_visitor, v_hash, p_claim) returning id into v_id;
  end if;
  return jsonb_build_object('ok', true, 'id', v_id, 'held', v_status = 'pending', 'name', r.display_name, 'serial', v_serial);
exception
  when unique_violation then return jsonb_build_object('ok', false, 'code', 'duplicate');
  when check_violation or invalid_text_representation then return jsonb_build_object('ok', false, 'code', 'invalid');
end $$;

-- Reports are accepted only for things the reporter can actually see.
create function public.submit_report(p_kind text, p_target text, p_reporter uuid, p_visitor text, p_reason text, p_details text) returns jsonb
language plpgsql set search_path = '' as $$
declare t uuid;
begin
  if p_kind = 'profile' then
    select id into t from private.live_profiles where username = lower(p_target) and page_public;
  else
    select i.id into t from public.received_items i where i.kind = p_kind and i.id::text = p_target and i.status = 'active'
       and ((i.visibility = 'public' and not i.owner_hidden) or i.recipient_id = p_reporter);
  end if;
  if t is null then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  insert into public.content_reports (target_kind, target_id, reporter_id, visitor_hash, reason, details)
  values (p_kind, t, p_reporter, p_visitor, p_reason, nullif(btrim(p_details), ''))
  on conflict (target_kind, target_id, visitor_hash) do nothing;
  return jsonb_build_object('ok', true);
exception when check_violation then return jsonb_build_object('ok', false, 'code', 'invalid');
end $$;

-- ================================================================ service: physical gift requests
create function public.create_gift_request(p_username text, p_name text, p_contact text, p_reason text, p_token text, p_visitor text) returns jsonb
language plpgsql set search_path = '' as $$
declare r private.live_profiles;
begin
  select * into r from private.live_profiles v where v.username = lower(p_username) and v.page_public;
  if r.id is null or not r.gift_requests_enabled or not private.is_adult(r.birth_date) then
    return jsonb_build_object('ok', false, 'code', 'not_found');
  end if;
  if exists (select 1 from public.blocked_visitors where visitor_hash = p_visitor) then return jsonb_build_object('ok', false, 'code', 'blocked'); end if;
  perform pg_advisory_xact_lock(hashtextextended(r.id::text || p_visitor, 1));
  if (select count(*) from public.address_sharing_requests where recipient_id = r.id and visitor_hash = p_visitor) >= 2 then
    return jsonb_build_object('ok', false, 'code', 'limit');
  end if;
  insert into public.address_sharing_requests (recipient_id, requester_name, contact, reason, token_hash, visitor_hash)
  values (r.id, btrim(p_name), btrim(p_contact), nullif(btrim(p_reason), ''), p_token, p_visitor);
  return jsonb_build_object('ok', true);
exception when check_violation or not_null_violation then return jsonb_build_object('ok', false, 'code', 'invalid');
end $$;

create function public.gift_request_status(p_token text) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('status', a.status, 'recipient', v.display_name, 'username', v.username)
    from public.address_sharing_requests a join private.live_profiles v on v.id = a.recipient_id where a.token_hash = p_token
$$;

create function public.decide_gift_request(p_user uuid, p_id uuid, p_action text) returns boolean
language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles where id = p_user and status = 'active') then return false; end if;
  update public.address_sharing_requests set decided_at = now(),
      status = case p_action when 'approve' then 'approved' when 'reject' then 'rejected' else 'revoked' end,
      contact = case p_action when 'approve' then contact end
   where id = p_id and recipient_id = p_user
     and ((p_action in ('approve', 'reject') and status = 'pending') or (p_action = 'revoke' and status = 'approved'));
  return found;
end $$;

-- ================================================================ service: owner settings and wish-back
create function public.save_preferences(p_user uuid, p jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare adult boolean; handle text := nullif(btrim(p ->> 'instagram_username'), '');
  promo boolean := coalesce((p ->> 'promo_opt_in')::boolean, false);
begin
  if not exists (select 1 from public.profiles where id = p_user and status = 'active') then return jsonb_build_object('ok', false, 'code', 'blocked'); end if;
  select private.is_adult(birth_date) into adult from public.birthday_events where profile_id = p_user;
  update public.profile_preferences set
    page_public = coalesce((p ->> 'page_public')::boolean, false),
    discoverable = coalesce((p ->> 'discoverable')::boolean, false),
    featured_opt_in = coalesce((p ->> 'featured_opt_in')::boolean, false),
    wishback_visible = coalesce((p ->> 'wishback_visible')::boolean, false),
    gift_requests_enabled = adult and coalesce((p ->> 'gift_requests_enabled')::boolean, false),
    instagram_username = handle,
    instagram_reveal = handle is not null and coalesce((p ->> 'instagram_reveal')::boolean, false),
    instagram_keep_visible = handle is not null and coalesce((p ->> 'instagram_keep_visible')::boolean, false)
   where profile_id = p_user;
  update public.instagram_consents set
    consented_at = case when adult and promo and not promo_opt_in then now() else consented_at end,
    withdrawn_at = case when promo_opt_in and not (adult and promo) then now() else withdrawn_at end,
    promo_opt_in = adult and promo
   where profile_id = p_user;
  return jsonb_build_object('ok', true);
exception when check_violation then return jsonb_build_object('ok', false, 'code', 'bad_instagram');
end $$;

-- People who wished this user from an account, with their own 2027 birthday.
create function public.wish_back_list(p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(private.card(v) || jsonb_build_object('days', v.effective_date - (private.app_now() at time zone (select e.time_zone from public.birthday_events e where e.profile_id = p_user))::date,
           'sent', c.kinds, 'wished_back', c.back) order by
           case private.phase(v.opens_at, v.closes_at) when 'live' then 0 when 'before' then 1 else 2 end, v.effective_date, v.username), '[]')
    from (select i.sender_profile_id as id, jsonb_agg(distinct i.kind) as kinds,
                 exists (select 1 from public.received_items b where b.recipient_id = i.sender_profile_id and b.sender_profile_id = p_user) as back
            from public.received_items i
           where i.recipient_id = p_user and i.sender_profile_id is not null and i.status = 'active'
           group by i.sender_profile_id) c
    join private.live_profiles v on v.id = c.id and v.wishback_visible and v.page_public
$$;

-- ================================================================ owner: runs under RLS
create function public.my_overview() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('username', p.username, 'name', p.display_name, 'birth_date', e.birth_date, 'date', e.effective_date,
      'opens_at', e.opens_at, 'closes_at', e.closes_at,
      'phase', case when private.app_now() < e.opens_at then 'before' when private.app_now() < e.closes_at then 'live' else 'after' end,
      'adult', e.birth_date <= (private.today_utc() - interval '18 years')::date,
      'counts', (select jsonb_build_object('wish', count(*) filter (where kind = 'wish'), 'letter', count(*) filter (where kind = 'letter'),
                   'gift', count(*) filter (where kind = 'gift')) from public.received_items where recipient_id = p.id),
      'preferences', to_jsonb(f) - 'profile_id' - 'updated_at' || jsonb_build_object('promo_opt_in', coalesce(c.promo_opt_in, false)))
    from public.profiles p join public.birthday_events e on e.profile_id = p.id
    join public.profile_preferences f on f.profile_id = p.id
    left join public.instagram_consents c on c.profile_id = p.id
   where p.id = (select auth.uid())
$$;

create function public.my_items(p_kind text, p_q text default null, p_hidden boolean default false, p_oldest boolean default false,
                                p_offset int default 0, p_limit int default 24) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(x) - 'recipient_id' - 'sender_profile_id' - 'gift_id' - 'status' - 'serial' - 'finish' - 'engraving' order by x.n), '[]') from (
    select i.*, case when g.id is null then null else jsonb_build_object('id', g.id, 'slug', g.slug, 'name', g.name,
             'description', g.description, 'scene', g.scene, 'thumbnail', g.thumbnail_url,
             'rarity', g.rarity, 'edition', g.edition_size, 'drop', g.drop_date, 'given', jsonb_build_object('serial', i.serial, 'finish', i.finish, 'engraving', i.engraving,
             'date', (select e.effective_date from public.birthday_events e where e.profile_id = i.recipient_id))) end as gift,
           row_number() over (order by case when p_oldest then i.created_at end asc, case when not p_oldest then i.created_at end desc, i.id) as n
      from public.received_items i left join public.gift_catalog g on g.id = i.gift_id
     where i.recipient_id = (select auth.uid()) and i.kind = p_kind and i.owner_hidden = p_hidden
       and (coalesce(p_q, '') = '' or strpos(lower(concat_ws(' ', i.message, i.sender_name)), lower(p_q)) > 0)
     order by n limit least(greatest(p_limit, 1), 48) offset greatest(p_offset, 0)) x
$$;

create function public.my_item_action(p_kind text, p_id uuid, p_action text) returns boolean
language plpgsql set search_path = '' as $$
declare t text := case p_kind when 'wish' then 'wishes' when 'letter' then 'letters' when 'gift' then 'gift_receipts' end;
  n int; act text;
begin
  if t is null then return false; end if;
  act := case p_action
    when 'publish' then 'update public.%I set visibility = ''public'', owner_hidden = false where id = $1 and recipient_id = $2'
    when 'unpublish' then 'update public.%I set visibility = ''private'' where id = $1 and recipient_id = $2'
    when 'hide' then 'update public.%I set owner_hidden = true, visibility = ''private'' where id = $1 and recipient_id = $2'
    when 'unhide' then 'update public.%I set owner_hidden = false where id = $1 and recipient_id = $2'
    when 'delete' then 'delete from public.%I where id = $1 and recipient_id = $2' end;
  if act is null then return false; end if;
  execute format(act, t) using p_id, (select auth.uid());
  get diagnostics n = row_count;
  return n = 1;
end $$;

create function public.my_rename(p_name text) returns boolean
language plpgsql set search_path = '' as $$
begin
  update public.profiles set display_name = btrim(p_name) where id = (select auth.uid());
  return found;
end $$;

create function public.my_gift_requests() returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', requester_name, 'reason', reason, 'status', status,
           'contact', case when status = 'approved' then contact end, 'created_at', created_at) order by created_at desc), '[]')
    from (select id, requester_name, contact, reason, status, created_at from public.address_sharing_requests
           where recipient_id = (select auth.uid()) order by created_at desc limit 100) r
$$;

-- ================================================================ service: administration
create function public.admin_overview(p_admin uuid) returns jsonb
language plpgsql stable set search_path = '' as $$
declare t0 timestamptz := private.local_midnight(private.today_utc(), 'UTC');
begin
  perform private.assert_admin(p_admin);
  return jsonb_build_object(
    'users', (select count(*) from public.profiles),
    'birthdays_today', (select count(*) from public.birthday_events where effective_date = private.today_utc()),
    'public_users', (select count(*) from private.live_profiles where discoverable and page_public),
    'wishes', (select count(*) from public.wishes), 'letters', (select count(*) from public.letters),
    'gifts', (select count(*) from public.gift_receipts),
    'today_users', (select count(*) from public.profiles where created_at >= t0),
    'today_items', (select count(*) from public.received_items where created_at >= t0),
    'open_reports', (select count(*) from public.content_reports where status = 'open'),
    'pending', (select count(*) from public.received_items where status = 'pending'),
    'instagram_queue', (select count(*) from public.instagram_publish_jobs where status in ('pending', 'approved', 'exported')),
    'errors_24h', (select count(*) from public.platform_errors where created_at > now() - interval '24 hours'),
    'recent_errors', (select coalesce(jsonb_agg(to_jsonb(e)), '[]') from (select source, message, created_at from public.platform_errors order by created_at desc limit 8) e));
end $$;

create function public.admin_users(p_admin uuid, p_q text default null, p_status text default null, p_from date default null, p_to date default null,
    p_birthday date default null, p_offset int default 0) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.assert_admin(p_admin);
  return (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc, x.id), '[]') from (
    select p.id, p.username, p.display_name, p.status, p.page_removed, p.is_featured, p.created_at, e.effective_date,
           f.discoverable, f.page_public, f.featured_opt_in, c.promo_opt_in,
           exists (select 1 from public.admin_memberships m where m.profile_id = p.id) as is_admin,
           (select count(*) from public.content_reports r where r.target_kind = 'profile' and r.target_id = p.id) as reports
      from public.profiles p join public.birthday_events e on e.profile_id = p.id
      join public.profile_preferences f on f.profile_id = p.id left join public.instagram_consents c on c.profile_id = p.id
     where (coalesce(p_q, '') = '' or p.username ilike '%' || private.like_escape(p_q) || '%' or p.display_name ilike '%' || private.like_escape(p_q) || '%')
       and (p_status is null or (p_status = 'removed' and p.page_removed) or (p_status = 'featured' and p.is_featured) or p.status = p_status)
       and (p_from is null or p.created_at >= private.local_midnight(p_from, 'UTC'))
       and (p_to is null or p.created_at < private.local_midnight(p_to + 1, 'UTC'))
       and (p_birthday is null or e.effective_date = p_birthday)
     order by p.created_at desc, p.id limit 40 offset greatest(p_offset, 0)) x);
end $$;

create function public.admin_user_action(p_admin uuid, p_user uuid, p_action text, p_reason text default null) returns jsonb
language plpgsql set search_path = '' as $$
begin
  perform private.assert_admin(p_admin);
  if p_action in ('suspend', 'delete') and (p_user = p_admin or exists (select 1 from public.admin_memberships where profile_id = p_user)) then
    return jsonb_build_object('ok', false, 'code', 'is_admin');
  end if;
  if not exists (select 1 from public.profiles where id = p_user) then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if p_action = 'feature' and not exists (select 1 from public.profile_preferences where profile_id = p_user and featured_opt_in) then
    return jsonb_build_object('ok', false, 'code', 'no_opt_in');
  end if;
  case p_action
    when 'suspend' then update public.profiles set status = 'suspended' where id = p_user;
    when 'unsuspend' then update public.profiles set status = 'active' where id = p_user;
    when 'remove_page' then update public.profiles set page_removed = true, is_featured = false where id = p_user;
    when 'restore_page' then update public.profiles set page_removed = false where id = p_user;
    when 'feature' then update public.profiles set is_featured = true where id = p_user;
    when 'unfeature' then update public.profiles set is_featured = false where id = p_user;
    when 'delete' then null; -- the server removes the auth user, which cascades
    else return jsonb_build_object('ok', false, 'code', 'invalid');
  end case;
  perform private.audit(p_admin, 'user.' || p_action, 'profile', p_user::text,
    jsonb_build_object('reason', p_reason, 'username', (select username from public.profiles where id = p_user)));
  return jsonb_build_object('ok', true);
end $$;

create function public.admin_correct_birthday(p_admin uuid, p_user uuid, p_date date, p_reason text) returns jsonb
language plpgsql set search_path = '' as $$
declare old_date date; new_date date;
begin
  perform private.assert_admin(p_admin);
  if char_length(btrim(coalesce(p_reason, ''))) < 5 then return jsonb_build_object('ok', false, 'code', 'reason_required'); end if;
  if p_date > private.today_utc() then return jsonb_build_object('ok', false, 'code', 'bad_date'); end if;
  select effective_date into old_date from public.birthday_events where profile_id = p_user;
  perform set_config('app.birthday_correction', 'on', true);
  update public.birthday_events set birth_date = p_date where profile_id = p_user returning effective_date into new_date;
  perform set_config('app.birthday_correction', '', true);
  if new_date is null then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  perform private.audit(p_admin, 'user.birthday_corrected', 'profile', p_user::text,
    jsonb_build_object('reason', p_reason, 'from', old_date, 'to', new_date));
  return jsonb_build_object('ok', true);
end $$;

create function public.admin_calendar(p_admin uuid) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.assert_admin(p_admin);
  return (select coalesce(jsonb_object_agg(d, n), '{}') from (select effective_date d, count(*) n from public.birthday_events group by 1) c);
end $$;

create function public.admin_moderation(p_admin uuid, p_filter text default 'reported', p_recipient text default null, p_offset int default 0) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.assert_admin(p_admin);
  return jsonb_build_object(
    'items', (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]') from (
      select i.kind, i.id, i.sender_name, i.is_anonymous, i.message, i.status, i.created_at, p.username as recipient,
             (select coalesce(jsonb_agg(jsonb_build_object('reason', r.reason, 'details', r.details)), '[]') from public.content_reports r
               where r.target_kind = i.kind and r.target_id = i.id and r.status = 'open') as reports
        from public.received_items i join public.profiles p on p.id = i.recipient_id
       where (coalesce(p_recipient, '') = '' or p.username = lower(p_recipient))
         and case p_filter when 'pending' then i.status = 'pending' when 'removed' then i.status = 'removed'
               when 'reported' then exists (select 1 from public.content_reports r where r.target_kind = i.kind and r.target_id = i.id and r.status = 'open')
               else false end
       order by i.created_at desc limit 30 offset greatest(p_offset, 0)) x),
    'profiles', (select coalesce(jsonb_agg(to_jsonb(y)), '[]') from (
      select p.id, p.username, p.display_name, jsonb_agg(jsonb_build_object('reason', r.reason, 'details', r.details)) as reports
        from public.content_reports r join public.profiles p on p.id = r.target_id
       where r.target_kind = 'profile' and r.status = 'open' and p_filter = 'reported' group by p.id limit 30) y),
    'history', (select coalesce(jsonb_agg(to_jsonb(z)), '[]') from (
      select m.target_kind, m.target_id, m.action, m.reason, m.created_at, p.username as admin
        from public.moderation_actions m left join public.profiles p on p.id = m.admin_id order by m.id desc limit 30) z));
end $$;

create function public.admin_moderate(p_admin uuid, p_kind text, p_id uuid, p_action text, p_reason text default null, p_block boolean default false) returns jsonb
language plpgsql set search_path = '' as $$
declare t text := case p_kind when 'wish' then 'wishes' when 'letter' then 'letters' when 'gift' then 'gift_receipts' end; v text;
begin
  perform private.assert_admin(p_admin);
  if p_action not in ('remove', 'approve', 'dismiss') or (t is null and p_kind <> 'profile') then return jsonb_build_object('ok', false, 'code', 'invalid'); end if;
  if t is not null and p_action <> 'dismiss' then
    execute format('update public.%I set status = $1, visibility = case when $1 = ''removed'' then ''private'' else visibility end where id = $2 returning visitor_hash', t)
      into v using case p_action when 'remove' then 'removed' else 'active' end, p_id;
    if v is null then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
    if p_block and p_action = 'remove' then
      insert into public.blocked_visitors (visitor_hash, reason) values (v, p_reason) on conflict do nothing;
    end if;
  end if;
  update public.content_reports set status = case p_action when 'remove' then 'actioned' else 'dismissed' end, resolved_at = now()
   where target_kind = p_kind and target_id = p_id and status = 'open';
  insert into public.moderation_actions (admin_id, target_kind, target_id, action, reason) values (p_admin, p_kind, p_id, p_action, p_reason);
  perform private.audit(p_admin, 'content.' || p_action, p_kind, p_id::text, jsonb_build_object('reason', p_reason, 'blocked_sender', p_block));
  return jsonb_build_object('ok', true);
end $$;

create function public.admin_gifts(p_admin uuid) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.assert_admin(p_admin);
  return jsonb_build_object(
    'gifts', (select coalesce(jsonb_agg(to_jsonb(g) || jsonb_build_object('thumbnail', g.thumbnail_url,
        'used', (select count(*) from public.gift_receipts r where r.gift_id = g.id)) order by g.display_order, g.name), '[]') from public.gift_catalog g),
    'categories', (select coalesce(jsonb_agg(to_jsonb(c) order by c.display_order, c.id), '[]') from public.gift_categories c));
end $$;

create function public.admin_gift_save(p_admin uuid, p jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare v_id uuid := nullif(p ->> 'id', '')::uuid;
begin
  perform private.assert_admin(p_admin);
  if v_id is null then
    insert into public.gift_catalog (slug, name, description, category_id, scene, thumbnail_url, is_active, display_order, rarity, edition_size, drop_date, finishes, engravable)
    values (p ->> 'slug', btrim(p ->> 'name'), coalesce(p ->> 'description', ''), (p ->> 'category_id')::int, p ->> 'scene',
            nullif(p ->> 'thumbnail_url', ''), coalesce((p ->> 'is_active')::boolean, true), coalesce((p ->> 'display_order')::int, 0),
            coalesce(p ->> 'rarity', 'everyday'), nullif(p ->> 'edition_size', '')::int, nullif(p ->> 'drop_date', '')::date,
            coalesce((select array_agg(x) from jsonb_array_elements_text(p -> 'finishes') x), '{}'), coalesce((p ->> 'engravable')::boolean, false))
    returning id into v_id;
    perform private.audit(p_admin, 'gift.created', 'gift', v_id::text, p);
  else
    update public.gift_catalog set name = coalesce(btrim(p ->> 'name'), name), description = coalesce(p ->> 'description', description),
      category_id = coalesce((p ->> 'category_id')::int, category_id), scene = coalesce(p ->> 'scene', scene),
      thumbnail_url = coalesce(nullif(p ->> 'thumbnail_url', ''), thumbnail_url),
      is_active = coalesce((p ->> 'is_active')::boolean, is_active), display_order = coalesce((p ->> 'display_order')::int, display_order),
      rarity = coalesce(p ->> 'rarity', rarity), engravable = coalesce((p ->> 'engravable')::boolean, engravable),
      edition_size = case when p ? 'edition_size' then nullif(p ->> 'edition_size', '')::int else edition_size end,
      drop_date = case when p ? 'drop_date' then nullif(p ->> 'drop_date', '')::date else drop_date end,
      finishes = case when p ? 'finishes' then coalesce((select array_agg(x) from jsonb_array_elements_text(p -> 'finishes') x), '{}') else finishes end
     where id = v_id;
    if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
    perform private.audit(p_admin, 'gift.updated', 'gift', v_id::text, p);
  end if;
  return jsonb_build_object('ok', true, 'id', v_id);
exception when check_violation or unique_violation or not_null_violation or foreign_key_violation then
  return jsonb_build_object('ok', false, 'code', 'invalid');
end $$;

create function public.admin_category_save(p_admin uuid, p_id int, p_name text, p_order int) returns jsonb
language plpgsql set search_path = '' as $$
begin
  perform private.assert_admin(p_admin);
  if p_id is null then insert into public.gift_categories (name, display_order) values (btrim(p_name), coalesce(p_order, 0));
  else update public.gift_categories set name = btrim(p_name), display_order = coalesce(p_order, display_order) where id = p_id; end if;
  perform private.audit(p_admin, 'gift.category_saved', 'category', p_id::text, jsonb_build_object('name', p_name));
  return jsonb_build_object('ok', true);
exception when check_violation or unique_violation or not_null_violation then return jsonb_build_object('ok', false, 'code', 'invalid');
end $$;

create function private.promo_eligible(d date) returns setof private.live_profiles
language sql stable set search_path = '' as $$
  select v.* from private.live_profiles v join public.instagram_consents c on c.profile_id = v.id
   where c.promo_opt_in and v.page_public and v.effective_date = d and private.is_adult(v.birth_date)
$$;

create function public.admin_instagram(p_admin uuid, p_date date) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.assert_admin(p_admin);
  return jsonb_build_object(
    'eligible', (select coalesce(jsonb_agg(private.card(v) order by v.username), '[]') from private.promo_eligible(p_date) v),
    'not_opted_in', (select count(*) from public.birthday_events e where e.effective_date = p_date) - (select count(*) from private.promo_eligible(p_date)),
    'jobs', (select coalesce(jsonb_agg(to_jsonb(j) || jsonb_build_object('username', p.username) order by p.username), '[]')
               from public.instagram_publish_jobs j join public.profiles p on p.id = j.profile_id where j.publish_date = p_date));
end $$;

create function public.admin_instagram_generate(p_admin uuid, p_date date) returns int
language plpgsql set search_path = '' as $$
declare n int;
begin
  perform private.assert_admin(p_admin);
  if not (select instagram_workflow_enabled from public.platform_settings) then return 0; end if;
  insert into public.instagram_publish_jobs (publish_date, profile_id, caption, content)
  select p_date, v.id,
         'Happy birthday, ' || v.display_name || case when v.instagram_reveal and v.instagram_username is not null then ' (@' || v.instagram_username || ')' else '' end
           || '! Send a wish before their midnight. #365Days #Merrinow',
         jsonb_build_object('name', v.display_name, 'username', v.username, 'date', v.effective_date)
    from private.promo_eligible(p_date) v
  on conflict (publish_date, profile_id) do nothing;
  get diagnostics n = row_count;
  perform private.audit(p_admin, 'instagram.batch_generated', 'instagram', p_date::text, jsonb_build_object('added', n));
  return n;
end $$;

create function public.admin_instagram_update(p_admin uuid, p_id uuid, p_status text, p_caption text, p_url text, p_error text) returns jsonb
language plpgsql set search_path = '' as $$
begin
  perform private.assert_admin(p_admin);
  -- Consent is checked again at every step, not only when the batch was made.
  if p_status in ('approved', 'exported', 'published') and not exists (
      select 1 from public.instagram_publish_jobs j join public.instagram_consents c on c.profile_id = j.profile_id
        join private.live_profiles v on v.id = j.profile_id where j.id = p_id and c.promo_opt_in) then
    return jsonb_build_object('ok', false, 'code', 'no_consent');
  end if;
  update public.instagram_publish_jobs set status = coalesce(p_status, status), caption = coalesce(p_caption, caption),
         published_url = coalesce(nullif(p_url, ''), published_url), error = nullif(p_error, '') where id = p_id;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  perform private.audit(p_admin, 'instagram.' || coalesce(p_status, 'edited'), 'instagram_job', p_id::text, jsonb_build_object('url', p_url, 'error', p_error));
  return jsonb_build_object('ok', true);
exception when check_violation then return jsonb_build_object('ok', false, 'code', 'invalid');
end $$;

create function public.admin_analytics(p_admin uuid, p_days int default 30) returns jsonb
language plpgsql stable set search_path = '' as $$
declare n int := least(greatest(p_days, 7), 120); d0 date; t0 timestamptz;
begin
  perform private.assert_admin(p_admin);
  d0 := private.today_utc() - (n - 1); t0 := private.local_midnight(d0, 'UTC');
  return jsonb_build_object(
    'days', (select jsonb_agg(jsonb_build_object('day', d.day, 'registrations', coalesce(r.n, 0), 'birthdays', coalesce(b.n, 0),
        'wishes', coalesce(i.w, 0), 'letters', coalesce(i.l, 0), 'gifts', coalesce(i.g, 0), 'reports', coalesce(c.n, 0),
        'ok', coalesce(m.ok, 0), 'failed', coalesce(m.failed, 0), 'views', coalesce(m.views, 0)) order by d.day)
      from (select d0 + g as day from generate_series(0, n - 1) g) d
      left join (select (created_at at time zone 'UTC')::date as day, count(*) n from public.profiles where created_at >= t0 group by 1) r using (day)
      left join (select effective_date as day, count(*) n from public.birthday_events group by 1) b using (day)
      left join (select (created_at at time zone 'UTC')::date as day, count(*) filter (where kind = 'wish') w, count(*) filter (where kind = 'letter') l,
                   count(*) filter (where kind = 'gift') g from public.received_items where created_at >= t0 group by 1) i using (day)
      left join (select (created_at at time zone 'UTC')::date as day, count(*) n from public.content_reports where created_at >= t0 group by 1) c using (day)
      left join (select x.day, sum(x.count) filter (where x.metric = 'submission_ok') ok, sum(x.count) filter (where x.metric like 'submission_fail:%') failed,
                   sum(x.count) filter (where x.metric like 'view:%') views from public.daily_metrics x where x.day >= d0 group by 1) m using (day)),
    'top_gifts', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from (select g.name, count(*) as sent from public.gift_receipts r
        join public.gift_catalog g on g.id = r.gift_id group by g.id order by 2 desc limit 12) t),
    'failures', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from (select replace(metric, 'submission_fail:', '') as reason, sum(count) as n
        from public.daily_metrics where metric like 'submission_fail:%' and day >= d0 group by 1 order by 2 desc) t));
end $$;

create function public.admin_settings_save(p_admin uuid, p jsonb) returns jsonb
language plpgsql set search_path = '' as $$
begin
  perform private.assert_admin(p_admin);
  update public.platform_settings s set
    registration_enabled = (p ->> 'registration_enabled')::boolean, guest_submissions_enabled = (p ->> 'guest_submissions_enabled')::boolean,
    gift_submissions_enabled = (p ->> 'gift_submissions_enabled')::boolean, discovery_enabled = (p ->> 'discovery_enabled')::boolean,
    featured_enabled = (p ->> 'featured_enabled')::boolean, instagram_workflow_enabled = (p ->> 'instagram_workflow_enabled')::boolean,
    maintenance_mode = (p ->> 'maintenance_mode')::boolean, hold_all_for_review = (p ->> 'hold_all_for_review')::boolean,
    surprise_enabled = coalesce((p ->> 'surprise_enabled')::boolean, s.surprise_enabled),
    minimum_age = (p ->> 'minimum_age')::int, submissions_per_hour = (p ->> 'submissions_per_hour')::int,
    per_recipient_limit = (p ->> 'per_recipient_limit')::int,
    blocked_terms = array(select jsonb_array_elements_text(p -> 'blocked_terms')), updated_at = now()
   where s.id;
  perform private.audit(p_admin, 'settings.updated', 'settings', null, p);
  return jsonb_build_object('ok', true);
exception when check_violation or not_null_violation then return jsonb_build_object('ok', false, 'code', 'invalid');
end $$;

create function public.admin_audit(p_admin uuid, p_before bigint default null) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.assert_admin(p_admin);
  return (select coalesce(jsonb_agg(to_jsonb(x) - 'admin_id' order by x.id desc), '[]') from (
    select * from public.admin_audit_logs where p_before is null or id < p_before order by id desc limit 50) x);
end $$;

-- ================================================================ the year-end collection
-- One friend counts once per kind of gift, so sending the same one again adds nothing to the count. Rarer is worth more.
create view private.collections with (security_invoker = true) as
  select x.recipient_id as id, sum(x.points)::int as points, count(*)::int as gifts, count(*) filter (where x.rarity <> 'everyday')::int as rare,
         count(distinct x.visitor_hash)::int as friends, count(distinct x.sender_profile_id)::int as members
    from (select distinct on (r.recipient_id, r.gift_id, r.visitor_hash) r.recipient_id, r.visitor_hash, r.sender_profile_id, g.rarity,
                 case g.rarity when 'legendary' then 25 when 'oneday' then 10 when 'rare' then 5 else 1 end as points
            from public.gift_receipts r join public.gift_catalog g on g.id = r.gift_id
           where r.status = 'active' order by r.recipient_id, r.gift_id, r.visitor_hash, r.created_at) x
   group by x.recipient_id;
grant select on private.collections to service_role;

create function public.collection_of(p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('points', coalesce(c.points, 0), 'gifts', coalesce(c.gifts, 0), 'rare', coalesce(c.rare, 0),
      'winner', (select w.note from public.year_winner w where w.profile_id = p_user), 'decided', exists (select 1 from public.year_winner))
    from (select 1) one left join private.collections c on c.id = p_user
$$;

-- The last birthday of 2027 ends at noon UTC on 1 January 2028, in the westernmost time zone.
create function public.admin_collections(p_admin uuid) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.assert_admin(p_admin);
  return jsonb_build_object('open', private.app_now() >= timestamptz '2028-01-01 12:00:00+00',
    'winner', (select jsonb_build_object('username', p.username, 'name', p.display_name, 'note', w.note) from public.year_winner w join public.profiles p on p.id = w.profile_id),
    'list', (select coalesce(jsonb_agg(to_jsonb(t) order by t.points desc, t.friends desc, t.username), '[]') from (
      select c.*, p.username, p.display_name as name from private.collections c join public.profiles p on p.id = c.id and p.status = 'active'
       order by c.points desc, c.friends desc, p.username limit 50) t));
end $$;

create function public.admin_pick_winner(p_admin uuid, p_user uuid, p_note text) returns jsonb
language plpgsql set search_path = '' as $$
begin
  perform private.assert_admin(p_admin);
  if private.app_now() < timestamptz '2028-01-01 12:00:00+00' then return jsonb_build_object('ok', false, 'code', 'year_open'); end if;
  if not exists (select 1 from public.profiles p where p.id = p_user and p.status = 'active') or exists (select 1 from public.admin_memberships a where a.profile_id = p_user) then return jsonb_build_object('ok', false, 'code', 'invalid'); end if;
  insert into public.year_winner (profile_id, note) values (p_user, btrim(p_note)) on conflict (id) do update set profile_id = excluded.profile_id, note = excluded.note, chosen_at = now();
  perform private.audit(p_admin, 'year.winner_chosen', 'user', p_user::text, '{}');
  return jsonb_build_object('ok', true);
exception when check_violation or not_null_violation then return jsonb_build_object('ok', false, 'code', 'invalid');
end $$;

-- ================================================================ execute rights
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname in ('public', 'private') and p.prokind = 'f'
              and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e') loop
    execute format('revoke execute on function %s from public, anon', f.sig);
    execute format('grant execute on function %s to service_role', f.sig);
    if f.proname in ('my_overview', 'my_items', 'my_item_action', 'my_rename', 'my_gift_requests') then
      execute format('grant execute on function %s to authenticated', f.sig);
    end if;
  end loop;
end $$;
