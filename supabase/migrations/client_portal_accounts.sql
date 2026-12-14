-- Client portal accounts, editable client records and client-shared clinical items.
-- Run after supabase/migrations/referral_online_sessions.sql.
--
-- * leads.client_user_id links a coordinator client record to a client sign-in.
-- * clinical_cases gains chart demographics the therapist can edit.
-- * Therapists choose which goals and documents appear in the client portal.
--   Clinical notes, formulation and psychotherapy notes are never shared.
-- * Portal requests (reschedule, cancel, records, consent changes, messages)
--   arrive in the existing Client inquiries queue (contact_messages).

alter table public.leads
  add column if not exists client_user_id uuid references auth.users(id) on delete set null,
  add column if not exists portal_invited_at timestamptz;

create unique index if not exists leads_client_user_id_key on public.leads(client_user_id) where client_user_id is not null;

alter table public.profiles
  add column if not exists preferred_name text,
  add column if not exists pronouns text,
  add column if not exists emergency_contact_relationship text,
  add column if not exists reminder_preference text not null default 'whatsapp';

alter table public.clinical_cases
  add column if not exists preferred_name text,
  add column if not exists pronouns text,
  add column if not exists client_phone text,
  add column if not exists date_of_birth date,
  add column if not exists emergency_contact_name text,
  add column if not exists emergency_contact_relationship text,
  add column if not exists emergency_contact_phone text,
  add column if not exists share_goals_with_client boolean not null default false;

alter table public.clinical_documents
  add column if not exists shared_with_client boolean not null default false,
  add column if not exists shared_at timestamptz;

alter table public.contact_messages
  add column if not exists client_user_id uuid references auth.users(id) on delete set null,
  add column if not exists request_type text;

create index if not exists contact_messages_client_user_idx on public.contact_messages(client_user_id, created_at desc);
create index if not exists appointments_client_idx on public.appointments(client_id, scheduled_at desc);
create index if not exists appointments_lead_idx on public.appointments(lead_id);
create index if not exists clinical_cases_client_idx on public.clinical_cases(client_id);

notify pgrst, 'reload schema';
