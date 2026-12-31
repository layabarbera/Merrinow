-- Digital gifts are sold, never given away. A gift reaches its person only through a payment that Razorpay has confirmed.
-- The year-end surprise goes to 50 people, ranked by how many different friends sent them anything, paid or not.

-- ================================================================ prices
update public.gift_catalog set is_paid = true, price_minor = case rarity when 'everyday' then 900 when 'rare' then 2900 when 'oneday' then 4900 else 9900 end;
alter table public.gift_catalog alter column is_paid set default true, alter column price_minor set default 900, alter column price_minor set not null,
  add constraint gift_catalog_always_paid check (is_paid and price_minor between 100 and 1000000); -- paise; Razorpay takes 1 rupee or more

create or replace function private.gift_json(g public.gift_catalog) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', g.id, 'slug', g.slug, 'name', g.name, 'description', g.description, 'scene', g.scene,
    'thumbnail', g.thumbnail_url, 'category', (select c.name from public.gift_categories c where c.id = g.category_id), 'price', g.price_minor,
    'rarity', g.rarity, 'edition', g.edition_size, 'made', case when g.rarity <> 'everyday' then g.minted end, 'drop', g.drop_date, 'finishes', to_jsonb(g.finishes), 'engravable', g.engravable)
$$;

-- ================================================================ orders
create table public.gift_orders (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique check (ref ~ '^MW[A-Z0-9]{8}$'),
  recipient_id uuid references public.profiles (id) on delete set null,
  gift_id uuid not null references public.gift_catalog (id),
  amount_minor int not null check (amount_minor >= 100),
  status text not null default 'created' check (status in ('created', 'paid', 'delivered')),
  -- What to deliver. Emptied once it has been.
  parcel jsonb not null,
  provider_order_id text unique, provider_payment_id text unique,
  held_until timestamptz not null,
  receipt_id uuid references public.gift_receipts (id) on delete set null,
  created_at timestamptz not null default now(), paid_at timestamptz, delivered_at timestamptz,
  reported_at timestamptz, report_note text check (char_length(report_note) <= 300),
  check (status = 'created' or (provider_payment_id is not null and paid_at is not null))
);
create index gift_orders_recipient_idx on public.gift_orders (recipient_id);
create index gift_orders_gift_idx on public.gift_orders (gift_id, status);
create index gift_orders_receipt_idx on public.gift_orders (receipt_id);
create index gift_orders_created_idx on public.gift_orders (created_at desc);
create index gift_orders_waiting_idx on public.gift_orders (paid_at) where status = 'paid';
alter table public.gift_orders enable row level security;
revoke all on public.gift_orders from anon, authenticated;
grant select, insert, update, delete on public.gift_orders to service_role;

create function private.order_json(o public.gift_orders) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('ok', true, 'ref', o.ref, 'status', o.status, 'name', (select p.display_name from public.profiles p where p.id = o.recipient_id),
    'gift', (select g.name from public.gift_catalog g where g.id = o.gift_id), 'amount', o.amount_minor, 'reported', o.reported_at is not null,
    'serial', (select r.serial from public.gift_receipts r where r.id = o.receipt_id), 'held', exists (select 1 from public.gift_receipts r where r.id = o.receipt_id and r.status = 'pending'))
$$;

create or replace function public.list_gifts() returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(private.gift_json(g) order by g.display_order, g.name), '[]') from public.gift_catalog g
   where g.is_active
     and (g.available_from is null or g.available_from <= private.app_now())
     and (g.available_until is null or g.available_until > private.app_now())
     and (g.drop_date is null or g.drop_date <= ((private.app_now() at time zone 'UTC') + interval '14 hours')::date)
$$;

-- Copies already given, bought and waiting, or in someone's hands at the checkout.
create function private.spoken_for(g public.gift_catalog) returns int
language sql stable set search_path = '' as $$
  select g.minted + (select count(*)::int from public.gift_orders o where o.gift_id = g.id and (o.status = 'paid' or (o.status = 'created' and o.held_until > private.app_now())))
$$;

create or replace function public.gifts_for(p_username text) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(private.gift_json(g) || jsonb_build_object('state', case when g.edition_size is not null and private.spoken_for(g) >= g.edition_size then 'gone' else 'open' end) order by g.display_order, g.name), '[]')
    from private.live_profiles v join public.gift_catalog g on g.is_active
     and (g.available_from is null or g.available_from <= private.app_now()) and (g.available_until is null or g.available_until > private.app_now())
     and (g.drop_date is null or g.drop_date = v.effective_date)
   where v.username = lower(p_username) and v.page_public and private.phase(v.opens_at, v.closes_at) = 'live'
