-- Google Calendar + Google Meet for online sessions.
-- Run after supabase/migrations/referral_online_sessions.sql.
--
-- One clinic Google account is connected from the admin Referrals screen.
-- Its refresh token is stored encrypted (AES-256-GCM, keyed from
-- GOOGLE_CLIENT_SECRET), and only the server's service role can read the row.

create table if not exists public.google_calendar_connection (
  id text primary key default 'clinic' check (id = 'clinic'),
  account_email text not null,
  refresh_token_encrypted text not null,
  scope text,
  connected_by uuid references auth.users(id) on delete set null,
  connected_at timestamptz not null default now()
);

alter table public.google_calendar_connection enable row level security;
revoke all on public.google_calendar_connection from anon, authenticated;

-- The Google Calendar event behind a session booked with Google Meet.
alter table public.appointments
  add column if not exists google_event_id text;

notify pgrst, 'reload schema';
