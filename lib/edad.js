// Pixépolis · edad y cuidado de menores (22/12/2026). Lo usan el sitio (functions) y la ciudad (live).
// Reglas: menos de 13 no juega. De 13 a 17: solo frases armadas (ni escribe ni ve texto libre), su @ no se muestra a los demás y no compra con dinero.
// Quien todavía no dijo su fecha se trata como menor (su @ queda oculto) y no entra a la ciudad hasta decirla.
// Se guarda lo mínimo: de un mayor, solo que es mayor; de un menor, su fecha (para que las reglas cambien solas al cumplir 18); de menos de 13, solo que la cuenta está cerrada.
// NUNCA devolver al público quién es menor.
export const EDAD_MIN = 13, EDAD_ADULTO = 18;
export const EDAD_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS edades(handle TEXT PRIMARY KEY, adulto INTEGER NOT NULL DEFAULT 0, nac TEXT, bloq INTEGER NOT NULL DEFAULT 0, t INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS alias(handle TEXT PRIMARY KEY, alias TEXT NOT NULL UNIQUE)`, // el nombre que ven los demás cuando el @ está oculto
];
const hoyPy = (t = Date.now()) => new Date(t - 3 * 3600e3).toISOString().slice(0, 10);
// años cumplidos; null si la fecha no existe, es futura o de hace más de 110 años
export function anios(nac, t = Date.now()) {
  if (typeof nac !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(nac)) return null;
  const d = new Date(nac + 'T00:00:00Z'); if (isNaN(d) || d.toISOString().slice(0, 10) !== nac) return null;
  const h = hoyPy(t); if (nac > h) return null;
  const a = +h.slice(0, 4) - +nac.slice(0, 4) - (h.slice(5) < nac.slice(5) ? 1 : 0); return a > 110 ? null : a;
}
const estadoDe = r => !r ? 'falta' : r.bloq ? 'bloqueada' : r.adulto || (anios(r.nac) ?? 0) >= EDAD_ADULTO ? 'adulto' : 'menor';
export async function edadDe(db, h) { return estadoDe(await db.prepare('SELECT adulto, nac, bloq FROM edades WHERE handle=?').bind(h).first()); }
// se dice una sola vez: para corregirla hay que escribir a ayuda@pixepolis.com (George la borra desde el panel)
// los @ que dijeron tener 18 o más (para avisos de compras con dinero, que no van a menores ni a quien no dijo su edad)
export async function adultos(db) { return new Set(((await db.prepare('SELECT handle, adulto, nac, bloq FROM edades').all()).results || []).filter(r => estadoDe(r) === 'adulto').map(r => r.handle)); }
export async function edadGuardar(db, h, nac) {
  const a = anios(nac); if (a === null) return { error: 'Esa fecha no es válida. Revisala.' };
  const ad = a >= EDAD_ADULTO ? 1 : 0, bl = a < EDAD_MIN ? 1 : 0;
  await db.prepare('INSERT OR IGNORE INTO edades(handle, adulto, nac, bloq, t) VALUES(?,?,?,?,?)').bind(h, ad, ad || bl ? null : nac, bl, Date.now()).run();
  VIS.delete(h); return { edad: await edadDe(db, h) };
}
export async function edadBorrar(db, h) { VIS.delete(h); return (await db.prepare('DELETE FROM edades WHERE handle=?').bind(h).run()).meta.changes; }

/* ---------- @ ocultos: a los demás les llega "Pixelito 12345" en lugar del @ ---------- */
const VIS = new Map(); // @ → { a: alias o null si se muestra el @, t } (memoria corta de este servidor)
const nuevoAlias = () => 'Pixelito ' + (10000 + crypto.getRandomValues(new Uint32Array(1))[0] % 90000);
export async function resolver(db, hs) {
  const t = Date.now(), faltan = [...new Set(hs)].filter(h => { const v = VIS.get(h); return !v || t - v.t > (v.a ? 120e3 : 600e3); });
  for (let i = 0; i < faltan.length; i += 90) {
    const g = faltan.slice(i, i + 90), q = g.map(() => '?').join(','), leer = async () => new Map((await db.prepare(`SELECT handle, alias FROM alias WHERE handle IN (${q})`).bind(...g).all()).results.map(r => [r.handle, r.alias]));
    const ed = new Map((await db.prepare(`SELECT handle, adulto, nac, bloq FROM edades WHERE handle IN (${q})`).bind(...g).all()).results.map(r => [r.handle, r]));
    const oc = g.filter(h => estadoDe(ed.get(h)) !== 'adulto'); let al = oc.length ? await leer() : new Map();
    for (let k = 0; k < 6; k++) { // si el número ya lo tenía otro, se prueba de nuevo
      const sin = oc.filter(h => !al.has(h)); if (!sin.length) break;
      await db.batch(sin.map(h => db.prepare('INSERT OR IGNORE INTO alias(handle, alias) VALUES(?,?)').bind(h, nuevoAlias()))); al = await leer();
    }
    for (const h of g) VIS.set(h, { a: oc.includes(h) ? al.get(h) || 'Pixelito' : null, t });
  }
}
export const oculto = h => { const v = VIS.get(h); return v ? v.a : 'Pixelito'; }; // usar después de resolver(); si no se sabe, se oculta
// cambia cada "@..." de una respuesta JSON por el alias, menos el de quien la pide
export async function tapar(db, s, yo) {
  const RE = /"(@[a-z0-9._]{1,30})"/g, hs = new Set(); for (const m of s.matchAll(RE)) if (m[1] !== yo) hs.add(m[1]);
  if (!hs.size) return s; await resolver(db, [...hs]);
  return s.replace(RE, (x, h) => { if (h === yo) return x; const a = oculto(h); return a ? JSON.stringify(a) : x; });
}
// lo que manda el teléfono: "Pixelito 12345" → el @ de verdad (o lo mismo, si no es un alias)
export async function destapar(db, v) {
  if (typeof v !== 'string') return v; const m = /^(libro-)?(Pixelito \d{5})$/.exec(v); if (!m) return v;
  const r = await db.prepare('SELECT handle FROM alias WHERE alias=?').bind(m[2]).first(); return r ? (m[1] || '') + r.handle : v;
}
// ¿un nombre (de lote o de mascota) deja ver el @ de su dueño?
export const delata = (nombre, h) => { const l = s => String(s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, ''), n = l(nombre), k = l(h), kl = k.replace(/\d/g, ''); return k.length >= 4 && n.includes(k) || kl.length >= 5 && n.includes(kl); };