$$;

-- Checks everything before any money moves, so nobody pays for a gift that is then refused.
create function public.create_gift_order(p_ref text, p_username text, p_sender uuid, p_name text, p_anonymous boolean, p_message text,
    p_visitor text, p_claim text, p_gift uuid, p_finish text, p_engraving text) returns jsonb
language plpgsql set search_path = '' as $$
declare
  s public.platform_settings; r private.live_profiles; g public.gift_catalog; o public.gift_orders; v_phase text;
  v_msg text := nullif(btrim(coalesce(p_message, '')), ''); v_name text := nullif(btrim(coalesce(p_name, '')), '');
  v_engraving text := nullif(btrim(regexp_replace(coalesce(p_engraving, ''), '\s+', ' ', 'g')), '');
begin
  select * into s from public.platform_settings;
  if s.maintenance_mode or not s.guest_submissions_enabled or not s.gift_submissions_enabled then return jsonb_build_object('ok', false, 'code', 'paused'); end if;
  select * into r from private.live_profiles v where v.username = lower(p_username) and v.page_public;
  if r.id is null then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  v_phase := private.phase(r.opens_at, r.closes_at);
  if v_phase = 'before' then return jsonb_build_object('ok', false, 'code', 'too_early'); end if;
  if v_phase = 'after' then return jsonb_build_object('ok', false, 'code', 'too_late'); end if;
  if p_sender = r.id then return jsonb_build_object('ok', false, 'code', 'self'); end if;
  if (p_sender is not null and not exists (select 1 from public.profiles p where p.id = p_sender and p.status = 'active'))
     or exists (select 1 from public.blocked_visitors b where b.visitor_hash = p_visitor) then return jsonb_build_object('ok', false, 'code', 'blocked'); end if;
  if (v_name is null and not p_anonymous) or char_length(coalesce(v_name, '')) > 50 or char_length(coalesce(v_msg, '')) > 300 or char_length(coalesce(v_engraving, '')) > 24 then
    return jsonb_build_object('ok', false, 'code', 'invalid');
  end if;
  if not s.hold_all_for_review and private.needs_review(concat_ws(' ', v_name, v_msg, v_engraving)) then return jsonb_build_object('ok', false, 'code', 'words'); end if;

  -- One buyer at a time per gift, so a limited one is never promised twice.
  select * into g from public.gift_catalog c where c.id = p_gift and c.is_active
     and (c.available_from is null or c.available_from <= private.app_now()) and (c.available_until is null or c.available_until > private.app_now())
     and (c.drop_date is null or c.drop_date = r.effective_date) for update;
  if g.id is null then return jsonb_build_object('ok', false, 'code', 'gift_unavailable'); end if;
  -- Starting again lets go of what this browser was holding, and forgets checkouts abandoned a month ago.
  update public.gift_orders set held_until = private.app_now() where gift_id = g.id and status = 'created' and held_until > private.app_now() and parcel ->> 'visitor' = p_visitor;
  delete from public.gift_orders where status = 'created' and reported_at is null and created_at < now() - interval '30 days';
  if g.edition_size is not null and private.spoken_for(g) >= g.edition_size then return jsonb_build_object('ok', false, 'code', 'gift_gone'); end if;

  insert into public.gift_orders (ref, recipient_id, gift_id, amount_minor, held_until, parcel) values (p_ref, r.id, g.id, g.price_minor, private.app_now() + interval '12 minutes',
    jsonb_build_object('sender', case when p_anonymous then null else p_sender end, 'name', case when p_anonymous then null else v_name end, 'anonymous', p_anonymous, 'message', v_msg,
      'visitor', p_visitor, 'claim', case when p_anonymous or p_sender is not null then null else p_claim end,
      'finish', case when p_finish = any (g.finishes) then p_finish else g.finishes[1] end, 'engraving', case when g.engravable then v_engraving end)) returning * into o;
  return private.order_json(o) || jsonb_build_object('id', o.id);
end $$;

create function public.attach_gift_order(p_id uuid, p_provider_order text) returns void
language sql set search_path = '' as $$ update public.gift_orders set provider_order_id = p_provider_order where id = p_id and provider_order_id is null $$;

