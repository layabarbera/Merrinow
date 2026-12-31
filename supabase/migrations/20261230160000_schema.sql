-- 365 Days (Merrinow) - core schema.
-- Timestamps are UTC (timestamptz). A birthday runs midnight to midnight in the
-- birthday person's own time zone, recorded once at sign-up and locked with the date.

create schema if not exists private;
create schema if not exists extensions;
revoke all on schema private from public;
create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------- time rules
create function private.app_now() returns timestamptz
language sql stable set search_path = '' as $$ select pg_catalog.now() $$;

-- Operational "today" for age checks and admin reports.
create function private.today_utc() returns date
language sql stable set search_path = '' as $$
  select (private.app_now() at time zone 'UTC')::date
$$;

-- 2027 is not a leap year: 29 February is celebrated on 28 February.
create function private.effective_2027(d date) returns date
language sql immutable strict set search_path = '' as $$
  select case
    when extract(month from d) = 2 and extract(day from d) = 29 then make_date(2027, 2, 28)
    else make_date(2027, extract(month from d)::int, extract(day from d)::int)
  end
$$;

create function private.local_midnight(d date, tz text) returns timestamptz
language sql immutable strict set search_path = '' as $$
  select d::timestamp at time zone tz
$$;

create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

-- ---------------------------------------------------------------- accounts
create table public.reserved_usernames (username text primary key);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,24}$'),
  display_name text not null check (char_length(btrim(display_name)) between 1 and 50),
  status text not null default 'active' check (status in ('active', 'suspended')),
  page_removed boolean not null default false,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_created_at_idx on public.profiles (created_at desc, id);
create index profiles_username_trgm on public.profiles using gin (username extensions.gin_trgm_ops);
create index profiles_name_trgm on public.profiles using gin (display_name extensions.gin_trgm_ops);
create trigger profiles_touch before update on public.profiles
  for each row execute function private.touch_updated_at();

create function private.username_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.username <> old.username then
    raise exception 'username_immutable';
  end if;
  if tg_op = 'INSERT' and exists (select 1 from public.reserved_usernames r where r.username = new.username) then
    raise exception 'username_reserved';
  end if;
  return new;
end $$;
create trigger profiles_username_guard before insert or update of username on public.profiles
  for each row execute function private.username_guard();

-- Maps a username to the opaque identifier Supabase Auth needs. Server only.
create table public.login_identities (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  auth_alias text not null unique
);

create table public.profile_preferences (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  page_public boolean not null default true,
  discoverable boolean not null default false,
  featured_opt_in boolean not null default false,
  wishback_visible boolean not null default true,
  gift_requests_enabled boolean not null default false,
  instagram_username text check (instagram_username ~ '^[A-Za-z0-9._]{1,30}$'),
  instagram_reveal boolean not null default false,
  instagram_keep_visible boolean not null default false,
  updated_at timestamptz not null default now()
);
create trigger preferences_touch before update on public.profile_preferences
  for each row execute function private.touch_updated_at();

-- The birth year lives only here. Everything the public sees derives from effective_date.
create table public.birthday_events (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  birth_date date not null check (birth_date >= date '1900-01-01'),
  -- Region names only: raw offsets such as 'UTC+100' could move the day itself.
  time_zone text not null check (time_zone = 'UTC' or time_zone ~ '^[A-Za-z_]+(/[A-Za-z0-9_+-]+){1,2}$'),
  effective_date date not null generated always as (private.effective_2027(birth_date)) stored,
  opens_at timestamptz not null generated always as (private.local_midnight(private.effective_2027(birth_date), time_zone)) stored,
  closes_at timestamptz not null generated always as (private.local_midnight(private.effective_2027(birth_date) + 1, time_zone)) stored
);
create index birthday_events_date_idx on public.birthday_events (effective_date, profile_id);

