// Los Pixelitos · Pixépolis · servidor (Cloudflare Pages Functions + D1), armado igual que NOX.
// "Reclamá tu pixelito": la persona manda RECLAMAR por DM, el bot le responde con un link único,
// y con ese link arma SU pixelito, elige su isla y lo reclama (gana el @ de Fundador: su nombre con los colores del logo, animado).
//
// Los pixelitos y las islas salen de public/data.json (lo genera scripts/exportar.py con el estado
// de cada Reel). Al subir un data.json nuevo al repo, Cloudflare publica y la web queda al día sola.
// En D1 solo se guardan los links únicos y los reclamos.
//
// Rutas:
//   GET  /api/stats            pixelitos, reclamados e islas
//   GET  /api/comentarios      comentarios del último Reel diario por likes (ganador) · ?media=ID para otro Reel
//   GET  /api/looks            colores elegidos por cada @ que reclamó (los usa la rutina del Reel diario)
//   GET  /api/yo?t=TOKEN       el pixelito del dueño del link, con las islas
//   POST /api/reclamar         {t, look}  reclama o cambia el look (pelo, piel, ropa, accesorio, isla)
//   POST /api/dev/dm           {from, text}  simula el DM (solo con la variable DEV=1, para probar en local)
//   GET  /api/ig               verificación del webhook de Instagram (Meta)
//   POST /api/ig               mensajes de Instagram: responde a RECLAMAR con el link
//   GET  /api/juegos?t=        minijuegos (Memoria y Copiá el baile): pixelitos del día, tus récords y el top del día
//   GET  /api/juegos/top?juego= top 5 de hoy y top 3 de todos los tiempos de un juego
//   POST /api/juegos           {t, juego, valor}  guarda tu marca (solo por diversión: sin coins ni premios); cada partida terminada suma al contador del panel
//   GET  /api/admin/...        panel de administración (solo @georgeelhumano): resumen, reclamos, ventas y avisos push
//
// Variables (wrangler secret put / panel de Cloudflare):
//   DEV=1            habilita /api/dev/dm (NO ponerla en producción)
//   IG_VERIFY        palabra secreta que se carga en Meta para verificar el webhook
//   IG_APP_SECRET    secreto de la app de Meta (firma de los avisos)
//   IG_TOKEN         token del usuario del sistema pixepolis-bot (publicar Reels, insights, seguidores)
//   IG_DM_TOKEN      token de Instagram Login de @somoslospixelitos (bot de DM: RECLAMAR, BORRAR)

import { EDAD_SCHEMA, edadDe, edadGuardar, edadBorrar, tapar, adultos } from '../../lib/edad.js';
import { ALERT_TYPES, alertSchema, alert, once, vapid, pyDay, pyDayStart, PX_TYPES, pxSchema, difundir, avisarA } from '../../lib/alerts.js';

const LINK_HOURS = 24;
const ADMIN = env => handleOf(env.ADMIN || 'georgeelhumano'); // cuenta de administrador (panel /admin/)
// Tienda: 57 trajes (los mismos ids que en public/index.html). Los primeros META_REGALO en reclamar reciben REGALO_COINS Pixel Coins.
const TRAJES = ['cowboy', 'astronauta', 'pirata', 'chef', 'bombero', 'mago', 'caballero', 'ninja', 'rockero', 'surfista', 'explorador', 'heroe', 'navidad', 'vampiro', 'robot',
  // tanda del 30/11/2026: 42 trajes nuevos, diseños propios (ver public/index.html)
  'bosque', 'cientifico', 'cyborg', 'turista', 'detective', 'aviador', 'alien', 'escuadronrojo', 'escuadronazul', 'escuadronverde', 'escuadronamarillo', 'escuadronrosa',
  'crack', 'crackdiez', 'golero', 'corredor', 'karateca', 'basquet', 'skater', 'zombi', 'bruja', 'esqueleto', 'hada', 'sirena', 'rey', 'princesa', 'vikingo', 'faraon', 'samurai',
  'dino', 'unicornio', 'tiburon', 'gato', 'abeja', 'medico', 'granjero', 'tipico', 'dj', 'gamer', 'payaso', 'buceo', 'pijama'];
const META_REGALO = 1000;
// RECLAMAR y todo lo parecido: reclama, reclamo, reclamarlo, reclamarrr, recalmar, reclmar, "re clamar", claim... (pedido de George, 19/12)
const dist2 = (a, b) => { // distancia de edición (con letras cruzadas), cortada en 3
  if (Math.abs(a.length - b.length) > 2) return 3; let p2 = null, p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) { const k = a[i - 1] === b[j - 1] ? 0 : 1; c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + k); if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1); } p2 = p; p = c; }
  return p[b.length]; };
