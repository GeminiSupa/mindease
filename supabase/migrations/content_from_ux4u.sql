-- Lets UX4U send articles to this site through /api/content/posts.
-- Run once in the MindEase Supabase SQL editor. Safe to run again. Existing posts are not changed.

alter table public.blog_posts add column if not exists seo_title text;
alter table public.blog_posts add column if not exists seo_description text;
alter table public.blog_posts add column if not exists lang text;
alter table public.blog_posts add column if not exists topic text;
-- 'ux4u' marks posts UX4U may change or delete. Posts written in the MindEase admin stay out of its reach.
alter table public.blog_posts add column if not exists source text not null default 'mindease';

-- Scheduled posts stay hidden from the public API until their time.
drop policy if exists "blog_posts_public_read" on public.blog_posts;
create policy "blog_posts_public_read"
on public.blog_posts for select
using (
  (status = 'published' and (published_at is null or published_at <= now()))
  or public.is_mindease_admin()
);

notify pgrst, 'reload schema';
