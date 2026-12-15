# Revisión y puesta en marcha — 15/12/2026

Este documento resume la primera revisión del MVP de Amigo Invisible: qué se probó, qué se corrigió y cómo arrancar el proyecto en local. La conexión con Supabase y el despliegue quedan para la siguiente fase (ver el final).

---

## 1. Qué se probó y resultado

| Prueba | Comando | Resultado antes | Resultado ahora |
|---|---|---|---|
| Instalar dependencias | `npm install` | OK | OK |
| Pruebas unitarias del sorteo | `npm test` | 4/4 OK | 4/4 OK |
| Compilación de producción | `npm run build` | **Fallaba** (3 errores de TypeScript) | OK |
| Servidor local y pantallas | `npm run dev` | — | Las 7 rutas cargan sin errores en consola |

Las rutas comprobadas en el navegador son `/`, `/create`, `/join/:inviteToken`, `/admin`, `/my-wishes`, `/my-result` y `/group-status`. También se comprobó que, al abrir `/my-result#participant_token=...`, el token desaparece de la barra de direcciones tras leerlo.

Sin Supabase configurado, la app muestra una franja amarilla de aviso. Si intentas crear un grupo, sale el mensaje "Supabase no está configurado todavía". Es el comportamiento esperado.

---

## 2. Cambios realizados

### 2.1 Errores que impedían compilar

**`src/vite-env.d.ts` (nuevo)**
- *Problema:* TypeScript no conocía `import.meta.env`, así que `src/lib/supabase.ts` daba error y `npm run build` fallaba.
- *Solución:* añadir el archivo de tipos estándar de Vite (`/// <reference types="vite/client" />`) y declarar `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.

**`src/features/wishes/WishesPage.tsx`**
- *Problema:* la llamada que carga la lista de deseos envía `action: 'list'`, pero el tipo del cuerpo no incluía `action`, así que TypeScript la rechazaba.
- *Solución:* corregir el tipo a `{ participant_token: string; action: 'list' }`.

### 2.2 Errores de funcionamiento

**`src/lib/supabase.ts`: mensajes de error del servidor**
- *Problema:* cuando una Edge Function respondía con error (por ejemplo, 409 "Ya existe un participante con ese nombre en el grupo."), `supabase-js` solo daba el texto genérico *"Edge Function returned a non-2xx status code"*. El usuario nunca veía el motivo real.
- *Solución:* si el error trae la respuesta HTTP original (`error.context`), se lee su JSON y se muestra el campo `error`. Si no se puede leer, se mantiene el mensaje genérico.

**`supabase/functions/update-wishes/index.ts`: validar la URL de los deseos**
- *Problema:* solo el navegador comprobaba que la URL de un deseo empezara por `http://` o `https://`. Llamando a la función directamente se podía guardar cualquier cosa (por ejemplo `javascript:...`), y luego se mostraría como enlace a quien te regala.
- *Solución:* el servidor también valida la URL con `new URL()` y solo acepta `http:` y `https:`. Si no, responde 400. Además, `description` solo se acepta si es texto.

### 2.3 Archivos necesarios para desplegar

**`vercel.json` (nuevo)**
- *Problema:* la app es una SPA con rutas del lado del cliente. En Vercel, abrir directamente un enlace como `/join/abc123` (justo lo que reciben los invitados) daría **404**, porque ese archivo no existe en el servidor.
- *Solución:* una regla `rewrites` que sirve `index.html` en todas las rutas. También añade cabeceras de seguridad básicas: `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff` y `X-Frame-Options: DENY`.

**`supabase/config.toml` (nuevo)**
- *Problema:* por defecto Supabase exige un JWT válido para llamar a las Edge Functions. Las claves nuevas de Supabase (`sb_publishable_...`) no son JWT, así que las llamadas fallarían con 401.
- *Solución:* `verify_jwt = false` para las 7 funciones. No reduce la seguridad, porque cada función ya valida su propio token (admin, invitación o participante) contra la tabla `access_tokens`.

### 2.4 Comodidad en VS Code

**`.vscode/settings.json` y `.vscode/extensions.json` (nuevos)**
- *Problema:* las Edge Functions se ejecutan en **Deno**, no en Node: usan `Deno.serve` e imports desde `https://esm.sh/...`. VS Code las marcaba con errores rojos aunque estuvieran bien.
- *Solución:* activar Deno solo en la carpeta `supabase/functions` y recomendar las extensiones Deno, Tailwind CSS IntelliSense y Vitest. Al abrir el proyecto, VS Code ofrecerá instalarlas.
- `.gitignore` se ajustó para guardar también `.vscode/settings.json` en git.

---

## 3. Cómo arrancar el proyecto en local

Requisitos: Node.js 20 o superior (probado con Node 24.11 y npm 11.6).

1. Abre la carpeta `amigo-invisible` en VS Code. Acepta instalar las extensiones recomendadas.
2. En la terminal de VS Code (`Ctrl + ñ`), instala las dependencias:
   ```powershell
   npm install
   ```
3. Ejecuta las pruebas:
   ```powershell
   npm test
   ```
4. Arranca el servidor de desarrollo:
   ```powershell
   npm run dev
   ```
   Abre http://localhost:5173. Sin Supabase verás la franja amarilla de aviso; las pantallas se pueden recorrer, pero no se guarda nada.
5. Para comprobar que la versión de producción compila:
   ```powershell
   npm run build
   ```
   ```powershell
   npm run preview
   ```

Otros comandos útiles:
- `npm run test:watch`: pruebas en modo vigilancia.
- En VS Code, la pestaña "Testing" (extensión Vitest) permite lanzar las pruebas con un clic.

---

## 4. Pendiente (siguiente fase)

### Supabase
1. Crear un proyecto en Supabase.
2. Ejecutar `supabase/migrations/001_init.sql` (SQL Editor o CLI).
3. Desplegar las 7 Edge Functions: `create-group`, `join-group`, `get-admin-dashboard`, `update-wishes`, `close-group`, `run-draw` y `get-my-result`. `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` las inyecta Supabase automáticamente en las funciones; no hay que configurarlas a mano.
4. Copiar `.env.example` a `.env.local` y rellenar `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (la clave anon o la publishable, nunca la service role).
5. Probar el flujo completo en local: crear grupo → unirse con 3 nombres → añadir deseos → cerrar → sortear → ver resultado.

### Vercel
1. Subir el repositorio a GitHub.
2. Importarlo en Vercel. `vercel.json` ya configura el build (`npm run build`) y la salida (`dist`).
3. Añadir en Vercel las variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.

### Notas
- `npm audit` avisa de 3 vulnerabilidades, todas en `vitest` (solo pruebas). No forman parte de la web publicada. Se puede actualizar a una versión mayor de vitest más adelante.
- En este equipo no están instalados los programas de línea de comandos de Supabase, Vercel ni Deno. Para la fase de Supabase no hacen falta si se hace desde el panel web o desde Claude.
