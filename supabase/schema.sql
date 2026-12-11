-- CodeForge – Supabase PostgreSQL-Schema für das spätere Cloud-Sync-Upgrade
-- Alle Tabellen verwenden UUID-Primärschlüssel, Soft-Deletes (is_deleted),
-- Zeitstempel und Row Level Security (RLS) mit InitPlan-Optimierung.

-- ============================================================================
-- Hilfsfunktion für automatische Aktualisierung von updated_at
-- ============================================================================
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 1. profiles – Benutzerprofile & Lernfortschritt-Metadaten
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  display_name text not null default 'Lernende:r',
  avatar_url text,
  bio text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  is_deleted boolean default false not null,
  constraint profiles_user_id_unique unique (user_id)
);

create index if not exists idx_profiles_user_id on public.profiles (user_id);
create index if not exists idx_profiles_updated_at on public.profiles (updated_at);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

alter table public.profiles enable row level security;

create policy "profiles_select_own"
  on public.profiles for select
  using ((select auth.uid()) = user_id);

create policy "profiles_insert_own"
  on public.profiles for insert
  with check ((select auth.uid()) = user_id);

create policy "profiles_update_own"
  on public.profiles for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "profiles_delete_own"
  on public.profiles for delete
  using ((select auth.uid()) = user_id);

-- ============================================================================
-- 2. cards – Eigene & angepasste Karteikarten
-- ============================================================================
create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  client_card_id text not null,
  language text not null check (language in ('javascript', 'html', 'css', 'react', 'typescript')),
  topic text not null,
  title text not null,
  prompt text not null,
  read_aloud text not null,
  why_it_matters text not null,
  syntax text not null,
  answer text not null,
  code_example text not null,
  pitfalls jsonb not null default '[]'::jsonb,
  tags jsonb not null default '[]'::jsonb,
  difficulty smallint not null default 1 check (difficulty between 1 and 3),
  level text not null default 'aspirant' check (level in ('aspirant', 'apprentice', 'adept', 'specialist', 'master', 'grandmaster')),
  doc_url text not null,
  spec_version text not null,
  verified boolean not null default true,
  related_challenge_id text,
  is_custom boolean not null default true,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  is_deleted boolean default false not null,
  constraint cards_user_client_id_unique unique (user_id, client_card_id)
);

create index if not exists idx_cards_user_id on public.cards (user_id);
create index if not exists idx_cards_updated_at on public.cards (updated_at);

drop trigger if exists trg_cards_updated_at on public.cards;
create trigger trg_cards_updated_at
  before update on public.cards
  for each row execute function public.handle_updated_at();

alter table public.cards enable row level security;

create policy "cards_select_own"
  on public.cards for select
  using ((select auth.uid()) = user_id);

create policy "cards_insert_own"
  on public.cards for insert
  with check ((select auth.uid()) = user_id);

create policy "cards_update_own"
  on public.cards for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "cards_delete_own"
  on public.cards for delete
  using ((select auth.uid()) = user_id);

-- ============================================================================
-- 3. card_progress – SM-2 Spaced-Repetition-Lernstand pro Karte
-- ============================================================================
create table if not exists public.card_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  card_id text not null,
  language text not null check (language in ('javascript', 'html', 'css', 'react', 'typescript')),
  repetitions integer not null default 0,
  interval_days integer not null default 0,
  ease_factor numeric(4, 2) not null default 2.50,
  due_date timestamptz not null default now(),
  last_reviewed_at timestamptz,
  lapses integer not null default 0,
  last_rating text check (last_rating in ('again', 'hard', 'good', 'easy')),
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  is_deleted boolean default false not null,
  constraint card_progress_user_card_unique unique (user_id, card_id)
);

create index if not exists idx_card_progress_user_id on public.card_progress (user_id);
create index if not exists idx_card_progress_updated_at on public.card_progress (updated_at);

drop trigger if exists trg_card_progress_updated_at on public.card_progress;
create trigger trg_card_progress_updated_at
  before update on public.card_progress
  for each row execute function public.handle_updated_at();

alter table public.card_progress enable row level security;

create policy "card_progress_select_own"
  on public.card_progress for select
  using ((select auth.uid()) = user_id);

create policy "card_progress_insert_own"
  on public.card_progress for insert
  with check ((select auth.uid()) = user_id);

create policy "card_progress_update_own"
  on public.card_progress for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "card_progress_delete_own"
  on public.card_progress for delete
  using ((select auth.uid()) = user_id);

