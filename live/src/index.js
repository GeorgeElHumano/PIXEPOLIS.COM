/* Pixépolis Ciudad · servidor en tiempo real
   Igual que NOX: un Worker de Cloudflare + un Durable Object por sala. Acá cada LOTE es una sala.
   NO ESTÁ PUBLICADO. Usa la misma base D1 del sitio (sesiones, billetera, movimientos).

   GET  /ws/@dueño?t=TOKEN        WebSocket: quién está en el lote, moverse, emotes
   GET  /ws/plaza?t=TOKEN         lo mismo para la Plaza Central (hasta 40 a la vez)
   GET  /lote/@dueño              nombre, adornos y terreno guardados + ❤️ (la habitación de arriba solo se manda si está abierta o sos el dueño)
   PUT  /lote            {t,...}  guardar MI lote (se revisa todo)
   POST /like            {t,h}    dar o sacar ❤️ a un lote
   GET  /ranking                  los 10 lotes con más ❤️
   GET  /libro/@dueño             libro de visitas de hoy: quién pasó, stickers y regalitos
   POST /libro           {t,h,s}  firmar con un sticker (número 0..7, uno por día por lote)
   POST /libro/msg       {t,h,m}  dejar un mensaje escrito al firmar (uno por día por lote; filtro y reglas del chat) · POST /libro/ocultar {t,de,t,mostrar} el dueño lo oculta
   POST /regalo          {t,h,g}  dejar un regalito (0..2, uno por día por lote)
   POST /regalo/abrir    {t,de}   abrir un regalito que me dejaron
   GET  /misiones?t=TOKEN         regalo y misiones de hoy
   POST /misiones/evento {t,tipo} avisar "usé un objeto" / "puse un adorno"
   POST /misiones/cobrar {t,k}    cobrar una misión cumplida (tope: TOPE_DIA, hoy 135 Pixel Coins por día)
   GET  /ciudad?t=TOKEN           todo para abrir la app: días, seguidores y cada pixelito reclamado con su lote
   POST /adorno          {t,id}   comprar un adorno de pago con Pixel Coins
   POST /baile           {t,id}   comprar un baile (id 4..15) con Pixel Coins
   POST /mascota         {t,m}    elegir y vestir la mascota ({t,c,g} o null) · POST /mascota/comprar {t,id} comprar un accesorio con Pixel Coins
   GET  /mascota?t=TOKEN          cómo está (comida, juego, paseo) · POST /mascota/cuidar {t,k:'com'|'jug'} · POST /mascota/nombre {t,n} (con el filtro del chat). Pasear = entrar al lote de otro, a un día o a la plaza
   GET  /avisos?t=TOKEN           novedades de tu lote desde la última vez que miraste (visitas, stickers, regalitos, ❤️)
   POST /avisos/visto {t}         marcar las novedades como vistas
   GET /online?donde=…            avisar dónde estoy y ver quién está en línea y dónde · POST /online/salir al cerrar
   (cada GET /ciudad anota una entrada en ciudad_entradas: el panel /admin → 🏙️ Ciudad muestra cuánta gente entra) */
