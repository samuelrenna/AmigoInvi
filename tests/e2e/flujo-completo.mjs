// Prueba end-to-end contra el Supabase real (cuentas de usuario).
// Requisitos:
//   1. .env.local con VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.
//   2. Usuarios de prueba creados con tests/e2e/seed-users.sql.
// Uso: npm run test:e2e
// Al terminar borra el sorteo que crea; los usuarios de prueba se borran con el SQL indicado en seed-users.sql.
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const env = Object.fromEntries(
  readFileSync(new URL('../../.env.local', import.meta.url), 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()])
);
const URL_ = env.VITE_SUPABASE_URL;
const KEY = env.VITE_SUPABASE_ANON_KEY;
// La contraseña de las cuentas de prueba no se guarda en el repositorio: pásala por variable de entorno
// (la misma que pusiste en seed-users.sql).
const PASSWORD = process.env.E2E_PASSWORD;
if (!PASSWORD) {
  console.error('Falta E2E_PASSWORD. Ejemplo (PowerShell): $env:E2E_PASSWORD = "tu-contraseña"; npm run test:e2e');
  process.exit(1);
}

let passed = 0;
let failed = 0;
function check(label, condition, extra = '') {
  if (condition) {
    passed++;
    console.log(`  ✔ ${label}`);
  } else {
    failed++;
    console.log(`  ✘ ${label} ${extra}`);
  }
}

