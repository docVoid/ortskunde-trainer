create table catalogs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  region text not null,
  publisher text not null,
  visibility text not null default 'private' check (visibility in ('private', 'public')),
  publication_requested_at timestamptz,
  member_code_hash text not null,
  member_access_generation integer not null default 1,
  editor_code_hash text not null,
  rights_confirmed_at timestamptz not null,
  current_version integer not null default 1,
  entry_count integer not null,
  byte_size integer not null,
  bounds double precision[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index catalogs_visibility on catalogs (visibility);

create table catalog_versions (
  catalog_id uuid not null references catalogs (id) on delete cascade,
  version integer not null,
  data jsonb not null,
  byte_size integer not null,
  change_note text,
  created_at timestamptz not null default now(),
  primary key (catalog_id, version)
);

create table sessions (
  token_hash text primary key,
  role text not null check (role in ('admin', 'editor')),
  catalog_id uuid references catalogs (id) on delete cascade,
  expires_at timestamptz not null,
  check ((role = 'editor') = (catalog_id is not null))
);

create index sessions_expires_at on sessions (expires_at);

create table failed_attempts (
  scope_key text primary key,
  failure_count integer not null,
  window_started_at timestamptz not null,
  locked_until timestamptz
);
