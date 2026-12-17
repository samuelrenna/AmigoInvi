import { readFileSync } from 'node:fs';

// Prueba de punta a punta contra las Edge Functions reales. Usa .env.local.
// Crea un grupo 'Prueba E2E' con 4 participantes; bórralo luego desde Supabase si quieres.
const env = Object.fromEntries(
  readFileSync(new URL('../../.env.local', import.meta.url), 'utf8')
    .split(/\r?\n/).filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()])
);
const BASE = env.VITE_SUPABASE_URL + '/functions/v1/';
const KEY = env.VITE_SUPABASE_ANON_KEY;
let failures = 0;
async function call(fn, body) {
  const r = await fetch(BASE + fn, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json', Origin: 'http://localhost:5173' }, body: JSON.stringify(body) });
  return { status: r.status, data: await r.json() };
}
const ok = (c, msg) => { if (!c) failures++; console.log((c ? 'OK   ' : 'FALLO') + ' ' + msg); };
const g = await call('create-group', { name: 'Prueba E2E' });
ok(g.status === 200, 'create-group');
const admin = g.data.admin_token; const invite = g.data.invite_url.split('/join/')[1];
const names = ['Ana', 'Luis', 'Marta', 'Pedro'];
const tokens = {};
for (const n of names) { const j = await call('join-group', { invite_token: invite, display_name: n }); tokens[n] = j.data.participant_token; ok(j.status === 200, 'join-group ' + n); }
const dup = await call('join-group', { invite_token: invite, display_name: '  ana ' });
ok(dup.status === 409, 'nombre duplicado rechazado (409): ' + dup.data.error);
const w = await call('update-wishes', { participant_token: tokens.Ana, action: 'create', wish: { title: 'Libro', url: 'https://ejemplo.com' } });
ok(w.status === 200 && w.data.wishes.length === 1, 'update-wishes crea deseo');
const bad = await call('update-wishes', { participant_token: tokens.Ana, action: 'create', wish: { title: 'X', url: 'javascript:alert(1)' } });
ok(bad.status === 400, 'URL javascript: rechazada (400)');
for (let i = 0; i < 5; i++) await call('update-wishes', { participant_token: tokens.Luis, action: 'create', wish: { title: 'd' + i } });
const six = await call('update-wishes', { participant_token: tokens.Luis, action: 'create', wish: { title: 'sexto' } });
ok(six.status === 409, 'sexto deseo rechazado (409)');
const early = await call('run-draw', { admin_token: admin });
ok(early.status === 409, 'sorteo antes de cerrar rechazado (409)');
const dash = await call('get-admin-dashboard', { admin_token: admin });
ok(dash.status === 200 && dash.data.participant_count === 4 && dash.data.can_close, 'get-admin-dashboard (4 participantes, can_close)');
ok(!JSON.stringify(dash.data).includes('receiver'), 'panel admin no expone asignaciones');
const pre = await call('get-my-result', { participant_token: tokens.Ana });
ok(pre.status === 200 && pre.data.receiver_name === null, 'resultado oculto antes del sorteo');
ok((await call('close-group', { admin_token: admin })).status === 200, 'close-group');
const late = await call('join-group', { invite_token: invite, display_name: 'Tarde' });
ok(late.status === 409, 'alta tras cerrar rechazada (409)');
ok((await call('run-draw', { admin_token: admin })).status === 200, 'run-draw');
ok((await call('run-draw', { admin_token: admin })).status === 409, 'segundo sorteo rechazado (409)');
const map = {};
for (const n of names) { const r = await call('get-my-result', { participant_token: tokens[n] }); map[n] = r.data.receiver_name; }
const recv = Object.values(map);
ok(names.every((n) => map[n] && map[n] !== n), 'nadie se regala a sí mismo');
ok(new Set(recv).size === names.length, 'cada persona recibe exactamente un regalo');
ok(names.every((n) => map[map[n]] !== n), 'sin intercambios mutuos A<->B');
const lw = await call('get-my-result', { participant_token: tokens[Object.keys(map).find((n) => map[n] === 'Ana')] });
ok(lw.data.receiver_wishes.length === 1, 'quien regala a Ana ve su lista de deseos');
ok((await call('get-admin-dashboard', { admin_token: 'x'.repeat(40) })).status === 401, 'token admin falso rechazado (401)');
console.log(failures ? `\n${failures} comprobaciones fallidas` : '\nTodo correcto');
process.exit(failures ? 1 : 0);
