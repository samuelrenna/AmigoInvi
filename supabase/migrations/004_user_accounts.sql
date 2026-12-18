-- Amigo Invisible: cuentas de usuario con Supabase Auth.
-- Sustituye los tokens de organizador/participante por la sesión del usuario.
-- Solo queda un enlace secreto de invitación por sorteo (groups.invite_token).
-- Las tablas deben estar vacías: este cambio no migra datos antiguos.

do $$
begin
  if exists (select 1 from public.groups) then
    raise exception 'La migración 004 requiere que public.groups esté vacía';
  end if;
end;
$$;

-- 1. Perfiles: un registro por usuario de Supabase Auth
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) > 0 and char_length(display_name) <= 60),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Crea el perfil automáticamente al registrarse, con el nombre enviado en el alta
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  v_name := left(trim(regexp_replace(coalesce(new.raw_user_meta_data ->> 'display_name', ''), '\s+', ' ', 'g')), 60);
  if v_name = '' then
    v_name := left(split_part(coalesce(new.email, ''), '@', 1), 60);
  end if;
  if v_name = '' then
    v_name := 'Usuario';
  end if;

  insert into public.profiles (id, display_name)
  values (new.id, v_name)
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

-- Perfiles para usuarios que ya existieran antes de esta migración
insert into public.profiles (id, display_name)
select u.id, coalesce(nullif(left(trim(u.raw_user_meta_data ->> 'display_name'), 60), ''), nullif(left(split_part(coalesce(u.email, ''), '@', 1), 60), ''), 'Usuario')
from auth.users u
on conflict (id) do nothing;

-- 2. Los tokens por grupo/participante desaparecen
drop table if exists public.access_tokens;

-- 3. Cada sorteo tiene un organizador y un enlace de invitación regenerable
alter table public.groups add column if not exists owner_id uuid references auth.users(id) on delete cascade;
alter table public.groups add column if not exists invite_token text;
alter table public.groups alter column owner_id set not null;
alter table public.groups alter column invite_token set not null;
alter table public.groups drop constraint if exists groups_invite_token_unique;
alter table public.groups add constraint groups_invite_token_unique unique (invite_token);
alter table public.groups drop constraint if exists groups_invite_token_length;
alter table public.groups add constraint groups_invite_token_length check (char_length(invite_token) >= 32);
create index if not exists idx_groups_owner_id on public.groups(owner_id);

-- 4. Cada participante es un usuario; un usuario solo puede estar una vez en cada sorteo
alter table public.participants add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table public.participants alter column user_id set not null;
alter table public.participants drop constraint if exists participants_unique_user_per_group;
alter table public.participants add constraint participants_unique_user_per_group unique (group_id, user_id);
create index if not exists idx_participants_user_id on public.participants(user_id);

-- 5. Mismo modelo de seguridad que la migración 003: solo las Edge Functions (service_role)
-- acceden a las tablas. RLS activado sin políticas y sin permisos para los roles públicos.
revoke all on table
  public.profiles,
  public.groups,
  public.participants,
  public.wishes,
  public.assignments
from anon, authenticated;
