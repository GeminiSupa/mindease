-- Phones and computers that get a notification when a new request arrives (Admin > Inquiries).
-- Safe to run again. Until it is run, the website works as before and no alerts are sent.

begin;

create table if not exists public.admin_alert_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique check (char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) <= 120),
  auth text not null check (char_length(auth) <= 60),
  created_at timestamptz not null default now()
);

-- Only the website's own server uses this table.
alter table public.admin_alert_devices enable row level security;
revoke all on public.admin_alert_devices from anon, authenticated;
grant select, insert, update, delete on public.admin_alert_devices to service_role;

commit;

notify pgrst, 'reload schema';
