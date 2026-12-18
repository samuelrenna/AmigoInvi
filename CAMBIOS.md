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
La prueba cambió con las cuentas de usuario: ver la sección 6.

---

## 5. Seguridad de la base de datos — 18/12/2026

> Esta sección describe la versión **con tokens** (sin cuentas). Las capas 1 y 2 y la protección contra inyección SQL siguen igual; lo que cambió con las cuentas está en la sección 6.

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

## 6. Cuentas de usuario — 18/12/2026 (rama `feature/cuentas-usuario`)

### Qué cambia para quien usa la web
- Cada persona tiene una **cuenta** (email y contraseña). Desde "Mis sorteos" ve los sorteos que organiza y en los que participa.
- **Crear sorteo**: con la casilla "Participo yo también" (marcada por defecto). Si la desmarcas, solo organizas.
- **Invitar**: el organizador copia el **enlace de invitación** desde la página del sorteo y lo comparte. Solo él lo ve, y puede **crear un enlace nuevo**, que anula el anterior.
- **Unirse**: quien abre el enlace ve el nombre del sorteo y quién lo organiza.
  - Si no tiene cuenta, la crea (o inicia sesión) y **queda unido al sorteo automáticamente**.
  - Si ya hay alguien con su mismo nombre en ese sorteo, se le pide otro nombre visible.
  - Desde ese momento es un usuario completo: puede crear sus propios sorteos e invitar a otros.
- **El organizador puede**:
  - editar el nombre y la descripción;
  - quitar participantes (con inscripciones abiertas);
  - cerrar y reabrir inscripciones;
  - cancelar o borrar el sorteo;
  - realizar el sorteo (pide confirmación).
- **Privacidad**: igual que antes. Cada persona ve solo a quién regala. El organizador tampoco ve las asignaciones.

### Cómo se hizo
- **Base de datos** (`supabase/migrations/004_user_accounts.sql`, aplicada):
  - tabla nueva `profiles` (nombre visible), que se rellena sola al registrarse gracias a un trigger sobre `auth.users`;
  - `groups` gana `owner_id` (dueño) e `invite_token` (enlace secreto de 48 caracteres, único);
  - `participants` gana `user_id`, y una persona solo puede estar una vez por sorteo;
  - se borró `access_tokens`: ya no hay tokens de organizador ni de participante.
- **Edge Functions**: las 7 antiguas se sustituyeron por 4 nuevas. Todas comprueban la sesión del usuario (el JWT de Supabase Auth) en el servidor:

| Función | Acciones |
|---|---|
| `groups` | `create`, `list_mine`, `get` (detalle según el papel de cada uno) |
| `invites` | `preview` (sin sesión), `join` |
| `group-admin` | `update`, `remove_participant`, `close`, `reopen`, `cancel`, `delete`, `regenerate_invite`, `draw`. Solo el organizador |
| `wishes` | `create`, `delete`. Solo el propio participante |

  El código común está en `supabase/functions/_shared/` (`common.ts`, `auth.ts`, `groups.ts`). El algoritmo del sorteo (`drawAlgorithm.ts`) no ha cambiado.
- Las 7 funciones antiguas siguen existiendo en Supabase, pero ahora solo responden "410 retirada". El conector no puede borrarlas. Puedes eliminarlas en **Edge Functions** del panel: `create-group`, `join-group`, `get-admin-dashboard`, `update-wishes`, `close-group`, `run-draw` y `get-my-result`.
- **Frontend**:
  - `src/lib/auth.tsx` gestiona la sesión: entrar, registrarse, salir, y rutas que exigen sesión;
  - páginas nuevas: `/login`, `/register`, `/dashboard`, `/groups/:id` (participantes, mis deseos, mi resultado y panel del organizador) y `/join/:enlace`;
  - las páginas antiguas `/admin`, `/my-wishes` y `/my-result` redirigen a "Mis sorteos".

### Seguridad con cuentas
- La web sigue sin tocar las tablas: todo pasa por las Edge Functions. Con la sesión de un usuario, leer o escribir tablas directamente da `permission denied`.
- Cada acción comprueba en el servidor quién eres:
  - quien no es organizador recibe 403;
  - quien no es miembro del sorteo recibe 404, para no revelar que el sorteo existe;
  - sin sesión, 401.
- El enlace de invitación solo sirve para **unirse**. Quien lo tiene no ve deseos ni resultados hasta que entra con su cuenta.
- Las redirecciones después de iniciar sesión solo van a rutas internas de la web.

### Cómo se comprobó
- `npm test` (4/4), `npm run build` y comprobación de tipos de las Edge Functions: sin errores.
- **Prueba de punta a punta** (`npm run test:e2e`): **58 de 58 comprobaciones correctas** contra el Supabase real. Cubre:
  - 401 sin sesión;
  - crear, invitar y unirse, incluido el choque de nombres;
  - 403 y 404 por permisos;
  - deseos: máximo 5, URL `javascript:` rechazada, texto con SQL guardado como texto;
  - editar, cerrar, reabrir y regenerar el enlace;
  - sorteo sin autorregalos ni parejas recíprocas;
  - que el organizador no recibe asignaciones;
  - acceso directo a tablas bloqueado;
  - borrado.