const pareceReclamar = (w) => /^re[ck]lam/.test(w) || /^(claim|clamar)/.test(w) || (w.length >= 6 && w.length <= 10 && (w[0] === 'r' || /clam|lamar/.test(w)) && dist2(w, 'reclamar') <= (/c/.test(w) && /l/.test(w) && /m/.test(w) ? 2 : 1));
const WORD = { test(text) { const ws = String(text || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').map(w => w.replace(/(.)\1+/g, '$1')).filter(Boolean);
  return ws.some((w, i) => pareceReclamar(w) || (i + 1 < ws.length && ws[i].length <= 4 && pareceReclamar(ws[i] + ws[i + 1]))); } };
const RESET = /\b(restablecer|recuperar|reset)\b/i; // restablecer contraseña
const RESET_MIN = 60;

/* ---------- Pixel Coins ----------
   Afuera (Xsolla) solo se venden paquetes de coins. Adentro, las coins compran piezas:
   100 cada una; el traje completo cuesta 300 (o 100 por cada pieza que te falte, si ya tenés alguna). */
const PACKS = { 'monedas-300': [300, 3], 'monedas-500': [500, 5], 'monedas-1100': [1100, 10], 'monedas-3000': [3000, 25], 'monedas-6500': [6500, 50], 'monedas-14000': [14000, 100] };
const REGALO_COINS = 300, PIEZA_COINS = 100, TRAJE_COINS = 300, SLOTS = 'ctpf';
const piezaId = (traje, k) => `${traje}-${k}`;
// Opciones de personalización (las mismas que en public/index.html)
const OPC = {
  shirt: ['#FF3D3D', '#2F80ED', '#27AE60', '#FF9F1C', '#9B51E0', '#FF4FA3', '#00C2A8', '#FFD23F', '#FFFFFF', '#14121F'],
  pants: ['#1F3A93', '#2C2C2A', '#5D4037', '#37474F', '#FFFFFF', '#E53935', '#90CAF9'],
  hair: ['#2C2C2A', '#633806', '#BA7517', '#E8C35A', '#412402', '#D9480F', '#FF4FA3', '#2F80ED', '#BDBDBD'],
  skin: ['#FFD3A5', '#F0A878', '#B97A4B', '#FCE1C8', '#8D5A3B', '#6B4226'],
  style: ['corto', 'largo', 'rastas', 'rapado', 'cresta', 'colitas', 'afro'],
  outfit: ['remera', 'buzo', 'camisa', 'vestido', 'musculosa', 'campera'],
  acc: ['', 'gorra', 'lentes', 'mono', 'auris'],
};
const COL = { shirt: OPC.shirt.slice(0, 8), hair: OPC.hair.slice(0, 6), skin: OPC.skin.slice(0, 5), pants: OPC.pants.slice(0, 4) };
function cleanLook(b, dias) {
  const L = {};
  for (const k of ['shirt', 'pants', 'hair', 'skin']) L[k] = OPC[k].includes(b[k]) ? b[k] : null; // null = el color del video
  L.style = OPC.style.includes(b.style) ? b.style : 'corto';
  L.outfit = OPC.outfit.includes(b.outfit) ? b.outfit : 'remera';
  L.acc = OPC.acc.includes(b.acc) ? b.acc : '';
  L.isla = dias.includes(+b.isla) ? +b.isla : null; // null = la isla del día en que llegó
  return L;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS links(th TEXT PRIMARY KEY, handle TEXT NOT NULL, created INTEGER NOT NULL, exp INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS links_handle ON links(handle)`,
  `CREATE TABLE IF NOT EXISTS nuevos(handle TEXT PRIMARY KEY, t INTEGER NOT NULL, shirt TEXT, hair TEXT, skin TEXT, pants TEXT)`,
  // 19/12/2026: cuentas de las que Instagram no dice si nos siguen (error #9010). Reciben el link igual, la página les exige seguirnos (dijo=1 cuando tocan "Ya los sigo") y se comprueban con la descarga diaria de seguidores
  `CREATE TABLE IF NOT EXISTS sinver(handle TEXT PRIMARY KEY, t INTEGER NOT NULL, dijo INTEGER)`,
  `CREATE TABLE IF NOT EXISTS reclamos(handle TEXT PRIMARY KEY, num INTEGER NOT NULL, ord INTEGER NOT NULL, look TEXT NOT NULL, t INTEGER NOT NULL, upd INTEGER)`,
  `CREATE TABLE IF NOT EXISTS cuentas(handle TEXT PRIMARY KEY, salt TEXT NOT NULL, hash TEXT NOT NULL, t INTEGER NOT NULL, upd INTEGER)`,
  `CREATE TABLE IF NOT EXISTS sesiones(th TEXT PRIMARY KEY, handle TEXT NOT NULL, created INTEGER NOT NULL, exp INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS sesiones_handle ON sesiones(handle)`,
  `CREATE TABLE IF NOT EXISTS intentos(k TEXT PRIMARY KEY, n INTEGER NOT NULL, t INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS billetera(handle TEXT PRIMARY KEY, coins INTEGER NOT NULL DEFAULT 0, upd INTEGER)`,
  `CREATE TABLE IF NOT EXISTS armario(handle TEXT NOT NULL, pieza TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY(handle, pieza))`,
  `CREATE TABLE IF NOT EXISTS tebex_pedidos(id TEXT PRIMARY KEY, handle TEXT NOT NULL, sku TEXT NOT NULL, t INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS pedidos(id INTEGER PRIMARY KEY AUTOINCREMENT, handle TEXT NOT NULL, tipo TEXT NOT NULL, texto TEXT, t INTEGER NOT NULL, hecho INTEGER)`,
  `CREATE TABLE IF NOT EXISTS movimientos(id INTEGER PRIMARY KEY AUTOINCREMENT, handle TEXT NOT NULL, tipo TEXT NOT NULL, coins INTEGER NOT NULL, detalle TEXT, ref TEXT UNIQUE, t INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS movimientos_handle ON movimientos(handle)`,
  `CREATE TABLE IF NOT EXISTS juegos(handle TEXT NOT NULL, juego TEXT NOT NULL, dia TEXT NOT NULL, valor INTEGER NOT NULL, t INTEGER NOT NULL, PRIMARY KEY(handle, juego, dia))`,
  `CREATE INDEX IF NOT EXISTS juegos_dia ON juegos(juego, dia)`,
  // quién compartió su pixelito desde la web (para medir si el paso final del reclamo funciona)
  `CREATE TABLE IF NOT EXISTS compartidos(handle TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0, t INTEGER NOT NULL)`,
  // cuántas partidas terminó cada uno por juego y por día (solo para las estadísticas del panel)
  `CREATE TABLE IF NOT EXISTS juegos_n(juego TEXT NOT NULL, dia TEXT NOT NULL, handle TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(juego, dia, handle))`,
  // espacios de publicidad ("Anunciá acá"): los anuncios que se cargan desde el panel y cuántas veces se vieron y se tocaron por día
  `CREATE TABLE IF NOT EXISTS anuncios(id INTEGER PRIMARY KEY AUTOINCREMENT, marca TEXT NOT NULL, texto TEXT, link TEXT, color TEXT, activo INTEGER NOT NULL DEFAULT 1, hasta TEXT, t INTEGER)`,
  `CREATE TABLE IF NOT EXISTS anuncio_dia(id INTEGER NOT NULL, dia TEXT NOT NULL, vistas INTEGER NOT NULL DEFAULT 0, toques INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(id, dia))`,
];
let ready = false;
async function init(db) {
  if (ready) return;
  await db.batch([...SCHEMA, ...EDAD_SCHEMA].map(q => db.prepare(q)));
  ready = true;
}

/* ---------- datos de los Reels (public/data.json) ---------- */
let DATA = null, DATA_T = 0;
async function loadData(ctx) {
  if (DATA && Date.now() - DATA_T < 60e3) return DATA; // se relee cada minuto
  const r = await ctx.env.ASSETS.fetch(new URL('/data.json', ctx.request.url));
  const j = await r.json();
  const P = new Map(), byDay = {};
  for (const [num, handle, day, act, shirt, hair, skin, pants, out] of j.p) {
    const p = { num, handle, day, act, shirt, hair, skin, pants, out };
    P.set(handle, p);
    if (!out) (byDay[day] = byDay[day] || []).push(p);
  }
  DATA = { P, byDay, islas: j.islas || [], day: j.day }; DATA_T = Date.now();
  return DATA;
}

/* ---------- utilidades ---------- */
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const fail = (msg, status = 400) => json({ error: msg }, status);
const now = () => Date.now();
const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const b64url = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const handleOf = s => '@' + String(s || '').trim().replace(/^@+/, '').toLowerCase();
const HANDLE_RE = /^@[a-z0-9._]{1,30}$/;
const BAD_LINK = 'El link no es válido o ya venció. Mandá RECLAMAR por DM y te llega uno nuevo.';

// Seguidores en vivo: el número de la cuenta de Instagram (se pide como mucho una vez por minuto)
let IGF = null, IGF_T = 0, IGERR = '';
const LOG = [];
function log(x) { LOG.unshift({ t: new Date().toISOString(), ...x }); LOG.length = Math.min(LOG.length, 12); }
async function seguidores(env) {
  if (!env.IG_TOKEN) return null;
  if (IGF !== null && Date.now() - IGF_T < 60e3) return IGF;
  try {
    const { base, me } = api(env);
    const r = await fetch(`${base}/${me}?fields=followers_count&access_token=${encodeURIComponent(env.IG_TOKEN)}`);
    const j = await r.json();
    if (typeof j.followers_count === 'number') { IGF = j.followers_count; IGF_T = Date.now(); IGERR = ''; }
    else IGERR = (j.error && (j.error.message || j.error.type)) || 'sin followers_count';
  } catch (e) { IGERR = String(e && e.message || e); }
  return IGF;
}
/* Comentarios del último Reel diario (el que empieza con "Día N" o, desde el 17/12/2026, dice "Cada seguidor es un pixelito"; los explicativos no cuentan), por la API oficial.
   Ordenados por likes; en empate gana el primero. No cuentan los de la propia cuenta.
   La regla interna (saltear violentos, sexuales, etc.) la aplica la rutina del Reel, no el servidor. */
let COM = null, COM_T = 0;
async function igGet(env, path, params) {
  const { base } = api(env), q = new URLSearchParams({ ...params, access_token: env.IG_TOKEN });
  const j = await (await fetch(`${base}/${path}?${q}`)).json();
  if (j.error) throw new Error(j.error.message || j.error.type || 'error de Instagram');
  return j;
}
/* Público e insights de Instagram por la API oficial (para el media kit y el panel; nadie entra a la cuenta).
   Cada parte se pide aparte: si a la app de Meta le falta un permiso (instagram_manage_insights), esa parte vuelve con su error y el resto sigue. */
let IGP = null, IGP_T = 0;
async function igPublico(env) {
  if (!env.IG_TOKEN) return { error: 'Falta IG_TOKEN' };
  if (IGP && Date.now() - IGP_T < 10 * 60e3) return IGP;
  const { me } = api(env), out = { leido: new Date().toISOString(), errores: {} };
  const parte = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out.errores[k] = String(e && e.message || e); } };
  await parte('perfil', async () => { const j = await igGet(env, me, { fields: 'username,followers_count,follows_count,media_count' }); return { usuario: j.username, seguidores: j.followers_count, publicaciones: j.media_count }; });
  const dem = async b => { const j = await igGet(env, `${me}/insights`, { metric: 'follower_demographics', period: 'lifetime', metric_type: 'total_value', breakdown: b, timeframe: 'this_month' });
    const r = (((j.data || [])[0] || {}).total_value || {}).breakdowns || []; const res = ((r[0] || {}).results || []).map(x => ({ k: (x.dimension_values || [])[0], n: x.value || 0 }));
    const tot = res.reduce((a, x) => a + x.n, 0) || 1; return res.sort((a, b) => b.n - a.n).map(x => ({ ...x, pct: Math.round(x.n / tot * 1000) / 10 })); };
  await parte('paises', () => dem('country'));
  await parte('edades', () => dem('age'));
  await parte('genero', () => dem('gender'));
  await parte('ciudades', async () => (await dem('city')).slice(0, 8));
  await parte('cuenta28', async () => { const hasta = Math.floor(Date.now() / 1000), desde = hasta - 28 * 86400, o = {};
    for (const m of ['reach', 'views', 'accounts_engaged', 'total_interactions', 'profile_views']) {
      try { const j = await igGet(env, `${me}/insights`, { metric: m, period: 'day', metric_type: 'total_value', since: String(desde), until: String(hasta) }); o[m] = (((j.data || [])[0] || {}).total_value || {}).value ?? null; } catch (e) { o[m] = null; out.errores['cuenta28.' + m] = String(e && e.message || e); }
    } return o; });
  await parte('reels', async () => {
    const m = await igGet(env, `${me}/media`, { fields: 'id,caption,timestamp,permalink,media_product_type,like_count,comments_count', limit: '20' });
    const lista = (m.data || []).filter(x => x.media_product_type === 'REELS').slice(0, 10), res = [];
    for (const x of lista) {
      const r = { id: x.id, titulo: (x.caption || '').split('\n')[0].slice(0, 60), fecha: x.timestamp, link: x.permalink, likes: x.like_count || 0, comentarios: x.comments_count || 0 };
      try { const j = await igGet(env, `${x.id}/insights`, { metric: 'views,reach,shares,saved,total_interactions' }); for (const d of j.data || []) r[d.name] = (d.values && d.values[0] && d.values[0].value) ?? d.total_value?.value ?? null; }
      catch (e) { r.error = String(e && e.message || e); }
      res.push(r);
    }
    const v = res.map(r => r.views).filter(n => typeof n === 'number');
    return { lista: res, promedioVistas: v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null };
  });
  IGP = out; IGP_T = Date.now(); return out;
}
async function comentarios(env, mediaId) {
  if (!env.IG_TOKEN) return { error: 'Falta IG_TOKEN' };
  if (!mediaId && COM && Date.now() - COM_T < 60e3) return COM;
  try {
    const { me } = api(env);
    let reel;
    if (mediaId) reel = await igGet(env, mediaId, { fields: 'id,caption,timestamp,permalink' });
    else {
      const m = await igGet(env, `${me}/media`, { fields: 'id,caption,timestamp,permalink,media_product_type', limit: '15' });
      const lista = m.data || [];
      reel = lista.find(x => /^\W*d[ií]a\s*\d+|cada seguidor es un pixelito|qu[eé] pasar[ií]a ma[ñn]ana/i.test(x.caption || '')) || lista.find(x => x.media_product_type === 'REELS') || lista[0];
    }
    if (!reel) return { error: 'No hay publicaciones' };
    const todos = []; let after = null;
    for (let i = 0; i < 20; i++) {
      const p = { fields: 'id,username,text,like_count,timestamp', limit: '50' }; if (after) p.after = after;
      const c = await igGet(env, `${reel.id}/comments`, p);
      todos.push(...(c.data || []));
      after = c.paging && c.paging.next && c.paging.cursors && c.paging.cursors.after;
      if (!after) break;
    }
    const propios = new Set(['somoslospixelitos']);
    const lista = todos.filter(c => !propios.has(String(c.username || '').toLowerCase()))
      .map(c => ({ user: '@' + c.username, text: c.text || '', likes: c.like_count || 0, t: c.timestamp }))
      .sort((a, b) => b.likes - a.likes || String(a.t).localeCompare(String(b.t)));
    const out = { reel: { id: reel.id, caption: (reel.caption || '').slice(0, 120), fecha: reel.timestamp, link: reel.permalink }, total: lista.length, ganador: lista[0] || null, comentarios: lista.slice(0, 30), leido: new Date().toISOString() };
    if (!mediaId) { COM = out; COM_T = Date.now(); }
    return out;
  } catch (e) { return { error: String(e && e.message || e) }; }
}
async function stats(db, D, env) {
  let enReel = 0; D.P.forEach(p => { if (!p.out) enReel++; });
  const nu = await db.prepare('SELECT handle FROM nuevos').all();
  const nuevos = nu.results.filter(r => { const p = D.P.get(r.handle); return !p || p.out; }).length;
  const { results } = await db.prepare('SELECT handle FROM reclamos').all();
  const claimed = results.filter(r => { const p = D.P.get(r.handle); return p ? !p.out : true; }).length;
  const ig = await seguidores(env);
  // total = seguidores de Instagram en vivo; sin conexión a Instagram, los pixelitos conocidos
  return { total: ig ?? enReel + nuevos, claimed, reclamos: results.length, day: D.day, enVivo: ig !== null };
}
/* Resumen diario de la ciudad: una sola notificación por persona y por día, a la tardecita (desde las 19 h de Paraguay),
   solo a quien tuvo algo nuevo en su lote desde el resumen anterior (visitas, ❤️ o regalitos). Las tablas son las del servidor en vivo (misma base). */
const HORA_RESUMEN = 19, APERTURA = 1000;
// a dónde lleva el "Anunciá acá" (se cambia desde el panel → Publi); por defecto, el WhatsApp de The BnKr Media con el mensaje ya escrito
const CONTACTO_ANUNCIOS = 'https://wa.me/595981187259?text=Hola%21%20Quiero%20anunciar%20mi%20marca%20en%20Pix%C3%A9polis%20%F0%9F%93%A2';
async function contactoAnuncios(db) { try { const r = await db.prepare("SELECT v FROM pushkv WHERE k='px:anuncioContacto'").first(); return (r && r.v) || CONTACTO_ANUNCIOS; } catch (e) { return CONTACTO_ANUNCIOS; } }
const ciudadAbierta = async db => { try { return !!(await db.prepare("SELECT 1 FROM pushkv WHERE k='px:abierta'").first()); } catch (e) { return false; } };
function textoResumen(n) {
  const p = []; if (n.visitas) p.push(n.visitas === 1 ? '1 vecino pasó por tu lote' : `${n.visitas} vecinos pasaron por tu lote`); if (n.likes) p.push(`${n.likes} ❤️`); if (n.regalos) p.push(n.regalos === 1 ? '1 regalito para abrir' : `${n.regalos} regalitos para abrir`);
  return p.length ? { title: 'Novedades en tu lote 🏠', body: p.join(' · ') } : null;
}
async function resumenCiudad(db, forzar) {
  try {
    const hora = new Date(Date.now() - 3 * 3600e3).getUTCHours();
    if (!forzar && hora < HORA_RESUMEN) return null;
    await pxSchema(db);
    const kv = await db.prepare("SELECT v FROM pushkv WHERE k='px:ciudadres:desde'").first();
    if (!forzar && !(await once(db, 'px:ciudadres', 20 * 3600e3))) return null; // una vez por día aunque entren mil pedidos juntos
    const desde = kv ? +kv.v || 0 : Date.now() - 864e5, ahora = Date.now();
    await db.prepare("INSERT INTO pushkv(k,v,t) VALUES('px:ciudadres:desde',?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, t=excluded.t").bind(String(ahora), ahora).run();
    const vis = (await db.prepare('SELECT handle, COUNT(*) n, SUM(regalo IS NOT NULL AND abierto=0) g FROM libro WHERE t>? GROUP BY handle').bind(desde).all()).results || [];
    const lks = (await db.prepare('SELECT handle, COUNT(*) n FROM lote_likes WHERE t>? GROUP BY handle').bind(desde).all()).results || [];
    const por = new Map(); for (const r of vis) por.set(r.handle, { visitas: r.n, regalos: r.g || 0, likes: 0 });
    for (const r of lks) { const o = por.get(r.handle) || { visitas: 0, regalos: 0, likes: 0 }; o.likes = r.n; por.set(r.handle, o); }
    let sent = 0, gente = 0;
    for (const [h, n] of por) { const tx = textoResumen(n); if (!tx) continue; gente++; sent += await avisarA(db, h, 'ciudad', tx.title, tx.body, { url: '/ciudad/' }); }
    if (gente) await db.prepare('INSERT INTO difusion(tipo,title,body,url,t,sent,total) VALUES(?,?,?,?,?,?,?)').bind('ciudad', 'Resumen diario de la ciudad', `${gente} ${gente === 1 ? 'persona tuvo' : 'personas tuvieron'} novedades en su lote`, '/ciudad/', ahora, sent, gente).run();
    return { gente, sent };
  } catch (e) { try { console.log('resumenCiudad', e && e.message); } catch {} return null; }
}
/* Mascotas (17/12/2026): presentación (una sola vez a quien todavía no tiene) y cuidados (comer, jugar, pasear).
   Criterio: de 10 a 21 h de Paraguay, como mucho uno por día, y después de 3 seguidos sin que vuelva no se insiste más hasta que entre. De a pocos por pasada, para no pasarse del límite de Cloudflare. */
const PET_AV = { com: n => [`${n}: ¡hora de comer! 🍖`, 'Tengo la panza vacía. ¿Pasás a darme algo rico?'], jug: n => [`${n} quiere jugar ⚽`, 'Ya tengo la pelota lista. ¿Venís un ratito?'], pas: n => [`${n} te extraña 🐾`, '¡Te extraño! Volvé y sacame de paseo por los lotes.'] };
async function avisosMascota(db) {
  try {
    const t = Date.now(), hora = new Date(t - 3 * 3600e3).getUTCHours(); if (hora < 10 || hora >= 21) return;
    if (!(await once(db, 'px:mascota', 60e3))) return;
    await db.prepare('CREATE TABLE IF NOT EXISTS mascota_hola(handle TEXT PRIMARY KEY, t INTEGER NOT NULL)').run();
    await db.prepare('SELECT 1 FROM mascota_cuidado LIMIT 1').first(); // si el servidor de la ciudad todavía no se actualizó, se corta acá y se reintenta después
    const sin = (await db.prepare('SELECT DISTINCT s.handle h FROM pxsub s JOIN reclamos r ON r.handle = s.handle WHERE r.t < ?1 AND NOT EXISTS (SELECT 1 FROM mascotas m WHERE m.handle = s.handle) AND NOT EXISTS (SELECT 1 FROM mascota_hola o WHERE o.handle = s.handle) LIMIT 5').bind(t - 3600e3).all()).results || [];
    for (const { h } of sin) if ((await db.prepare('INSERT OR IGNORE INTO mascota_hola(handle, t) VALUES(?,?)').bind(h, t).run()).meta.changes) await avisarA(db, h, 'mascota', '¡Hola! Soy tu nueva mascota 🐾', '¡Conoceme! Elegime, poneme un nombre y salgamos a pasear por Pixépolis.', { url: '/ciudad/?mascota=1' });
    const V = (k, hs) => `(c.${k} - (?1 - c.${k}t) * 100.0 / ${hs * 3600e3})`; // cuánto le queda ahora de cada barra
    const mal = (await db.prepare(`SELECT c.handle h, m.m, ${V('com', 24)} com, ${V('jug', 36)} jug, ${V('pas', 48)} pas FROM mascota_cuidado c JOIN mascotas m ON m.handle = c.handle WHERE c.avisos < 3 AND c.avisot < ?2 AND MAX(c.comt, c.jugt, c.past) < ?3 AND EXISTS (SELECT 1 FROM pxsub s WHERE s.handle = c.handle) AND MIN(${V('com', 24)}, ${V('jug', 36)}, ${V('pas', 48)}) < 20 AND m.m NOT LIKE '%"off":1%' LIMIT 5`).bind(t, t - 22 * 3600e3, t - 6 * 3600e3).all()).results || [];
    for (const r of mal) { if (!(await db.prepare('UPDATE mascota_cuidado SET avisot = ?2, avisos = avisos + 1 WHERE handle = ?1 AND avisot < ?3').bind(r.h, t, t - 22 * 3600e3).run()).meta.changes) continue;
      const bajos = ['com', 'jug', 'pas'].filter(k => r[k] < 20); let m = {}; try { m = JSON.parse(r.m); } catch (e) {} // si le faltan varias cosas, va rotando el mensaje según el día
      const [a, b] = PET_AV[bajos[Math.floor(t / 864e5) % bajos.length]](m.n || { gato: 'Tu gatito', perro: 'Tu perrito', loro: 'Tu lorito' }[m.t] || 'Tu mascota'); await avisarA(db, r.h, 'mascota', a, b, { url: '/ciudad/?mascota=1' }); }
  } catch (e) { try { console.log('avisosMascota', e && e.message); } catch {} }
}
// Avisos de seguidores (cada 100 y las metas) y de Instagram desconectado
async function metaCheck(db, st, env) {
  try {
    if (env.IG_TOKEN && IGERR) await alert(db, 'problema', 'Instagram no responde', 'No pudimos leer los seguidores: ' + IGERR.slice(0, 120), { key: 'igerr', every: 6 * 3600e3, url: '/admin/' });
    // Avisos a usuarios: salió el Reel nuevo (cuando la web pasa a un día nuevo) y "faltan X seguidores"
    await pxSchema(db);
    await resumenCiudad(db); await avisosMascota(db);
    const kv = await db.prepare("SELECT v FROM pushkv WHERE k='px:reeldia'").first();
    if (!kv) await db.prepare("INSERT OR IGNORE INTO pushkv(k,v,t) VALUES('px:reeldia',?,?)").bind(String(st.day), Date.now()).run();
    else if (+st.day > +kv.v) {
      const up = await db.prepare("UPDATE pushkv SET v=?, t=? WHERE k='px:reeldia' AND CAST(v AS INTEGER)<? RETURNING k").bind(String(st.day), Date.now(), +st.day).first();
      if (up) await difundir(db, 'reel', `¡Salió el Reel del día ${st.day}! 🎬`, 'Mirá qué hicieron los pixelitos y quién ganó el sorteo.', { url: 'https://www.instagram.com/somoslospixelitos/' });
    }
    // Abrió la tienda de Pixel Coins (TEBEX_VIVO=1): una sola vez, aviso a los mayores de 18 y marca para el cartel de la ciudad
    if (env.TEBEX_TOKEN && env.TEBEX_VIVO === '1') {
      const abre = await db.prepare("INSERT OR IGNORE INTO pushkv(k,v,t) VALUES('px:tienda','1',?) RETURNING k").bind(Date.now()).first();
      if (abre) {
        const n = await difundir(db, 'novedades', '¡Abrió la tienda de Pixel Coins! 🪙', 'Ya podés comprar Pixel Coins para decorar tu casa y personalizar tu pixelito.', { key: 'tienda-coins', url: '/?mi=1&tab=tienda', solo: await adultos(db) });
        await alert(db, 'meta', 'Abrió la tienda de Pixel Coins', `La compra está abierta para mayores de 18. El aviso les llegó a ${n} dispositivos.`, { key: 'tienda-coins', every: 3650 * 864e5 });
      }
    }
    if (!st.enVivo) return;
    // Apertura de Pixépolis Club: al llegar a los 1.000 seguidores la ciudad se abre sola para todos (queda anotado y no se vuelve a cerrar aunque baje el número) y sale el aviso
    if (st.total >= APERTURA) {
      const nueva = await db.prepare("INSERT OR IGNORE INTO pushkv(k,v,t) VALUES('px:abierta','1',?) RETURNING k").bind(Date.now()).first();
      if (nueva) { await difundir(db, 'novedades', '¡Abrió Pixépolis Club! 🏙️', 'Llegamos a los 1.000. Entrá a la ciudad con tu pixelito: tu lote te está esperando.', { key: 'abrio', url: '/ciudad/' }); await alert(db, 'meta', '¡1.000 seguidores! Pixépolis Club se abrió sola', 'La ciudad ya está abierta para todos. Falta subir el Reel de apertura y pasarla a la portada.', { key: 'abrio', every: 3650 * 864e5, url: '/admin/#ciudad' }); }
    }
    const METAS_PX = [[1000, '¡abre Pixépolis Club!'], [2500, 'evento especial en los Reels']];
    const nx = METAS_PX.find(([n]) => st.total < n);
    if (nx) for (const th of [100, 50, 10]) {
      const falta = nx[0] - st.total;
      if (falta <= th) { await difundir(db, 'metas', `¡Faltan ${falta} seguidores para los ${nx[0].toLocaleString('es')}!`, `Al llegar: ${nx[1]}. Compartí tu pixelito para sumar gente 👾`, { key: `meta:${nx[0]}:${th}`, url: '/' }); break; }
    }
    const c = Math.floor(st.total / 100) * 100;
    if (c >= 100 && await once(db, 'meta:' + c, 3650 * 864e5)) {
      const META = { 1000: '¡1.000 seguidores! Toca abrir Pixépolis Club.', 2500: '¡2.500 seguidores! Toca el evento especial en los Reels.' };
      await alert(db, 'meta', META[c] ? 'Meta cumplida' : `${c.toLocaleString('es')} seguidores`, META[c] || `Llegamos a ${c.toLocaleString('es')} seguidores (${st.claimed} pixelitos reclamados).`, { url: '/admin/' });
    }
  } catch (e) {}
}
const pickC = arr => arr[Math.floor(Math.random() * arr.length)];
// Pixelito de alguien que nos sigue pero todavía no salió en un Reel
async function nuevoDe(db, D, handle) {
  const n = await db.prepare('SELECT shirt, hair, skin, pants FROM nuevos WHERE handle=?').bind(handle).first();
  return n ? { num: null, handle, day: D.day + 1, act: 'llega en el próximo Reel', ...n, out: 0, nuevo: true } : null;
}
async function pixelito(db, D, handle) { const p = D.P.get(handle); return p && !p.out ? p : (await nuevoDe(db, D, handle)) || p || null; }
const pick = (arr, n) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
const islasCon = D => D.islas.map(i => ({ ...i, vecinos: pick(D.byDay[i.day] || [], 4).map(({ shirt, hair, skin, pants }) => ({ shirt, hair, skin, pants })) }));

// Arma la respuesta del bot para un @ (crea el link único si corresponde)
async function botReply(db, D, env, handle, origin, sigue, modo) {
  if (modo === 'reset') return resetReply(db, D, handle, origin);
  // sigue: true/false según Instagram (is_user_follow_business); undefined si no se pudo saber
  if (sigue === false) return { kind: 'nofollow', text: `¡Hola! Para tener tu pixelito primero seguí a @somoslospixelitos 👾 Después mandá RECLAMAR de nuevo.` };
  let p = await pixelito(db, D, handle);
  if (sigue === true && (!p || p.out)) {
    await db.prepare('INSERT OR IGNORE INTO nuevos(handle, t, shirt, hair, skin, pants) VALUES(?,?,?,?,?,?)').bind(handle, now(), pickC(COL.shirt), pickC(COL.hair), pickC(COL.skin), pickC(COL.pants)).run();
    p = await nuevoDe(db, D, handle);
  }
  let sinver = false;
  if (sigue === undefined && (!p || p.out)) { // Instagram no dijo si nos sigue: link igual, y la página le exige seguirnos (pedido de George, 19/12/2026)
    await db.batch([
      db.prepare('INSERT OR IGNORE INTO nuevos(handle, t, shirt, hair, skin, pants) VALUES(?,?,?,?,?,?)').bind(handle, now(), pickC(COL.shirt), pickC(COL.hair), pickC(COL.skin), pickC(COL.pants)),
      db.prepare('INSERT OR IGNORE INTO sinver(handle, t, dijo) VALUES(?,?,0)').bind(handle, now()),
    ]);
    p = await nuevoDe(db, D, handle); sinver = true;
  }
  if (!p) return { kind: 'none', text: `¡Hola! Todavía no encontramos tu pixelito 👀 Si recién nos seguiste, aparecés en el próximo Reel. Después mandá RECLAMAR de nuevo.` };
  if (p.out) return { kind: 'out', text: `Tu pixelito salió volando en cohete 🚀 porque dejaste de seguirnos. ¡Volvé a seguirnos y su lugar te espera!` };
  const raw = b64url(crypto.getRandomValues(new Uint8Array(18)));
  const t = now();
  await db.batch([
    db.prepare('DELETE FROM links WHERE handle=? OR exp<?').bind(handle, t),
    db.prepare('INSERT INTO links(th, handle, created, exp) VALUES(?,?,?,?)').bind(await sha(raw), handle, t, t + LINK_HOURS * 3600e3),
  ]);
  const url = `${origin}/?t=${raw}`;
  const hola = sinver ? `¡Hola! Para reclamar tu pixelito tenés que seguir a @somoslospixelitos 👾 Si ya nos seguís, entrá acá y armalo:` : p.nuevo ? `¡Hola! Ya sos parte de Los Pixelitos 👾 Tu pixelito llega en el próximo Reel, pero ya podés reclamarlo y armarlo:` : `¡Hola! Tu pixelito #${p.num} te está esperando 👾`;
  return { kind: 'link', url, text: `${hola}\n${url}\nEl link es solo tuyo y vence en ${LINK_HOURS} horas.` };
}

// RESTABLECER por DM: link de 1 hora que abre directo la pantalla de contraseña nueva
async function resetReply(db, D, handle, origin) {
  const cu = await db.prepare('SELECT 1 FROM cuentas WHERE handle=?').bind(handle).first();
  if (!cu) return { kind: 'noclave', text: `Todavía no tenés contraseña 🔒 Mandá RECLAMAR y la creás en tu primer ingreso.` };
  const p = await pixelito(db, D, handle);
  if (p && p.out) return { kind: 'out', text: `Tu pixelito salió volando en cohete 🚀 porque dejaste de seguirnos. ¡Volvé a seguirnos y su lugar te espera!` };
  const raw = b64url(crypto.getRandomValues(new Uint8Array(18))), t = now();
  await db.batch([
    db.prepare('DELETE FROM links WHERE handle=? OR exp<?').bind(handle, t),
    db.prepare('INSERT INTO links(th, handle, created, exp) VALUES(?,?,?,?)').bind(await sha(raw), handle, t, t + RESET_MIN * 60e3),
  ]);
  const url = `${origin}/?t=${raw}&clave=1`;
  return { kind: 'reset', url, text: `🔑 Para restablecer tu contraseña entrá acá y elegí una nueva:\n${url}\nEl link es solo tuyo y vence en ${RESET_MIN} minutos. Si no lo pediste, ignoralo: tu contraseña sigue igual.` };
}

// Un token es un link del DM (24 h, prueba que sos dueño del @) o una sesión iniciada con contraseña (30 días)
async function byToken(db, raw) { const r = await tokenInfo(db, raw); return r ? r.handle : null; }
async function tokenInfo(db, raw) {
  if (!raw || raw.length > 64) return null;
  const th = await sha(raw);
  const l = await db.prepare('SELECT handle, exp FROM links WHERE th=?').bind(th).first();
  if (l && l.exp >= now()) return { handle: l.handle, dm: true };
  const s = await db.prepare('SELECT handle, exp FROM sesiones WHERE th=?').bind(th).first();
  if (s && s.exp >= now()) return { handle: s.handle, dm: false };
  return null;
}

/* ---------- contraseñas ---------- */
const SES_DIAS = 30;
async function pbkdf2(pw, saltHex) {
  const salt = new Uint8Array(saltHex.match(/../g).map(h => parseInt(h, 16)));
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 }, key, 256));
}
async function nuevaSesion(db, handle) {
  const raw = b64url(crypto.getRandomValues(new Uint8Array(24))), t = now();
  await db.batch([
    db.prepare('DELETE FROM sesiones WHERE exp<?').bind(t),
    db.prepare('INSERT INTO sesiones(th, handle, created, exp) VALUES(?,?,?,?)').bind(await sha(raw), handle, t, t + SES_DIAS * 864e5),
  ]);
  return raw;
}
// Como mucho 8 intentos fallidos cada 15 minutos por @ y por conexión
async function frenado(db, keys) {
  const t = now();
  for (const k of keys) {
    const r = await db.prepare('SELECT n, t FROM intentos WHERE k=?').bind(k).first();
    if (r && t - r.t < 15 * 60e3 && r.n >= 8) return true;
  }
  return false;
}
async function fallo(db, keys) {
  const t = now();
  for (const k of keys) await db.prepare(`INSERT INTO intentos(k, n, t) VALUES(?1, 1, ?2) ON CONFLICT(k) DO UPDATE SET n = CASE WHEN ?2 - t > 900000 THEN 1 ELSE n + 1 END, t = CASE WHEN ?2 - t > 900000 THEN ?2 ELSE t END`).bind(k, t).run();
}
const claveOk = p => typeof p === 'string' && p.length >= 6 && p.length <= 72;

async function mine(db, D, env, handle) {
  const p = await pixelito(db, D, handle);
  if (!p) return null;
  const c = await db.prepare('SELECT ord, look, t FROM reclamos WHERE handle=?').bind(handle).first();
  const cu = await db.prepare('SELECT 1 FROM cuentas WHERE handle=?').bind(handle).first();
  if (c) { const L = JSON.parse(c.look); if (L.regaloOk && !L.regalo) await acreditar(db, handle, REGALO_COINS, 'regalo', 'Regalo de fundador', 'regalo-' + handle); }
  return { pixelito: p, claim: c ? { ord: c.ord, t: c.t, look: JSON.parse(c.look) } : null, tieneClave: !!cu, edad: await edadDe(db, handle), ...(await bolsillo(db, handle)), pagos: pagosModo(env, handle), islas: islasCon(D), stats: await stats(db, D, env) };
}
async function bolsillo(db, handle) {
  const b = await db.prepare('SELECT coins FROM billetera WHERE handle=?').bind(handle).first();
  const a = await db.prepare('SELECT pieza FROM armario WHERE handle=?').bind(handle).all();
  return { coins: b ? b.coins : 0, armario: a.results.map(r => r.pieza) };
}
// 'tebex' con TEBEX_TOKEN: mientras TEBEX_VIVO no sea '1' solo lo ve la cuenta admin (para pagos de prueba);
// 'xsolla' cuando están sus claves; 'prueba' solo con DEV=1 (acredita sin cobrar); si no, 'pronto'
const tebexPara = (env, handle) => !!env.TEBEX_TOKEN && (env.TEBEX_VIVO === '1' || handle === ADMIN(env));
const pagosModo = (env, handle) => tebexPara(env, handle) ? 'tebex' : env.XSOLLA_API_KEY && env.XSOLLA_PROJECT && env.XSOLLA_MERCHANT ? 'xsolla' : env.DEV === '1' ? 'prueba' : 'pronto';
async function acreditar(db, handle, coins, tipo, detalle, ref) {
  const t = now();
  const r = await db.prepare('INSERT OR IGNORE INTO movimientos(handle, tipo, coins, detalle, ref, t) VALUES(?,?,?,?,?,?)').bind(handle, tipo, coins, detalle, ref, t).run();
  if (!r.meta.changes) return false; // ese pago ya se acreditó
  await db.prepare('INSERT INTO billetera(handle, coins, upd) VALUES(?1, ?2, ?3) ON CONFLICT(handle) DO UPDATE SET coins = coins + ?2, upd = ?3').bind(handle, coins, t).run();
  return true;
}
// Firma de los avisos de Xsolla: Authorization: Signature sha1(cuerpo + clave secreta del proyecto)
async function xsollaValido(req, body, secret) {
  if (!secret) return false;
  const got = (req.headers.get('authorization') || '').replace(/^Signature\s+/i, '').trim();
  const want = hex(await crypto.subtle.digest('SHA-1', enc.encode(body + secret)));
  if (got.length !== want.length) return false;
  let d = 0; for (let i = 0; i < want.length; i++) d |= want.charCodeAt(i) ^ got.charCodeAt(i);
  return d === 0;
}
async function xsollaToken(env, handle, sku, origin, t) {
  const sandbox = env.XSOLLA_SANDBOX !== '0';
  const r = await fetch(`https://store.xsolla.com/api/v3/project/${env.XSOLLA_PROJECT}/admin/payment/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Basic ' + btoa(`${env.XSOLLA_MERCHANT}:${env.XSOLLA_API_KEY}`) },
    body: JSON.stringify({
      sandbox,
      user: { id: { value: handle }, name: { value: handle }, country: { value: 'PY', allow_modify: true } },
      purchase: { items: [{ sku, quantity: 1 }] },
      settings: { language: 'es', currency: 'USD', return_url: `${origin}/?t=${encodeURIComponent(t)}&pago=ok` },
    }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.token) throw new Error((j.errorMessage || j.message || 'Xsolla ' + r.status));
  return `https://${sandbox ? 'sandbox-' : ''}secure.xsolla.com/paystation4/?token=${encodeURIComponent(j.token)}`;
}

/* ---------- Tebex (Headless API) ----------
   TEBEX_TOKEN = token público de la tienda; TEBEX_WEBHOOK_SECRET = clave del webhook /api/tebex.
   El pedido se guarda en D1 antes de ir a pagar y viaja en custom.pedido: el @ nunca sale de lo que mande el navegador.
   Las coins salen de los productos pagados que informa Tebex (nombre "300 Pixel Coins"), no del pedido: la canasta se puede editar desde afuera. */
const packDeNombre = n => { const m = /^\s*([\d.,]+)\s+Pixel Coins\s*$/i.exec(String(n || '')); if (!m) return null; const c = +m[1].replace(/[.,]/g, ''); return Object.keys(PACKS).find(k => PACKS[k][0] === c) || null; };
async function tebexApi(env, ruta, body) {
  // agregar un paquete va a /api/baskets/…, sin el token (la documentación dice otra cosa, pero esa ruta da 404)
  const r = await fetch('https://headless.tebex.io/api/' + (ruta.startsWith('baskets/') ? ruta : `accounts/${encodeURIComponent(env.TEBEX_TOKEN.trim())}/${ruta}`), {
    method: body ? 'POST' : 'GET', headers: { accept: 'application/json', ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Tebex ${r.status} ${ruta.split('/')[0]}: ${String(j.detail || j.title || j.message || '').split(env.TEBEX_TOKEN.trim()).join('***')}`);
  return j.data;
}
async function tebexPago(env, db, handle, sku, origin) {
  const paq = (await tebexApi(env, 'packages') || []).find(p => packDeNombre(p.name) === sku);
  if (!paq) throw new Error('Tebex: falta el paquete ' + sku);
  const id = crypto.randomUUID();
  await db.prepare('INSERT INTO tebex_pedidos(id, handle, sku, t) VALUES(?,?,?,?)').bind(id, handle, sku, now()).run();
  const c = await tebexApi(env, 'baskets', { complete_url: `${origin}/?pago=ok`, cancel_url: `${origin}/?mi=1`, complete_auto_redirect: true, custom: { pedido: id } });
  const u = await tebexApi(env, `baskets/${encodeURIComponent(c.ident)}/packages`, { package_id: String(paq.id), quantity: 1 });
  const link = (u && u.links && u.links.checkout) || (c.links && c.links.checkout);
  if (!/^https:\/\//.test(link || '')) throw new Error('Tebex: sin link de pago');
  return { url: link, ident: c.ident };
}
// X-Signature = HMAC-SHA256(sha256(cuerpo) en hex, clave del webhook) en hex
async function tebexValido(req, body, secret) {
  if (!secret) return false;
  const got = (req.headers.get('x-signature') || '').trim().toLowerCase();
  const h = hex(await crypto.subtle.digest('SHA-256', enc.encode(body)));
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const want = hex(await crypto.subtle.sign('HMAC', key, enc.encode(h)));
  if (got.length !== want.length) return false;
  let d = 0; for (let i = 0; i < want.length; i++) d |= want.charCodeAt(i) ^ got.charCodeAt(i);
  return d === 0;
}

/* ---------- Instagram (Meta) ---------- */
async function igValid(req, body, secret) {
  if (!secret) return false;
  const sig = (req.headers.get('x-hub-signature-256') || '').replace(/^sha256=/, '');
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = hex(await crypto.subtle.sign('HMAC', key, enc.encode(body)));
  if (mac.length !== sig.length) return false;
  let d = 0; for (let i = 0; i < mac.length; i++) d |= mac.charCodeAt(i) ^ sig.charCodeAt(i);
  return d === 0;
}
// Token de Instagram Login (empieza con IG) -> graph.instagram.com y "me";
// token de Facebook / usuario del sistema (EAA...) -> graph.facebook.com y el id de la cuenta de Instagram.
const IG_ID = '17841413502664396';
function api(env) {
  const t = String(env.IG_TOKEN || '');
  return t.startsWith('IG')
    ? { base: 'https://graph.instagram.com/v21.0', me: 'me' }
    : { base: 'https://graph.facebook.com/v21.0', me: env.IG_USER_ID || IG_ID };
}
// 15/12/2026: el bot de DM (RECLAMAR) usa su propio token de Instagram Login (IG_DM_TOKEN); IG_TOKEN queda para publicar e insights
function dm(env) { const tk = env.IG_DM_TOKEN || env.IG_TOKEN; return { ...api({ IG_TOKEN: tk, IG_USER_ID: env.IG_USER_ID }), tk }; }
async function igPerfil(env, id) {
  const { base, tk } = dm(env);
  const r = await fetch(`${base}/${id}?fields=username,is_user_follow_business&access_token=${encodeURIComponent(tk)}`);
  const j = await r.json();
  if (!r.ok) {
    // 19/12/2026: con algunas cuentas Instagram responde "(#9010) No matching Instagram user" y el bot se quedaba callado.
    // Plan B: el @ sale de la conversación misma (también lo da Instagram); no se sabe si sigue, así que botReply decide con los datos del Reel.
    const msg = (j.error && j.error.message) || r.status; log({ ev: 'perfil error', msg });
    try { const c = await (await fetch(`${base}/${dm(env).me}/conversations?platform=instagram&user_id=${encodeURIComponent(id)}&fields=participants&access_token=${encodeURIComponent(tk)}`)).json();
      for (const k of c.data || []) for (const q of (k.participants && k.participants.data) || []) if (String(q.id) === String(id) && q.username) return { handle: handleOf(q.username), sigue: undefined, planB: true }; } catch (e) {}
    return { error: String(msg) };
  }
  return j.username ? { handle: handleOf(j.username), sigue: typeof j.is_user_follow_business === 'boolean' ? j.is_user_follow_business : undefined } : null;
}
async function igSend(env, id, text) {
  const { base, me, tk } = dm(env);
  const r = await fetch(`${base}/${me}/messages`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${tk}` },
    body: JSON.stringify({ recipient: { id }, message: { text } }),
  });
  const j = await r.json().catch(() => ({}));
  log({ ev: r.ok ? 'respuesta enviada' : 'respuesta error', msg: r.ok ? undefined : (j.error && j.error.message) || r.status });
  return r.ok ? null : String((j.error && j.error.message) || r.status);
}
const BORRAR = /\bborrar\b/i;
async function igHandle(env, db, D, payload, origin, av) {
  for (const e of payload.entry || []) {
    for (const m of e.messaging || []) {
      const text = m.message && !m.message.is_echo ? m.message.text || '' : '';
      const modo = RESET.test(text) ? 'reset' : WORD.test(text) ? 'reclamar' : BORRAR.test(text) ? 'borrar' : null;
      log({ ev: 'mensaje', modo });
      if (!modo) continue;
      const u = await igPerfil(env, m.sender.id);
      // 19/12/2026: si Instagram no deja leer el perfil o mandar la respuesta, queda un aviso en el panel (antes fallaba en silencio)
      if (!u || u.error) { av('problema', 'El bot no pudo contestar un DM', `Llegó ${modo.toUpperCase()} pero Instagram no dejó leer el perfil de quien escribió${u && u.error ? ': ' + u.error : '.'}`, { key: 'dmperfil', every: 600e3, url: '/admin/' }); continue; }
      if (modo === 'borrar') {
        await db.prepare('INSERT INTO pedidos(handle, tipo, texto, t) VALUES(?,?,?,?)').bind(u.handle, 'borrar', text.slice(0, 300), now()).run();
        av('borrar', 'Pedido de BORRAR datos', `${u.handle} pidió borrar sus datos. Revisalo en el panel.`, { url: '/admin/#pedidos' });
        await igSend(env, m.sender.id, 'Recibimos tu pedido para borrar tus datos de Pixépolis. Lo hacemos a mano en los próximos días y te avisamos por acá.');
        continue;
      }
      if (modo === 'reset') av('restablecer', 'Pedido de contraseña', `${u.handle} pidió restablecer su contraseña por DM.`, { url: '/admin/#fundadores' });
      const r = await botReply(db, D, env, u.handle, origin, u.sigue, modo);
      const ee = await igSend(env, m.sender.id, r.text);
      if (ee) av('problema', 'El bot no pudo contestar un DM', `${u.handle} mandó ${modo.toUpperCase()} y la respuesta no salió: ${ee}`, { key: 'dmenvio:' + u.handle, every: 600e3, url: '/admin/' });
    }
  }
}


/* ---------- minijuegos (solo diversión: no dan coins ni premios, y nada es al azar pagando) ----------
   Todos juegan el mismo tablero / la misma secuencia del día (semilla = fecha de Paraguay).
   baile: pasos seguidos (más es mejor). memoria6/8/12: milisegundos (menos es mejor). */
const JUEGOS = { // max: gana el número más alto · min y top: marcas creíbles
  // dash.desde = cuando salió el Dash con portales (30/11/2026): las marcas de antes eran de un juego más fácil y no cuentan en los tops
  dash: { max: true, min: 1, top: 100000, desde: 1796057600000 }, salto: { max: true, min: 1, top: 5000 }, carrera: { max: true, min: 1, top: 100000 }, buscar: { max: true, min: 1, top: 2000 },
  nado: { max: false, min: 60, top: 900 }, torre: { max: true, min: 1, top: 2000 }, ramo: { max: true, min: 1, top: 5000 }, snacks: { max: true, min: 1, top: 5000 }, disfraces: { max: true, min: 1, top: 5000 }, huevos: { max: true, min: 1, top: 5000 }, notas: { max: true, min: 1, top: 5000 }, mimos: { max: true, min: 1, top: 5000 }, meteoros: { max: true, min: 1, top: 5000 }, linternas: { max: true, min: 1, top: 5000 }, boing: { max: true, min: 1, top: 20000 }, hormigas: { max: true, min: 1, top: 5000 }, historieta: { max: true, min: 1, top: 500 }, tostadas: { max: true, min: 1, top: 2000 }, coreo: { max: true, min: 1, top: 200 }, leyes: { max: true, min: 1, top: 1000 }, fuegos: { max: true, min: 1, top: 20000 }, pescapiedra: { max: true, min: 1, top: 5000 }, patitos: { max: true, min: 1, top: 2000 }, mozo: { max: true, min: 1, top: 2000 }, ritmo: { max: true, min: 1, top: 20000 }, jueguito: { max: true, min: 1, top: 3000 }, bolitas: { max: true, min: 1, top: 3000 }, tijeras: { max: true, min: 1, top: 20000 }, regar: { max: true, min: 1, top: 20000 }, shhh: { max: true, min: 1, top: 2000 }, hielo: { max: true, min: 1, top: 5000 }, tobogan: { max: true, min: 1, top: 100000 }, zoo: { max: true, min: 1, top: 2000 }, buzo: { max: true, min: 1, top: 2000 }, pizza: { max: true, min: 1, top: 500 }, box: { max: true, min: 1, top: 1000 }, estatua: { max: true, min: 1, top: 500 }, museo: { max: true, min: 1, top: 200 }, perros: { max: true, min: 1, top: 20000 }, fichas: { max: true, min: 1, top: 1000 }, bolos: { max: true, min: 1, top: 100000 }, conga: { max: true, min: 1, top: 167 }, penales: { max: true, min: 1, top: 2000 }, touch: { max: true, min: 1, top: 200000 },
  baile: { max: true, min: 1, top: 500 }, memoria6: { max: false, min: 6 * 500, top: 30 * 60e3 }, memoria8: { max: false, min: 8 * 500, top: 30 * 60e3 }, memoria12: { max: false, min: 12 * 500, top: 30 * 60e3 } };
function semilla(str) { let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h = (h + 0x6D2B79F5) | 0; let x = Math.imul(h ^ (h >>> 15), 1 | h); x ^= x + Math.imul(x ^ (x >>> 7), 61 | x); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
async function juegosInfo(db, D, handle) {
  const dia = pyDay();
  const { results } = await db.prepare('SELECT handle, look FROM reclamos ORDER BY ord').all();
  const rnd = semilla('memoria-' + dia), lista = results.slice();
  for (let i = lista.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [lista[i], lista[j]] = [lista[j], lista[i]]; }
  const pixelitos = [];
  for (const r of lista) {
    if (pixelitos.length >= 12) break;
    let L = {}; try { L = JSON.parse(r.look); } catch (e) {}
    const p = await pixelito(db, D, r.handle);
    if (p && p.out) continue;
    const b = p || {};
    pixelitos.push({ handle: r.handle, L: { s: L.shirt || b.shirt || '#FF3D7F', pa: L.pants || b.pants || '#37474F', h: L.hair || b.hair || '#633806', k: L.skin || b.skin || '#FFD3A5', style: L.style, outfit: L.outfit, traje: L.ropa || {} }, acc: L.acc || '' });
  }
  const mios = {}, top = {};
  if (handle) {
    const { results: m } = await db.prepare('SELECT juego, dia, valor, t FROM juegos WHERE handle=?').bind(handle).all();
    for (const r of m) { const g = JUEGOS[r.juego]; if (!g || r.t < (g.desde || 0)) continue; const o = mios[r.juego] || (mios[r.juego] = {}); if (r.dia === dia) o.hoy = r.valor; if (o.siempre == null || (g.max ? r.valor > o.siempre : r.valor < o.siempre)) o.siempre = r.valor; }
  }
  // top del día (5) y top 3 de todos los tiempos de cada juego, en un solo viaje a la base
  const ks = Object.keys(JUEGOS), res = await db.batch(ks.flatMap(k => [topHoy(db, k, dia), topSiempre(db, k)])), historico = {};
  ks.forEach((k, i) => { top[k] = res[2 * i].results || []; historico[k] = res[2 * i + 1].results || []; });
  return { dia, pixelitos, mios, top, historico };
}
const topHoy = (db, k, dia) => db.prepare(`SELECT handle, valor FROM juegos WHERE juego=? AND dia=? AND t>=? ORDER BY valor ${JUEGOS[k].max ? 'DESC' : 'ASC'}, t ASC LIMIT 5`).bind(k, dia, JUEGOS[k].desde || 0);
// de todos los tiempos: la mejor marca de cada persona (nadie ocupa dos puestos); si empatan, va primero quien la hizo antes
const topSiempre = (db, k) => db.prepare(`SELECT handle, ${JUEGOS[k].max ? 'MAX' : 'MIN'}(valor) valor FROM juegos WHERE juego=? AND t>=? GROUP BY handle ORDER BY valor ${JUEGOS[k].max ? 'DESC' : 'ASC'}, MIN(t) ASC LIMIT 3`).bind(k, JUEGOS[k].desde || 0);

/* ---------- rutas ---------- */
export async function onRequest(ctx) {
  const { request: req, env, params } = ctx;
  const db = env.DB;
  const url = new URL(req.url);
  const path = (params.path || []).join('/');
  const M = req.method;
  try {
    await init(db);
    const D = await loadData(ctx);
    // avisos push al admin: se mandan después de responder, así no demoran nada
    const ojo = async (o, yo) => new Response(await tapar(db, JSON.stringify(o), yo), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } }); // los @ de menores (y de quien no dijo su edad) salen como "Pixelito 12345"
    const av = (type, title, body, opt) => ctx.waitUntil(alert(db, type, title, body, opt));

    // Edad (22/12/2026): se dice una sola vez. Sin edad no se reclama, no se juega con récord y no se entra a la ciudad; menos de 13, cuenta cerrada; menos de 18, sin compras con dinero
    if (path === 'edad' && M === 'POST') {
      const b = await req.json().catch(() => ({})), h = await byToken(db, b.t);
      if (!h) return fail(BAD_LINK, 404);
      const r = await edadGuardar(db, h, b.nac); return json(r, r.error ? 400 : 200);
    }
    const sinEdad = e => json({ error: e === 'bloqueada' ? 'Esta cuenta está cerrada. Si es un error, un adulto puede escribir a ayuda@pixepolis.com.' : 'Primero decinos tu fecha de nacimiento.', edad: e }, 403);

    // Retrato de un pixelito reclamado (lo usa la rutina del Reel para el ganador del sorteo diario)
    // Todos los pixelitos reclamados con su look (para los juegos: así no se repiten siempre los mismos)
    if (path === 'pixelitos' && M === 'GET') {
      const { results } = await db.prepare('SELECT handle, look FROM reclamos ORDER BY ord').all(), out = [];
      for (const r of results) { const b = D.P.get(r.handle); if (b && b.out) continue; let L = {}; try { L = JSON.parse(r.look) || {}; } catch (e) {}
        out.push({ handle: r.handle, L: { s: L.shirt || (b && b.shirt) || '#FF3D7F', pa: L.pants || (b && b.pants) || '#37474F', h: L.hair || (b && b.hair) || '#633806', k: L.skin || (b && b.skin) || '#FFD3A5', style: L.style, outfit: L.outfit, traje: L.ropa || {} }, acc: L.acc || '' }); }
      return ojo({ pixelitos: out.slice(0, 2000) }, null);
    }
    if (path === 'retrato' && M === 'GET') {
      const h = handleOf(url.searchParams.get('h') || '');
      const c = HANDLE_RE.test(h) ? await db.prepare('SELECT ord, look FROM reclamos WHERE handle=?').bind(h).first() : null;
      if (!c) return fail('No reclamado', 404);
      const p = await pixelito(db, D, h); let L = {}; try { L = JSON.parse(c.look); } catch (e) {}
      return json({ handle: h, ord: c.ord, fundador: !!L.regaloOk, base: p ? { shirt: p.shirt, pants: p.pants, hair: p.hair, skin: p.skin } : {},
        look: { shirt: L.shirt, pants: L.pants, hair: L.hair, skin: L.skin, style: L.style, outfit: L.outfit, acc: L.acc, ropa: L.ropa || {}, isla: L.isla } });
    }
    // Lista de los que reclamaron (para el sorteo diario): solo @
    if (path === 'reclamados' && M === 'GET') {
      const { results } = await db.prepare('SELECT handle FROM reclamos ORDER BY ord').all();
      return json({ handles: results.map(r => r.handle) });
    }
    // Colores elegidos por los que reclamaron: la rutina diaria los usa para dibujarlos así en el Reel
    if (path === 'looks' && M === 'GET') {
      const { results } = await db.prepare('SELECT handle, look FROM reclamos').all();
      const out = {};
      for (const r of results) { let L = {}; try { L = JSON.parse(r.look); } catch (e) {} const o = {}; for (const k of ['shirt', 'pants', 'hair', 'skin']) if (L[k]) o[k] = L[k]; if (Object.keys(o).length) out[r.handle] = o; }
      return json({ looks: out, t: now() });
    }
    /* ---------- publicidad ("Anunciá acá") ----------
       GET /api/anuncios: los anuncios activos (sin el link: se va por /api/anuncios/ir para contar el toque) y el contacto para anunciar.
       POST /api/anuncios/visto {ids}: suma una vista a cada uno. GET /api/anuncios/ir?id=: suma un toque y lleva a la marca. */
    if (path === 'anuncios' && M === 'GET') {
      const hoy = pyDay(), r = (await db.prepare("SELECT id, marca, texto, color FROM anuncios WHERE activo=1 AND (hasta IS NULL OR hasta='' OR hasta>=?) ORDER BY id").bind(hoy).all()).results || [];
      // alcance para el "Tu marca acá": seguidores en vivo y pixelitos reclamados
      const sg = await seguidores(env).catch(() => null), pr = await db.prepare('SELECT COUNT(*) n FROM reclamos').first();
      return new Response(JSON.stringify({ lista: r, contacto: await contactoAnuncios(db), alcance: { seguidores: sg, pixelitos: pr ? pr.n : 0 } }), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=60' } });
    }
    if (path === 'anuncios/visto' && M === 'POST') {
      const b = await req.json().catch(() => ({})), ids = [...new Set((Array.isArray(b.ids) ? b.ids : []).map(x => Math.round(+x)).filter(x => x > 0))].slice(0, 12), dia = pyDay();
      if (ids.length) await db.batch(ids.map(id => db.prepare('INSERT INTO anuncio_dia(id, dia, vistas) SELECT ?1, ?2, 1 WHERE EXISTS (SELECT 1 FROM anuncios WHERE id=?1) ON CONFLICT(id, dia) DO UPDATE SET vistas=vistas+1').bind(id, dia)));
      return json({ ok: true });
    }
    if (path === 'anuncios/ir' && M === 'GET') {
      const id = Math.round(+url.searchParams.get('id') || 0), a = id ? await db.prepare('SELECT link FROM anuncios WHERE id=?').bind(id).first() : null;
      if (a) await db.prepare('INSERT INTO anuncio_dia(id, dia, toques) VALUES(?,?,1) ON CONFLICT(id, dia) DO UPDATE SET toques=toques+1').bind(id, pyDay()).run();
      const dest = a && /^https?:\/\//.test(a.link || '') ? a.link : await contactoAnuncios(db);
      return Response.redirect(dest, 302);
    }

    if (path === 'stats' && M === 'GET') {
      const st = await stats(db, D, env);
      ctx.waitUntil(metaCheck(db, st, env));
      return json({ ...st, islas: D.islas, abierta: await ciudadAbierta(db) });
    }
    if (path === 'ig-estado' && M === 'GET') {
      const n = await seguidores(env);
      return json({ conectado: n !== null, seguidores: n, tipo: env.IG_TOKEN ? (String(env.IG_TOKEN).startsWith('IG') ? 'instagram' : 'facebook') : 'sin token', error: IGERR || null, ultimos: LOG });
    }

    // Comentario ganador del último Reel diario, por la API oficial (nadie entra a la cuenta)
    if (path === 'comentarios' && M === 'GET') {
      const r = await comentarios(env, url.searchParams.get('media'));
      return json(r, r.error ? 502 : 200);
    }

    // récords de un juego: top 5 de hoy y top 3 de todos los tiempos (lo usan los juegos al abrirse y al terminar una partida)
    if (path === 'juegos/top' && M === 'GET') {
      const k = url.searchParams.get('juego') || '';
      if (!JUEGOS[k]) return fail('Ese juego no existe.', 404);
      const [h, s] = await db.batch([topHoy(db, k, pyDay()), topSiempre(db, k)]);
      return ojo({ juego: k, hoy: h.results || [], siempre: s.results || [] }, await byToken(db, url.searchParams.get('t')));
    }
    if (path === 'juegos' && M === 'GET') {
      const h = await byToken(db, url.searchParams.get('t'));
      return ojo(await juegosInfo(db, D, h), h);
    }
    if (path === 'juegos' && M === 'POST') {
      const b = await req.json().catch(() => ({}));
      const h = await byToken(db, b.t);
      if (!h) return fail(BAD_LINK, 404);
      if (!await db.prepare('SELECT 1 FROM reclamos WHERE handle=?').bind(h).first()) return fail('Primero reclamá tu pixelito.', 403);
      { const e = await edadDe(db, h); if (e !== 'adulto' && e !== 'menor') return sinEdad(e); }
      const g = JUEGOS[b.juego], v = Math.round(+b.valor);
      if (!g) return fail('Marca inválida.');
      const dia = pyDay();
      // cada partida terminada suma 1 al contador (también las que no dejan marca); tope por persona para que nadie lo infle
      await db.prepare('INSERT INTO juegos_n(juego, dia, handle, n) VALUES(?,?,?,1) ON CONFLICT(juego, dia, handle) DO UPDATE SET n=n+1 WHERE juegos_n.n < 500').bind(b.juego, dia, h).run();
      if (!Number.isFinite(v) || v < g.min || v > g.top) return fail('Marca inválida.');
      await db.prepare(`INSERT INTO juegos(handle, juego, dia, valor, t) VALUES(?,?,?,?,?) ON CONFLICT(handle, juego, dia) DO UPDATE SET valor=excluded.valor, t=excluded.t WHERE excluded.valor ${g.max ? '>' : '<'} juegos.valor OR juegos.t < ?`).bind(h, b.juego, dia, v, now(), g.desde || 0).run();
      return ojo(await juegosInfo(db, D, h), h);
    }

    if (path === 'yo' && M === 'GET') {
      const h = await byToken(db, url.searchParams.get('t'));
      if (!h) return fail(BAD_LINK, 404);
      const r = await mine(db, D, env, h);
      return r ? json(r) : fail('No encontramos tu pixelito.', 404);
    }

    // Crear o cambiar la contraseña. Con el link del DM siempre se puede (sirve para recuperarla);
    // con una sesión, solo si todavía no tenía.
    if (path === 'clave' && M === 'POST') {
      const b = await req.json().catch(() => ({}));
      const ti = await tokenInfo(db, b.t);
      if (!ti) return fail(BAD_LINK, 404);
      if (!claveOk(b.clave)) return fail('La contraseña tiene que tener entre 6 y 72 caracteres.');
      const ya = await db.prepare('SELECT 1 FROM cuentas WHERE handle=?').bind(ti.handle).first();
      if (ya && !ti.dm) return fail('Para cambiar la contraseña, mandá RESTABLECER por DM y entrá con el link que te llega.', 403);
      if (!ya) av('cuenta', 'Contraseña nueva', `${ti.handle} creó su contraseña y ya entra directo en pixepolis.com.`, { url: '/admin/#fundadores' });
      const salt = hex(crypto.getRandomValues(new Uint8Array(16))), h = await pbkdf2(b.clave, salt), t = now();
      await db.batch([
        db.prepare('INSERT INTO cuentas(handle, salt, hash, t, upd) VALUES(?1,?2,?3,?4,?4) ON CONFLICT(handle) DO UPDATE SET salt=excluded.salt, hash=excluded.hash, upd=excluded.upd').bind(ti.handle, salt, h, t),
        db.prepare('DELETE FROM sesiones WHERE handle=?').bind(ti.handle),
      ]);
      return json({ ok: true, sesion: await nuevaSesion(db, ti.handle) });
    }

    if (path === 'entrar' && M === 'POST') {
      const b = await req.json().catch(() => ({}));
      const h = handleOf(b.usuario);
      if (!HANDLE_RE.test(h) || typeof b.clave !== 'string') return fail('Usuario o contraseña incorrectos.', 401);
      const ip = req.headers.get('cf-connecting-ip') || 'x', keys = ['u:' + h, 'ip:' + ip];
      if (await frenado(db, keys)) return fail('Demasiados intentos. Probá de nuevo en 15 minutos.', 429);
      const cu = await db.prepare('SELECT salt, hash FROM cuentas WHERE handle=?').bind(h).first();
      if (!cu) { await fallo(db, keys); return fail('Ese @ todavía no tiene contraseña. Mandá RECLAMAR por DM a @somoslospixelitos y la creás en tu primer ingreso.', 401); }
      const calc = await pbkdf2(b.clave.slice(0, 72), cu.salt);
      let d = calc.length ^ cu.hash.length; for (let i = 0; i < calc.length; i++) d |= calc.charCodeAt(i) ^ cu.hash.charCodeAt(i);
      if (d) { await fallo(db, keys); return fail('Usuario o contraseña incorrectos.', 401); }
      await db.prepare('DELETE FROM intentos WHERE k=?').bind('u:' + h).run();
      return json({ sesion: await nuevaSesion(db, h) });
    }

    if (path === 'salir' && M === 'POST') {
      const b = await req.json().catch(() => ({}));
      if (b.t && b.t.length <= 64) await db.prepare('DELETE FROM sesiones WHERE th=?').bind(await sha(b.t)).run();
      return json({ ok: true });
    }

    // Comprar un paquete de Pixel Coins: devuelve la página de pago (Tebex o Xsolla)
    if (path === 'pack' && M === 'POST') {
      const b = await req.json().catch(() => ({}));
      const h = await byToken(db, b.t);
      if (!h) return fail(BAD_LINK, 404);
      { const e = await edadDe(db, h); if (e === 'menor') return json({ error: 'Las compras con dinero son solo para mayores de 18.', edad: e }, 403); if (e !== 'adulto') return sinEdad(e); }
      const pk = PACKS[b.sku]; if (!pk) return fail('Ese paquete no existe.');
      const modo = pagosModo(env, h);
      if (modo === 'pronto') return fail('La compra de Pixel Coins abre muy pronto.', 409);
      if (modo === 'prueba') { await acreditar(db, h, pk[0], 'pack', b.sku + ' (prueba)', 'prueba-' + crypto.randomUUID()); return json({ prueba: true, ...(await bolsillo(db, h)) }); }
      if (modo === 'tebex') {
        try { return json(await tebexPago(env, db, h, b.sku, url.origin)); }
        catch (e) { log({ ev: 'tebex pago', msg: String(e.message || e) }); return fail('No pudimos abrir el pago. Probá de nuevo en un rato.', 500); }
      }
      try { return json({ url: await xsollaToken(env, h, b.sku, url.origin, b.t) }); }
      catch (e) { log({ ev: 'xsolla token', msg: String(e.message || e) }); return fail('No pudimos abrir el pago. Probá de nuevo en un rato.', 502); }
    }

    // Comprar piezas con Pixel Coins (adentro del juego)
    if (path === 'comprar' && M === 'POST') {
      const b = await req.json().catch(() => ({}));
      const h = await byToken(db, b.t);
      if (!h) return fail(BAD_LINK, 404);
      { const e = await edadDe(db, h); if (e !== 'adulto' && e !== 'menor') return sinEdad(e); }
      if (!TRAJES.includes(b.traje)) return fail('Ese traje no existe.');
      const pedidas = [...new Set(String(b.piezas || '').replace(/[^ctpf]/g, ''))];
      if (!pedidas.length) return fail('Elegí al menos una pieza.');
      const yo = await bolsillo(db, h);
      const rc = await db.prepare('SELECT look FROM reclamos WHERE handle=?').bind(h).first();
      const regalo = rc ? (JSON.parse(rc.look).regalo || '') : '';
      const tiene = k => yo.armario.includes(piezaId(b.traje, k)) || regalo === b.traje;
      const faltan = pedidas.filter(k => !tiene(k));
      if (!faltan.length) return fail('Ya tenés esas piezas.');
      const precio = faltan.length === 4 ? TRAJE_COINS : faltan.length * PIEZA_COINS;
      if (yo.coins < precio) return fail(`Te faltan ${precio - yo.coins} Pixel Coins.`, 402);
      const t = now();
      const r = await db.prepare('UPDATE billetera SET coins = coins - ?1, upd = ?2 WHERE handle = ?3 AND coins >= ?1').bind(precio, t, h).run();
      if (!r.meta.changes) return fail('No te alcanzan las Pixel Coins.', 402);
      await db.batch([
        ...faltan.map(k => db.prepare('INSERT OR IGNORE INTO armario(handle, pieza, t) VALUES(?,?,?)').bind(h, piezaId(b.traje, k), t)),
        db.prepare('INSERT INTO movimientos(handle, tipo, coins, detalle, t) VALUES(?,?,?,?,?)').bind(h, 'compra', -precio, `${b.traje}:${faltan.join('')}`, t),
      ]);
      const NOM = { c: 'gorra', t: 'remera', p: 'pantalón', f: 'zapatos' };
      av('compra', `Compra · ${precio} coins`, `${h} compró ${faltan.length === 4 ? 'el traje ' + b.traje + ' completo' : faltan.map(k => NOM[k]).join(', ') + ' de ' + b.traje}.`, { url: '/admin/#ventas' });
      return json({ ok: true, precio, compradas: faltan, ...(await bolsillo(db, h)) });
    }

    // Avisos de Tebex: validación del webhook y coins cuando el pago se confirma
    if (path === 'tebex' && M === 'POST') {
      const body = await req.text();
      let n = {}; try { n = JSON.parse(body) || {}; } catch (e) {}
      // la validación solo pide devolver el mismo id (no acredita nada), y llega antes de que esté cargada la clave
      if (n.type === 'validation.webhook') return json({ id: String(n.id || '').slice(0, 100) });
      if (!(await tebexValido(req, body, env.TEBEX_WEBHOOK_SECRET))) { av('problema', 'Aviso de pago rechazado', 'Llegó un aviso a /api/tebex con firma inválida (puede ser la clave del webhook mal cargada).', { key: 'tbfirma', every: 3600e3, url: '/admin/' }); return json({ error: 'firma' }, 400); }
      const s = n.subject || {}, tx = String(s.transaction_id || '');
      log({ ev: 'tebex', tipo: n.type, tx });
      if (n.type === 'payment.completed') {
        if (!tx || (s.status && s.status.id !== 1)) return json({ ok: true });
        let cu = s.custom; if (typeof cu === 'string') { try { cu = JSON.parse(cu); } catch (e) { cu = null; } }
        const pd = cu && cu.pedido ? await db.prepare('SELECT handle FROM tebex_pedidos WHERE id=?').bind(String(cu.pedido)).first() : null;
        const skus = []; for (const p of s.products || []) { const k = packDeNombre(p.name); if (k) for (let i = 0; i < Math.min(+p.quantity || 1, 100); i++) skus.push(k); }
        if (!pd || !skus.length) { av('problema', 'Pago de Tebex sin acreditar', `El pago ${tx} llegó sin ${pd ? 'un paquete conocido' : 'el pedido del jugador'}: hay que acreditarlo a mano.`, { url: '/admin/#ventas' }); return json({ ok: true }); }
        // los pagos de prueba (tienda sin abrir, o el método de prueba de Tebex prendido) solo valen para el admin y no cuentan como ventas
        const vivo = env.TEBEX_VIVO === '1' && !/test/i.test((s.payment_method && s.payment_method.name) || '');
        if (!vivo && pd.handle !== ADMIN(env)) return json({ ok: true });
        const coins = skus.reduce((a, k) => a + PACKS[k][0], 0), usd = skus.reduce((a, k) => a + PACKS[k][1], 0);
        if (await acreditar(db, pd.handle, coins, 'pack', skus.join(','), (vivo ? 'tb-' : 'prueba-tb-') + tx) && vivo)
          av('venta', `Venta · US$ ${usd}`, `${pd.handle} compró ${coins.toLocaleString('es')} Pixel Coins.`, { url: '/admin/#ventas' });
      } else if (n.type === 'payment.refunded' || n.type === 'payment.dispute.opened' || n.type === 'payment.dispute.lost') {
        av('problema', n.type === 'payment.refunded' ? 'Devolución en Tebex' : 'Reclamo de pago en Tebex', `Pago ${tx}. Las coins no se descuentan solas: revisalo en el panel de Tebex.`, { url: '/admin/#ventas' });
      }
      return json({ ok: true });
    }

    // Avisos de Xsolla: validar usuario y acreditar coins cuando el pago se confirma
    if (path === 'xsolla' && M === 'POST') {
      const body = await req.text();
      if (!(await xsollaValido(req, body, env.XSOLLA_WEBHOOK_SECRET))) { av('problema', 'Aviso de pago rechazado', 'Llegó un aviso a /api/xsolla con firma inválida (puede ser la clave del webhook mal cargada).', { key: 'xsfirma', every: 3600e3, url: '/admin/' }); return json({ error: { code: 'INVALID_SIGNATURE' } }, 400); }
      let n = {}; try { n = JSON.parse(body); } catch (e) {}
      const h = handleOf(n.user && (n.user.external_id || n.user.id));
      log({ ev: 'xsolla', tipo: n.notification_type });
      if (n.notification_type === 'user_validation') {
        const p = HANDLE_RE.test(h) ? await pixelito(db, D, h) : null;
        return p ? new Response(null, { status: 204 }) : json({ error: { code: 'INVALID_USER' } }, 400);
      }
      if (n.notification_type === 'order_paid' || n.notification_type === 'payment') {
        const items = (n.items || (n.purchase && n.purchase.virtual_items && n.purchase.virtual_items.items) || []);
        const ref = 'xs-' + ((n.order && n.order.id) || (n.transaction && n.transaction.id) || '');
        let coins = 0; for (const it of items) { const pk = PACKS[it.sku]; if (pk) coins += pk[0] * (+it.quantity || 1); }
        if (HANDLE_RE.test(h) && coins > 0 && ref !== 'xs-' && await acreditar(db, h, coins, 'pack', items.map(i => i.sku).join(','), ref)) {
          const usd = items.reduce((a, it) => a + ((PACKS[it.sku] || [0, 0])[1] * (+it.quantity || 1)), 0);
          av('venta', `Venta · US$ ${usd}`, `${h} compró ${coins.toLocaleString('es')} Pixel Coins.`, { url: '/admin/#ventas' });
        }
        return new Response(null, { status: 204 });
      }
      if (n.notification_type === 'refund' || n.notification_type === 'order_canceled') log({ ev: 'xsolla devolución', ref: n.order && n.order.id });
      return new Response(null, { status: 204 });
    }

    if (path === 'compartio' && M === 'POST') {
      const b = await req.json().catch(() => ({})), h = await byToken(db, b.t);
      if (!h) return fail(BAD_LINK, 404);
      await db.prepare('INSERT INTO compartidos(handle, n, t) VALUES(?,1,?) ON CONFLICT(handle) DO UPDATE SET n=n+1, t=excluded.t WHERE compartidos.n < 50').bind(h, now()).run();
      return json({ ok: true });
    }
    if (path === 'reclamar' && M === 'POST') {
      const b = await req.json().catch(() => ({}));
      const h = await byToken(db, b.t);
      if (!h) return fail(BAD_LINK, 404);
      { const e = await edadDe(db, h); if (e !== 'adulto' && e !== 'menor') return sinEdad(e); }
      const p = await pixelito(db, D, h);
      if (!p) return fail('No encontramos tu pixelito.', 404);
      if (p.out) return fail('Tu pixelito se fue en cohete. Volvé a seguirnos para recuperarlo.', 409);
      const sv = await db.prepare('SELECT dijo FROM sinver WHERE handle=?').bind(h).first();
      if (sv && !sv.dijo) { // no se pudo comprobar si nos sigue: tiene que seguirnos y confirmarlo antes de reclamar
        if (b.sigo !== true) return json({ error: 'Para reclamar tu pixelito tenés que seguir a @somoslospixelitos.', seguir: true }, 403);
        await db.prepare('UPDATE sinver SET dijo=1 WHERE handle=?').bind(h).run();
      }
      const prevRow = await db.prepare('SELECT look FROM reclamos WHERE handle=?').bind(h).first();
      const prev = prevRow ? JSON.parse(prevRow.look) : null, bl = b.look || {};
      const L = cleanLook(bl, D.islas.map(i => i.day));
      // El regalo se gana al reclamar antes de los 1.000 y, una vez elegido, no se cambia
      L.regaloOk = prev ? !!prev.regaloOk : ((await db.prepare('SELECT COUNT(*) n FROM reclamos').first()).n || 0) < META_REGALO; // primeros 1.000 en reclamar
      // Antes el regalo era un traje (quien lo eligió lo conserva); ahora son REGALO_COINS Pixel Coins
      L.regalo = prev && prev.regalo ? prev.regalo : '';
      // Ropa puesta por lugar (gorra, remera, pantalón, zapatos): solo piezas tuyas; hoy, las del traje de regalo
      const ropa = bl.ropa && typeof bl.ropa === 'object' ? bl.ropa : null;
      L.ropa = {};
      const arm = (await bolsillo(db, h)).armario;
      for (const k of 'ctpf') {
        const v = ropa ? ropa[k] : (L.regalo && String(bl.piezas || '').includes(k) ? L.regalo : '');
        L.ropa[k] = v && (v === L.regalo || arm.includes(piezaId(v, k))) ? v : '';
      }
      L.piezas = 'ctpf'.split('').filter(k => L.regalo && L.ropa[k] === L.regalo).join('');
      const look = JSON.stringify(L);
      const t = now();
      if (!prevRow) av('reclamo', 'Nuevo fundador', `${h} reclamó su pixelito${L.regaloOk ? ' (Fundador, con 300 Pixel Coins)' : ' (ya no entra entre los 1.000 Fundadores)'}.`, { url: '/admin/#fundadores' });
      await db.prepare(`INSERT INTO reclamos(handle, num, ord, look, t, upd) VALUES(?1, ?2, (SELECT COALESCE(MAX(ord),0)+1 FROM reclamos), ?3, ?4, ?4)
        ON CONFLICT(handle) DO UPDATE SET look=excluded.look, upd=excluded.upd`).bind(h, p.num || 0, look, t).run();
      return json(await mine(db, D, env, h));
    }

    /* ---------- avisos de la app para los usuarios (notificaciones push) ---------- */
    if (path.startsWith('avisos')) {
      await pxSchema(db);
      const b = M === 'POST' ? await req.json().catch(() => ({})) : {};
      if (path === 'avisos/clave' && M === 'GET') return json({ pub: (await vapid(db)).pub, tipos: PX_TYPES });
      if (path === 'avisos/estado' && M === 'GET') { const r = await db.prepare('SELECT prefs FROM pxsub WHERE ep=?').bind(url.searchParams.get('ep') || '').first(); return json({ activo: !!r, prefs: r ? JSON.parse(r.prefs || '{}') : {} }); }
      if (path === 'avisos' && M === 'POST') {
        const x = b.sub || {}; const ti = b.t ? await tokenInfo(db, b.t) : null;
        if (!/^https:\/\//.test(x.endpoint || '') || !x.keys || !x.keys.p256dh || !x.keys.auth) return fail('Suscripción inválida.');
        await db.prepare("INSERT INTO pxsub(ep, handle, p256, auth, prefs, t) VALUES(?,?,?,?,'{}',?) ON CONFLICT(ep) DO UPDATE SET p256=excluded.p256, auth=excluded.auth, handle=COALESCE(excluded.handle, pxsub.handle), fails=0").bind(x.endpoint, ti ? ti.handle : null, x.keys.p256dh, x.keys.auth, now()).run();
        return json({ ok: true });
      }
      if (path === 'avisos/prefs' && M === 'POST') { await db.prepare('UPDATE pxsub SET prefs=? WHERE ep=?').bind(JSON.stringify(b.prefs || {}), String(b.ep || '')).run(); return json({ ok: true }); }
      if (path === 'avisos/off' && M === 'POST') { await db.prepare('DELETE FROM pxsub WHERE ep=?').bind(String(b.ep || '')).run(); return json({ ok: true }); }
      return fail('No existe', 404);
    }

    /* ---------- publicar el Reel diario por la API oficial de Instagram (13/12/2026, pedido de George) ----------
       Solo con la cabecera x-pub-key = PUB_KEY (secreto en Cloudflare). Claude lo usa recién cuando George aprueba el video.
       El video y la portada tienen que estar en https://pixepolis.com/reels/ (se suben con el repo). */
    if (path.startsWith('publicar/')) {
      if (!env.PUB_KEY || req.headers.get('x-pub-key') !== env.PUB_KEY) return fail('sin permiso', 403);
      if (!env.IG_TOKEN) return fail('Falta IG_TOKEN', 500);
      const { base, me } = api(env), tk = env.IG_TOKEN, sub = path.slice(9);
      const g = async (u, post) => { const r = await fetch(u, post ? { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', authorization: `Bearer ${tk}` }, body: new URLSearchParams(post) } : { headers: { authorization: `Bearer ${tk}` } }); return r.json().catch(() => ({ error: { message: 'respuesta rara ' + r.status } })); };
      const nuestra = u => typeof u === 'string' && u.startsWith('https://pixepolis.com/reels/');
      if (sub === 'permiso' && M === 'GET') return json(await g(`${base}/${me}/content_publishing_limit?fields=quota_usage,config`));
      if (sub === 'crear' && M === 'POST') {
        const b = await req.json().catch(() => ({}));
        if (!nuestra(b.video) || (b.portada && !nuestra(b.portada))) return fail('el video y la portada tienen que estar en pixepolis.com/reels/', 400);
        // tipo 'historia' (19/12/2026, pedido de George): se publica como historia; la API no admite stickers ni texto
        const q = b.tipo === 'historia' ? { media_type: 'STORIES', video_url: b.video } : { media_type: 'REELS', video_url: b.video, caption: String(b.texto || '').slice(0, 2200), share_to_feed: 'true' };
        if (b.portada && b.tipo !== 'historia') q.cover_url = b.portada;
        return json(await g(`${base}/${me}/media`, q));
      }
      if (sub === 'dm') { // diagnóstico de una conversación del bot: GET ?u=@usuario dice por qué no contestó; POST {u} le manda la respuesta de RECLAMAR
        const d = dm(env), b = M === 'POST' ? await req.json().catch(() => ({})) : {}, quien = handleOf(String(b.u || url.searchParams.get('u') || ''));
        let id = null, visto = 0, next = `${d.base}/${d.me}/conversations?platform=instagram&fields=participants,updated_time&limit=50&access_token=${encodeURIComponent(d.tk)}`, err = null;
        for (let i = 0; i < 6 && next && !id; i++) { const j = await (await fetch(next)).json().catch(() => ({})); if (j.error) { err = j.error.message; break; } for (const c of j.data || []) { visto++; for (const q of (c.participants && c.participants.data) || []) if (handleOf(q.username || '') === quien) id = q.id; } next = j.paging && j.paging.next; }
        if (!id) return json({ ok: false, quien, visto, error: err || 'no encontré esa conversación' });
        const u = await igPerfil(env, id), out = { ok: true, quien, perfil: u };
        if (M === 'POST' && u && !u.error) { const r = await botReply(db, D, env, u.handle, url.origin, u.sigue, 'reclamar'); out.kind = r.kind; out.envio = (await igSend(env, id, r.text)) || 'enviado'; }
        return json(out);
      }
      if (sub === 'estado' && M === 'GET') return json(await g(`${base}/${encodeURIComponent(url.searchParams.get('id') || '')}?fields=status_code,status`));
      if (sub === 'vistas' && M === 'GET') {
        const lista = await g(`${base}/${me}/media?fields=id,caption,timestamp,permalink,media_product_type&limit=${Math.min(25, Number(url.searchParams.get('n')) || 5)}`);
        const out = [];
        for (const x of lista.data || []) { const i = await g(`${base}/${x.id}/insights?metric=views,reach,shares,saved,total_interactions`); const r = { id: x.id, fecha: x.timestamp, link: x.permalink, texto: String(x.caption || '').slice(0, 60) }; for (const d of i.data || []) r[d.name] = (d.values && d.values[0] && d.values[0].value) ?? null; if (i.error) r.error = i.error.message; out.push(r); }
        return json(lista.error ? lista : { reels: out });
      }
      if (sub === 'publicar' && M === 'POST') {
        const b = await req.json().catch(() => ({}));
        const r = await g(`${base}/${me}/media_publish`, { creation_id: String(b.id || '') });
        if (r.id) { const m = await g(`${base}/${r.id}?fields=permalink,timestamp`); return json({ ...r, ...m }); }
        return json(r);
      }
      return fail('No existe', 404);
    }

    /* ---------- panel de administración (/admin/) · solo la cuenta ADMIN ---------- */
    if (path.startsWith('admin/')) {
      const tok = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '') || url.searchParams.get('t');
      const ti = await tokenInfo(db, tok);
      if (!ti) return fail('Entrá con tu @ y tu contraseña.', 401);
      if (ti.handle !== ADMIN(env)) return fail('Esta cuenta no es administradora.', 403);
      await alertSchema(db);
      const sub = path.slice(6), all = async (q, ...b) => (await db.prepare(q).bind(...b).all()).results || [], one = async (q, ...b) => (await db.prepare(q).bind(...b).first()) || {};
      const usdDe = det => String(det || '').split(',').reduce((a, sku) => a + ((PACKS[sku.trim()] || [0, 0])[1]), 0);
      const REAL = "tipo='pack' AND ref NOT LIKE 'prueba-%'";

      if (sub === 'resumen' && M === 'GET') {
        const st = await stats(db, D, env), hoy = pyDayStart(pyDay()), sem = now() - 7 * 864e5, d14 = pyDayStart(pyDay(now() - 13 * 864e5));
        const rc = await one('SELECT COUNT(*) n, SUM(t>=?) hoy, SUM(t>=?) sem FROM reclamos', hoy, sem);
        const cl = await one('SELECT COUNT(*) n FROM cuentas');
        const bil = await one('SELECT COALESCE(SUM(coins),0) n FROM billetera');
        const mv = await one(`SELECT COALESCE(SUM(CASE WHEN tipo='regalo' THEN coins END),0) regaladas, COALESCE(SUM(CASE WHEN ${REAL} THEN coins END),0) vendidas, COALESCE(-SUM(CASE WHEN tipo='compra' THEN coins END),0) gastadas, COUNT(CASE WHEN tipo='compra' THEN 1 END) compras, COUNT(DISTINCT CASE WHEN tipo='compra' THEN handle END) compradores, COUNT(CASE WHEN tipo='pack' AND ref LIKE 'prueba-%' THEN 1 END) prueba FROM movimientos`);
        const packs = await all(`SELECT detalle, t FROM movimientos WHERE ${REAL}`);
        let usd = 0, usdHoy = 0, usdSem = 0; for (const x of packs) { const u = usdDe(x.detalle); usd += u; if (x.t >= hoy) usdHoy += u; if (x.t >= sem) usdSem += u; }
        // últimos 14 días: reclamos, compras con coins y US$ vendidos
        const dias = []; for (let i = 13; i >= 0; i--) dias.push({ day: pyDay(now() - i * 864e5), reclamos: 0, compras: 0, usd: 0 });
        const idx = t => dias.findIndex(d => d.day === pyDay(t));
        for (const r of await all('SELECT t FROM reclamos WHERE t>=?', d14)) { const i = idx(r.t); if (i >= 0) dias[i].reclamos++; }
        for (const r of await all("SELECT t FROM movimientos WHERE tipo='compra' AND t>=?", d14)) { const i = idx(r.t); if (i >= 0) dias[i].compras++; }
        for (const r of packs) if (r.t >= d14) { const i = idx(r.t); if (i >= 0) dias[i].usd += usdDe(r.detalle); }
        const top = await all("SELECT substr(pieza,1,instr(pieza,'-')-1) traje, COUNT(*) piezas FROM armario GROUP BY traje ORDER BY piezas DESC LIMIT 8");
        const pend = await one('SELECT COUNT(*) n FROM pedidos WHERE hecho IS NULL');
        return json({ seguidores: st.total, enVivo: st.enVivo, dia: D.day, pixelitos: D.P.size, reclamos: { total: rc.n || 0, hoy: rc.hoy || 0, semana: rc.sem || 0, compartieron: (await one('SELECT COUNT(*) n FROM compartidos')).n || 0 }, conClave: cl.n || 0,
          coins: { enBilleteras: bil.n, regaladas: mv.regaladas, vendidas: mv.vendidas, gastadas: mv.gastadas }, compras: { n: mv.compras, personas: mv.compradores },
          ventas: { usd, hoy: usdHoy, semana: usdSem, n: packs.length, prueba: mv.prueba }, dias, top, pedidos: pend.n || 0, pagos: env.TEBEX_TOKEN && env.TEBEX_VIVO !== '1' ? 'tebexprueba' : pagosModo(env, ''), meta: META_REGALO });
      }
      if (sub === 'instagram' && M === 'GET') { if (url.searchParams.get('nuevo')) IGP = null; return json(await igPublico(env)); }
      if (sub === 'fundadores' && M === 'GET') {
        const q = '%' + String(url.searchParams.get('q') || '').toLowerCase().replace(/[%_]/g, '') + '%';
        const rows = await all(`SELECT r.handle, r.ord, r.num, r.t, r.look, COALESCE(b.coins,0) coins, (SELECT COUNT(*) FROM armario a WHERE a.handle=r.handle) piezas, (SELECT COUNT(*) FROM cuentas c WHERE c.handle=r.handle) clave
          FROM reclamos r LEFT JOIN billetera b ON b.handle=r.handle WHERE r.handle LIKE ? ORDER BY r.ord DESC LIMIT 300`, q);
        return json({ fundadores: rows.map(r => { let L = {}; try { L = JSON.parse(r.look); } catch (e) {} return { handle: r.handle, ord: r.ord, num: r.num, t: r.t, coins: r.coins, piezas: r.piezas, clave: !!r.clave, regaloOk: !!L.regaloOk, traje: L.regalo || '' }; }) });
      }
      if (sub === 'ventas' && M === 'GET') {
        const tipo = url.searchParams.get('tipo');
        const w = tipo === 'pack' ? `WHERE ${REAL}` : tipo === 'compra' ? "WHERE tipo='compra'" : tipo === 'regalo' ? "WHERE tipo='regalo'" : tipo === 'prueba' ? "WHERE tipo='pack' AND ref LIKE 'prueba-%'" : '';
        const rows = await all(`SELECT id, handle, tipo, coins, detalle, ref, t FROM movimientos ${w} ORDER BY id DESC LIMIT 200`);
        return json({ movimientos: rows.map(r => ({ ...r, usd: r.tipo === 'pack' && !String(r.ref || '').startsWith('prueba-') ? usdDe(r.detalle) : 0, prueba: String(r.ref || '').startsWith('prueba-') })) });
      }
      if (sub === 'juegos' && M === 'GET') {
        const hoyD = pyDay(), d7 = pyDay(now() - 6 * 864e5), d14 = pyDay(now() - 13 * 864e5);
        const tot = await all('SELECT juego, SUM(n) total, SUM(CASE WHEN dia=?1 THEN n ELSE 0 END) hoy, SUM(CASE WHEN dia>=?2 THEN n ELSE 0 END) semana, COUNT(DISTINCT handle) personas FROM juegos_n GROUP BY juego', hoyD, d7);
        const porDia = await all('SELECT dia, juego, SUM(n) partidas, COUNT(DISTINCT handle) personas FROM juegos_n WHERE dia>=? GROUP BY dia, juego', d14);
        const gente = await all('SELECT dia, COUNT(DISTINCT handle) personas FROM juegos_n WHERE dia>=? GROUP BY dia', d14);
        const dias = []; for (let i = 13; i >= 0; i--) { const day = pyDay(now() - i * 864e5); dias.push({ day, partidas: porDia.filter(r => r.dia === day).reduce((a, r) => a + r.partidas, 0), personas: (gente.find(r => r.dia === day) || {}).personas || 0, juegos: Object.fromEntries(porDia.filter(r => r.dia === day).map(r => [r.juego, r.partidas])) }); }
        const top = await all('SELECT handle, SUM(n) partidas FROM juegos_n GROUP BY handle ORDER BY partidas DESC LIMIT 10');
        const g = await one('SELECT COUNT(DISTINCT handle) personas, MIN(dia) desde FROM juegos_n');
        // antes del contador solo quedó la mejor marca por persona, juego y día: sirve para saber cuánta gente jugó
        const antes = await one('SELECT COUNT(DISTINCT handle) personas, COUNT(*) marcas, MIN(dia) desde FROM juegos');
        return json({ juegos: Object.keys(JUEGOS).map(k => ({ juego: k, total: 0, hoy: 0, semana: 0, personas: 0, ...(tot.find(t => t.juego === k) || {}) })), dias, top, personas: g.personas || 0, desde: g.desde || null, antes: { personas: antes.personas || 0, marcas: antes.marcas || 0, desde: antes.desde || null } });
      }
      if (sub === 'pedidos' && M === 'GET') return json({ pedidos: await all('SELECT * FROM pedidos ORDER BY (hecho IS NOT NULL), id DESC LIMIT 200') });
      // La ciudad (Pixépolis Club): lo que pasa en los lotes. Lee las tablas del servidor en vivo; si todavía no existen, todo en cero.
      if (sub === 'ciudad' && M === 'GET') {
        const q = async (f, def) => { try { return await f(); } catch { return def; } };
        const hoy0 = pyDayStart(pyDay()), d7 = now() - 7 * 864e5, d14 = pyDayStart(pyDay(now() - 13 * 864e5));
        const lot = await q(() => one('SELECT COUNT(*) n, SUM(candado=0) abiertos FROM lotes'), {});
        const lib = await q(() => one('SELECT COUNT(*) n, SUM(sticker IS NOT NULL) st, SUM(regalo IS NOT NULL) rg, SUM(regalo IS NOT NULL AND abierto=1) ab, SUM(t>=?1) hoy, SUM(t>=?2) sem, COUNT(DISTINCT de) gente FROM libro', hoy0, d7), {});
        const lk = await q(() => one('SELECT COUNT(*) n, SUM(t>=?1) hoy, SUM(t>=?2) sem FROM lote_likes', hoy0, d7), {});
        const inv = await q(() => one('SELECT SUM(n) n, COUNT(DISTINCT handle) gente FROM lote_inv'), {});
        const mis = await q(() => one('SELECT SUM(cobrada) n, COUNT(DISTINCT handle) gente FROM misiones WHERE cobrada=1'), {});
        const vd = await q(() => all('SELECT t FROM libro WHERE t>=?', d14), []), ld = await q(() => all('SELECT t FROM lote_likes WHERE t>=?', d14), []);
        const dias = []; for (let i = 13; i >= 0; i--) { const day = pyDay(now() - i * 864e5); dias.push({ day, visitas: vd.filter(r => pyDay(r.t) === day).length, likes: ld.filter(r => pyDay(r.t) === day).length }); }
        const top = await q(() => all('SELECT k.handle, COUNT(*) likes, l.nombre FROM lote_likes k LEFT JOIN lotes l ON l.handle=k.handle GROUP BY k.handle ORDER BY likes DESC LIMIT 10'), []);
        const visitantes = await q(() => all('SELECT de handle, COUNT(*) visitas FROM libro GROUP BY de ORDER BY visitas DESC LIMIT 10'), []);
        const ult = await q(() => all('SELECT handle, de, sticker, regalo, abierto, t FROM libro ORDER BY t DESC LIMIT 25'), []);
        const adornos = await q(() => all('SELECT id, SUM(n) n FROM lote_inv GROUP BY id ORDER BY n DESC LIMIT 12'), []);
        // entradas a la ciudad (las anota el servidor en vivo cada vez que alguien abre la ciudad)
        const dHoy = pyDay(), d7d = pyDay(now() - 6 * 864e5), d14d = pyDay(now() - 13 * 864e5);
        const eHoy = await q(() => one('SELECT COUNT(*) gente, SUM(n) veces FROM ciudad_entradas WHERE dia=?', dHoy), {});
        const eSem = await q(() => one('SELECT COUNT(DISTINCT handle) gente, SUM(n) veces FROM ciudad_entradas WHERE dia>=?', d7d), {});
        const eTot = await q(() => one('SELECT COUNT(DISTINCT handle) gente, SUM(n) veces, MIN(dia) desde FROM ciudad_entradas'), {});
        const eHora = await q(() => one('SELECT COUNT(*) n FROM ciudad_entradas WHERE ultima>=?', now() - 3600e3), {});
        const eDias = await q(() => all('SELECT dia, COUNT(*) gente, SUM(n) veces FROM ciudad_entradas WHERE dia>=? GROUP BY dia', d14d), []);
        const eUlt = await q(() => all('SELECT handle, n, ultima FROM ciudad_entradas WHERE dia=? ORDER BY ultima DESC LIMIT 40', dHoy), []);
        const enLinea = await q(() => all('SELECT handle, donde, t FROM presencia WHERE t >= ? ORDER BY donde, t DESC LIMIT 400', now() - 75000), []); // quién está en la ciudad ahora y dónde
        const entradas = { hoy: eHoy.gente || 0, hoyVeces: eHoy.veces || 0, sem: eSem.gente || 0, semVeces: eSem.veces || 0, total: eTot.gente || 0, totalVeces: eTot.veces || 0, desde: eTot.desde || null, ultimaHora: eHora.n || 0,
          dias: Array.from({ length: 14 }, (_, i) => { const day = pyDay(now() - (13 - i) * 864e5), f = eDias.find(r => r.dia === day); return { day, gente: f ? f.gente : 0, veces: f ? f.veces : 0 }; }), hoyLista: eUlt, enLinea };
        await pxSchema(db);
        const subs = await one("SELECT COUNT(DISTINCT handle) n FROM pxsub WHERE handle IS NOT NULL");
        const res = await all("SELECT title, body, t, sent, total FROM difusion WHERE tipo='ciudad' ORDER BY id DESC LIMIT 10");
        return json({ lotes: lot.n || 0, sinCandado: lot.abiertos || 0, visitas: lib.n || 0, visitasHoy: lib.hoy || 0, visitasSem: lib.sem || 0, visitantes: lib.gente || 0, stickers: lib.st || 0, regalos: lib.rg || 0, regalosAbiertos: lib.ab || 0, likes: lk.n || 0, likesHoy: lk.hoy || 0, likesSem: lk.sem || 0, adornos: inv.n || 0, adornosGente: inv.gente || 0, misiones: mis.n || 0, misionesGente: mis.gente || 0, dias, top, topVisitantes: visitantes, ultimas: ult, porAdorno: adornos, entradas, resumen: { hora: HORA_RESUMEN, conAvisos: subs.n || 0, log: res } });
      }
      if (sub === 'ciudad/resumen' && M === 'POST') { const r = await resumenCiudad(db, true); return json(r || { gente: 0, sent: 0 }); }
      if (sub === 'pedidos/hecho' && M === 'POST') { const b = await req.json().catch(() => ({})); await db.prepare('UPDATE pedidos SET hecho=? WHERE id=?').bind(b.deshacer ? null : now(), +b.id || 0).run(); return json({ ok: true }); }
      if (sub === 'avisos' && M === 'GET') {
        const ep = url.searchParams.get('ep'), V = await vapid(db);
        const s1 = ep ? await db.prepare('SELECT prefs FROM pushsub WHERE ep=?').bind(ep).first() : null;
        const n = await one('SELECT COUNT(*) n FROM pushsub');
        return json({ pub: V.pub, types: ALERT_TYPES, sub: s1 ? { prefs: JSON.parse(s1.prefs || '{}') } : null, dispositivos: n.n || 0, log: await all('SELECT type, title, body, t, sent FROM alertlog ORDER BY id DESC LIMIT 40') });
      }
      if (sub === 'push' && M === 'POST') {
        const b = await req.json().catch(() => ({})), x = b.sub || {};
        if (!/^https:\/\//.test(x.endpoint || '') || !x.keys || !x.keys.p256dh || !x.keys.auth) return fail('Suscripción inválida.');
        await db.prepare("INSERT INTO pushsub(ep, uid, p256, auth, prefs, ua, t) VALUES(?,?,?,?,'{}',?,?) ON CONFLICT(ep) DO UPDATE SET p256=excluded.p256, auth=excluded.auth, uid=excluded.uid, fails=0").bind(x.endpoint, ti.handle, x.keys.p256dh, x.keys.auth, (req.headers.get('user-agent') || '').slice(0, 160), now()).run();
        return json({ ok: true });
      }
      if (sub === 'push/off' && M === 'POST') { const b = await req.json().catch(() => ({})); await db.prepare('DELETE FROM pushsub WHERE ep=?').bind(String(b.ep || '')).run(); return json({ ok: true }); }
      if (sub === 'push/prefs' && M === 'POST') { const b = await req.json().catch(() => ({})); await db.prepare('UPDATE pushsub SET prefs=? WHERE ep=?').bind(JSON.stringify(b.prefs || {}), String(b.ep || '')).run(); return json({ ok: true }); }
      // Cuenta de prueba (para revisiones como la de Xsolla): crea un pixelito "nuevo" y devuelve un link de 24 h para crear la contraseña
      // edad mal cargada: después de comprobarlo con la persona (o su madre, padre o tutor), se borra y la app la pide de nuevo
      if (sub === 'edad' && M === 'POST') { const b = await req.json().catch(() => ({})), h = handleOf(b.h || ''); if (!HANDLE_RE.test(h)) return fail('Usuario no válido.'); return json({ ok: true, borrada: !!(await edadBorrar(db, h)) }); }
      if (sub === 'cuenta-prueba' && M === 'POST') {
        const b = await req.json().catch(() => ({})); const h = handleOf(b.handle || '');
        if (!HANDLE_RE.test(h)) return fail('Usuario no válido (solo letras, números, punto y guion bajo).');
        const r = await botReply(db, D, env, h, url.origin, true, 'reclamar');
        if (r.kind !== 'link') return fail(r.text || 'No se pudo crear.');
        const coins = Math.max(0, Math.min(5000, +b.coins || 0));
        if (coins) await acreditar(db, h, coins, 'pack', 'cuenta de prueba (prueba)', 'prueba-cuenta-' + h);
        return json({ ok: true, handle: h, url: r.url, coins });
      }
      // Regalo de apertura (05/12/2026, pedido de George): 1.000 Pixel Coins, aparte de las 300 de Fundador, para todos los que
      // reclamaron su pixelito ANTES de que abriera la ciudad. Lo dispara George desde el panel cuando sube el Reel; ref única por persona: no se paga dos veces.
      if (sub === 'regalo-apertura' && (M === 'GET' || M === 'POST')) {
        const ab = await db.prepare("SELECT t FROM pushkv WHERE k='px:abierta'").first().catch(() => null), hasta = ab ? ab.t : now();
        const eleg = (await all("SELECT r.handle FROM reclamos r WHERE r.t <= ? AND NOT EXISTS (SELECT 1 FROM movimientos m WHERE m.ref = 'prueba-cuenta-' || r.handle) ORDER BY r.ord", hasta)).map(r => r.handle);
        const ya = new Set((await all("SELECT handle FROM movimientos WHERE ref LIKE 'apertura1000-%'")).map(r => r.handle));
        if (M === 'GET') return json({ apertura: ab ? ab.t : null, elegibles: eleg.length, acreditados: eleg.filter(h => ya.has(h)).length, coins: 1000 });
        const falta = eleg.filter(h => !ya.has(h)), t = now(); let hechos = 0;
        for (let i = 0; i < falta.length; i += 40) {
          const st = [];
          for (const h of falta.slice(i, i + 40)) st.push(db.prepare('INSERT OR IGNORE INTO movimientos(handle, tipo, coins, detalle, ref, t) VALUES(?,?,?,?,?,?)').bind(h, 'regalo', 1000, 'Regalo por la apertura de Pixépolis', 'apertura1000-' + h, t),
            db.prepare('INSERT INTO billetera(handle, coins, upd) VALUES(?1, ?2, ?3) ON CONFLICT(handle) DO UPDATE SET coins = coins + ?2, upd = ?3').bind(h, 1000, t));
          await db.batch(st); hechos += st.length / 2;
        }
        return json({ ok: true, nuevos: hechos, elegibles: eleg.length, acreditados: eleg.length });
      }
      // Pixel Coins de prueba para una cuenta que ya existe (para probar compras): no son ventas (ref prueba-…, fuera de las cuentas de plata)
      if (sub === 'coins-prueba' && M === 'POST') {
        const b = await req.json().catch(() => ({})); const h = handleOf(b.handle || ''), coins = Math.round(+b.coins || 0);
        if (!HANDLE_RE.test(h)) return fail('Usuario no válido.');
        if (!(coins >= 1 && coins <= 5000)) return fail('Entre 1 y 5.000 coins.');
        if (!await db.prepare('SELECT 1 FROM reclamos WHERE handle=?').bind(h).first()) return fail(`${h} todavía no reclamó su pixelito.`, 404);
        await acreditar(db, h, coins, 'pack', 'coins de prueba (prueba)', `prueba-coins-${h}-${now()}`);
        const w = await db.prepare('SELECT coins FROM billetera WHERE handle=?').bind(h).first();
        return json({ ok: true, handle: h, coins, saldo: w ? w.coins : coins });
      }
      // publicidad: lista con vistas y toques, alta, cambios, borrar y contacto para anunciantes
      if (sub === 'anuncios' && M === 'GET') {
        const d7 = pyDay(now() - 6 * 864e5), d30 = pyDay(now() - 29 * 864e5);
        const ads = await all('SELECT a.*, COALESCE(SUM(d.vistas),0) vistas, COALESCE(SUM(d.toques),0) toques, COALESCE(SUM(CASE WHEN d.dia>=?1 THEN d.vistas END),0) vistas7, COALESCE(SUM(CASE WHEN d.dia>=?1 THEN d.toques END),0) toques7 FROM anuncios a LEFT JOIN anuncio_dia d ON d.id=a.id GROUP BY a.id ORDER BY a.activo DESC, a.id DESC', d7);
        const lugar = await one("SELECT COALESCE(SUM(vistas),0) vistas FROM anuncio_dia WHERE dia>=?", d30);
        return json({ anuncios: ads, contacto: await contactoAnuncios(db), vistas30: lugar.vistas || 0 });
      }
      if (sub === 'anuncios' && M === 'POST') {
        const b = await req.json().catch(() => ({})), marca = String(b.marca || '').trim().slice(0, 24), texto = String(b.texto || '').trim().slice(0, 90), link = String(b.link || '').trim().slice(0, 300);
        const color = /^#[0-9a-f]{6}$/i.test(b.color || '') ? b.color : '#FFE14D', hasta = /^\d{4}-\d{2}-\d{2}$/.test(b.hasta || '') ? b.hasta : '', activo = b.activo === false ? 0 : 1;
        if (!marca) return fail('Falta el nombre de la marca.');
        if (link && !/^https?:\/\/[^\s]+\.[^\s]+/.test(link)) return fail('El link tiene que empezar con https:// (por ejemplo https://instagram.com/marca).');
        if (b.id) await db.prepare('UPDATE anuncios SET marca=?, texto=?, link=?, color=?, activo=?, hasta=? WHERE id=?').bind(marca, texto, link, color, activo, hasta, +b.id).run();
        else await db.prepare('INSERT INTO anuncios(marca, texto, link, color, activo, hasta, t) VALUES(?,?,?,?,?,?,?)').bind(marca, texto, link, color, activo, hasta, now()).run();
        return json({ ok: true });
      }
      if (sub === 'anuncios/borrar' && M === 'POST') { const b = await req.json().catch(() => ({})); await db.batch([db.prepare('DELETE FROM anuncios WHERE id=?').bind(+b.id || 0), db.prepare('DELETE FROM anuncio_dia WHERE id=?').bind(+b.id || 0)]); return json({ ok: true }); }
      if (sub === 'anuncios/contacto' && M === 'POST') {
        const b = await req.json().catch(() => ({})), u = String(b.url || '').trim();
        if (!/^https?:\/\/[^\s]+\.[^\s]+/.test(u)) return fail('Tiene que ser un link que empiece con https://');
        await alertSchema(db); await db.prepare("INSERT INTO pushkv(k,v,t) VALUES('px:anuncioContacto',?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, t=excluded.t").bind(u, now()).run();
        return json({ ok: true });
      }
      if (sub === 'difusion' && M === 'GET') {
        await pxSchema(db);
        const n = await one('SELECT COUNT(*) n FROM pxsub');
        return json({ suscriptos: n.n || 0, tipos: PX_TYPES, log: await all('SELECT tipo, title, body, t, sent, total FROM difusion ORDER BY id DESC LIMIT 30') });
      }
      if (sub === 'difundir' && M === 'POST') {
        const b = await req.json().catch(() => ({}));
        if (!String(b.titulo || '').trim() || !String(b.cuerpo || '').trim()) return fail('Falta el título o el texto.');
        const sent = await difundir(db, b.tipo || 'tienda', b.titulo, b.cuerpo, { url: '/' });
        return json({ sent });
      }
      if (sub === 'push/test' && M === 'POST') {
        const sent = await alert(db, 'meta', 'Prueba de avisos ✅', 'Así te van a llegar los avisos de Pixépolis.', { url: '/admin/' });
        return json({ sent });
      }
      return fail('No existe', 404);
    }

    if (path === 'dev/dm' && M === 'POST') {
      if (env.DEV !== '1') return fail('No disponible', 404);
      const b = await req.json().catch(() => ({}));
      const h = handleOf(b.from);
      if (!HANDLE_RE.test(h)) return fail('Usuario no válido');
      const modo = RESET.test(b.text || '') ? 'reset' : WORD.test(b.text || '') ? 'reclamar' : null;
      if (!modo && BORRAR.test(b.text || '')) { await db.prepare('INSERT INTO pedidos(handle, tipo, texto, t) VALUES(?,?,?,?)').bind(h, 'borrar', String(b.text).slice(0, 300), now()).run(); av('borrar', 'Pedido de BORRAR datos', `${h} pidió borrar sus datos.`, { url: '/admin/#pedidos' }); return json({ kind: 'ok', text: 'Recibimos tu pedido para borrar tus datos.' }); }
      if (modo === 'reset') av('restablecer', 'Pedido de contraseña', `${h} pidió restablecer su contraseña por DM.`, { url: '/admin/#fundadores' });
      if (!modo) return json({ kind: 'ignore', text: '(El bot responde a RECLAMAR y a RESTABLECER)' });
      return json(await botReply(db, D, env, h, url.origin, typeof b.sigue === 'boolean' ? b.sigue : undefined, modo));
    }

    if (path === 'ig' && M === 'GET') {
      const ok = url.searchParams.get('hub.mode') === 'subscribe' && env.IG_VERIFY && url.searchParams.get('hub.verify_token') === env.IG_VERIFY;
      return ok ? new Response(url.searchParams.get('hub.challenge') || '') : new Response('no', { status: 403 });
    }

    if (path === 'ig' && M === 'POST') {
      const body = await req.text();
      if (!(await igValid(req, body, env.IG_APP_SECRET))) { log({ ev: 'firma inválida' }); return new Response('firma', { status: 401 }); }
      let pl = {}; try { pl = JSON.parse(body); } catch (e) {}
      log({ ev: 'webhook', obj: pl.object, campos: (pl.entry || []).map(e => Object.keys(e).join('+')).join(',') });
      ctx.waitUntil(igHandle(env, db, D, pl, url.origin, av).catch(e => log({ ev: 'error', msg: String(e && e.message || e) })));
      return new Response('ok');
    }

    return fail('No encontrado', 404);
  } catch (e) {
    return fail('Error del servidor', 500);
  }
}