-- ============================================================================
-- 4. test_attempts – Abgegebene Code-Test-Versuche
-- ============================================================================
create table if not exists public.test_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  challenge_id text not null,
  challenge_title text not null default '',
  language text not null check (language in ('javascript', 'html', 'css', 'react', 'typescript')),
  level text not null default 'aspirant' check (level in ('aspirant', 'apprentice', 'adept', 'specialist', 'master', 'grandmaster')),
  passed boolean not null default false,
  passed_count integer not null default 0,
  total_count integer not null default 0,
  submitted_code text not null,
  results jsonb not null default '[]'::jsonb,
  compile_errors jsonb not null default '[]'::jsonb,
  runtime_error text,
  duration_ms integer not null default 0,
  attempted_at timestamptz not null default now(),
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  is_deleted boolean default false not null
);

create index if not exists idx_test_attempts_user_id on public.test_attempts (user_id);
create index if not exists idx_test_attempts_updated_at on public.test_attempts (updated_at);

drop trigger if exists trg_test_attempts_updated_at on public.test_attempts;
create trigger trg_test_attempts_updated_at
  before update on public.test_attempts
  for each row execute function public.handle_updated_at();

alter table public.test_attempts enable row level security;

create policy "test_attempts_select_own"
  on public.test_attempts for select
  using ((select auth.uid()) = user_id);

create policy "test_attempts_insert_own"
  on public.test_attempts for insert
  with check ((select auth.uid()) = user_id);

create policy "test_attempts_update_own"
  on public.test_attempts for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "test_attempts_delete_own"
  on public.test_attempts for delete
  using ((select auth.uid()) = user_id);

-- ============================================================================
-- 5. daily_activity – Tägliche Lernstatistik & Streak-Heatmap
-- ============================================================================
create table if not exists public.daily_activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  date_key text not null,
  cards_reviewed integer not null default 0,
  cards_again integer not null default 0,
  tests_attempted integer not null default 0,
  tests_passed integer not null default 0,
  study_minutes integer not null default 0,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  is_deleted boolean default false not null,
  constraint daily_activity_user_date_unique unique (user_id, date_key)
);

create index if not exists idx_daily_activity_user_id on public.daily_activity (user_id);
create index if not exists idx_daily_activity_updated_at on public.daily_activity (updated_at);

drop trigger if exists trg_daily_activity_updated_at on public.daily_activity;
create trigger trg_daily_activity_updated_at
  before update on public.daily_activity
  for each row execute function public.handle_updated_at();

alter table public.daily_activity enable row level security;

create policy "daily_activity_select_own"
  on public.daily_activity for select
  using ((select auth.uid()) = user_id);

create policy "daily_activity_insert_own"
  on public.daily_activity for insert
  with check ((select auth.uid()) = user_id);

create policy "daily_activity_update_own"
  on public.daily_activity for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "daily_activity_delete_own"
  on public.daily_activity for delete
  using ((select auth.uid()) = user_id);

-- ============================================================================
-- 6. user_settings – Benutzereinstellungen (Theme, Tagesziel, Sprache)
-- ============================================================================
create table if not exists public.user_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  color_scheme text not null default 'system' check (color_scheme in ('system', 'light', 'dark')),
  daily_goal integer not null default 10 check (daily_goal between 1 and 200),
  preferred_language text not null default 'javascript' check (preferred_language in ('javascript', 'html', 'css', 'react', 'typescript')),
  show_read_aloud boolean not null default true,
  show_hints_automatically boolean not null default false,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  is_deleted boolean default false not null,
  constraint user_settings_user_id_unique unique (user_id)
);

create index if not exists idx_user_settings_user_id on public.user_settings (user_id);
create index if not exists idx_user_settings_updated_at on public.user_settings (updated_at);

drop trigger if exists trg_user_settings_updated_at on public.user_settings;
create trigger trg_user_settings_updated_at
  before update on public.user_settings
  for each row execute function public.handle_updated_at();

alter table public.user_settings enable row level security;

create policy "user_settings_select_own"
  on public.user_settings for select
  using ((select auth.uid()) = user_id);

create policy "user_settings_insert_own"
  on public.user_settings for insert
  with check ((select auth.uid()) = user_id);

create policy "user_settings_update_own"
  on public.user_settings for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "user_settings_delete_own"
  on public.user_settings for delete
  using ((select auth.uid()) = user_id);
