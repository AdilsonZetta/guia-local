-- Web Push subscriptions for public.notifications.
-- This file is not applied by the app. A person applies it later, then deploys
-- the send-web-push function and sets secrets. Until the Vault secret exists,
-- inserts into notifications stay in the app and are not pushed.

create extension if not exists pg_net;
create extension if not exists supabase_vault;

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth_key text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint push_subscriptions_endpoint_unique unique (endpoint),
  constraint push_subscriptions_endpoint_https check (endpoint like 'https://%'),
  constraint push_subscriptions_endpoint_len check (char_length(endpoint) between 12 and 2000),
  constraint push_subscriptions_key_len check (
    char_length(p256dh) between 8 and 200
    and char_length(auth_key) between 8 and 200
  ),
  constraint push_subscriptions_user_agent_len check (
    user_agent is null or char_length(user_agent) <= 300
  )
);

create index push_subscriptions_user_id_idx
  on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

revoke all on table public.push_subscriptions from public, anon;
grant select, delete on table public.push_subscriptions to authenticated;
grant select, insert, update, delete on table public.push_subscriptions to service_role;

create policy push_subscriptions_select
  on public.push_subscriptions
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy push_subscriptions_delete
  on public.push_subscriptions
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Reassigns an endpoint when the same browser signs in as another person.
-- The endpoint is the push service URL for this device, so possession is the
-- proof that this browser may replace the previous row.
create or replace function public.register_push_subscription(
  p_endpoint text,
  p_p256dh text,
  p_auth_key text,
  p_user_agent text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;
  if p_endpoint is null
    or position('https://' in p_endpoint) <> 1
    or char_length(p_endpoint) < 12
    or char_length(p_endpoint) > 2000
    or p_p256dh is null
    or char_length(p_p256dh) < 8
    or char_length(p_p256dh) > 200
    or p_auth_key is null
    or char_length(p_auth_key) < 8
    or char_length(p_auth_key) > 200
  then
    raise exception 'invalid push subscription';
  end if;

  delete from public.push_subscriptions where endpoint = p_endpoint;

  insert into public.push_subscriptions (
    user_id, endpoint, p256dh, auth_key, user_agent, updated_at
  )
  values (
    uid,
    p_endpoint,
    p_p256dh,
    p_auth_key,
    left(coalesce(p_user_agent, ''), 300),
    now()
  );
end;
$$;

revoke all on function public.register_push_subscription(text, text, text, text)
  from public, anon;
grant execute on function public.register_push_subscription(text, text, text, text)
  to authenticated;

-- After insert, ask the Edge Function to deliver the row.
-- The bearer token is Vault secret push_webhook_secret (same value as the
-- function secret PUSH_WEBHOOK_SECRET). It is not the service role key.
-- Create it once, outside git:
--   select vault.create_secret('<random-secret>', 'push_webhook_secret');
create or replace function private.enqueue_web_push()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  secret text;
begin
  select decrypted_secret into secret
  from vault.decrypted_secrets
  where name = 'push_webhook_secret'
  limit 1;

  if secret is null or btrim(secret) = '' then
    return new;
  end if;

  perform net.http_post(
    url := 'https://fraudueurdkqjzcqagkv.supabase.co/functions/v1/send-web-push',
    body := jsonb_build_object(
      'type', 'INSERT',
      'table', 'notifications',
      'schema', 'public',
      'record', to_jsonb(new),
      'old_record', null
    ),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || secret
    ),
    timeout_milliseconds := 10000
  );

  return new;
exception
  when others then
    raise warning 'web push enqueue failed';
    return new;
end;
$$;

revoke all on function private.enqueue_web_push() from public, anon, authenticated;

drop trigger if exists trg_enqueue_web_push on public.notifications;
create trigger trg_enqueue_web_push
  after insert on public.notifications
  for each row
  execute function private.enqueue_web_push();

notify pgrst, 'reload schema';