function newClient() {
  return createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function call(client, fn, body) {
  const { data, error } = await client.functions.invoke(fn, { body });
  if (!error) return { status: 200, data };
  const res = error.context;
  let payload = {};
  try {
    payload = await res.clone().json();
  } catch {
    // sin cuerpo JSON
  }
  return { status: res?.status ?? 0, error: payload.error ?? error.message, code: payload.code };
}

async function login(email) {
  const client = newClient();
  const { data, error } = await client.auth.signInWithPassword({ email, password: PASSWORD });
  if (error || !data.session) {
    throw new Error(`No se pudo iniciar sesión con ${email}: ${error?.message}. ¿Ejecutaste tests/e2e/seed-users.sql?`);
  }
  return client;
}

let groupId = null;
let ana = null;

try {
  console.log('\n1. Sesiones');
  ana = await login('e2e-ana@amigo-invisible.test');
  const bruno = await login('e2e-bruno@amigo-invisible.test');
  const carla = await login('e2e-carla@amigo-invisible.test');
  const ana2 = await login('e2e-ana2@amigo-invisible.test');
  const eva = await login('e2e-eva@amigo-invisible.test');
  const anon = newClient();
  check('5 usuarios inician sesión', true);

  const noAuth = await call(anon, 'groups', { action: 'list_mine' });
  check('Sin sesión → 401', noAuth.status === 401 && noAuth.code === 'UNAUTHENTICATED', JSON.stringify(noAuth));

  console.log('\n2. Crear sorteo e invitación');
  const created = await call(ana, 'groups', { action: 'create', name: 'E2E Navidad', description: 'Prueba', participate: true });
  groupId = created.data?.group_id;
  check('Ana crea el sorteo participando', created.status === 200 && Boolean(groupId), JSON.stringify(created));

  const anaView = await call(ana, 'groups', { action: 'get', group_id: groupId });
  const invite = anaView.data?.admin?.invite_token;
  check('Ana ve el enlace de invitación (organizadora)', typeof invite === 'string' && invite.length >= 32);
  check('Ana ya figura como participante', anaView.data?.participant_count === 1 && anaView.data?.me?.display_name === 'Ana');

  const preview = await call(anon, 'invites', { action: 'preview', invite_token: invite });
  check(
    'Vista previa sin sesión: nombre y organizadora, sin id',
    preview.data?.group_name === 'E2E Navidad' && preview.data?.owner_name === 'Ana' && preview.data?.group_id === null,
    JSON.stringify(preview)
  );
  const badInvite = await call(anon, 'invites', { action: 'preview', invite_token: 'f'.repeat(48) });
  check('Invitación inventada → 404', badInvite.status === 404 && badInvite.code === 'INVALID_INVITE');
  const joinNoAuth = await call(anon, 'invites', { action: 'join', invite_token: invite });
  check('Unirse sin sesión → 401', joinNoAuth.status === 401);

  console.log('\n3. Unirse con el enlace');
  for (const [name, client] of [['Bruno', bruno], ['Carla', carla], ['Eva', eva]]) {
    const r = await call(client, 'invites', { action: 'join', invite_token: invite });
    check(`${name} se une`, r.status === 200 && r.data?.group_id === groupId && r.data?.already_member === false, JSON.stringify(r));
  }
  const again = await call(bruno, 'invites', { action: 'join', invite_token: invite });
  check('Unirse dos veces no duplica', again.status === 200 && again.data?.already_member === true);

  const clash = await call(ana2, 'invites', { action: 'join', invite_token: invite });
  check('Otra "Ana" → NAME_TAKEN', clash.status === 409 && clash.code === 'NAME_TAKEN', JSON.stringify(clash));
  const renamed = await call(ana2, 'invites', { action: 'join', invite_token: invite, display_name: 'Ana D.' });
  check('Se une con otro nombre visible', renamed.status === 200);

  const list = await call(bruno, 'groups', { action: 'list_mine' });
  const item = list.data?.groups?.find((g) => g.id === groupId);
  check('Bruno ve el sorteo en "mis sorteos"', item && item.is_owner === false && item.is_participant === true);

  console.log('\n4. Permisos');
  const brunoView = await call(bruno, 'groups', { action: 'get', group_id: groupId });
  check('Un participante no recibe datos de gestión ni enlace', brunoView.status === 200 && brunoView.data?.admin === null);
  for (const action of ['close', 'draw', 'update', 'regenerate_invite', 'delete']) {
    const r = await call(bruno, 'group-admin', { action, group_id: groupId, name: 'Hackeado' });
    check(`Participante no puede "${action}" → 403`, r.status === 403, JSON.stringify(r));
  }
  const outsider = newClient();
  // Eva sale del sorteo (la quita Ana) y pasa a ser ajena
  const evaPid = brunoView.data?.participants?.find((p) => p.display_name === 'Eva')?.id;
  const removed = await call(ana, 'group-admin', { action: 'remove_participant', group_id: groupId, participant_id: evaPid });
  check('Ana quita a Eva', removed.status === 200, JSON.stringify(removed));
  const evaView = await call(eva, 'groups', { action: 'get', group_id: groupId });
  check('Eva ya no puede ver el sorteo → 404', evaView.status === 404);
  const evaAdmin = await call(eva, 'group-admin', { action: 'close', group_id: groupId });
  check('Ajena no puede gestionar → 404', evaAdmin.status === 404);
  const evaWish = await call(eva, 'wishes', { action: 'create', group_id: groupId, wish: { title: 'x' } });
  check('Ajena no puede añadir deseos → 404', evaWish.status === 404);
  void outsider;

  console.log('\n5. Deseos');
  let wishRes;
  for (let i = 1; i <= 5; i++) {
    wishRes = await call(bruno, 'wishes', {
      action: 'create',
      group_id: groupId,
      wish: { title: `Deseo ${i}`, url: i === 1 ? 'https://ejemplo.com/libro' : undefined },
    });
  }
  check('Bruno añade 5 deseos', wishRes.status === 200 && wishRes.data?.wishes?.length === 5);
  const sixth = await call(bruno, 'wishes', { action: 'create', group_id: groupId, wish: { title: 'Sexto' } });
  check('El sexto se rechaza', sixth.status === 409 && sixth.code === 'MAX_WISHES', JSON.stringify(sixth));
  const jsUrl = await call(carla, 'wishes', { action: 'create', group_id: groupId, wish: { title: 'x', url: 'javascript:alert(1)' } });
  check('URL javascript: rechazada', jsUrl.status === 400);
  const sqli = await call(carla, 'wishes', { action: 'create', group_id: groupId, wish: { title: "'); drop table wishes; --" } });
  check('Texto con SQL se guarda como texto', sqli.status === 200 && sqli.data?.wishes?.[0]?.title.includes('drop table'));
  const delWish = await call(carla, 'wishes', { action: 'delete', group_id: groupId, wish_id: sqli.data?.wishes?.[0]?.id });
  check('Carla borra su deseo', delWish.status === 200 && delWish.data?.wishes?.length === 0);
  const brunoWishId = wishRes.data?.wishes?.[0]?.id;
  await call(carla, 'wishes', { action: 'delete', group_id: groupId, wish_id: brunoWishId });
  const brunoAfter = await call(bruno, 'groups', { action: 'get', group_id: groupId });
  check('Nadie puede borrar deseos ajenos', brunoAfter.data?.me?.wishes?.length === 5);

  console.log('\n6. Gestión del organizador');
  const upd = await call(ana, 'group-admin', { action: 'update', group_id: groupId, name: 'E2E Navidad 2026', description: '20 €' });
  check('Ana edita nombre y descripción', upd.status === 200);
  const drawOpen = await call(ana, 'group-admin', { action: 'draw', group_id: groupId });
  check('No se sortea con inscripciones abiertas', drawOpen.status === 409);
  const close1 = await call(ana, 'group-admin', { action: 'close', group_id: groupId });
  check('Ana cierra inscripciones', close1.status === 200);
  const lateWish = await call(carla, 'wishes', { action: 'create', group_id: groupId, wish: { title: 'Tarde' } });
  check('Con inscripciones cerradas no se añaden deseos', lateWish.status === 409);
  const lateJoin = await call(eva, 'invites', { action: 'join', invite_token: invite });
  check('Con inscripciones cerradas nadie se une', lateJoin.status === 409 && lateJoin.code === 'NOT_OPEN');
  const reopen = await call(ana, 'group-admin', { action: 'reopen', group_id: groupId });
  check('Ana reabre inscripciones', reopen.status === 200);
  const regen = await call(ana, 'group-admin', { action: 'regenerate_invite', group_id: groupId });
  check('Ana crea un enlace nuevo', regen.status === 200 && regen.data?.invite_token && regen.data.invite_token !== invite);
  const oldInvite = await call(anon, 'invites', { action: 'preview', invite_token: invite });
  check('El enlace anterior deja de funcionar', oldInvite.status === 404);
  const close2 = await call(ana, 'group-admin', { action: 'close', group_id: groupId });
  check('Ana vuelve a cerrar', close2.status === 200);

  console.log('\n7. Sorteo y resultados');
  const draw = await call(ana, 'group-admin', { action: 'draw', group_id: groupId });
  check('Ana realiza el sorteo (4 participantes)', draw.status === 200 && draw.data?.participant_count === 4, JSON.stringify(draw));
  const draw2 = await call(ana, 'group-admin', { action: 'draw', group_id: groupId });
  check('No se puede sortear dos veces', draw2.status === 409);

  const members = [['Ana', ana], ['Bruno', bruno], ['Carla', carla], ['Ana D.', ana2]];
  const giverToReceiver = new Map();
  for (const [name, client] of members) {
    const v = await call(client, 'groups', { action: 'get', group_id: groupId });
    const receiver = v.data?.result?.receiver_name;
    giverToReceiver.set(name, receiver);
    check(`${name} ve su resultado y no es él/ella`, typeof receiver === 'string' && receiver !== name);
    if (name === 'Ana') {
      const raw = JSON.stringify(v.data);
      check('La organizadora no recibe asignaciones ajenas', !raw.includes('giver') && !raw.includes('receiver_id') && !raw.includes('assignments'));
    }
  }
  const receivers = new Set(giverToReceiver.values());
  check('Cada persona recibe exactamente un regalo', receivers.size === 4);
  const mutual = [...giverToReceiver].some(([g, r]) => giverToReceiver.get(r) === g);
  check('Sin parejas recíprocas', !mutual);
  const toBruno = [...giverToReceiver].find(([, r]) => r === 'Bruno')?.[0];
  const brunoGiverClient = members.find(([n]) => n === toBruno)?.[1];
  const giverView = await call(brunoGiverClient, 'groups', { action: 'get', group_id: groupId });
  check('Quien regala a Bruno ve sus 5 deseos', giverView.data?.result?.receiver_wishes?.length === 5);

  console.log('\n8. Acceso directo a la base de datos con sesión de usuario');
  for (const table of ['groups', 'participants', 'assignments', 'wishes', 'profiles']) {
    const { data, error } = await bruno.from(table).select('*').limit(1);
    check(`Leer "${table}" directamente está bloqueado`, Boolean(error) && !data, error ? '' : JSON.stringify(data));
  }
  const { error: insErr } = await bruno.from('assignments').insert({ group_id: groupId, giver_id: groupId, receiver_id: groupId });
  check('Insertar asignaciones directamente está bloqueado', Boolean(insErr));

  console.log('\n9. Borrado');
  const del = await call(ana, 'group-admin', { action: 'delete', group_id: groupId });
  check('Ana borra el sorteo', del.status === 200);
  const gone = await call(bruno, 'groups', { action: 'get', group_id: groupId });
  check('El sorteo ya no existe', gone.status === 404);
  groupId = null;
} catch (err) {
  failed++;
  console.error('\nError inesperado:', err.message);
} finally {
  if (groupId && ana) await call(ana, 'group-admin', { action: 'delete', group_id: groupId });
}

console.log(`\nResultado: ${passed} correctas, ${failed} fallidas\n`);
process.exit(failed ? 1 : 0);
