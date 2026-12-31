-- An account for the people who review the site, such as the payment company. Signed in, it can buy itself any gift on any day.
-- Nobody else can: everyone else keeps the birthday window and the sales switch. Its orders are marked and left out of income,
-- numbered copies and the year-end count.
create table public.test_accounts (profile_id uuid primary key references public.profiles (id) on delete cascade, created_at timestamptz not null default now());
alter table public.test_accounts enable row level security;
revoke all on public.test_accounts from anon, authenticated;
grant select, insert, delete on public.test_accounts to service_role;
alter table public.gift_orders add column is_test boolean not null default false;

create or replace function public.viewer(p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'username', p.username, 'name', p.display_name, 'status', p.status,
    'is_admin', exists (select 1 from public.admin_memberships m where m.profile_id = p.id), 'is_test', exists (select 1 from public.test_accounts t where t.profile_id = p.id))
  from public.profiles p where p.id = p_user
$$;

create or replace function private.spoken_for(g public.gift_catalog) returns int
language sql stable set search_path = '' as $$
  select g.minted + (select count(*)::int from public.gift_orders o where o.gift_id = g.id and not o.is_test and (o.status = 'paid' or (o.status = 'created' and o.held_until > private.app_now())))
$$;

create or replace function public.gifts_for(p_username text) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(private.gift_json(g) || jsonb_build_object('state', case when g.edition_size is not null and private.spoken_for(g) >= g.edition_size then 'gone' else 'open' end) order by g.display_order, g.name), '[]')
    from private.live_profiles v join public.gift_catalog g on g.is_active
     and (g.available_from is null or g.available_from <= private.app_now()) and (g.available_until is null or g.available_until > private.app_now())
     and (g.drop_date is null or g.drop_date = v.effective_date)
   where v.username = lower(p_username) and ((v.page_public and private.phase(v.opens_at, v.closes_at) = 'live') or exists (select 1 from public.test_accounts t where t.profile_id = v.id))
$$;

create or replace function public.create_gift_order(p_ref text, p_username text, p_sender uuid, p_name text, p_anonymous boolean, p_message text,
    p_visitor text, p_claim text, p_gift uuid, p_finish text, p_engraving text) returns jsonb
language plpgsql set search_path = '' as $$
declare
  s public.platform_settings; r private.live_profiles; g public.gift_catalog; o public.gift_orders; v_phase text; v_test boolean;
  v_msg text := nullif(btrim(coalesce(p_message, '')), ''); v_name text := nullif(btrim(coalesce(p_name, '')), '');
  v_engraving text := nullif(btrim(regexp_replace(coalesce(p_engraving, ''), '\s+', ' ', 'g')), '');
begin
  select * into s from public.platform_settings;
  -- A test account buys only for itself, on any day, even before gifts are on sale.
  v_test := exists (select 1 from public.test_accounts t join public.profiles p on p.id = t.profile_id where p.id = p_sender and p.username = lower(p_username) and p.status = 'active');
  if s.maintenance_mode or (not v_test and (not s.guest_submissions_enabled or not s.gift_submissions_enabled)) then return jsonb_build_object('ok', false, 'code', 'paused'); end if;
  select * into r from private.live_profiles v where v.username = lower(p_username) and (v.page_public or v_test);
  if r.id is null then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  v_phase := private.phase(r.opens_at, r.closes_at);
  if v_phase = 'before' and not v_test then return jsonb_build_object('ok', false, 'code', 'too_early'); end if;
  if v_phase = 'after' and not v_test then return jsonb_build_object('ok', false, 'code', 'too_late'); end if;
  if p_sender = r.id and not v_test then return jsonb_build_object('ok', false, 'code', 'self'); end if;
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

  insert into public.gift_orders (ref, recipient_id, gift_id, amount_minor, held_until, is_test, parcel) values (p_ref, r.id, g.id, g.price_minor, private.app_now() + interval '12 minutes', v_test,
    jsonb_build_object('sender', case when p_anonymous or v_test then null else p_sender end, 'name', case when p_anonymous then null else v_name end, 'anonymous', p_anonymous, 'message', v_msg,
      'visitor', p_visitor, 'claim', case when p_anonymous or p_sender is not null then null else p_claim end,
      'finish', case when p_finish = any (g.finishes) then p_finish else g.finishes[1] end, 'engraving', case when g.engravable then v_engraving end)) returning * into o;
  return private.order_json(o) || jsonb_build_object('id', o.id);
end $$;

create or replace function private.deliver_order(p_id uuid) returns void
language plpgsql set search_path = '' as $$
declare o public.gift_orders; g public.gift_catalog; v_serial int; v_receipt uuid; v_sender uuid; v_anon boolean;
begin
  select * into o from public.gift_orders x where x.id = p_id;
  if o.status <> 'paid' then raise exception 'not_paid'; end if;
  if o.recipient_id is null then raise exception 'recipient_gone'; end if;
  select * into g from public.gift_catalog c where c.id = o.gift_id for update;
  if g.rarity <> 'everyday' and not o.is_test then -- a test never uses up a numbered copy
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

create or replace view private.collections with (security_invoker = true) as
  select x.recipient_id as id, count(distinct coalesce(x.sender_profile_id::text, x.visitor_hash))::int as friends, count(distinct x.sender_profile_id)::int as members, count(*)::int as items
    from (select recipient_id, sender_profile_id, visitor_hash from public.wishes where status = 'active'
          union all select recipient_id, sender_profile_id, visitor_hash from public.letters where status = 'active'
          union all select recipient_id, sender_profile_id, visitor_hash from public.gift_receipts where status = 'active') x
   where not exists (select 1 from public.test_accounts t where t.profile_id = x.recipient_id)
   group by x.recipient_id;

create or replace function public.admin_orders(p_admin uuid, p_filter text default 'waiting', p_offset int default 0) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.assert_admin(p_admin);
  return jsonb_build_object(
    'totals', (select jsonb_build_object('income', coalesce(sum(amount_minor) filter (where status <> 'created' and not is_test), 0), 'today', coalesce(sum(amount_minor) filter (where status <> 'created' and not is_test and paid_at > now() - interval '24 hours'), 0),
        'sold', count(*) filter (where status <> 'created' and not is_test), 'waiting', count(*) filter (where status = 'paid' or (status = 'created' and reported_at is not null))) from public.gift_orders),
    'list', (select coalesce(jsonb_agg(to_jsonb(x) order by x.at desc), '[]') from (
      select o.id, o.ref, o.is_test as test, o.status, o.amount_minor as amount, g.name as gift, p.display_name as recipient, p.username, coalesce(r.sender_name, o.parcel ->> 'name') as sender,
             o.provider_order_id, o.provider_payment_id, o.created_at, o.paid_at, o.delivered_at, o.reported_at, o.report_note, r.serial,
             coalesce(o.reported_at, o.paid_at, o.created_at) as at, coalesce(o.reported_at, o.paid_at) + interval '48 hours' as due
        from public.gift_orders o join public.gift_catalog g on g.id = o.gift_id left join public.profiles p on p.id = o.recipient_id left join public.gift_receipts r on r.id = o.receipt_id
       where case p_filter when 'waiting' then o.status = 'paid' or (o.status = 'created' and o.reported_at is not null) when 'unpaid' then o.status = 'created' else o.status <> 'created' end
       order by coalesce(o.reported_at, o.paid_at, o.created_at) desc limit 50 offset greatest(p_offset, 0)) x));
end $$;
