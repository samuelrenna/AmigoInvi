-- Usuarios de prueba para tests/e2e/flujo-completo.mjs (ya confirmados, no se envía ningún correo).
-- 1. En la variable pw de abajo, pon una contraseña larga y aleatoria (no la guardes en el repo).
-- 2. Ejecuta esto en el SQL Editor de Supabase.
-- 3. Lanza la prueba con esa contraseña:  $env:E2E_PASSWORD = "..."; npm run test:e2e
-- 4. BORRA los usuarios al terminar (no dejes cuentas de prueba vivas):
--   delete from auth.users where email like 'e2e-%@amigo-invisible.test';
do $$
declare
  u record;
  new_id uuid;
  pw text := 'CAMBIA_ESTA_CONTRASENA';  -- pon aquí una contraseña larga y aleatoria
begin
  if pw = 'CAMBIA_ESTA_CONTRASENA' or length(pw) < 16 then
    raise exception 'Cambia la contraseña de prueba (mínimo 16 caracteres) antes de ejecutar este script.';
  end if;
  for u in
    select * from (values
      ('e2e-ana@amigo-invisible.test', 'Ana'),
      ('e2e-bruno@amigo-invisible.test', 'Bruno'),
      ('e2e-carla@amigo-invisible.test', 'Carla'),
      ('e2e-ana2@amigo-invisible.test', 'Ana'),
      ('e2e-eva@amigo-invisible.test', 'Eva')
    ) as t(email, display_name)
  loop
    if exists (select 1 from auth.users where email = u.email) then
      continue;
    end if;
    new_id := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', new_id, 'authenticated', 'authenticated', u.email,
      extensions.crypt(pw, extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('display_name', u.display_name), now(), now(),
      '', '', '', ''
    );
    insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      new_id::text, new_id,
      jsonb_build_object('sub', new_id::text, 'email', u.email, 'email_verified', true),
      'email', now(), now(), now()
    );
  end loop;
end $$;
