// Reglas que el servidor repite aunque la app ya las aplique (nunca se confía en el teléfono).
import CAT from './catalogo.json';

export const AF = { cols: 18, rows: 14 }, AD = { cols: 20, rows: 14 };
export const EMOS = 6;            // los emotes son solo emojis: viaja el número, nunca texto libre
// bailes (06/12): 16, los 4 primeros gratis; precio en Pixel Coins de cada uno (0 = gratis)
export const BAILES = [0, 0, 0, 0, 200, 200, 200, 200, 200, 200, 300, 300, 300, 300, 500, 500];
export const STICKERS = 8;        // el libro de visitas se firma con un sticker: viaja el número, nunca texto
export const REGALITOS = 3;       // flor, globo, osito: no valen coins
export const MAX_EN_LOTE = 20;    // pixelitos a la vez en un lote
export const MAX_EN_PLAZA = 40;   // pixelitos a la vez en la Plaza Central
export const TOPE_DIA = 17;       // Pixel Coins por día entre regalo y misiones
// [clave, meta, coins] · cada una da entre 2 y 5 y todas juntas suman TOPE_DIA
export const MIS = [['reg', 1, 3], ['visita', 3, 3], ['like', 2, 3], ['usar', 5, 2], ['saludo', 1, 2], ['deco', 1, 2], ['acierto', 3, 2]]; // acierto (06/12): pegale con un globito/bola de nieve/confeti a 3 vecinos distintos
if (MIS.reduce((s, m) => s + m[2], 0) !== TOPE_DIA || MIS.some(m => m[2] < 2 || m[2] > 5)) throw new Error('misiones mal armadas');

// Nivel de lote: puntos que te dan los demás. No da coins; desbloquea cosas para lucir.
export const NIVELES = [0, 10, 30, 70, 150, 300], PTS = { visita: 1, sticker: 1, regalo: 2, like: 3 };
export const CASA_NIVEL = [1, 1, 3, 5, 6], NIVREQ = { guirnalda: 2, fuente: 4, estatuaOro: 6 };
export const nivelDe = p => NIVELES.filter(x => p >= x).length;

// el día cambia a la medianoche de Paraguay
export const diaPy = (t = Date.now()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Asuncion' }).format(new Date(t));
export const esHandle = h => typeof h === 'string' && /^@[a-z0-9._]{1,30}$/.test(h);

const LARGAS = ['puta', 'puto', 'mierda', 'verga', 'concha', 'culiao', 'vagina', 'sexo', 'sexy', 'porno', 'nazi', 'hitler', 'droga', 'cocaina', 'marihuana', 'fuck', 'shit', 'bitch', 'dick', 'cock', 'pussy', 'idiota', 'imbecil', 'estupid', 'pelotud', 'boludo', 'forro', 'tarado', 'mogolic', 'retrasad', 'maric', 'trolo', 'cagar', 'cagad', 'poronga', 'mamada', 'pajer', 'zorra', 'violar', 'violad', 'matar', 'asesin', 'suicid', 'nderakore', 'tembo', 'kurepi', 'cogid', 'coger', 'chupala', 'chupame', 'culo'];
const CORTAS = ['pene', 'penes', 'pija', 'pijas', 'faso', 'orto', 'teta', 'tetas', 'ass', 'gil', 'hdp', 'ctm', 'ptm', 'kys', 'paja', 'caca', 'pis', 'pito', 'tavy', 'kuli', 'xxx', 'wtf', 'sex', 'nalga', 'perra', 'fea', 'feo', 'gordo', 'gorda'];
export function nombreOk(raw) { // el mismo filtro de la app
  const s = String(raw || '').replace(/\s+/g, ' ').trim();
  if (s.length < 3 || s.length > 22 || !/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 ]+$/.test(s)) return null;
  if ((s.match(/[0-9]/g) || []).length > 3 || s.split(' ').length > 4) return null;
  const base = s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't'), junto = base.replace(/[^a-z]/g, '');
  if (/(.)\1\1/.test(junto) || /[bcdfghjklmnpqrstvwxz]{5,}/.test(junto) || (base.match(/[aeiouy]/g) || []).length < 2) return null;
  if (LARGAS.some(m => junto.includes(m)) || base.split(/[^a-z]+/).some(p => CORTAS.includes(p))) return null;
  return s.split(' ').map(w => w ? w[0].toUpperCase() + w.slice(1) : w).join(' ');
}

// Un lote que llega del teléfono: se revisa objeto por objeto. Por ahora solo se guardan adornos gratis;
// los de pago entran cuando la tienda de adornos cobre en el servidor (igual que la ropa).
export function decoOk(lista, G, dentro, nivel = 1, pagos = false) { // pagos: deja pasar adornos comprados (quien llama revisa que los tenga)
  if (!Array.isArray(lista) || lista.length > 160) return null;
  const out = [], piso = new Set(), suelo = new Set();
  for (const o of lista) {
    const c = o && CAT[o.id]; if (!c) return null; const [precio, w, d, lug] = c;
    if (NIVREQ[o.id] ? nivel < NIVREQ[o.id] : (precio !== 0 && o.id !== 'casa' && !(pagos && precio > 0))) return null; // lo de nivel se gana, no se compra
    if (!Number.isInteger(o.x) || !Number.isInteger(o.y)) return null; // la casa viene de regalo con el lote
    if (dentro ? !(lug.includes('c') || lug === 'p') : !lug.includes('a')) return null;
    if (o.x < 0 || o.y < 0 || o.x + w > G.cols || o.y + d > G.rows) return null;
    if (dentro && (lug === 'p' ? o.y !== 0 : o.y === 0)) return null;
    for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) { const k = (o.x + a) + ',' + (o.y + b), set = lug.includes('s') ? suelo : piso; if (set.has(k)) return null; set.add(k); }
    const n = { id: o.id, x: o.x, y: o.y };
    if (o.id === 'bandera' && typeof o.pais === 'string' && /^[A-Z]{2}$/.test(o.pais)) n.pais = o.pais;
    if (o.id === 'casa' && [0, 1, 2, 3, 4].includes(o.v)) { if (nivel < CASA_NIVEL[o.v]) return null; n.v = o.v; }
    out.push(n);
  }
  if (out.filter(o => o.id === 'casa').length > 1) return null;
  return out;
}
export function terrOk(T) {
  const n = AF.cols * AF.rows;
  if (!T || !Array.isArray(T.h) || !Array.isArray(T.m) || T.h.length !== n || T.m.length !== n) return null;
  if (!T.h.every(v => Number.isInteger(v) && v >= 0 && v <= 4) || !T.m.every(v => v === 'g' || v === 's' || v === 'w')) return null;
  return { h: T.h, m: T.m };
}

// precio de un adorno que se compra con Pixel Coins (0 = no se vende: es gratis, de nivel o especial)
export const precioDe = id => (CAT[id] && CAT[id][0] > 0 && !NIVREQ[id] && id !== 'casa') ? CAT[id][0] : 0;
