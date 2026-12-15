-- Closes direct database access for signed-in and anonymous visitors.
-- Run after supabase/migrations/client_portal_accounts.sql. Safe to run again.
--
-- The website reads and writes everything through its own server, which uses the
-- service role key and checks who is asking. The older policies also let anyone
-- holding the public key or a client sign-in talk to the database directly: a
-- client could add a "paid" appointment, or read coordinator notes and the video
-- link on their own sessions. Nothing on the site uses that direct route.

begin;

-- 1. Private tables: no direct access at all.
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles', 'admin_users', 'leads', 'appointments', 'payments', 'contact_messages', 'intake_forms',
    'availability_slots', 'notification_queue', 'admin_audit_logs', 'therapist_profile_change_requests',
    'client_referrals', 'referral_messages', 'referral_access_logs',
    'clinical_cases', 'clinical_intakes', 'clinical_notes', 'clinical_documents',
    'assessment_assignments', 'assessment_responses'
  ] loop
    if to_regclass('public.' || table_name) is not null then
      execute format('alter table public.%I enable row level security', table_name);
      execute format('revoke all on public.%I from anon, authenticated', table_name);
    end if;
  end loop;
end $$;

-- 2. Public tables: read only.
do $$
declare
  table_name text;
begin
  foreach table_name in array array['services', 'therapist_services', 'blog_posts', 'reviews', 'site_settings'] loop
    if to_regclass('public.' || table_name) is not null then
      execute format('revoke insert, update, delete, truncate on public.%I from anon, authenticated', table_name);
    end if;
  end loop;
end $$;

-- 3. Therapists: public profile columns only, never admin notes or account ids.
do $$
declare
  public_columns text;
begin
  select string_agg(quote_ident(column_name), ', ')
    into public_columns
  from information_schema.columns
  where table_schema = 'public' and table_name = 'therapists'
    and column_name in (
      'id', 'slug', 'full_name', 'title', 'qualifications', 'years_experience', 'bio', 'specialization', 'languages',
      'therapy_methods', 'profile_image_url', 'session_fee', 'currency', 'country_of_origin', 'country_code', 'city',
      'availability_status', 'approval_status', 'is_active', 'is_featured', 'is_verified', 'rating', 'review_count', 'created_at'
    );
  revoke all on public.therapists from anon, authenticated;
  execute format('grant select (%s) on public.therapists to anon, authenticated', public_columns);
end $$;

-- 4. Photos are uploaded through the website server, not directly.
do $$
begin
  drop policy if exists "mindease_media_therapist_insert" on storage.objects;
exception when insufficient_privilege then
  raise notice 'Remove the policy "mindease_media_therapist_insert" under Storage > Policies.';
end $$;

commit;

notify pgrst, 'reload schema';
