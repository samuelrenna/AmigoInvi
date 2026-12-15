# Amigo Invisible (MVP)

Aplicación web responsive para organizar sorteos de Amigo Invisible sin cuentas tradicionales, con tokens hasheados en base de datos, validación en servidor mediante Supabase Edge Functions, RLS habilitada y algoritmo de sorteo biyectivo sin autorregalos ni intercambios mutuos.

## Desarrollo local

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Pruebas unitarias

```bash
npm test
```

## Supabase y despliegue

1. Crea un proyecto en Supabase y ejecuta `supabase/migrations/001_init.sql`.
2. Configura `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` en los secretos de las Edge Functions.
3. Despliega las Edge Functions (`create-group`, `join-group`, `get-admin-dashboard`, `update-wishes`, `close-group`, `run-draw`, `get-my-result`).
4. Despliega el frontend en Vercel con `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
