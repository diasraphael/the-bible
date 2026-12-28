-- The Bible: each person's highlights, bookmarks, notes and reading positions, kept online so
-- they follow them to every device.
--
-- These tables live in the same Supabase project as Roots and use the same accounts
-- (auth.users): one sign-in for every app. Nothing here makes or changes accounts.
--
-- Run this in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- It is safe to run again; nothing is dropped.
--
-- How sync works:
-- * One row per verse (per Bible, for reading positions) and person. Removing a highlight keeps
--   the row with deleted_at set, so other devices learn it was removed.
-- * updated_at is when the person made the change (milliseconds, from their device). A write
--   older than the row it would replace is ignored, so the latest change wins everywhere.
-- * synced_at is when the server took the change. Devices ask for rows changed since they last
--   looked by it, so a device with a wrong clock still sees every change.

-- Shared checks ------------------------------------------------------------------------------

-- Ignore a write older than what is stored, and stamp the server time on every kept one.
create or replace function public.bible_keep_latest()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.updated_at < old.updated_at then
    return null;
  end if;
  new.synced_at := clock_timestamp();
  return new;
end;
$$;

-- Highlights ---------------------------------------------------------------------------------

create table if not exists public.bible_highlights (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  book_id text not null check (book_id ~ '^[0-9A-Z]{3}$'),
  chapter smallint not null check (chapter between 1 and 150),
  verse smallint not null check (verse between 1 and 200),
  color text not null check (color in ('yellow', 'green', 'blue', 'pink')),
  updated_at bigint not null,
  deleted_at bigint,
  synced_at timestamptz not null default clock_timestamp(),
  primary key (user_id, book_id, chapter, verse)
);

-- Bookmarks ----------------------------------------------------------------------------------

create table if not exists public.bible_bookmarks (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  book_id text not null check (book_id ~ '^[0-9A-Z]{3}$'),
  chapter smallint not null check (chapter between 1 and 150),
  verse smallint not null check (verse between 1 and 200),
  updated_at bigint not null,
  deleted_at bigint,
  synced_at timestamptz not null default clock_timestamp(),
  primary key (user_id, book_id, chapter, verse)
);

-- Notes --------------------------------------------------------------------------------------

create table if not exists public.bible_notes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  book_id text not null check (book_id ~ '^[0-9A-Z]{3}$'),
  chapter smallint not null check (chapter between 1 and 150),
  verse smallint not null check (verse between 1 and 200),
  -- Anyone can sign up, so a note has a ceiling (a few pages of text).
  body text not null check (char_length(body) <= 20000),
  updated_at bigint not null,
  deleted_at bigint,
  synced_at timestamptz not null default clock_timestamp(),
  primary key (user_id, book_id, chapter, verse)
);

-- Reading positions (one per Bible) ------------------------------------------------------------

create table if not exists public.bible_reading_progress (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  translation_id text not null check (translation_id ~ '^[a-z0-9-]{1,24}$'),
  book_id text not null check (book_id ~ '^[0-9A-Z]{3}$'),
  chapter smallint not null check (chapter between 1 and 150),
  verse smallint not null check (verse between 1 and 200),
  updated_at bigint not null,
  deleted_at bigint,
  synced_at timestamptz not null default clock_timestamp(),
  primary key (user_id, translation_id)
);

-- One account can keep only so many reading positions (there are a few dozen Bibles).
create or replace function public.bible_limit_reading_progress()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- An upsert runs this before it finds the row it updates: a Bible already kept is not counted.
  if not exists (
    select 1 from public.bible_reading_progress
    where user_id = new.user_id and translation_id = new.translation_id
  ) and (select count(*) from public.bible_reading_progress where user_id = new.user_id) >= 200 then
    raise exception 'Too many reading positions.';
  end if;
  return new;
end;
$$;

drop trigger if exists bible_reading_progress_limit on public.bible_reading_progress;
create trigger bible_reading_progress_limit
  before insert on public.bible_reading_progress
  for each row execute function public.bible_limit_reading_progress();

-- For every table: latest change wins, "changed since" reads, and only the owner -------------

do $$
declare
  t text;
begin
  foreach t in array array['bible_highlights', 'bible_bookmarks', 'bible_notes', 'bible_reading_progress'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_keep_latest', t);
    execute format(
      'create trigger %I before insert or update on public.%I for each row execute function public.bible_keep_latest()',
      t || '_keep_latest', t);

    execute format('create index if not exists %I on public.%I (user_id, synced_at)', t || '_synced_idx', t);

    execute format('alter table public.%I enable row level security', t);

    execute format('drop policy if exists "read own" on public.%I', t);
    execute format(
      'create policy "read own" on public.%I for select to authenticated using (user_id = (select auth.uid()))', t);

    execute format('drop policy if exists "add own" on public.%I', t);
    execute format(
      'create policy "add own" on public.%I for insert to authenticated with check (user_id = (select auth.uid()))', t);

    execute format('drop policy if exists "change own" on public.%I', t);
    execute format(
      'create policy "change own" on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    -- No delete: a removed mark is a row with deleted_at, so other devices learn of it.
  end loop;
end;
$$;
