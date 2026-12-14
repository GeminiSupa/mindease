-- Online sessions for controlled referrals.
-- Run after supabase/migrations/controlled_referral_workflow.sql.
--
-- Adds a private join token to appointments so clients receive a MindEase link
-- (/session/<token>) instead of the raw video-room address. The video room is
-- only revealed shortly before the session starts, and every reveal is logged.

create extension if not exists pgcrypto;

alter table public.appointments
  add column if not exists referral_id uuid references public.client_referrals(id) on delete set null,
  add column if not exists lead_id uuid references public.leads(id) on delete set null,
  add column if not exists session_mode text not null default 'online'
    check (session_mode in ('online', 'in_person')),
  add column if not exists meeting_provider text,
  add column if not exists join_token uuid default gen_random_uuid(),
  add column if not exists client_timezone text,
  add column if not exists cancelled_reason text;

do $$
begin
  alter table public.appointments add constraint appointments_join_token_key unique (join_token);
exception
  when duplicate_object or duplicate_table then null;
end $$;

create index if not exists appointments_referral_idx on public.appointments(referral_id);
create index if not exists appointments_join_token_idx on public.appointments(join_token);

-- Clients added by the coordinator (phone, WhatsApp or walk-in) are stored as leads.
alter table public.leads
  add column if not exists created_by uuid references auth.users(id) on delete set null;

notify pgrst, 'reload schema';
