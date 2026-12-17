-- Defensa en profundidad: la app solo accede a la base de datos desde las Edge Functions
-- (rol service_role). Los roles públicos de la API (anon = visitante con la clave pública,
-- authenticated = usuario con sesión) no necesitan ningún permiso sobre estas tablas.
-- RLS ya bloquea SELECT/INSERT/UPDATE/DELETE, pero no cubre TRUNCATE ni REFERENCES.

revoke all on table
  public.groups,
  public.participants,
  public.wishes,
  public.assignments,
  public.access_tokens
from anon, authenticated;

revoke execute on function public.enforce_max_five_wishes() from public, anon, authenticated;

-- Que las tablas y funciones que se creen en el futuro en "public" tampoco den permisos
-- automáticamente a los roles públicos.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from public, anon, authenticated;