import { AF, AD, EMOS, BAILES, STICKERS, REGALITOS, MAX_EN_LOTE, MAX_EN_PLAZA, PTS, nivelDe, TOPE_DIA, MIS, diaPy, esHandle, nombreOk, decoOk, terrOk, precioDe, chatOk, CHAT_MAX, petPrecio, petNombre, petAhora, PET_SUMA, mascotaOk } from './reglas.js';
import { EDAD_SCHEMA, edadDe, resolver, oculto, tapar, destapar, delata } from '../../lib/edad.js'; // edad, @ ocultos y reglas para menores (22/12/2026)
import { alert } from '../../lib/alerts.js';
import FRASES from './frases.json'; // chat de frases: por cada frase, cuántas opciones tiene su hueco (0 = sin hueco)

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS lotes(handle TEXT PRIMARY KEY, nombre TEXT, afuera TEXT, adentro TEXT, arriba TEXT, candado INTEGER NOT NULL DEFAULT 1, terr TEXT, upd INTEGER)`,
  `CREATE TABLE IF NOT EXISTS lote_likes(handle TEXT NOT NULL, de TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY(handle, de))`,
  `CREATE TABLE IF NOT EXISTS libro(handle TEXT NOT NULL, de TEXT NOT NULL, dia TEXT NOT NULL, sticker INTEGER, regalo INTEGER, abierto INTEGER NOT NULL DEFAULT 0, t INTEGER NOT NULL, PRIMARY KEY(handle, de, dia))`,
  `CREATE TABLE IF NOT EXISTS misiones(handle TEXT NOT NULL, dia TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, cobrada INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(handle, dia, k))`,
  `CREATE TABLE IF NOT EXISTS lote_inv(handle TEXT NOT NULL, id TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(handle, id))`, // adornos comprados
  `CREATE TABLE IF NOT EXISTS avisos_visto(handle TEXT PRIMARY KEY, t INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS bailes(handle TEXT NOT NULL, id INTEGER NOT NULL, t INTEGER NOT NULL, PRIMARY KEY(handle, id))`, // bailes comprados
  `CREATE TABLE IF NOT EXISTS mascotas(handle TEXT PRIMARY KEY, m TEXT NOT NULL, upd INTEGER)`, // la mascota que lleva puesta cada uno: {t,c,g}
  `CREATE TABLE IF NOT EXISTS mascota_items(handle TEXT NOT NULL, id TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY(handle, id))`, // accesorios comprados
  `CREATE TABLE IF NOT EXISTS mascota_cuidado(handle TEXT PRIMARY KEY, com REAL NOT NULL, comt INTEGER NOT NULL, jug REAL NOT NULL, jugt INTEGER NOT NULL, pas REAL NOT NULL, past INTEGER NOT NULL, dias INTEGER NOT NULL DEFAULT 0, ult TEXT, avisot INTEGER NOT NULL DEFAULT 0, avisos INTEGER NOT NULL DEFAULT 0)`, // cómo está cada mascota; avisos = notificaciones seguidas sin que volviera
  `CREATE TABLE IF NOT EXISTS presencia(handle TEXT PRIMARY KEY, donde TEXT NOT NULL, t INTEGER NOT NULL)`, // quién está en línea y dónde (cada teléfono avisa cada 30 s)
  `CREATE TABLE IF NOT EXISTS ciudad_entradas(handle TEXT NOT NULL, dia TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, primera INTEGER NOT NULL, ultima INTEGER NOT NULL, PRIMARY KEY(handle, dia))`, // quién entró a la ciudad cada día (para el panel)
  // chat libre (06/12/2026): lo que se escribe queda 7 días para poder revisar reportes; reglas aceptadas; reportes; silencios
  `CREATE TABLE IF NOT EXISTS chat_log(id INTEGER PRIMARY KEY AUTOINCREMENT, handle TEXT NOT NULL, sala TEXT NOT NULL, z INTEGER NOT NULL DEFAULT 0, txt TEXT NOT NULL, ok INTEGER NOT NULL DEFAULT 1, t INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS chat_log_sala ON chat_log(sala, t)`,
  `CREATE INDEX IF NOT EXISTS chat_log_h ON chat_log(handle, t)`,
  `CREATE TABLE IF NOT EXISTS chat_reglas(handle TEXT PRIMARY KEY, t INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS chat_rep(id INTEGER PRIMARY KEY AUTOINCREMENT, de TEXT NOT NULL, contra TEXT NOT NULL, sala TEXT, motivo TEXT, ctx TEXT, t INTEGER NOT NULL, estado TEXT NOT NULL DEFAULT 'nuevo', accion TEXT, nota TEXT, por TEXT, rev INTEGER)`,
  `CREATE TABLE IF NOT EXISTS chat_sil(handle TEXT PRIMARY KEY, hasta INTEGER NOT NULL, motivo TEXT, por TEXT, t INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS mision_refs(handle TEXT NOT NULL, dia TEXT NOT NULL, k TEXT NOT NULL, ref TEXT NOT NULL, PRIMARY KEY(handle, dia, k, ref))`,
  ...EDAD_SCHEMA,
];
let listo = false, abiertaT = 0, abiertaV = false;
// la ciudad se abre sola: el sitio anota 'px:abierta' cuando los seguidores llegan a 1.000 (misma base). Se vuelve a mirar cada minuto hasta que abre.
async function abiertaSola(db) { if (abiertaV || Date.now() - abiertaT < 60e3) return abiertaV; abiertaT = Date.now(); try { abiertaV = !!(await db.prepare("SELECT 1 FROM pushkv WHERE k='px:abierta'").first()); } catch (e) {} return abiertaV; }
async function base(env) { if (!listo) { await env.DB.batch(SCHEMA.map(s => env.DB.prepare(s)));
  for (const c of ['msg TEXT', 'msg_t INTEGER', 'msg_oculto INTEGER NOT NULL DEFAULT 0']) await env.DB.prepare('ALTER TABLE libro ADD COLUMN ' + c).run().catch(() => {}); // 08/12/2026: mensaje personalizado al firmar (ya existe = error, se ignora)
  listo = true; } return env.DB; }
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));

// Quién sos: la misma sesión del sitio (tabla sesiones). Con DEV=1 (solo en local) se acepta ?dev=@usuario.
async function quien(env, token, dev) {
  if (env.DEV === '1' && esHandle(dev)) return dev;
  if (!token || token.length > 64) return null;
  const s = await env.DB.prepare('SELECT handle, exp FROM sesiones WHERE th=?').bind(await sha(token)).first();
  return s && s.exp >= Date.now() ? s.handle : null;
}
// puntos de un lote: salen del libro de visitas (regalitos solo si se abrieron) y de los ❤️; nadie se los puede poner solo
async function puntos(db, h) { const l = await db.prepare('SELECT COUNT(*) v, SUM(sticker IS NOT NULL) s, SUM(regalo IS NOT NULL AND abierto = 1) g FROM libro WHERE handle=?').bind(h).first(), k = await db.prepare('SELECT COUNT(*) n FROM lote_likes WHERE handle=?').bind(h).first(); return (l.v || 0) * PTS.visita + (l.s || 0) * PTS.sticker + (l.g || 0) * PTS.regalo + (k.n || 0) * PTS.like; }
/* ---------- la ciudad entera en una sola respuesta: días, seguidores y cada pixelito reclamado con su lote ---------- */
let CIU = null, CIU_T = 0;
async function ciudad(env, db) {
  if (CIU && Date.now() - CIU_T < 30000) return CIU; // se rearma como mucho cada 30 s
  const sitio = env.SITIO || 'https://pixepolis.com'; let data = { islas: [], p: [] }, total = 0;
  try { data = await (await fetch(sitio + '/data.json')).json(); } catch (e) {}
  try { total = (await (await fetch(sitio + '/api/ig-estado')).json()).seguidores || 0; } catch (e) {}
  const baseDe = new Map((data.p || []).map(r => [r[1], r])); // [n.º, @, día, acción, remera, pelo, piel, pantalón, se fue]
  const rec = (await db.prepare('SELECT handle, ord, look FROM reclamos ORDER BY ord').all()).results;
  const lotes = new Map((await db.prepare('SELECT handle, nombre, afuera, adentro, candado FROM lotes').all()).results.map(l => [l.handle, l]));
  const lib = new Map((await db.prepare('SELECT handle, COUNT(*) v, SUM(sticker IS NOT NULL) s, SUM(regalo IS NOT NULL AND abierto = 1) g FROM libro GROUP BY handle').all()).results.map(r => [r.handle, r]));
  const lik = new Map((await db.prepare('SELECT handle, COUNT(*) n FROM lote_likes GROUP BY handle').all()).results.map(r => [r.handle, r.n]));
  const masc = new Map((await db.prepare('SELECT handle, m FROM mascotas').all()).results.map(r => { try { return [r.handle, JSON.parse(r.m)]; } catch (e) { return [r.handle, null]; } }));
  const jug = [];
  const cerradas = new Set((await db.prepare('SELECT handle FROM edades WHERE bloq = 1').all()).results.map(r => r.handle)); // cuentas de menores de 13: no aparecen
  for (const r of rec) {
    if (cerradas.has(r.handle)) continue; const b = baseDe.get(r.handle); if (b && b[8]) continue; // dejó de seguir: su pixelito está apagado
    let L = {}; try { L = JSON.parse(r.look) || {}; } catch (e) {}
    const l = lotes.get(r.handle), q = lib.get(r.handle) || {}, likes = lik.get(r.handle) || 0, pts = (q.v || 0) * PTS.visita + (q.s || 0) * PTS.sticker + (q.g || 0) * PTS.regalo + likes * PTS.like;
    let lote = null; if (l) { try { lote = { nombre: l.nombre, afuera: JSON.parse(l.afuera), adentro: JSON.parse(l.adentro), candado: !!l.candado }; } catch (e) {} }
    jug.push({ h: r.handle, o: r.ord, f: !!L.regaloOk, L: { s: L.shirt || (b && b[4]) || '#FF3D7F', pa: L.pants || (b && b[7]) || '#37474F', h: L.hair || (b && b[5]) || '#633806', k: L.skin || (b && b[6]) || '#FFD3A5', style: L.style, outfit: L.outfit, traje: L.ropa || {} }, acc: L.acc || '', isla: L.isla == null ? null : L.isla, likes, pts, lote, m: masc.get(r.handle) || null });
  }
  await resolver(db, jug.map(j => j.h)); for (const j of jug) if (j.lote && oculto(j.h) && delata(j.lote.nombre, j.h)) j.lote.nombre = null; // @ oculto: el nombre del lote no puede decirlo
  CIU_T = Date.now(); return CIU = { islas: data.islas || [], total, dest: (data.islas || []).filter(i => i.dest).map(i => ({ day: i.day, user: i.dest })), jug };
}
/* ---------- chat libre: silencios y reportes ---------- */
const SIEMPRE = 4102444800000; // "para siempre" (año 2100)
async function silencioDe(db, h) { const r = await db.prepare('SELECT hasta, motivo FROM chat_sil WHERE handle=?').bind(h).first(); return r && r.hasta > Date.now() ? r.hasta : 0; }
const MOTIVOS = ['insultos', 'sexual', 'datos', 'acoso', 'spam', 'otro'];
async function reportar(db, de, contra, sala, motivo) {
  const t = Date.now();
  const ya = await db.prepare("SELECT id FROM chat_rep WHERE de=? AND contra=? AND t>?").bind(de, contra, t - 10 * 60e3).first();
  if (ya) return { ok: true, ya: true }; // un reporte por persona cada 10 minutos
  // contexto: lo último que se dijo en esa sala (10 minutos) + lo último que escribió el reportado en cualquier lado (1 hora)
  const sal = (await db.prepare('SELECT handle h, txt s, ok, t FROM chat_log WHERE sala=? AND t>? ORDER BY t DESC LIMIT 25').bind(sala || '', t - 10 * 60e3).all()).results.reverse();
  const suyo = (await db.prepare('SELECT handle h, sala, txt s, ok, t FROM chat_log WHERE handle=? AND t>? ORDER BY t DESC LIMIT 15').bind(contra, t - 3600e3).all()).results.reverse();
  await db.prepare('INSERT INTO chat_rep(de, contra, sala, motivo, ctx, t) VALUES(?,?,?,?,?,?)').bind(de, contra, sala || '', motivo, JSON.stringify({ sala: sal, suyo }), t).run();
  // lo grave le llega a George al momento, sin esperar la revisión diaria
  if (['sexual', 'datos', 'acoso'].includes(motivo)) await alert(db, 'problema', '⚠️ Reporte grave en el chat', `Contra ${contra} (${motivo}). Revisalo ahora en el panel.`, { url: '/admin/#chat', key: 'rep-' + contra, every: 3600e3 });
  // 3 personas distintas lo reportan en 24 h (sin revisar) → silencio automático de 24 h hasta que se revise
  const n = (await db.prepare("SELECT COUNT(DISTINCT de) n FROM chat_rep WHERE contra=? AND estado='nuevo' AND t>?").bind(contra, t - 864e5).first()).n;
  if (n >= 3 && !(await silencioDe(db, contra))) await db.prepare('INSERT INTO chat_sil(handle, hasta, motivo, por, t) VALUES(?,?,?,?,?) ON CONFLICT(handle) DO UPDATE SET hasta=excluded.hasta, motivo=excluded.motivo, por=excluded.por, t=excluded.t').bind(contra, t + 864e5, '3 reportes en 24 h', 'auto', t).run();
  return { ok: true };
}
const invDe = async (db, h) => Object.fromEntries((await db.prepare('SELECT id, n FROM lote_inv WHERE handle=?').bind(h).all()).results.map(r => [r.id, r.n]));
const petItems = async (db, h) => (await db.prepare('SELECT id FROM mascota_items WHERE handle=?').bind(h).all()).results.map(r => r.id);
const petDe = async (db, h) => { try { const r = await db.prepare('SELECT m FROM mascotas WHERE handle=?').bind(h).first(); return r ? JSON.parse(r.m) : null; } catch (e) { return null; } };
// cuidados: cómo está ahora la mascota (null si no tiene)
async function cuidadoDe(db, h, ahora = Date.now()) {
  const c = await db.prepare('SELECT * FROM mascota_cuidado WHERE handle=?').bind(h).first(); if (!c) return null;
  return { com: Math.round(petAhora(c.com, c.comt, 'com', ahora)), jug: Math.round(petAhora(c.jug, c.jugt, 'jug', ahora)), pas: Math.round(petAhora(c.pas, c.past, 'pas', ahora)), dias: c.dias };
}
async function cuidar(db, h, k) { // k: com, jug o pas (nunca viene un nombre de columna de afuera)
  if (!Object.hasOwn(PET_SUMA, k)) return null; const t = Date.now(), dia = diaPy(t), c = await db.prepare('SELECT * FROM mascota_cuidado WHERE handle=?').bind(h).first(); if (!c) return null;
  const v = petAhora(c[k], c[k + 't'], k, t); if (k === 'pas' && c.ult && t - c.past < 60e3) return null; // entrar y salir del mismo lote no suma sin parar
  await db.prepare(`UPDATE mascota_cuidado SET ${k} = ?2, ${k}t = ?3, dias = dias + (CASE WHEN ult IS NULL OR ult <> ?4 THEN 1 ELSE 0 END), ult = ?4, avisos = 0 WHERE handle = ?1`).bind(h, Math.min(100, v + PET_SUMA[k]), t, dia).run();
  return cuidadoDe(db, h, t);
}
// lo que es solo tuyo: Pixel Coins, ropa comprada y adornos comprados
async function cuentaDe(db, h) {
  const b = await db.prepare('SELECT coins FROM billetera WHERE handle=?').bind(h).first(), a = (await db.prepare('SELECT pieza FROM armario WHERE handle=?').bind(h).all()).results.map(r => r.pieza);
  let regalo = ''; try { regalo = JSON.parse((await db.prepare('SELECT look FROM reclamos WHERE handle=?').bind(h).first()).look).regalo || ''; } catch (e) {}
  const bs = (await db.prepare('SELECT id FROM bailes WHERE handle=?').bind(h).all().catch(() => ({ results: [] }))).results.map(r => r.id);
  return { coins: b ? b.coins : 0, armario: a, regalo, inv: await invDe(db, h), bailes: bs, masc: await petDe(db, h), mascIt: await petItems(db, h), cuid: await cuidadoDe(db, h) };
}
const reclamado = async (db, h) => !!(await db.prepare('SELECT 1 FROM reclamos WHERE handle=?').bind(h).first());

/* ---------- misiones ---------- */
// suma un avance; con ref solo cuenta una vez por lote/persona (no sirve visitar 3 veces el mismo lote)
// novedades de un lote desde un momento: lo que dejaron los demás en el libro y los ❤️. Sirve para la campanita y para el resumen diario.
export async function novedades(db, h, desde) {
  const lib = (await db.prepare('SELECT de, sticker, regalo, abierto, t, msg, msg_oculto FROM libro WHERE handle=? AND t>? ORDER BY t DESC LIMIT 60').bind(h, desde).all()).results;
  const lk = (await db.prepare('SELECT de, t FROM lote_likes WHERE handle=? AND t>? ORDER BY t DESC LIMIT 60').bind(h, desde).all()).results;
  const lista = lib.map(r => ({ tipo: r.regalo !== null ? 'regalo' : TEXTO_LIBRE && r.msg && !r.msg_oculto ? 'mensaje' : r.sticker !== null ? 'sticker' : 'visita', de: r.de, s: r.sticker, g: r.regalo !== null && r.abierto ? r.regalo : null, abierto: !!r.abierto, t: r.t })).concat(lk.map(r => ({ tipo: 'like', de: r.de, t: r.t }))).sort((a, b) => b.t - a.t);
  return { visitas: lib.length, stickers: lib.filter(r => r.sticker !== null).length, regalos: lib.filter(r => r.regalo !== null).length, likes: lk.length, lista };
}
// texto del resumen (una sola notificación por día y por persona; null = no hay nada que contar)
export function textoResumen(n) {
  const p = []; if (n.visitas) p.push(n.visitas === 1 ? '1 vecino pasó por tu lote' : `${n.visitas} vecinos pasaron por tu lote`); if (n.likes) p.push(`${n.likes} ❤️`); if (n.regalos) p.push(n.regalos === 1 ? '1 regalito para abrir' : `${n.regalos} regalitos para abrir`);
  return p.length ? { title: 'Novedades en tu lote 🏠', body: p.join(' · ') } : null;
}
// para la tarea diaria del sitio: a quién avisarle y qué (solo dueños con algo nuevo desde 'desde')
export async function resumenes(db, desde) {
  const hs = (await db.prepare('SELECT handle FROM libro WHERE t>?1 UNION SELECT handle FROM lote_likes WHERE t>?1').bind(desde).all()).results, out = [];
  for (const { handle } of hs) { const tx = textoResumen(await novedades(db, handle, desde)); if (tx) out.push({ handle, ...tx }); }
  return out;
}
export async function avance(db, h, k, ref) {
  const dia = diaPy(), def = MIS.find(m => m[0] === k); if (!def) return;
  if (ref) { const r = await db.prepare('INSERT OR IGNORE INTO mision_refs(handle, dia, k, ref) VALUES(?,?,?,?)').bind(h, dia, k, ref).run(); if (!r.meta.changes) return; }
  await db.prepare('INSERT INTO misiones(handle, dia, k, n) VALUES(?1,?2,?3,1) ON CONFLICT(handle, dia, k) DO UPDATE SET n = MIN(n + 1, ?4)').bind(h, dia, k, def[1]).run();
}
async function misEstado(db, h) {
  const dia = diaPy(), rows = (await db.prepare('SELECT k, n, cobrada FROM misiones WHERE handle=? AND dia=?').bind(h, dia).all()).results, by = Object.fromEntries(rows.map(r => [r.k, r]));
  const lista = MIS.map(([k, meta, coins]) => ({ k, meta, coins, n: k === 'reg' ? 1 : Math.min(meta, by[k]?.n || 0), cobrada: !!by[k]?.cobrada }));
  return { dia, tope: TOPE_DIA, hoy: lista.reduce((s, m) => s + (m.cobrada ? m.coins : 0), 0), lista };
}
async function cobrar(db, h, k) {
  const e = await misEstado(db, h), m = e.lista.find(x => x.k === k);
  if (!m) return { error: 'mision' }; if (m.cobrada) return { error: 'ya_cobrada' }; if (m.n < m.meta) return { error: 'falta' };
  if (e.hoy + m.coins > TOPE_DIA) return { error: 'tope' };
  const t = Date.now(), ref = `mis:${h}:${e.dia}:${k}`;
  // movimientos.ref es UNIQUE: si llegan dos pedidos a la vez, solo uno acredita
  const r = await db.prepare('INSERT OR IGNORE INTO movimientos(handle, tipo, coins, detalle, ref, t) VALUES(?,?,?,?,?,?)').bind(h, 'mision', m.coins, k, ref, t).run();
  if (!r.meta.changes) return { error: 'ya_cobrada' };
  await db.batch([
    db.prepare('INSERT INTO billetera(handle, coins, upd) VALUES(?1, ?2, ?3) ON CONFLICT(handle) DO UPDATE SET coins = coins + ?2, upd = ?3').bind(h, m.coins, t),
    db.prepare('INSERT INTO misiones(handle, dia, k, n, cobrada) VALUES(?1,?2,?3,?4,1) ON CONFLICT(handle, dia, k) DO UPDATE SET cobrada = 1').bind(h, e.dia, k, m.meta),
  ]);
  const b = await db.prepare('SELECT coins FROM billetera WHERE handle=?').bind(h).first();
  return { ok: true, coins: b.coins, ...(await misEstado(db, h)) };
}

// 22/12/2026: chat cerrado por pedido de Tebex. Nadie manda ni ve texto libre, a ninguna edad: solo frases armadas y stickers. NO volver a poner en true sin verificar la identidad de los mayores con una empresa externa.
const TEXTO_LIBRE = false;
export default {
  // toda respuesta pasa por acá: los @ de menores (y de quien no dijo su edad) salen como "Pixelito 12345". La moderación ve los @ de verdad
  async fetch(req, env) {
    const c = { yo: null, mod: false }, r = await this.manejar(req, env, c);
    if (r.status === 101 || c.mod) return r;
    try { return new Response(await tapar(env.DB, await r.text(), c.yo), { status: r.status, headers: r.headers }); } catch (e) { return json({ error: 'servidor' }, 500); }
  },
  async manejar(req, env, c) {
    const u = new URL(req.url), p = u.pathname.split('/').filter(Boolean).map(decodeURIComponent), db = await base(env);
    if (p[0] === 'live') p.shift(); // publicado vive en pixepolis.com/live/* (igual que NOX)
    // hasta la apertura (ABIERTO=1) solo entran el admin y los invitados a probar (PRUEBA="@a,@b")
    const abierto = env.ABIERTO === '1' || await abiertaSola(db); // ABIERTO=1 a mano, o la apertura automática que anota el sitio al llegar a los 1.000 seguidores
    const pasa = h => !!env.DEV || abierto || [env.ADMIN || '@georgeelhumano', ...String(env.PRUEBA || '').split(',')].map(x => x.trim().toLowerCase()).filter(Boolean).includes(h);
    const body = req.method === 'GET' ? {} : await req.json().catch(() => ({}));
    try {
      // quién sos y tu edad: sin edad (o con menos de 13) no se entra a nada
      const H = await quien(env, typeof body.t === 'string' ? body.t : u.searchParams.get('t'), body.dev || u.searchParams.get('dev')), edad = H ? await edadDe(db, H) : null, adulto = edad === 'adulto'; c.yo = H;
      const yo = async () => H && pasa(H) && (adulto || edad === 'menor') ? H : null, noEntra = () => json({ error: H && pasa(H) ? (edad === 'bloqueada' ? 'bloqueada' : 'edad') : 'sesion' }, H ? 403 : 401);
      if (p[0] !== 'mod') { if (p[1]) p[1] = await destapar(db, p[1]); for (const k of ['h', 'de', 'sala', 'donde']) if (body[k]) body[k] = await destapar(db, body[k]); }
      const esDia = /^dia-\d{1,4}$/.test(p[1] || ''); // 'dia-N' = el lote de un día de los Reels
      if (p[0] === 'ws' && (esHandle(p[1]) || p[1] === 'plaza' || esDia)) { // 'plaza' = la Plaza Central, la sala de todos
        if (req.headers.get('Upgrade') !== 'websocket') return json({ error: 'websocket' }, 426);
        const h = await yo(); if (!h) return noEntra();
        const publico = p[1] === 'plaza' || esDia;
        if (!publico && !(await reclamado(db, p[1]))) return json({ error: 'lote' }, 404);
        if (!publico && h !== p[1]) { await avance(db, h, 'visita', p[1]); await db.prepare('INSERT OR IGNORE INTO libro(handle, de, dia, t) VALUES(?,?,?,?)').bind(p[1], h, diaPy(), Date.now()).run(); } // la visita queda anotada en el libro
        if (h !== p[1]) { const pm = await petDe(db, h); if (pm && !pm.off) await cuidar(db, h, 'pas').catch(() => {}); } // salir de tu lote = pasear a la mascota
        const r = new Request(req.url, req); r.headers.set('x-px-handle', h); r.headers.set('x-px-lote', p[1]);
        return env.LOTE.get(env.LOTE.idFromName(p[1])).fetch(r);
      }
      if (p[0] === 'ciudad' && req.method === 'GET') { // lo que la app pide al abrir. También es la puerta: sin permiso no hay ciudad
        const h = await yo(); if (!h) return H && pasa(H) ? noEntra() : json({ error: 'cerrado' }, 401);
        if (!(await reclamado(db, h))) return json({ error: 'reclamo' }, 403);
        if (h !== (env.ADMIN || '@georgeelhumano')) { const ah = Date.now(); await db.prepare('INSERT INTO ciudad_entradas(handle, dia, n, primera, ultima) VALUES(?1,?2,1,?3,?3) ON CONFLICT(handle, dia) DO UPDATE SET n = n + 1, ultima = ?3').bind(h, diaPy(ah), ah).run().catch(() => {}); } // entradas para el panel (George no cuenta)
        const mios = (await db.prepare('SELECT handle FROM lote_likes WHERE de=?').bind(h).all()).results.map(r => r.handle);
        return json({ yo: h, adulto, tienda: adulto && !!(await db.prepare("SELECT 1 FROM pushkv WHERE k='px:tienda'").first().catch(() => null)), libre: TEXTO_LIBRE && adulto, misLikes: mios, cuenta: await cuentaDe(db, h), ...(await ciudad(env, db)) });
      }
      if (p[0] === 'mascota' && !p[1] && req.method === 'GET') { const h = await yo(); if (!h) return noEntra(); return json({ m: await petDe(db, h), cuid: await cuidadoDe(db, h) }); }
      if (p[0] === 'lote' && req.method === 'GET' && esHandle(p[1])) {
        const l = await db.prepare('SELECT nombre, afuera, adentro, arriba, candado, terr FROM lotes WHERE handle=?').bind(p[1]).first(), n = await db.prepare('SELECT COUNT(*) n FROM lote_likes WHERE handle=?').bind(p[1]).first();
        const pts = await puntos(db, p[1]); if (l && p[1] !== H) { await resolver(db, [p[1]]); if (oculto(p[1]) && delata(l.nombre, p[1])) l.nombre = null; }
        return json({ puntos: pts, nivel: nivelDe(pts), nombre: l?.nombre || null, afuera: l ? JSON.parse(l.afuera) : null, adentro: l ? JSON.parse(l.adentro) : null, candado: l ? !!l.candado : true, arriba: !l ? null : (l.candado && (await yo()) !== p[1]) ? null : JSON.parse(l.arriba || '[]'), terr: l?.terr ? JSON.parse(l.terr) : null, likes: n.n });
      }
      if (p[0] === 'libro' && req.method === 'GET' && esHandle(p[1])) {
        const yoH = await yo(), filas = (await db.prepare('SELECT de, sticker, regalo, abierto, t, msg, msg_oculto FROM libro WHERE handle=? AND dia=? ORDER BY t DESC LIMIT 60').bind(p[1], diaPy()).all()).results;
        // mensajes de los últimos 30 días (los que el dueño ocultó no se ven, salvo el propio autor)
        const msgs = (await db.prepare('SELECT de, msg, msg_t t, dia, msg_oculto FROM libro WHERE handle=? AND msg IS NOT NULL AND msg_t>? ORDER BY msg_t DESC LIMIT 50').bind(p[1], Date.now() - 30 * 864e5).all()).results.filter(r => TEXTO_LIBRE && adulto && (!r.msg_oculto || r.de === yoH)); // texto libre: solo entre mayores de 18
        // los regalitos sin abrir son sorpresa: solo los ve el dueño
        return json({ handle: p[1], visitas: filas.length, lista: filas.map(f => ({ de: f.de, s: f.sticker, g: f.regalo == null ? null : (yoH === p[1] || f.abierto || f.de === yoH) ? f.regalo : -1, abierto: !!f.abierto, t: f.t, m: TEXTO_LIBRE && adulto && f.msg && (!f.msg_oculto || f.de === yoH) ? f.msg : null })),
          mensajes: msgs.map(r => ({ de: r.de, m: r.msg, t: r.t, oculto: !!r.msg_oculto })) });
      }
      if (p[0] === 'estado') return json({ abierto, invitados: String(env.PRUEBA || '').split(',').map(x => x.trim()).filter(Boolean).length });
      if (p[0] === 'ranking') return json({ top: (await db.prepare('SELECT k.handle, COUNT(*) likes, l.nombre FROM lote_likes k LEFT JOIN lotes l ON l.handle = k.handle GROUP BY k.handle ORDER BY likes DESC, k.handle LIMIT 10').all()).results });
      /* ---------- moderación del chat: panel /admin (sesión de George) o la revisión diaria de Claude (clave MOD_KEY) ---------- */
      if (p[0] === 'mod') { c.mod = true;
        const clave = req.headers.get('x-mod-key') || '', porClave = !!env.MOD_KEY && env.MOD_KEY.length >= 24 && clave === env.MOD_KEY;
        const quienMod = porClave ? 'claude' : ((await quien(env, body.t || u.searchParams.get('t') || (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, ''))) === (env.ADMIN || '@georgeelhumano') ? 'george' : null);
        if (!quienMod) return json({ error: 'admin' }, 403);
        const ahora = Date.now();
        if (p[1] === 'reportes' && req.method === 'GET') {
          await db.prepare('DELETE FROM chat_log WHERE t < ?').bind(ahora - 7 * 864e5).run(); // lo escrito se guarda 7 días (los reportes guardan su propia copia)
          const est = u.searchParams.get('estado') || 'abiertos', dias = Math.min(30, +u.searchParams.get('dias') || 7);
          const q = est === 'abiertos' ? "estado IN ('nuevo','george')" : est === 'todos' ? '1=1' : 'estado=?';
          const st = db.prepare(`SELECT * FROM chat_rep WHERE ${q} AND t > ? ORDER BY t DESC LIMIT 100`);
          const filas = (await (est === 'abiertos' || est === 'todos' ? st.bind(ahora - dias * 864e5) : st.bind(est, ahora - dias * 864e5)).all()).results.map(r => ({ ...r, ctx: JSON.parse(r.ctx || '{}') }));
          const sil = (await db.prepare('SELECT * FROM chat_sil WHERE hasta > ? ORDER BY t DESC').bind(ahora).all()).results;
          const hoy = await db.prepare('SELECT COUNT(*) n, SUM(ok=0) bloq, COUNT(DISTINCT handle) gente FROM chat_log WHERE t > ?').bind(ahora - 864e5).first();
          return json({ quien: quienMod, reportes: filas, silencios: sil, ultimas24h: { mensajes: hoy.n || 0, bloqueados: hoy.bloq || 0, personas: hoy.gente || 0 } });
        }
        if (p[1] === 'log' && req.method === 'GET' && esHandle(u.searchParams.get('h'))) // todo lo que escribió alguien (7 días), para revisar un caso
          return json({ lista: (await db.prepare('SELECT sala, txt, ok, t FROM chat_log WHERE handle=? ORDER BY t DESC LIMIT 200').bind(u.searchParams.get('h')).all()).results });
        if (p[1] === 'silencio' && req.method === 'POST') { // {h, horas}: 0 = quitar, -1 = para siempre
          if (!esHandle(body.h)) return json({ error: 'h' }, 400);
          const horas = +body.horas; if (horas === 0) await db.prepare('DELETE FROM chat_sil WHERE handle=?').bind(body.h).run();
          else { if (!(horas === -1 || (horas > 0 && horas <= 24 * 90))) return json({ error: 'horas' }, 400); await db.prepare('INSERT INTO chat_sil(handle, hasta, motivo, por, t) VALUES(?,?,?,?,?) ON CONFLICT(handle) DO UPDATE SET hasta=excluded.hasta, motivo=excluded.motivo, por=excluded.por, t=excluded.t').bind(body.h, horas === -1 ? SIEMPRE : ahora + horas * 3600e3, String(body.motivo || '').slice(0, 200), quienMod, ahora).run(); }
          return json({ ok: true });
        }
        if (p[1] === 'accion' && req.method === 'POST') { // {id, accion: descartar | silenciar (horas) | bloquear | escalar, nota}
          const r = await db.prepare('SELECT * FROM chat_rep WHERE id=?').bind(+body.id).first(); if (!r) return json({ error: 'id' }, 404);
          const ac = body.accion, nota = String(body.nota || '').slice(0, 500);
          if (!['descartar', 'silenciar', 'bloquear', 'escalar'].includes(ac)) return json({ error: 'accion' }, 400);
          if (ac === 'escalar') { await db.prepare("UPDATE chat_rep SET estado='george', nota=?, por=?, rev=? WHERE id=?").bind(nota, quienMod, ahora, r.id).run(); return json({ ok: true }); }
          if (ac === 'bloquear' && quienMod !== 'george') return json({ error: 'solo George bloquea para siempre: usá escalar' }, 403);
          if (ac === 'silenciar' || ac === 'bloquear') { const horas = ac === 'bloquear' ? -1 : Math.max(1, Math.min(24 * 7, +body.horas || 24));
            await db.prepare('INSERT INTO chat_sil(handle, hasta, motivo, por, t) VALUES(?,?,?,?,?) ON CONFLICT(handle) DO UPDATE SET hasta=excluded.hasta, motivo=excluded.motivo, por=excluded.por, t=excluded.t').bind(r.contra, horas === -1 ? SIEMPRE : ahora + horas * 3600e3, nota || r.motivo || '', quienMod, ahora).run(); }
          if (ac === 'descartar' && quienMod === 'george') { const s2 = await db.prepare('SELECT por FROM chat_sil WHERE handle=?').bind(r.contra).first(); if (s2 && s2.por === 'auto') await db.prepare('DELETE FROM chat_sil WHERE handle=?').bind(r.contra).run(); } // si George lo descarta, se levanta el silencio automático
          // se cierran juntos todos los reportes abiertos contra la misma persona
          await db.prepare("UPDATE chat_rep SET estado='hecho', accion=?, nota=?, por=?, rev=? WHERE contra=? AND estado IN ('nuevo','george')").bind(ac === 'silenciar' ? 'silenciar ' + (Math.max(1, Math.min(24 * 7, +body.horas || 24))) + ' h' : ac, nota, quienMod, ahora, r.contra).run();
          return json({ ok: true });
        }
        return json({ error: 'ruta' }, 404);
      }
      const h = await yo(); if (!h) return noEntra();
      if (p[0] === 'chat') { // chat libre: reglas aceptadas, estado y reportes
        if (p[1] === 'estado') return json({ libre: TEXTO_LIBRE && adulto, reglas: !!(await db.prepare('SELECT 1 FROM chat_reglas WHERE handle=?').bind(h).first()), silencio: await silencioDe(db, h), max: CHAT_MAX });
        if (p[1] === 'reglas' && req.method === 'POST') { await db.prepare('INSERT OR IGNORE INTO chat_reglas(handle, t) VALUES(?,?)').bind(h, Date.now()).run(); return json({ ok: true }); }
        if (p[1] === 'reportar' && req.method === 'POST') {
          if (!esHandle(body.h) || body.h === h) return json({ error: 'h' }, 400);
          const motivo = MOTIVOS.includes(body.motivo) ? body.motivo : 'otro', sala = String(body.sala || '').slice(0, 40);
          return json(await reportar(db, h, body.h, sala, motivo));
        }
        return json({ error: 'ruta' }, 404);
      }
      if (p[0] === 'online') { // EN LÍNEA: cada teléfono avisa dónde está (mapa, plaza, dia-N o el lote de alguien) y recibe quién más está y dónde
        const ahora = Date.now();
        if (p[1] === 'salir') { await db.prepare('DELETE FROM presencia WHERE handle=?').bind(h).run(); return json({ ok: true }); }
        const d0 = String(await destapar(db, u.searchParams.get('donde') || body.donde || 'mapa')), donde = d0 === 'mapa' || d0 === 'plaza' || /^dia-\d{1,4}$/.test(d0) || esHandle(d0) ? d0 : 'mapa';
        await db.prepare('INSERT INTO presencia(handle, donde, t) VALUES(?1,?2,?3) ON CONFLICT(handle) DO UPDATE SET donde = ?2, t = ?3').bind(h, donde, ahora).run();
        const r = (await db.prepare('SELECT handle h, donde d FROM presencia WHERE t >= ? ORDER BY t DESC LIMIT 400').bind(ahora - 75000).all()).results;
        return json({ n: r.length, gente: r });
      }
      if (p[0] === 'lote' && req.method === 'PUT') {
        if (!(await reclamado(db, h))) return json({ error: 'reclamo' }, 403);
        const nivel = nivelDe(await puntos(db, h)), nombre = nombreOk(body.nombre), afuera = decoOk(body.afuera, AF, false, nivel, true), adentro = decoOk(body.adentro, AD, true, 1, true), arriba = decoOk(body.arriba || [], AD, true, 1, true), candado = body.candado === false ? 0 : 1, terr = body.terr == null ? null : terrOk(body.terr);
        if (!nombre || (!adulto && delata(nombre, h))) return json({ error: 'nombre' }, 400); if (!afuera || !adentro || !arriba) return json({ error: 'adornos' }, 400); if (body.terr != null && !terr) return json({ error: 'terreno' }, 400);
        if ((adentro.length || arriba.length) && !afuera.some(o => o.id === 'casa')) return json({ error: 'casa' }, 400);
        { // los adornos de pago: no se pueden poner más de los que se compraron
          const uso = {}; for (const o of [...afuera, ...adentro, ...arriba]) if (precioDe(o.id)) uso[o.id] = (uso[o.id] || 0) + 1;
          if (Object.keys(uso).length) { const inv = await invDe(db, h); if (Object.entries(uso).some(([id, n]) => n > (inv[id] || 0))) return json({ error: 'adornos' }, 400); } }
        await db.prepare('INSERT INTO lotes(handle, nombre, afuera, adentro, terr, upd, arriba, candado) VALUES(?1,?2,?3,?4,?5,?6,?7,?8) ON CONFLICT(handle) DO UPDATE SET nombre=?2, afuera=?3, adentro=?4, terr=?5, upd=?6, arriba=?7, candado=?8').bind(h, nombre, JSON.stringify(afuera), JSON.stringify(adentro), terr ? JSON.stringify(terr) : null, Date.now(), JSON.stringify(arriba), candado).run();
        return json({ ok: true, nombre });
      }
      if (p[0] === 'baile' && req.method === 'POST') { // comprar un baile con Pixel Coins: queda para siempre
        const id = body.id, precio = Number.isInteger(id) ? BAILES[id] : undefined; if (!precio) return json({ error: 'baile' }, 400);
        if (!(await reclamado(db, h))) return json({ error: 'reclamo' }, 403);
        if (await db.prepare('SELECT 1 FROM bailes WHERE handle=? AND id=?').bind(h, id).first()) return json({ error: 'ya' }, 409);
        const t = Date.now(), r = await db.prepare('UPDATE billetera SET coins = coins - ?1, upd = ?2 WHERE handle = ?3 AND coins >= ?1').bind(precio, t, h).run();
        if (!r.meta.changes) return json({ error: 'coins' }, 402);
        await db.batch([db.prepare('INSERT OR IGNORE INTO bailes(handle, id, t) VALUES(?,?,?)').bind(h, id, t), db.prepare('INSERT INTO movimientos(handle, tipo, coins, detalle, t) VALUES(?,?,?,?,?)').bind(h, 'baile', -precio, 'baile ' + id, t)]);
        return json({ ok: true, precio, ...(await cuentaDe(db, h)) });
      }
      if (p[0] === 'mascota' && req.method === 'POST') { // elegir o vestir la mascota · /mascota/comprar {id}: comprar un accesorio
        if (!(await reclamado(db, h))) return json({ error: 'reclamo' }, 403);
        if (p[1] === 'comprar') {
          const precio = petPrecio(body.id), t = Date.now(); if (!precio) return json({ error: 'accesorio' }, 400);
          if (!(await db.prepare('INSERT OR IGNORE INTO mascota_items(handle, id, t) VALUES(?,?,?)').bind(h, body.id, t).run()).meta.changes) return json({ error: 'ya' }, 409); // primero se reserva: dos toques seguidos no cobran dos veces
          const r = await db.prepare('UPDATE billetera SET coins = coins - ?1, upd = ?2 WHERE handle = ?3 AND coins >= ?1').bind(precio, t, h).run();
          if (!r.meta.changes) { await db.prepare('DELETE FROM mascota_items WHERE handle=? AND id=?').bind(h, body.id).run(); return json({ error: 'coins' }, 402); }
          await db.prepare('INSERT INTO movimientos(handle, tipo, coins, detalle, t) VALUES(?,?,?,?,?)').bind(h, 'mascota', -precio, body.id, t).run();
          return json({ ok: true, precio, ...(await cuentaDe(db, h)) });
        }
        if (p[1] === 'cuidar') { if (body.k !== 'com' && body.k !== 'jug') return json({ error: 'cuidado' }, 400); const c = await cuidar(db, h, body.k); return c ? json({ ok: true, cuid: c }) : json({ error: 'mascota' }, 400); }
        const antes = await petDe(db, h);
        if (p[1] === 'nombre') { if (!antes) return json({ error: 'mascota' }, 400); if (await silencioDe(db, h)) return json({ error: 'silencio' }, 403); const q = petNombre(body.n); if (q.n && !adulto && delata(q.n, h)) return json({ error: 'nombre', r: 'datos' }, 400); if (!q.n) return json({ error: 'nombre', r: q.r }, 400);
          const m = { ...antes, n: q.n }; await db.prepare('UPDATE mascotas SET m=?, upd=? WHERE handle=?').bind(JSON.stringify(m), Date.now(), h).run(); return json({ ok: true, m }); }
        if (p[1]) return json({ error: 'ruta' }, 404);
        const m = mascotaOk(body.m, await petItems(db, h), antes), t = Date.now(); if (m === undefined) return json({ error: 'mascota' }, 400);
        await db.batch([db.prepare('INSERT INTO mascotas(handle, m, upd) VALUES(?1,?2,?3) ON CONFLICT(handle) DO UPDATE SET m=?2, upd=?3').bind(h, JSON.stringify(m), t),
          db.prepare('INSERT OR IGNORE INTO mascota_cuidado(handle, com, comt, jug, jugt, pas, past) VALUES(?1,70,?2,70,?2,70,?2)').bind(h, t)]);
        return json({ ok: true, m });
      }
      if (p[0] === 'adorno' && req.method === 'POST') { // comprar un adorno con Pixel Coins: queda en tu baúl para siempre
        const precio = precioDe(body.id); if (!precio) return json({ error: 'adorno' }, 400);
        if (!(await reclamado(db, h))) return json({ error: 'reclamo' }, 403);
        const t = Date.now(), r = await db.prepare('UPDATE billetera SET coins = coins - ?1, upd = ?2 WHERE handle = ?3 AND coins >= ?1').bind(precio, t, h).run();
        if (!r.meta.changes) return json({ error: 'coins' }, 402);
        await db.batch([
          db.prepare('INSERT INTO lote_inv(handle, id, n) VALUES(?,?,1) ON CONFLICT(handle, id) DO UPDATE SET n = n + 1').bind(h, body.id),
          db.prepare('INSERT INTO movimientos(handle, tipo, coins, detalle, t) VALUES(?,?,?,?,?)').bind(h, 'adorno', -precio, body.id, t),
        ]);
        return json({ ok: true, precio, ...(await cuentaDe(db, h)) });
      }
      if (p[0] === 'like' && req.method === 'POST') {
        if (!esHandle(body.h) || body.h === h || !(await reclamado(db, body.h))) return json({ error: 'lote' }, 400);
        const ya = await db.prepare('SELECT 1 FROM lote_likes WHERE handle=? AND de=?').bind(body.h, h).first();
        if (ya) await db.prepare('DELETE FROM lote_likes WHERE handle=? AND de=?').bind(body.h, h).run();
        else { await db.prepare('INSERT INTO lote_likes(handle, de, t) VALUES(?,?,?)').bind(body.h, h, Date.now()).run(); await avance(db, h, 'like', body.h); }
        return json({ ok: true, mio: !ya, likes: (await db.prepare('SELECT COUNT(*) n FROM lote_likes WHERE handle=?').bind(body.h).first()).n });
      }
      if (((p[0] === 'libro' || p[0] === 'regalo') && !p[1]) && req.method === 'POST') {
        const esReg = p[0] === 'regalo', v = esReg ? body.g : body.s, tope = esReg ? REGALITOS : STICKERS;
        if (!esHandle(body.h) || body.h === h || !(await reclamado(db, body.h))) return json({ error: 'lote' }, 400);
        if (!Number.isInteger(v) || v < 0 || v >= tope) return json({ error: esReg ? 'regalo' : 'sticker' }, 400);
        const dia = diaPy(), col = esReg ? 'regalo' : 'sticker';
        await db.prepare('INSERT OR IGNORE INTO libro(handle, de, dia, t) VALUES(?,?,?,?)').bind(body.h, h, dia, Date.now()).run();
        const r = await db.prepare(`UPDATE libro SET ${col}=?1 WHERE handle=?2 AND de=?3 AND dia=?4 AND ${col} IS NULL`).bind(v, body.h, h, dia).run();
        return r.meta.changes ? json({ ok: true }) : json({ error: 'ya' }, 409);
      }
      if (p[0] === 'libro' && p[1] === 'msg' && req.method === 'POST') { // mensaje personalizado al firmar un lote ajeno (uno por día y por lote, con el mismo filtro y las mismas reglas del chat)
        if (!esHandle(body.h) || body.h === h || !(await reclamado(db, body.h))) return json({ error: 'lote' }, 400);
        if (!TEXTO_LIBRE) return json({ error: 'cerrado' }, 403);
        if (!adulto || (await edadDe(db, body.h)) !== 'adulto') return json({ error: 'menor' }, 403); // mensajes escritos: solo entre mayores de 18
        if (!(await db.prepare('SELECT 1 FROM chat_reglas WHERE handle=?').bind(h).first())) return json({ error: 'reglas' }, 403);
        const sil = await silencioDe(db, h); if (sil) return json({ error: 'silencio', hasta: sil }, 403);
        const r = chatOk(body.m), dia = diaPy(), t = Date.now(), sala = 'libro-' + body.h;
        await db.prepare('INSERT INTO chat_log(handle, sala, z, txt, ok, t) VALUES(?,?,?,?,?,?)').bind(h, sala, 0, r.s || String(body.m || '').slice(0, 120), r.s ? 1 : 0, t).run().catch(() => {});
        if (!r.s) {
          if (r.r === 'datos' || r.r === 'afuera') { const k = (await db.prepare('SELECT COUNT(*) n FROM chat_log WHERE handle=? AND ok=0 AND t>?').bind(h, t - 3600e3).first()).n; if (k === 3) await reportar(db, '@sistema', h, sala, 'datos').catch(() => {}); }
          return json({ error: 'filtro', r: r.r }, 400);
        }
        await db.prepare('INSERT OR IGNORE INTO libro(handle, de, dia, t) VALUES(?,?,?,?)').bind(body.h, h, dia, t).run();
        const u = await db.prepare('UPDATE libro SET msg=?1, msg_t=?2 WHERE handle=?3 AND de=?4 AND dia=?5 AND msg IS NULL').bind(r.s, t, body.h, h, dia).run();
        return u.meta.changes ? json({ ok: true, m: r.s }) : json({ error: 'ya' }, 409);
      }
      if (p[0] === 'libro' && p[1] === 'ocultar' && req.method === 'POST') { // el dueño oculta (o vuelve a mostrar) un mensaje de su libro
        if (!esHandle(body.de)) return json({ error: 'de' }, 400);
        const r = await db.prepare('UPDATE libro SET msg_oculto=? WHERE handle=? AND de=? AND msg_t=?').bind(body.mostrar ? 0 : 1, h, body.de, +body.t || 0).run();
        return r.meta.changes ? json({ ok: true }) : json({ error: 'msg' }, 404);
      }
      if (p[0] === 'regalo' && p[1] === 'abrir') {
        if (!esHandle(body.de)) return json({ error: 'de' }, 400);
        const r = await db.prepare('UPDATE libro SET abierto=1 WHERE handle=? AND de=? AND dia=? AND regalo IS NOT NULL AND abierto=0').bind(h, body.de, diaPy()).run();
        if (!r.meta.changes) return json({ error: 'regalo' }, 404);
        const f = await db.prepare('SELECT regalo FROM libro WHERE handle=? AND de=? AND dia=?').bind(h, body.de, diaPy()).first();
        return json({ ok: true, g: f.regalo });
      }
      if (p[0] === 'avisos' && req.method === 'GET') {
        const v = await db.prepare('SELECT t FROM avisos_visto WHERE handle=?').bind(h).first(), desde = v ? v.t : 0, n = await novedades(db, h, Math.max(desde, Date.now() - 7 * 864e5)); // como mucho, la última semana
        return json({ desde, nuevos: n.lista.length, ...n });
      }
      if (p[0] === 'avisos' && p[1] === 'visto') { await db.prepare('INSERT INTO avisos_visto(handle, t) VALUES(?,?) ON CONFLICT(handle) DO UPDATE SET t=excluded.t').bind(h, Date.now()).run(); return json({ ok: true }); }
      if (p[0] === 'misiones' && req.method === 'GET') return json(await misEstado(db, h));
      if (p[0] === 'misiones' && p[1] === 'evento') { if (!['usar', 'deco'].includes(body.tipo)) return json({ error: 'tipo' }, 400); await avance(db, h, body.tipo); return json(await misEstado(db, h)); }
      if (p[0] === 'misiones' && p[1] === 'cobrar') { const r = await cobrar(db, h, body.k); return json(r, r.error ? 400 : 200); }
      return json({ error: 'ruta' }, 404);
    } catch (e) { return json({ error: 'servidor' }, 500); }
  },
};

/* ---------- la sala de un lote ----------
   Mensajes (JSON cortito). Del teléfono: {t:'m',x,y} moverse · {t:'e',e} emote (número 0..5)
   {t:'d',d} bailar (-1 = deja de bailar) · {t:'b',x,y} tirar un globito/bola de nieve/confeti hacia (x,y)
   Del servidor: {t:'hola',yo,otros:[[handle,x,y,z,baile]]} · {t:'in',h,x,y} · {t:'m',h,x,y} · {t:'e',h,e} · {t:'d',h,d} · {t:'b',h,x,y,hit} · {t:'out',h} */
export class Lote {
  constructor(state, env) { this.state = state; this.env = env; }
  todos() { return this.state.getWebSockets().map(ws => [ws, ws.deserializeAttachment()]).filter(([, a]) => a); }
  // el @ de un menor viaja como su alias para todos menos para él; el texto libre ('x') solo le llega a mayores de 18
  avisar(msg, menos) { const gente = this.todos(), al = new Map(gente.map(([, a]) => [a.h, a.al])); 
    for (const [ws, a] of gente) { if (ws === menos || (msg.t === 'x' && !(TEXTO_LIBRE && a.ad))) continue; const v = h => h && h !== a.h && al.get(h) ? al.get(h) : h; try { ws.send(JSON.stringify({ ...msg, h: v(msg.h), ...(msg.hit !== undefined ? { hit: v(msg.hit) } : {}) })); } catch (e) {} } }
  async fetch(req) {
    const h = req.headers.get('x-px-handle'), gente = this.todos();
    for (const [ws, a] of gente) if (a.h === h) { ws.serializeAttachment(null); try { ws.close(4001, 'otra pestaña'); } catch (e) {} } // un pixelito por persona
    if (gente.filter(([, a]) => a.h !== h).length >= (/^(plaza|dia-)/.test(req.headers.get('x-px-lote') || '') ? MAX_EN_PLAZA : MAX_EN_LOTE)) return json({ error: 'lleno' }, 429);
    const [cliente, servidor] = Object.values(new WebSocketPair());
    this.state.acceptWebSocket(servidor);
    let rg = 0, sil = 0; try { await base(this.env); rg = (await this.env.DB.prepare('SELECT 1 FROM chat_reglas WHERE handle=?').bind(h).first()) ? 1 : 0; sil = await silencioDe(this.env.DB, h); } catch (e) {}
    let bs = []; try { bs = (await this.env.DB.prepare('SELECT id FROM bailes WHERE handle=?').bind(h).all()).results.map(r => r.id); } catch (e) {}
    const pm = await petDe(this.env.DB, h), ad = (await edadDe(this.env.DB, h)) === 'adulto'; await resolver(this.env.DB, [h]);
    const yo = { h, ad, al: ad ? null : oculto(h) || 'Pixelito', pm, x: Math.floor(AF.cols / 2), y: AF.rows - 1, z: 0, t: 0, n: 0, sal: 0, d: -1, bs, tb: 0, sala: req.headers.get('x-px-lote') || '', rg, sil, sc: Date.now(), tx: 0 }; // rg: aceptó las reglas del chat · sil: silenciado hasta // z: 0 afuera, 1 planta baja, 2 habitación · d: baile · bs: bailes comprados
    servidor.serializeAttachment(yo);
    servidor.send(JSON.stringify({ t: 'hola', yo: h, otros: this.todos().filter(([ws]) => ws !== servidor).map(([, a]) => [a.al || a.h, a.x, a.y, a.z || 0, a.d ?? -1, a.pm || null, a.u || null]) }));
    this.avisar({ t: 'in', h, x: yo.x, y: yo.y, z: 0, m: pm }, servidor);
    return new Response(null, { status: 101, webSocket: cliente });
  }
  async webSocketMessage(ws, raw) {
    const a = ws.deserializeAttachment(); if (!a || typeof raw !== 'string' || raw.length > 200) return;
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    const now = Date.now(); if (now - a.t > 1000) { a.t = now; a.n = 0; } if (++a.n > 12) return; // como mucho 12 mensajes por segundo
    if (m.t === 'm' && Number.isFinite(m.x) && Number.isFinite(m.y)) {
      if (a.u && Math.hypot(m.x - a.u[0], m.y - a.u[1]) > 2.6) a.u = null; // se paró y caminó
      a.x = Math.round(Math.max(0, Math.min(40, m.x)) * 10) / 10; a.y = Math.round(Math.max(0, Math.min(36, m.y)) * 10) / 10; // tope holgado: la plaza y los días son más grandes que un lote
      if (m.z === 0 || m.z === 1 || m.z === 2) { if (a.z !== m.z) a.u = null; a.z = m.z; }
      ws.serializeAttachment(a); this.avisar({ t: 'm', h: a.h, x: a.x, y: a.y, z: a.z || 0 }, ws);
    } else if (m.t === 'd' && Number.isInteger(m.d) && m.d >= -1 && m.d < BAILES.length) { // bailar: los de pago solo si los compraste
      if (m.d >= 0 && BAILES[m.d] && !(a.bs || []).includes(m.d)) return;
      a.d = m.d; ws.serializeAttachment(a); this.avisar({ t: 'd', h: a.h, d: a.d }, ws);
    } else if (m.t === 'u' && Number.isInteger(m.x) && Number.isInteger(m.y) && m.x >= -1 && m.x <= 40 && m.y >= -1 && m.y <= 36) { // usó un objeto (solo viaja en qué casilla está): los demás ven la animación. s = se sentó o se acostó, para quien llegue después
      if (m.x >= 0 && now - (a.tu || 0) < 400) return; a.tu = now; a.u = m.x >= 0 && m.s ? [m.x, m.y] : null; ws.serializeAttachment(a); this.avisar({ t: 'u', h: a.h, x: m.x, y: m.y }, ws);
    } else if (m.t === 'p') { // cambió su mascota: se lee de la base (nunca se confía en el teléfono) y se avisa a la sala; como mucho una vez por segundo
      if (now - (a.tp || 0) < 1000) return; a.tp = now; a.pm = await petDe(this.env.DB, a.h); ws.serializeAttachment(a); this.avisar({ t: 'p', h: a.h, m: a.pm }, ws);
    } else if (m.t === 'b' && Number.isFinite(m.x) && Number.isFinite(m.y)) { // tirar algo: como mucho uno cada 0,8 s; el acierto lo calcula el servidor
      if (now - (a.tb || 0) < 800) return; a.tb = now; ws.serializeAttachment(a);
      const x = Math.max(0, Math.min(40, m.x)), y = Math.max(0, Math.min(36, m.y)); let hit = null, md = 1.2;
      for (const [w2, b] of this.todos()) { if (w2 === ws || (b.z || 0) !== (a.z || 0)) continue; const dd = Math.hypot(b.x - x, b.y - y); if (dd < md) { md = dd; hit = b.h; } }
      this.avisar({ t: 'b', h: a.h, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, hit }, ws);
      if (hit) { await base(this.env); await avance(this.env.DB, a.h, 'acierto', hit); }
    } else if (m.t === 'e' && Number.isInteger(m.e) && m.e >= 0 && m.e < EMOS) {
      ws.serializeAttachment(a); this.avisar({ t: 'e', h: a.h, e: m.e }, ws);
      if (!a.sal && this.todos().length > 1) { a.sal = 1; ws.serializeAttachment(a); await base(this.env); await avance(this.env.DB, a.h, 'saludo', 'hoy'); } // saludar cuenta si hay alguien más
    } else if (m.t === 'x' && typeof m.s === 'string') { // chat libre: el texto se revisa acá; si pasa, le llega a todos (también a quien lo mandó, tal como quedó)
      const no = (r, extra) => { try { ws.send(JSON.stringify({ t: 'xno', r, ...extra })); } catch (e) {} };
      if (!TEXTO_LIBRE) return no('cerrado');
      if (now - (a.tx || 0) < 2000) return no('rapido'); a.tx = now;
      if (!a.ad) return no('menor'); // texto libre: solo mayores de 18
      const db = this.env.DB; await base(this.env);
      if (!a.rg) { a.rg = (await db.prepare('SELECT 1 FROM chat_reglas WHERE handle=?').bind(a.h).first()) ? 1 : 0; if (!a.rg) { ws.serializeAttachment(a); return no('reglas'); } }
      a.sil = await silencioDe(db, a.h); a.sc = now; // se mira siempre: un silencio (automático, de George o de Claude) corta al instante
      ws.serializeAttachment(a);
      if (a.sil > now) return no('silencio', { hasta: a.sil });
      const r = chatOk(m.s), txt = String(m.s).slice(0, 120);
      await db.prepare('INSERT INTO chat_log(handle, sala, z, txt, ok, t) VALUES(?,?,?,?,?,?)').bind(a.h, a.sala, a.z || 0, r.s || txt, r.s ? 1 : 0, now).run().catch(() => {});
      if (!r.s) { // intentos repetidos de pedir datos o pasar a hablar afuera: el sistema lo reporta solo para revisar
        if (r.r === 'datos' || r.r === 'afuera') { const k = (await db.prepare("SELECT COUNT(*) n FROM chat_log WHERE handle=? AND ok=0 AND t>?").bind(a.h, now - 3600e3).first()).n; if (k === 3) await reportar(db, '@sistema', a.h, a.sala, 'datos').catch(() => {}); }
        return no(r.r);
      }
      this.avisar({ t: 'x', h: a.h, s: r.s, z: a.z || 0 });
    } else if (m.t === 'c' && Number.isInteger(m.f) && m.f >= 0 && m.f < FRASES.length) { // chat: solo viajan el número de la frase y el de la opción; nunca texto
      const n = FRASES[m.f], o = n ? (Number.isInteger(m.o) && m.o >= 0 && m.o < n ? m.o : -1) : 0; if (o < 0 || now - (a.c || 0) < 1200) return; if (a.sil > now) { try { ws.send(JSON.stringify({ t: 'xno', r: 'silencio', hasta: a.sil })); } catch (e) {} return; } /* chat pausado (también a pedido de los padres): tampoco frases */ // una frase cada 1,2 s como mucho
      a.c = now; ws.serializeAttachment(a); this.avisar({ t: 'c', h: a.h, f: m.f, o, z: a.z || 0 }, ws);
    }
  }
  webSocketClose(ws) { const a = ws.deserializeAttachment(); if (a) this.avisar({ t: 'out', h: a.al || a.h }, ws); }
  webSocketError(ws) { this.webSocketClose(ws); }
}