- **En el navegador**:
  - Ana entra y crea un sorteo;
  - se abre el enlace sin sesión, se pulsa "Ya tengo cuenta" y se entra como Bruno, que vuelve solo al sorteo ya unido;
  - Bruno añade un deseo;
  - Ana cierra inscripciones y sortea;
  - cada uno ve solo su resultado. Sin errores en consola.
- Avisos de seguridad de Supabase: el de siempre ("RLS sin políticas", intencionado) y uno nuevo de Auth, "Leaked password protection" (ver abajo).
- Los usuarios y sorteos de prueba se borraron; la base de datos quedó vacía.

### Cómo repetir la prueba de punta a punta
1. Crea los usuarios de prueba: copia `tests/e2e/seed-users.sql` en el **SQL Editor** de Supabase y ejecútalo. Crea 5 cuentas `e2e-…@amigo-invisible.test`, ya confirmadas, sin enviar correos.
2. Ejecuta la prueba:
   ```powershell
   npm run test:e2e
   ```
   Al terminar, borra el sorteo que crea.
3. Borra los usuarios de prueba en el SQL Editor:
   ```sql
   delete from auth.users where email like 'e2e-%@amigo-invisible.test';
   ```

### Pasos manuales en el panel de Supabase
- **Hecho (18/12/2026): "Confirm email" desactivado** en [Authentication → Sign In / Providers → Email](https://supabase.com/dashboard/project/lvbswvyipxirflcvdcgc/auth/providers). Es imprescindible: el plan gratuito solo envía correos a los miembros del equipo de Supabase, así que con la confirmación activada nadie más podría terminar el registro. Comprobado: registrarse ya devuelve la sesión al momento.
- Opcional: activar **"Leaked password protection"**, que impide usar contraseñas filtradas en internet. Está en la configuración de contraseñas de Auth y puede requerir un plan de pago.
- Recomendado: subir la **longitud mínima de contraseña a 8 o más** en Authentication → Providers → Email. La web ya exige 8, pero quien llame directamente a Supabase podría usar 6, el mínimo por defecto.
- Añadir la URL pública en **Authentication → URL Configuration** (ver sección 7).

---

## 7. Publicación — 18/12/2026 (hecha)

### Dónde está
- **Web**: https://amigoinvi.vercel.app (proyecto `amigoinvi` en Vercel).
- **Código**: https://github.com/samuelrenna/AmigoInvi, rama `main`. Vercel está conectado al repositorio: **cada `git push` a `main` publica la web sola**.

### Cómo se hizo
1. Antes de subir el código se limpió el historial: sin firmas de asistente en los commits y sin la contraseña de prueba antigua. Se comprobó que en todo el historial no hay ninguna clave ni ningún `.env`.
2. Se subió `main` a GitHub. En este PC, Git usa el almacén de certificados de Windows (`http.sslBackend=schannel`, solo en este repositorio), porque el de Git Bash no reconocía el certificado de GitHub.
3. El repositorio se importó desde vercel.com. El conector de Vercel de Claude no tiene permiso para crear proyectos ni leer variables en tu equipo.
4. Variables en Vercel (Production y Preview), **solo estas dos**:
   - `VITE_SUPABASE_URL`;
   - `VITE_SUPABASE_ANON_KEY` (la clave *publicable*).

   Son públicas por diseño, porque van dentro de la web. Vercel muestra un aviso amarillo para las variables `VITE_`: es normal.
5. **No** se añadió la integración "Supabase" que ofrece Vercel. Crearía otra base de datos y metería claves secretas (`service_role`, conexión a Postgres) en el proyecto.

### Seguridad del despliegue
- `.vercelignore` impide que lleguen a Vercel `.env*`, `supabase/`, `tests/` y la documentación. Se ve en el log del build: "Removed 19 ignored files".
- Comprobado en la web publicada:
  - el JavaScript contiene la URL y la clave publicable, y **ninguna clave secreta**;
  - las direcciones `/.env.local`, `/supabase/...` y `/tests/...` no exponen nada: solo devuelven la página de la web;
  - las cabeceras `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff` y `Referrer-Policy: no-referrer` están activas;
  - la web habla con las Edge Functions desde el dominio público: un enlace de invitación inventado devuelve "no válido", como debe.

### Recordatorios
- Si alguna vez añades una variable a Vercel, **nunca** pongas la `service_role` ni nada que empiece por `sb_secret_` en una variable `VITE_`: se publicaría.
- Si cambias las variables en Vercel, hay que volver a desplegar (Deployments → ⋯ → Redeploy).
- Paso manual pendiente en Supabase: **Authentication → URL Configuration → Site URL** = `https://amigoinvi.vercel.app`.

---

## 8. Pendiente (siguiente fase)

### Cuentas
- Recuperar contraseña ("He olvidado mi contraseña"), confirmación de email y avisos por correo necesitan un servicio de correo propio, por ejemplo Resend, configurado como SMTP en Supabase.
- Límite de peticiones contra el spam de registros y de sorteos.

### Notas
- `npm audit` avisa de 3 vulnerabilidades, todas en `vitest` (solo pruebas). No forman parte de la web publicada. Se puede actualizar a una versión mayor de vitest más adelante.
- En este equipo no están instalados los programas de línea de comandos de Supabase, Vercel ni Deno. No han hecho falta: Supabase se configuró con el conector desde Claude.
- Si cambias una Edge Function en `supabase/functions/`, hay que volver a desplegarla. Pídeselo a Claude o usa el CLI de Supabase: `supabase functions deploy <nombre>`.