create function private.birthday_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.birth_date <> old.birth_date
     and coalesce(current_setting('app.birthday_correction', true), '') <> 'on' then
    raise exception 'birthday_immutable';
  end if;
  return new;
end $$;
create trigger birthday_events_guard before update on public.birthday_events
  for each row execute function private.birthday_guard();

-- ---------------------------------------------------------------- catalog and templates
create table public.wish_templates (
  id int generated always as identity primary key,
  label text not null, body text not null check (char_length(body) <= 500),
  display_order int not null default 0, is_active boolean not null default true
);
create table public.letter_templates (
  id int generated always as identity primary key,
  category text not null, title text not null,
  body text not null check (char_length(body) <= 5000),
  display_order int not null default 0, is_active boolean not null default true
);
create table public.gift_categories (
  id int generated always as identity primary key,
  name text not null unique check (char_length(name) between 1 and 40),
  display_order int not null default 0
);
create table public.gift_catalog (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  name text not null check (char_length(name) between 1 and 60),
  description text not null default '' check (char_length(description) <= 240),
  category_id int not null references public.gift_categories (id),
  scene text not null check (scene in ('cake','bouquet','giftbox','fireworks','star','hearts','trophy','crown','teddy','universe','confetti','card','vinyl','birthstone','watch','sunrise')),
  thumbnail_url text,
  is_active boolean not null default true,
  display_order int not null default 0,
  available_from timestamptz, available_until timestamptz,
  is_paid boolean not null default false,
  price_minor int check (price_minor is null or price_minor >= 0), -- reserved, unused
  -- Worth comes from scarcity, never money. Everything above 'everyday' is numbered. The same one can be given many times, each with its own number.
  rarity text not null default 'everyday' check (rarity in ('everyday', 'rare', 'legendary', 'oneday')),
  edition_size int check (edition_size > 0), minted int not null default 0 check (minted >= 0 and (edition_size is null or minted <= edition_size)),
  drop_date date check (drop_date between '2027-01-01' and '2027-12-31'),
  finishes text[] not null default '{}' check (finishes <@ array['gold', 'silver', 'rose', 'black', 'cherry', 'blue', 'butter']),
  engravable boolean not null default false,
  check ((rarity = 'oneday') = (drop_date is not null)), check (rarity <> 'everyday' or edition_size is null),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index gift_catalog_category_idx on public.gift_catalog (category_id);
create trigger gift_catalog_touch before update on public.gift_catalog
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------- received content
create table public.wishes (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  sender_profile_id uuid references public.profiles (id) on delete set null,
  sender_name text check (char_length(sender_name) between 1 and 50),
  is_anonymous boolean not null default false,
  message text not null check (char_length(btrim(message)) between 1 and 500),
  status text not null default 'active' check (status in ('active', 'pending', 'removed')),
  visibility text not null default 'private' check (visibility in ('private', 'public')),
  owner_hidden boolean not null default false,
  visitor_hash text not null, content_hash text not null, claim_hash text,
  created_at timestamptz not null default now(),
  check (is_anonymous or sender_name is not null),
  check (not is_anonymous or (sender_name is null and sender_profile_id is null and claim_hash is null)),
  unique (recipient_id, visitor_hash, content_hash)
);
create table public.letters (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  sender_profile_id uuid references public.profiles (id) on delete set null,
  sender_name text check (char_length(sender_name) between 1 and 50),
  is_anonymous boolean not null default false,
  addressed_to text not null check (char_length(btrim(addressed_to)) between 1 and 50),
  message text not null check (char_length(btrim(message)) between 1 and 5000),
  paper text not null default 'frosting' check (paper in ('frosting', 'midnight', 'notebook', 'postcard')),
  status text not null default 'active' check (status in ('active', 'pending', 'removed')),
  visibility text not null default 'private' check (visibility in ('private', 'public')),
  owner_hidden boolean not null default false,
  visitor_hash text not null, content_hash text not null, claim_hash text,
  created_at timestamptz not null default now(),
  check (is_anonymous or sender_name is not null),
  check (not is_anonymous or (sender_name is null and sender_profile_id is null and claim_hash is null)),
  unique (recipient_id, visitor_hash, content_hash)
);
create table public.gift_receipts (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  sender_profile_id uuid references public.profiles (id) on delete set null,
  gift_id uuid not null references public.gift_catalog (id),
  sender_name text check (char_length(sender_name) between 1 and 50),
  is_anonymous boolean not null default false,
  message text check (char_length(message) <= 300),
  serial int check (serial > 0), finish text, engraving text check (char_length(engraving) between 1 and 24),
  status text not null default 'active' check (status in ('active', 'pending', 'removed')),
  visibility text not null default 'private' check (visibility in ('private', 'public')),
  owner_hidden boolean not null default false,
  visitor_hash text not null, content_hash text not null, claim_hash text,
  created_at timestamptz not null default now(),
  check (is_anonymous or sender_name is not null),
  check (not is_anonymous or (sender_name is null and sender_profile_id is null and claim_hash is null)),
  unique (recipient_id, visitor_hash, content_hash)
);
do $$ declare t text; begin
  foreach t in array array['wishes', 'letters', 'gift_receipts'] loop
    execute format('create index %I on public.%I (recipient_id, created_at desc, id)', t || '_recipient_idx', t);
    execute format('create index %I on public.%I (sender_profile_id) where sender_profile_id is not null', t || '_sender_idx', t);
    execute format('create index %I on public.%I (claim_hash) where claim_hash is not null', t || '_claim_idx', t);
    execute format('create index %I on public.%I (created_at)', t || '_created_idx', t);
    execute format('create index %I on public.%I (created_at) where status = ''pending''', t || '_pending_idx', t);
  end loop;
end $$;
create index gift_receipts_gift_idx on public.gift_receipts (gift_id);
create unique index gift_receipts_serial_idx on public.gift_receipts (gift_id, serial) where serial is not null;

-- One read model over the three tables. Runs with the caller's rights, so RLS applies.
create view public.received_items with (security_invoker = true) as
  select 'wish'::text as kind, w.id, w.recipient_id, w.sender_profile_id, w.sender_name, w.is_anonymous, w.message,
         null::text as addressed_to, null::text as paper, null::uuid as gift_id,
         w.status, w.visibility, w.owner_hidden, w.created_at, null::int as serial, null::text as finish, null::text as engraving
    from public.wishes w
  union all
  select 'letter', l.id, l.recipient_id, l.sender_profile_id, l.sender_name, l.is_anonymous, l.message,
         l.addressed_to, l.paper, null, l.status, l.visibility, l.owner_hidden, l.created_at, null, null, null
    from public.letters l
  union all
  select 'gift', g.id, g.recipient_id, g.sender_profile_id, g.sender_name, g.is_anonymous, g.message,
         null, null, g.gift_id, g.status, g.visibility, g.owner_hidden, g.created_at, g.serial, g.finish, g.engraving
    from public.gift_receipts g;

-- ---------------------------------------------------------------- physical gifts
-- No postal address is ever stored. The recipient sees how to reach an approved sender
-- and shares details themselves, outside the platform.
create table public.address_sharing_requests (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  requester_name text not null check (char_length(btrim(requester_name)) between 1 and 50),
  contact text check (char_length(btrim(contact)) between 3 and 100),
  reason text check (char_length(reason) <= 300),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'revoked')),
  token_hash text not null unique,
  visitor_hash text not null,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index address_requests_recipient_idx on public.address_sharing_requests (recipient_id, created_at desc);