-- The buyer closed the checkout: let the next person have it. A payment that still arrives is honoured.
create function public.release_gift_order(p_ref text, p_visitor text) returns void
language sql set search_path = '' as $$ update public.gift_orders set held_until = private.app_now() where ref = p_ref and status = 'created' and parcel ->> 'visitor' = p_visitor $$;

-- Turns one paid order into one gift. The caller holds the order's row lock.
create function private.deliver_order(p_id uuid) returns void
language plpgsql set search_path = '' as $$
declare o public.gift_orders; g public.gift_catalog; v_serial int; v_receipt uuid; v_sender uuid; v_anon boolean;
begin
  select * into o from public.gift_orders x where x.id = p_id;
  if o.status <> 'paid' then raise exception 'not_paid'; end if;
  if o.recipient_id is null then raise exception 'recipient_gone'; end if;
  select * into g from public.gift_catalog c where c.id = o.gift_id for update;
  if g.rarity <> 'everyday' then
    if g.minted >= g.edition_size then raise exception 'gift_gone'; end if;
    update public.gift_catalog c set minted = c.minted + 1 where c.id = g.id returning c.minted into v_serial;
  end if;
  v_anon := (o.parcel ->> 'anonymous')::boolean;
  select p.id into v_sender from public.profiles p where p.id = (o.parcel ->> 'sender')::uuid;
  insert into public.gift_receipts (recipient_id, sender_profile_id, gift_id, sender_name, is_anonymous, message, serial, finish, engraving, status, visitor_hash, content_hash, claim_hash)
  values (o.recipient_id, v_sender, o.gift_id, o.parcel ->> 'name', v_anon, o.parcel ->> 'message', v_serial, o.parcel ->> 'finish', o.parcel ->> 'engraving',
          case when (select s.hold_all_for_review from public.platform_settings s) then 'pending' else 'active' end, o.parcel ->> 'visitor', 'order:' || o.id, o.parcel ->> 'claim') returning id into v_receipt;
  update public.gift_orders set status = 'delivered', delivered_at = now(), receipt_id = v_receipt, parcel = '{}' where id = o.id;
end $$;

-- Called only after the server has checked with Razorpay. Safe to call many times: the first one delivers, the rest just report.
-- If delivery fails the payment stays recorded and waits for a person; nothing retries by itself.
create function public.settle_gift_order(p_provider_order text, p_payment text, p_amount int, p_currency text) returns jsonb
language plpgsql set search_path = '' as $$
declare o public.gift_orders;
begin
  select * into o from public.gift_orders x where x.provider_order_id = p_provider_order for update;
  if o.id is null then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if o.status <> 'created' then return private.order_json(o); end if;
  if p_amount is distinct from o.amount_minor or p_currency is distinct from 'INR' then
    insert into public.platform_errors (source, message) values ('payment-amount', format('%s: got %s %s, expected %s INR', o.ref, p_amount, p_currency, o.amount_minor));
    return jsonb_build_object('ok', false, 'code', 'amount');
  end if;
  update public.gift_orders set status = 'paid', provider_payment_id = p_payment, paid_at = now() where id = o.id;
  begin
    perform private.deliver_order(o.id);
  exception when others then
    insert into public.platform_errors (source, message) values ('gift-delivery', o.ref || ': ' || sqlerrm);
  end;
  select * into o from public.gift_orders x where x.id = o.id;
  return private.order_json(o);
end $$;

create function public.gift_order_status(p_ref text) returns jsonb
language sql stable set search_path = '' as $$ select private.order_json(o) || jsonb_build_object('order', o.provider_order_id) from public.gift_orders o where o.ref = p_ref $$;

-- "My gift didn't arrive". Takes the order reference or Razorpay's payment id.
create function public.report_gift_order(p_ref text, p_note text) returns jsonb
language plpgsql set search_path = '' as $$
declare o public.gift_orders;
begin
  select * into o from public.gift_orders x where x.ref = upper(btrim(p_ref)) or x.provider_payment_id = btrim(p_ref) for update;
  if o.id is null then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if o.status <> 'delivered' then
    update public.gift_orders set reported_at = coalesce(reported_at, now()), report_note = coalesce(nullif(left(btrim(p_note), 300), ''), report_note) where id = o.id returning * into o;
  end if;
  return private.order_json(o);
end $$;

