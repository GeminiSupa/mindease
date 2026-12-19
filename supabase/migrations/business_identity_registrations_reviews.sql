-- Business identity, therapist registrations and client reviews.
-- Run after supabase/migrations/security_hardening.sql. Safe to run again.
-- Until it is run the website works as before and simply does not show these details.

begin;

-- 1. Registered business name, number and address (Admin > Site contact).
alter table public.site_settings
  add column if not exists registered_name text check (char_length(registered_name) <= 200),
  add column if not exists business_registration text check (char_length(business_registration) <= 120),
  add column if not exists business_address text check (char_length(business_address) <= 400);

grant select (registered_name, business_registration, business_address) on public.site_settings to anon, authenticated;

-- 2. Professional registration of each therapist. "Checked" is set by an admin only.
alter table public.therapists
  add column if not exists registration_body text check (char_length(registration_body) <= 160),
  add column if not exists registration_number text check (char_length(registration_number) <= 80),
  add column if not exists registration_checked_at timestamptz;

grant select (registration_body, registration_number, registration_checked_at) on public.therapists to anon, authenticated;

-- 3. Reviews. Each one belongs to a completed session, and there is one per session.
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  therapist_id uuid not null references public.therapists(id) on delete cascade,
  client_name text not null,
  rating integer not null check (rating between 1 and 5),
  body text,
  is_approved boolean not null default false,
  approved_at timestamptz,
  approved_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.reviews
  add column if not exists client_name text,
  add column if not exists body text,
  add column if not exists is_approved boolean not null default false,
  add column if not exists approved_at timestamptz,
  add column if not exists approved_by uuid references auth.users(id) on delete set null,
  add column if not exists appointment_id uuid references public.appointments(id) on delete set null,
  add column if not exists publish_consent_at timestamptz,
  add column if not exists review_status text not null default 'pending';

alter table public.reviews drop constraint if exists reviews_review_status_check;
alter table public.reviews add constraint reviews_review_status_check check (review_status in ('pending', 'approved', 'declined'));

create unique index if not exists reviews_appointment_unique on public.reviews(appointment_id);

-- The website reads reviews through its own server, so nobody needs direct access.
alter table public.reviews enable row level security;
revoke all on public.reviews from anon, authenticated;

commit;

notify pgrst, 'reload schema';