-- ---------------------------------------------------------------- safety
create table public.content_reports (
  id uuid primary key default gen_random_uuid(),
  target_kind text not null check (target_kind in ('wish', 'letter', 'gift', 'profile')),
  target_id uuid not null,
  reporter_id uuid references public.profiles (id) on delete set null,
  visitor_hash text not null,
  reason text not null check (reason in ('harassment', 'hate', 'sexual', 'violence', 'spam', 'private_info', 'impersonation', 'other')),
  details text check (char_length(details) <= 500),
  status text not null default 'open' check (status in ('open', 'actioned', 'dismissed')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique (target_kind, target_id, visitor_hash)
);
create index content_reports_open_idx on public.content_reports (status, created_at desc);
create index content_reports_reporter_idx on public.content_reports (reporter_id);

create table public.moderation_actions (
  id bigint generated always as identity primary key,
  admin_id uuid references public.profiles (id) on delete set null,
  target_kind text not null, target_id uuid not null,
  action text not null, reason text,
  created_at timestamptz not null default now()
);
create index moderation_actions_target_idx on public.moderation_actions (target_kind, target_id);
create index moderation_actions_admin_idx on public.moderation_actions (admin_id);

create table public.blocked_visitors (
  visitor_hash text primary key, reason text, created_at timestamptz not null default now()
);
create table public.submission_rate_limits (
  bucket text not null, window_start timestamptz not null, hits int not null default 1,
  primary key (bucket, window_start)
);
create index rate_limits_window_idx on public.submission_rate_limits (window_start);

-- ---------------------------------------------------------------- administration
create table public.admin_memberships (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  granted_at timestamptz not null default now()
);
create table public.admin_audit_logs (
  id bigint generated always as identity primary key,
  admin_id uuid references public.profiles (id) on delete set null,
  admin_username text not null,
  action text not null, target_type text not null, target_id text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_admin_idx on public.admin_audit_logs (admin_id);

create table public.instagram_consents (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  promo_opt_in boolean not null default false,
  consented_at timestamptz, withdrawn_at timestamptz
);
create table public.instagram_publish_jobs (
  id uuid primary key default gen_random_uuid(),
  publish_date date not null,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'exported', 'published', 'failed', 'skipped')),
  caption text not null default '' check (char_length(caption) <= 2200),
  content jsonb not null default '{}',
  published_url text check (published_url ~ '^https://(www\.)?instagram\.com/'),
  error text check (char_length(error) <= 500),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (publish_date, profile_id)
);
create index ig_jobs_profile_idx on public.instagram_publish_jobs (profile_id);
create trigger ig_jobs_touch before update on public.instagram_publish_jobs
  for each row execute function private.touch_updated_at();