-- ================================================================ admin: orders
create function public.admin_orders(p_admin uuid, p_filter text default 'waiting', p_offset int default 0) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.assert_admin(p_admin);
  return jsonb_build_object(
    'totals', (select jsonb_build_object('income', coalesce(sum(amount_minor) filter (where status <> 'created'), 0), 'today', coalesce(sum(amount_minor) filter (where status <> 'created' and paid_at > now() - interval '24 hours'), 0),
        'sold', count(*) filter (where status <> 'created'), 'waiting', count(*) filter (where status = 'paid' or (status = 'created' and reported_at is not null))) from public.gift_orders),
    'list', (select coalesce(jsonb_agg(to_jsonb(x) order by x.at desc), '[]') from (
      select o.id, o.ref, o.status, o.amount_minor as amount, g.name as gift, p.display_name as recipient, p.username, coalesce(r.sender_name, o.parcel ->> 'name') as sender,
             o.provider_order_id, o.provider_payment_id, o.created_at, o.paid_at, o.delivered_at, o.reported_at, o.report_note, r.serial,
             coalesce(o.reported_at, o.paid_at, o.created_at) as at, coalesce(o.reported_at, o.paid_at) + interval '48 hours' as due
        from public.gift_orders o join public.gift_catalog g on g.id = o.gift_id left join public.profiles p on p.id = o.recipient_id left join public.gift_receipts r on r.id = o.receipt_id
       where case p_filter when 'waiting' then o.status = 'paid' or (o.status = 'created' and o.reported_at is not null) when 'unpaid' then o.status = 'created' else o.status <> 'created' end
       order by coalesce(o.reported_at, o.paid_at, o.created_at) desc limit 50 offset greatest(p_offset, 0)) x));
end $$;

create function public.admin_order_provider(p_admin uuid, p_id uuid) returns text
language plpgsql stable set search_path = '' as $$
begin perform private.assert_admin(p_admin); return (select provider_order_id from public.gift_orders where id = p_id); end $$;

create function public.admin_deliver_order(p_admin uuid, p_id uuid) returns jsonb
language plpgsql set search_path = '' as $$
declare o public.gift_orders;
begin
  perform private.assert_admin(p_admin);
  select * into o from public.gift_orders x where x.id = p_id for update;
  if o.id is null then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if o.status = 'created' then return jsonb_build_object('ok', false, 'code', 'not_paid'); end if;
  if o.status = 'paid' then
    begin perform private.deliver_order(o.id);
    exception when others then return jsonb_build_object('ok', false, 'code', case when sqlerrm in ('recipient_gone', 'gift_gone') then sqlerrm else 'invalid' end); end;
    perform private.audit(p_admin, 'order.delivered', 'order', o.ref, '{}');
  end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.admin_gift_save(p_admin uuid, p jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare v_id uuid := nullif(p ->> 'id', '')::uuid;
begin
  perform private.assert_admin(p_admin);
  if v_id is null then
    insert into public.gift_catalog (slug, name, description, category_id, scene, thumbnail_url, is_active, display_order, rarity, edition_size, drop_date, finishes, engravable, price_minor)
    values (p ->> 'slug', btrim(p ->> 'name'), coalesce(p ->> 'description', ''), (p ->> 'category_id')::int, p ->> 'scene',
            nullif(p ->> 'thumbnail_url', ''), coalesce((p ->> 'is_active')::boolean, true), coalesce((p ->> 'display_order')::int, 0),
            coalesce(p ->> 'rarity', 'everyday'), nullif(p ->> 'edition_size', '')::int, nullif(p ->> 'drop_date', '')::date,
            coalesce((select array_agg(x) from jsonb_array_elements_text(p -> 'finishes') x), '{}'), coalesce((p ->> 'engravable')::boolean, false), coalesce((p ->> 'price_minor')::int, 900))
    returning id into v_id;
    perform private.audit(p_admin, 'gift.created', 'gift', v_id::text, p);
  else
    update public.gift_catalog set name = coalesce(btrim(p ->> 'name'), name), description = coalesce(p ->> 'description', description),
      category_id = coalesce((p ->> 'category_id')::int, category_id), scene = coalesce(p ->> 'scene', scene),
      thumbnail_url = coalesce(nullif(p ->> 'thumbnail_url', ''), thumbnail_url), price_minor = coalesce((p ->> 'price_minor')::int, price_minor),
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

-- ================================================================ the year-end surprise, for 50 people
drop function public.admin_pick_winner(uuid, uuid, text);
drop function public.admin_collections(uuid);
drop function public.collection_of(uuid);
drop view private.collections;
drop table public.year_winner;

create table public.year_winners (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  note text not null check (char_length(note) between 10 and 500),
  chosen_at timestamptz not null default now()
);
alter table public.year_winners enable row level security;
revoke all on public.year_winners from anon, authenticated;
grant select, insert, update, delete on public.year_winners to service_role;

-- A friend counts once, whatever they sent and whatever it cost. Spending more does not move anyone up.
create view private.collections with (security_invoker = true) as
  select x.recipient_id as id, count(distinct coalesce(x.sender_profile_id::text, x.visitor_hash))::int as friends, count(distinct x.sender_profile_id)::int as members, count(*)::int as items
    from (select recipient_id, sender_profile_id, visitor_hash from public.wishes where status = 'active'
          union all select recipient_id, sender_profile_id, visitor_hash from public.letters where status = 'active'
          union all select recipient_id, sender_profile_id, visitor_hash from public.gift_receipts where status = 'active') x
   group by x.recipient_id;
revoke all on private.collections from public, anon, authenticated;
grant select on private.collections to service_role;

create function public.collection_of(p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('friends', coalesce((select c.friends from private.collections c where c.id = p_user), 0),
      'winner', (select w.note from public.year_winners w where w.profile_id = p_user), 'decided', (select count(*) >= 50 from public.year_winners))
$$;

create function public.admin_collections(p_admin uuid) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.assert_admin(p_admin);
  return jsonb_build_object('open', private.app_now() >= timestamptz '2028-01-01 12:00:00+00',
    'winners', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'username', p.username, 'name', p.display_name, 'note', w.note) order by w.chosen_at, p.username), '[]') from public.year_winners w join public.profiles p on p.id = w.profile_id),
    'list', (select coalesce(jsonb_agg(to_jsonb(t) order by t.friends desc, t.members desc, t.username), '[]') from (
      select c.*, p.username, p.display_name as name from private.collections c join public.profiles p on p.id = c.id and p.status = 'active'
       where not exists (select 1 from public.admin_memberships a where a.profile_id = p.id)
       order by c.friends desc, c.members desc, p.username limit 100) t));
