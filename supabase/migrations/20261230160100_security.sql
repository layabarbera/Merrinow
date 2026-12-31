-- Row level security and grants.
-- anon has no access to any table: every public read goes through a server function that
-- returns only publishable fields. authenticated can reach its own rows only.

do $$ declare r record; begin
  for r in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', r.tablename);
    execute format('revoke all on public.%I from anon, authenticated', r.tablename);
    execute format('grant select, insert, update, delete on public.%I to service_role', r.tablename);
  end loop;
end $$;
revoke all on public.received_items from anon, authenticated;
grant select on public.received_items to service_role, authenticated;
revoke update, delete on public.admin_audit_logs from service_role; -- append only

grant usage on schema private to authenticated, service_role;
revoke execute on all functions in schema private from public;
grant execute on all functions in schema private to service_role;

-- Suspension applies at the database, even to a still-valid access token.
create function private.is_active() returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.status = 'active')
$$;
revoke execute on function private.is_active() from public;
grant execute on function private.is_active(), private.app_now(), private.today_utc(), private.touch_updated_at() to authenticated;

grant select on public.profiles, public.profile_preferences, public.birthday_events,
  public.gift_catalog, public.instagram_consents to authenticated;
grant update (display_name) on public.profiles to authenticated;

create policy own_profile_read on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy own_profile_update on public.profiles for update to authenticated
  using ((select auth.uid()) = id and status = 'active')
  with check ((select auth.uid()) = id and status = 'active');
create policy own_preferences_read on public.profile_preferences for select to authenticated
  using ((select auth.uid()) = profile_id);
create policy own_birthday_read on public.birthday_events for select to authenticated
  using ((select auth.uid()) = profile_id);
create policy own_consent_read on public.instagram_consents for select to authenticated
  using ((select auth.uid()) = profile_id);
create policy catalog_read on public.gift_catalog for select to authenticated using (true);

-- Received content: owners read, change visibility and delete. Column grants keep
-- visitor hashes and claim hashes out of reach.
do $$ declare t text; extra text; begin
  foreach t in array array['wishes', 'letters', 'gift_receipts'] loop
    extra := case t when 'letters' then ', addressed_to, paper' when 'gift_receipts' then ', gift_id, serial, finish, engraving' else '' end;
    execute format('grant select (id, recipient_id, sender_profile_id, sender_name, is_anonymous, message, status, visibility, owner_hidden, created_at%s) on public.%I to authenticated', extra, t);
    execute format('grant update (visibility, owner_hidden), delete on public.%I to authenticated', t);
    execute format('create policy owner_read on public.%I for select to authenticated using ((select auth.uid()) = recipient_id and status = ''active'' and (select private.is_active()))', t);
    execute format('create policy owner_update on public.%I for update to authenticated using ((select auth.uid()) = recipient_id and status = ''active'' and (select private.is_active())) with check ((select auth.uid()) = recipient_id)', t);
    execute format('create policy owner_delete on public.%I for delete to authenticated using ((select auth.uid()) = recipient_id and status = ''active'' and (select private.is_active()))', t);
  end loop;
end $$;

grant select (id, recipient_id, requester_name, contact, reason, status, created_at, decided_at)
  on public.address_sharing_requests to authenticated;
create policy owner_read on public.address_sharing_requests for select to authenticated
  using ((select auth.uid()) = recipient_id and (select private.is_active()));

-- Withdrawing consent removes a person from every post that has not gone out.
create function private.consent_withdrawn() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not new.promo_opt_in then
    delete from public.instagram_publish_jobs
     where profile_id = new.profile_id and status <> 'published';
  end if;
  return new;
end $$;
revoke execute on function private.consent_withdrawn() from public;
create trigger consent_withdrawn after update on public.instagram_consents
  for each row execute function private.consent_withdrawn();

-- Admin-uploaded gift thumbnails. Written by the server only, so no storage policies are added.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gift-assets', 'gift-assets', true, 524288, array['image/png', 'image/webp', 'image/jpeg'])
on conflict (id) do nothing;
