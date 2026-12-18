# Amigo Invisible

Aplicación web responsive para organizar sorteos de Amigo Invisible con **cuentas de usuario** (Supabase Auth, email y contraseña).

Cada persona puede:
- crear sorteos;
- invitar con un enlace secreto (solo el organizador lo ve);
- unirse a sorteos;
- añadir hasta 5 deseos;
- ver a quién le regala.

El organizador nunca ve las asignaciones. El sorteo se hace en el servidor (Edge Functions), sin autorregalos ni parejas recíprocas. El navegador no tiene acceso directo a las tablas.

## Desarrollo local

```bash
npm install
cp .env.example .env.local   # rellena VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY
npm run dev
```

## Pruebas

```bash
npm test            # pruebas unitarias del algoritmo del sorteo
npm run test:e2e    # punta a punta contra Supabase (antes: tests/e2e/seed-users.sql)
```

## Supabase

1. Ejecuta las migraciones de `supabase/migrations/` en orden (`001` a `004`).
2. Despliega las Edge Functions `groups`, `invites`, `group-admin` y `wishes`, todas con `verify_jwt = false`, porque la sesión se valida dentro de cada función.
3. En Authentication → Providers → Email, desactiva "Confirm email", salvo que configures un SMTP propio.

## Despliegue

Frontend en Vercel con las variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`. `vercel.json` ya incluye la configuración.

Más detalle en [CAMBIOS.md](CAMBIOS.md).