end $$;

create function public.admin_pick_winners(p_admin uuid, p_users uuid[], p_note text) returns jsonb
language plpgsql set search_path = '' as $$
begin
  perform private.assert_admin(p_admin);
  if private.app_now() < timestamptz '2028-01-01 12:00:00+00' then return jsonb_build_object('ok', false, 'code', 'year_open'); end if;
  perform pg_advisory_xact_lock(hashtextextended('year_winners', 0));
  if coalesce(cardinality(p_users), 0) = 0 or exists (select 1 from unnest(p_users) u where not exists (select 1 from public.profiles p where p.id = u and p.status = 'active') or exists (select 1 from public.admin_memberships a where a.profile_id = u)) then
    return jsonb_build_object('ok', false, 'code', 'invalid'); end if;
  if (select count(*) from (select profile_id from public.year_winners union select unnest(p_users)) t) > 50 then return jsonb_build_object('ok', false, 'code', 'too_many'); end if;
  insert into public.year_winners (profile_id, note) select distinct u, btrim(p_note) from unnest(p_users) u on conflict (profile_id) do update set note = excluded.note;
  perform private.audit(p_admin, 'year.winners_chosen', 'user', null, jsonb_build_object('users', to_jsonb(p_users)));
  return jsonb_build_object('ok', true);
exception when check_violation or not_null_violation then return jsonb_build_object('ok', false, 'code', 'invalid');
end $$;

create function public.admin_drop_winner(p_admin uuid, p_user uuid) returns jsonb
language plpgsql set search_path = '' as $$
begin
  perform private.assert_admin(p_admin);
  delete from public.year_winners where profile_id = p_user;
  perform private.audit(p_admin, 'year.winner_removed', 'user', p_user::text, '{}');
  return jsonb_build_object('ok', true);
end $$;

-- ================================================================ execute rights: server only
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where (n.nspname = 'public' and p.proname in ('create_gift_order', 'attach_gift_order', 'release_gift_order', 'settle_gift_order', 'gift_order_status', 'report_gift_order',
                     'admin_orders', 'admin_order_provider', 'admin_deliver_order', 'collection_of', 'admin_collections', 'admin_pick_winners', 'admin_drop_winner'))
               or (n.nspname = 'private' and p.proname in ('order_json', 'spoken_for', 'deliver_order')) loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
    execute format('grant execute on function %s to service_role', f.sig);
  end loop;
end $$;
