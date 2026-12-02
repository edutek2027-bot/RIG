-- RIG – Read · Inspire · Grow: Supabase schema
-- Run once in the Supabase SQL editor. Every table is protected by Row Level Security:
-- each user can only read and write their own rows.

create table if not exists categories (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null
);

create table if not exists tags (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null
);

create table if not exists sources (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  type text not null default 'book',      -- book, chapter, journal_article, newspaper_article, magazine_article, web_article, essay, religious_text, other
  title text not null,
  authors text not null default '',
  publication text not null default '',  -- newspaper / journal / website / publisher
  published_at text not null default '',
  url text not null default '',
  doi text not null default '',
  isbn text not null default '',
  total_pages integer,
  current_page integer,
  progress_percent integer,
  status text not null default 'to_read', -- to_read, reading, paused, completed, abandoned
  category_id uuid references categories on delete set null,
  cover_url text not null default '',
  started_at text not null default '',
  finished_at text not null default '',
  rating smallint,
  details jsonb not null default '{}',    -- type-specific fields; new source types need no schema change
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists entries (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null default 'thought',   -- thought, quote, question, insight, interpretation
  text text not null,
  location text not null default '',      -- "Stelle"
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists entry_sources (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  entry_id uuid not null references entries on delete cascade,
  source_id uuid not null references sources on delete cascade
);

create table if not exists summaries (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  source_id uuid not null references sources on delete cascade,
  template text not null default 'free',
  title text not null default '',
  scope text not null default 'whole',    -- whole, chapter
  sections jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists collections (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  description text not null default '',
  synthesis_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists collection_items (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  collection_id uuid not null references collections on delete cascade,
  source_id uuid references sources on delete cascade,
  entry_id uuid references entries on delete cascade,
  check ((source_id is null) <> (entry_id is null))
);

create table if not exists taggings (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  tag_id uuid not null references tags on delete cascade,
  source_id uuid references sources on delete cascade,
  entry_id uuid references entries on delete cascade,
  check ((source_id is null) <> (entry_id is null))
);

-- Row Level Security: owner-only access on every table
do $$
declare t text;
begin
  foreach t in array array['categories','tags','sources','entries','entry_sources','summaries','collections','collection_items','taggings'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "owner" on %I', t);
    execute format('create policy "owner" on %I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
    execute format('create index if not exists %I on %I (user_id)', t || '_user_idx', t);
  end loop;
end $$;

-- GDPR: lets a signed-in user delete their own account (all rows cascade).
create or replace function delete_my_account() returns void
language sql security definer set search_path = public as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function delete_my_account() from public, anon;
grant execute on function delete_my_account() to authenticated;
