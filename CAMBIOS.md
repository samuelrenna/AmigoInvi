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
   Abre http://localhost:5173. Con `.env.local` (ver sección 4), la app usa el Supabase real y los grupos se guardan de verdad. Sin ese archivo verás una franja amarilla de aviso: las pantallas se pueden recorrer, pero no se guarda nada.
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

## 4. Fase Supabase — 18/12/2026 (hecha)

### Qué se creó
| Elemento | Valor |
|---|---|
| Proyecto | `amigo-invisible` (ref `lvbswvyipxirflcvdcgc`) |
| Región | Europa, París (`eu-west-3`) |
| Plan | Gratuito ($0/mes). Ojo: se pausa tras ~1 semana sin uso; se reactiva desde el panel sin perder datos. |
| URL de la API | `https://lvbswvyipxirflcvdcgc.supabase.co` |
| Panel | https://supabase.com/dashboard/project/lvbswvyipxirflcvdcgc |

### Cómo se hizo
1. **Proyecto**: se creó desde Claude con el conector de Supabase, en la organización "samuel's projects" (plan Free). El proyecto antiguo `supabase-rose-river` no se tocó y sigue pausado.
2. **Base de datos**: se aplicó `supabase/migrations/001_init.sql` tal cual.
3. **Aviso de seguridad corregido**: Supabase avisaba de que la función del trigger `enforce_max_five_wishes` no tenía `search_path` fijo. Se añadió y aplicó `supabase/migrations/002_fix_function_search_path.sql`. El otro aviso, "RLS activado sin políticas", es intencionado: así nadie puede leer las tablas directamente.
4. **Edge Functions**: se desplegaron las 7 (`create-group`, `join-group`, `get-admin-dashboard`, `update-wishes`, `close-group`, `run-draw`, `get-my-result`) con `verify_jwt = false`, igual que en `supabase/config.toml`. Cada una se subió con los archivos de `_shared/` que importa. `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` las pone Supabase automáticamente.
5. **`.env.local`**: se creó con la URL y la clave **publishable** (`sb_publishable_...`). Es la clave pública pensada para el navegador. Está en `.gitignore` y no se sube a git.

### Cómo se comprobó
- **Prueba de punta a punta** (`tests/e2e/flujo-completo.mjs`): 22 comprobaciones contra las funciones reales, todas correctas:
  - crear grupo y unir 4 personas;
  - rechazo de nombre duplicado, de URL `javascript:`, del 6º deseo, de sorteo sin cerrar, de altas tras cerrar, de doble sorteo y de token falso;
  - el panel del organizador no expone asignaciones;
  - el resultado está oculto antes del sorteo;
  - tras el sorteo nadie se regala a sí mismo, cada persona recibe un solo regalo y no hay parejas A↔B;
  - quien regala ve la lista de deseos de su destinatario.
- **RLS**: leyendo las 5 tablas directamente con la clave pública se obtiene `[]` aunque tengan datos.
- **Frontend**: con `npm run dev` desaparece la franja amarilla. Se creó un grupo desde `/create` y se abrió en `/admin` sin errores en consola.
- Los datos de prueba se borraron después; la base de datos quedó vacía.

### Cómo repetir la prueba de punta a punta
```powershell
npm run test:e2e
```
Crea un grupo llamado "Prueba E2E" en la base de datos real. Puedes borrarlo desde el panel de Supabase (Table Editor → `groups`); al borrarlo se eliminan también sus participantes, deseos y asignaciones.

---

## 5. Seguridad de la base de datos — 18/12/2026

### Cómo está protegida
La web nunca habla directamente con la base de datos. Todo pasa por las 7 Edge Functions, que:
- usan la clave **service_role**, que vive solo en el servidor de Supabase y nunca llega al navegador;
- comprueban el token correspondiente (admin, invitación o participante) antes de hacer nada.

Hay tres capas de protección:
1. **Permisos (migración 003)**: los roles públicos de la API (`anon`, `authenticated`) ya no tienen **ningún** permiso sobre las tablas. Supabase da por defecto todos los permisos, incluido `TRUNCATE` (vaciar una tabla), que RLS no controla; se han retirado. También para las tablas que se creen en el futuro.
2. **RLS activado en las 5 tablas, sin políticas**: aunque alguien recuperara un permiso, RLS deniega todas las filas.
3. **Tokens hasheados**: en `access_tokens` solo se guarda el SHA-256 de cada token. Ni con acceso a la base de datos se pueden obtener los enlaces de los participantes.

### Inyección SQL
Las Edge Functions no construyen SQL con texto. Usan el cliente de Supabase (`.eq()`, `.insert()`…), que envía los valores como parámetros, nunca como código. Además, los tokens se convierten en un hash antes de buscarlos, así que cualquier carácter especial desaparece.

### Pruebas de ataque realizadas (todas bloqueadas)
| Ataque | Resultado |
|---|---|
| Leer las 5 tablas con la clave pública | `permission denied` |
| Insertar un grupo o un token ADMIN falso | `permission denied` |
| Cambiar el estado o el nombre de un grupo real | 0 filas cambiadas; el grupo quedó intacto |
| Borrar los tokens de un grupo real | 0 filas borradas |
| Llamar por RPC a la función del trigger | No expuesta (404) |
| GraphQL | Extensión desactivada |
| Nombre de grupo `x'); DROP TABLE public.groups; --` | Se guarda como texto normal; las tablas siguen intactas |
| Tokens `' OR '1'='1' --`, filtros PostgREST u objetos JSON | 401 "no válido" |
| Buscar claves secretas en la web compilada (`dist/`) | Solo está la clave publicable |

Supabase ya no muestra ningún aviso de seguridad, salvo "RLS activado sin políticas", que es intencionado.

### Riesgos que quedan (no críticos para un MVP)
- **Spam**: cualquiera puede llamar muchas veces a `create-group`, y quien tenga un enlace de invitación puede apuntar muchos nombres. No hay límite de peticiones. Se puede añadir más adelante si hace falta.
- **Quien tenga un enlace, tiene acceso**: los enlaces privados son la "contraseña". Si alguien reenvía su enlace personal, otra persona verá su resultado.
- **Tu cuenta**: la seguridad final depende de las cuentas de Supabase y Vercel. Activa la verificación en dos pasos (2FA) en ambas.

---

## 6. Pendiente (siguiente fase)

### Vercel
1. Subir el repositorio a GitHub.
2. Importarlo en Vercel. `vercel.json` ya configura el build (`npm run build`) y la salida (`dist`).
3. Añadir en Vercel las variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.

### Notas
- `npm audit` avisa de 3 vulnerabilidades, todas en `vitest` (solo pruebas). No forman parte de la web publicada. Se puede actualizar a una versión mayor de vitest más adelante.
- En este equipo no están instalados los programas de línea de comandos de Supabase, Vercel ni Deno. No han hecho falta: Supabase se configuró con el conector desde Claude.
- Si cambias una Edge Function en `supabase/functions/`, hay que volver a desplegarla. Pídeselo a Claude o usa el CLI de Supabase: `supabase functions deploy <nombre>`.