create table public.platform_settings (
  id boolean primary key default true check (id),
  registration_enabled boolean not null default true,
  guest_submissions_enabled boolean not null default true,
  gift_submissions_enabled boolean not null default true,
  discovery_enabled boolean not null default true,
  featured_enabled boolean not null default true,
  instagram_workflow_enabled boolean not null default true,
  maintenance_mode boolean not null default false,
  hold_all_for_review boolean not null default false,
  surprise_enabled boolean not null default true,
  minimum_age int not null default 13 check (minimum_age between 13 and 21),
  submissions_per_hour int not null default 30 check (submissions_per_hour between 1 and 500),
  per_recipient_limit int not null default 5 check (per_recipient_limit between 1 and 50),
  blocked_terms text[] not null default '{}',
  updated_at timestamptz not null default now()
);
insert into public.platform_settings default values;

-- The one person whose collection was judged best when the year closed. Chosen by an admin, never by the software.
create table public.year_winner (
  id boolean primary key default true check (id),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  note text not null check (char_length(note) between 10 and 500),
  chosen_at timestamptz not null default now()
);
create index year_winner_profile_idx on public.year_winner (profile_id);

create table public.platform_errors (
  id bigint generated always as identity primary key,
  source text not null, message text not null, created_at timestamptz not null default now()
);
create index platform_errors_created_idx on public.platform_errors (created_at desc);
create table public.daily_metrics (
  day date not null, metric text not null, count int not null default 0, primary key (day, metric)
);
