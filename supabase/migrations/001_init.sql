-- Amigo Invisible MVP - Esquema inicial y seguridad base

create extension if not exists pgcrypto;

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) > 0 and char_length(name) <= 120),
  description text check (description is null or char_length(description) <= 500),
  status text not null default 'OPEN' check (status in ('OPEN', 'CLOSED', 'DRAWN', 'CANCELLED')),
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  drawn_at timestamptz,
  cancelled_at timestamptz
);

create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) > 0 and char_length(display_name) <= 60),
  normalized_name text not null,
  created_at timestamptz not null default now(),
  constraint participants_unique_normalized_name_per_group unique (group_id, normalized_name)
);

create index if not exists idx_participants_group_id on public.participants(group_id);

create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0 and char_length(title) <= 120),
  description text check (description is null or char_length(description) <= 250),
  url text check (url is null or char_length(url) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_wishes_participant_id on public.wishes(participant_id);

create or replace function public.enforce_max_five_wishes()
returns trigger
language plpgsql
as $$
declare
  current_count int;
begin
  select count(*) into current_count
  from public.wishes
  where participant_id = new.participant_id;

  if current_count >= 5 then
    raise exception 'MAX_WISHES_REACHED: Each participant can have at most 5 wishes';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_max_five_wishes on public.wishes;
create trigger trg_enforce_max_five_wishes
before insert on public.wishes
for each row
execute function public.enforce_max_five_wishes();

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  giver_id uuid not null references public.participants(id) on delete cascade,
  receiver_id uuid not null references public.participants(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint assignments_no_self check (giver_id <> receiver_id),
  constraint assignments_unique_giver unique (group_id, giver_id),
  constraint assignments_unique_receiver unique (group_id, receiver_id)
);

create index if not exists idx_assignments_group_id on public.assignments(group_id);

create table if not exists public.access_tokens (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  participant_id uuid references public.participants(id) on delete cascade,
  token_hash text not null unique,
  role text not null check (role in ('ADMIN', 'INVITE', 'PARTICIPANT')),
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  expires_at timestamptz
);

create index if not exists idx_access_tokens_group_id on public.access_tokens(group_id);
create index if not exists idx_access_tokens_hash on public.access_tokens(token_hash);

-- Activar Row Level Security en todas las tablas y denegar acceso directo por defecto
alter table public.groups enable row level security;
alter table public.participants enable row level security;
alter table public.wishes enable row level security;
alter table public.assignments enable row level security;
alter table public.access_tokens enable row level security;
