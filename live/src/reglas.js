// Reglas que el servidor repite aunque la app ya las aplique (nunca se confía en el teléfono).
import CAT from './catalogo.json';

export const AF = { cols: 18, rows: 14 }, AD = { cols: 20, rows: 14 };
export const EMOS = 12;           // los emotes son solo emojis: viaja el número, nunca texto libre
// bailes (06/12): 16, los 4 primeros gratis; precio en Pixel Coins de cada uno (0 = gratis)
export const BAILES = [0, 0, 0, 0, 200, 200, 200, 200, 200, 200, 300, 300, 300, 300, 500, 500];
// mascotas (17/12): tenerlas y cambiarles el color es gratis; los accesorios cuestan Pixel Coins y quedan para siempre (mismos ids y precios que PETIT en la ciudad)
export const PETS_OK = { gato: 8, perro: 8, loro: 8 }; // tipo: cuántos colores tiene (3 gratis); cada una tiene 25 trajes (8 gratis)
export const PET_TRAJES = 25, PET_TR_GR = 8, PET_COL_GR = 3, PET_COL_P = 60, petTrP = i => i < 8 ? 0 : i < 14 ? 100 : i < 20 ? 150 : 250;
export const PET_ITEMS = { fiesta: ['cabeza', 50], flor: ['cabeza', 50], gorra: ['cabeza', 80], mago: ['cabeza', 120], aureola: ['cabeza', 150], corona: ['cabeza', 200], lentes: ['cara', 80], corazones: ['cara', 100],
  collar: ['cuello', 50], mono: ['cuello', 50], bandana: ['cuello', 60], bufanda: ['cuello', 80], capa: ['espalda', 120], alas: ['espalda', 200], cohete: ['espalda', 300] };
// precio de algo de mascotas: accesorio ('corona'), color ('col:gato:5') o traje ('tr:gato:12'); null = no existe o es gratis
export function petPrecio(id) {
  if (typeof id !== 'string') return null; if (Object.hasOwn(PET_ITEMS, id)) return PET_ITEMS[id][1];
  const q = /^(tr|col):(gato|perro|loro):(\d{1,2})$/.exec(id); if (!q || String(+q[3]) !== q[3]) return null; const n = +q[3];
  return q[1] === 'tr' ? (n >= PET_TR_GR && n < PET_TRAJES ? petTrP(n) : null) : n >= PET_COL_GR && n < PETS_OK[q[2]] ? PET_COL_P : null;
}
// undefined = datos inválidos (o algo que no compró). El nombre no se toca por acá: va por /mascota/nombre, con filtro
export function mascotaOk(m, mios, antes) {
  if (!m || typeof m !== 'object' || typeof m.t !== 'string' || !Object.hasOwn(PETS_OK, m.t) || !Number.isInteger(m.c) || m.c < 0 || m.c >= PETS_OK[m.t]) return undefined;
  if (m.c >= PET_COL_GR && !mios.includes(`col:${m.t}:${m.c}`)) return undefined;
  const g = {}; for (const [lug, id] of Object.entries(m.g || {})) { if (!id) continue; if (!Object.hasOwn(PET_ITEMS, id) || PET_ITEMS[id][0] !== lug || !mios.includes(id)) return undefined; g[lug] = id; }
  const o = { t: m.t, c: m.c, g };
  if (m.tr != null) { if (!Number.isInteger(m.tr) || m.tr < 0 || m.tr >= PET_TRAJES || (m.tr >= PET_TR_GR && !mios.includes(`tr:${m.t}:${m.tr}`))) return undefined; o.tr = m.tr; }
  if (m.off) o.off = 1; if (antes && antes.n) o.n = antes.n; return o;
}
// nombre de la mascota: las mismas reglas del chat y de los nombres de los lotes
export function petNombre(raw) {
  const s = String(raw || '').replace(/\s+/g, ' ').trim(); if (s.length < 2) return { r: 'corto' }; if (s.length > 14) return { r: 'largo' };
  if (!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 ]+$/.test(s) || (s.match(/[0-9]/g) || []).length > 3) return { r: 'raro' };
  const q = chatOk(s); if (!q.s) return { r: q.r }; if (!nombreOk(s.length < 3 ? s + ' aa' : s + ' ae')) return { r: 'feo' };
  return { n: s.split(' ').map(w => w[0].toUpperCase() + w.slice(1)).join(' ') };
}
// cuidados (tipo tamagotchi): cada barra baja sola con el tiempo, nunca se enferma ni se muere, y cuidarla es siempre gratis
export const PET_HORAS = { com: 24, jug: 36, pas: 48 }, PET_SUMA = { com: 50, jug: 40, pas: 35 };
export const petAhora = (v, t, k, ahora) => Math.max(0, Math.min(100, v - (ahora - t) / (PET_HORAS[k] * 3600e3) * 100));
export const STICKERS = 8;        // el libro de visitas se firma con un sticker: viaja el número, nunca texto
export const REGALITOS = 3;       // flor, globo, osito: no valen coins
export const MAX_EN_LOTE = 20;    // pixelitos a la vez en un lote
export const MAX_EN_PLAZA = 40;   // pixelitos a la vez en la Plaza Central
export const TOPE_DIA = 135;      // Pixel Coins por día entre regalo y misiones
// [clave, meta, coins] · cada una da entre 10 y 30 (22/12/2026, pedido de George) y todas juntas suman TOPE_DIA
export const MIS = [['reg', 1, 10], ['visita', 3, 30], ['like', 2, 20], ['usar', 5, 20], ['saludo', 1, 10], ['deco', 1, 15], ['acierto', 3, 30]]; // acierto (06/12): pegale con un globito/bola de nieve/confeti a 3 vecinos distintos
if (MIS.reduce((s, m) => s + m[2], 0) !== TOPE_DIA || MIS.some(m => m[2] < 10 || m[2] > 30)) throw new Error('misiones mal armadas');

// Nivel de lote: puntos que te dan los demás. No da coins; desbloquea cosas para lucir.
export const NIVELES = [0, 10, 30, 70, 150, 300], PTS = { visita: 1, sticker: 1, regalo: 2, like: 3 };
export const CASA_NIVEL = [1, 1, 3, 5, 6], NIVREQ = { guirnalda: 2, fuente: 4, estatuaOro: 6 };
export const nivelDe = p => NIVELES.filter(x => p >= x).length;

// el día cambia a la medianoche de Paraguay
export const diaPy = (t = Date.now()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Asuncion' }).format(new Date(t));
export const esHandle = h => typeof h === 'string' && /^@[a-z0-9._]{1,30}$/.test(h);

const LARGAS = ['puta', 'puto', 'mierda', 'verga', 'concha', 'culiao', 'vagina', 'sexo', 'sexy', 'porno', 'nazi', 'hitler', 'droga', 'cocaina', 'marihuana', 'fuck', 'shit', 'bitch', 'dick', 'cock', 'pussy', 'idiota', 'imbecil', 'estupid', 'pelotud', 'boludo', 'forro', 'tarado', 'mogolic', 'retrasad', 'maric', 'trolo', 'cagar', 'cagad', 'poronga', 'mamada', 'pajer', 'zorra', 'violar', 'violad', 'matar', 'asesin', 'suicid', 'nderakore', 'tembo', 'kurepi', 'cogid', 'coger', 'chupala', 'chupame', 'culo'];
const CORTAS = ['tits', 'cum', 'hoe', 'nudez', 'pene', 'penes', 'pija', 'pijas', 'faso', 'orto', 'teta', 'tetas', 'ass', 'gil', 'hdp', 'ctm', 'ptm', 'kys', 'paja', 'caca', 'pis', 'pito', 'tavy', 'kuli', 'xxx', 'wtf', 'sex', 'nalga', 'perra', 'fea', 'feo', 'gordo', 'gorda'];
// 22/12/2026: refuerzo del filtro (redes partidas en dos palabras, inglés y portugués)
const REDES = ['instagram', 'whatsapp', 'whatsap', 'guasap', 'wasap', 'telegram', 'discord', 'snapchat', 'tiktok', 'facebook', 'messenger', 'onlyfans', 'twitter', 'roblox', 'youtube', 'twitch'];
const MAS_MALAS = ['porn', 'pvta', 'pvto', 'putit', 'caralh', 'foda', 'foder', 'fodid', 'buceta', 'porra', 'merda', 'viado', 'asshole', 'dildo', 'boob', 'horny', 'penis', 'sexting', 'masturb', 'orgasm', 'desnuda', 'encuera'];
export function nombreOk(raw) { // el mismo filtro de la app
  const s = String(raw || '').replace(/\s+/g, ' ').trim();
  if (s.length < 3 || s.length > 22 || !/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 ]+$/.test(s)) return null;
  if ((s.match(/[0-9]/g) || []).length > 3 || s.split(' ').length > 4) return null;
  const base = s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't'), junto = base.replace(/[^a-z]/g, '');
  if (/(.)\1\1/.test(junto) || /[bcdfghjklmnpqrstvwxz]{5,}/.test(junto) || (base.match(/[aeiouy]/g) || []).length < 2) return null;
  if (LARGAS.some(m => junto.includes(m)) || base.split(/[^a-z]+/).some(p => CORTAS.includes(p))) return null;
  if (REDES.some(m => junto.includes(m)) || base.split(/[^a-z]+/).some(p => ['insta', 'ig', 'wsp', 'wpp', 'dm', 'snap', 'dc', 'cel', 'tel'].includes(p)) || MAS_MALAS.some(m => base.split(/[^a-z]+/).some(p => p.startsWith(m)))) return null; // tampoco redes ni contactos (22/12)
  return s.split(' ').map(w => w ? w[0].toUpperCase() + w.slice(1) : w).join(' ');
}

// Un lote que llega del teléfono: se revisa objeto por objeto. Por ahora solo se guardan adornos gratis;
// los de pago entran cuando la tienda de adornos cobre en el servidor (igual que la ropa).
const NOGIRA = ['casa', 'escalera', 'ropero', 'arcade', 'pcgamer']; // miran siempre al frente (igual que NOGIRA en la ciudad)
export function decoOk(lista, G, dentro, nivel = 1, pagos = false) { // pagos: deja pasar adornos comprados (quien llama revisa que los tenga)
  if (!Array.isArray(lista) || lista.length > 160) return null;
  const out = [], piso = new Set(), suelo = new Set();
  for (const o of lista) {
    const c = o && CAT[o.id]; if (!c) return null; const [precio, w0, d0, lug] = c, gi = [1, 2, 3].includes(o.gi) && !NOGIRA.includes(o.id) && !lug.includes('s') && lug !== 'p' ? o.gi : 0, [w, d] = gi & 1 ? [d0, w0] : [w0, d0]; // gi: hacia dónde mira (de costado se cambian ancho y fondo)
    if (NIVREQ[o.id] ? nivel < NIVREQ[o.id] : (precio !== 0 && o.id !== 'casa' && !(pagos && precio > 0))) return null; // lo de nivel se gana, no se compra
    if (!Number.isInteger(o.x) || !Number.isInteger(o.y)) return null; // la casa viene de regalo con el lote
    if (dentro ? !(lug.includes('c') || lug === 'p') : !lug.includes('a')) return null;
    if (o.x < 0 || o.y < 0 || o.x + w > G.cols || o.y + d > G.rows) return null;
    if (dentro && (lug === 'p' ? o.y !== 0 : o.y === 0)) return null;
    for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) { const k = (o.x + a) + ',' + (o.y + b), set = lug.includes('s') ? suelo : piso; if (set.has(k)) return null; set.add(k); }
    const n = { id: o.id, x: o.x, y: o.y }; if (gi) n.gi = gi;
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

/* ---------- chat libre (06/12/2026) ----------
   chatOk(texto) → { s } si se puede mandar, o { r } con el motivo si no. Se revisa en el servidor: lo que diga el teléfono no cuenta.
   Bloquea: insultos y cosas feas (aunque estén con puntos, espacios, números o letras repetidas), links, mails, @, teléfonos
   y cualquier intento de pasar a hablar afuera del juego o de pedir datos personales (lo más importante si hay chicos). */
export const CHAT_MAX = 80;
const AFUERA = ['instagram', 'insta', 'ig', 'whatsapp', 'whatsap', 'wsp', 'wpp', 'wasap', 'guasap', 'telegram', 'discord', 'snapchat', 'snap', 'tiktok', 'facebook', 'face', 'messenger', 'kik', 'skype', 'twitter', 'onlyfans', 'privado', 'priv', 'dm', 'md', 'numero', 'telefono', 'celular', 'cel', 'tel', 'direccion', 'gmail', 'hotmail', 'mail', 'email', 'correo', 'link', 'url', 'www', 'http', 'https', 'com', 'dc', 'roblox', 'twitch', 'youtube', 'steam', 'psn', 'xbox', 'threads', 'arroba', 'user', 'username', 'usuario', 'nick', 'phone', 'number', 'whats', 'zap', 'zapzap'];
const DATOS = [/donde\s+viv/, /de\s+donde\s+sos/, /que\s+edad/, /cuantos\s+anos/, /tu\s+edad/, /how\s+old/, /where\s+do\s+you\s+live/, /pasame\s+tu/, /pasa\s+tu/, /dame\s+tu/, /manda(me)?\s+(una\s+)?foto/, /foto\s+tuya/, /tu\s+foto/, /tu\s+cara/, /send\s+pic/, /a\s+que\s+colegio/, /que\s+colegio/, /tu\s+escuela/, /tu\s+colegio/, /vivis\s+sol/, /estas\s+sol[oa]/, /tus\s+papas/, /no\s+le\s+digas/, /es\s+un\s+secreto/, /nuestro\s+secreto/, /tengo\s+\w+\s+anos/, /mi\s+edad/, /vivo\s+en/, /encontrarnos/, /vernos\s+en/, /juntarnos/,
  /(manda|mandame|pasa|pasame|envia|enviame|send|send\s+me|show\s+me|manda\s+me)\s+(una\s+|un\s+|tu\s+|a\s+|ur\s+|your\s+|uma\s+|sua\s+)?(foto|fotito|selfie|pic|picture|photo|video)/, /(your|ur)\s+(age|pic|photo|adress|address|school|face)/, /what\s+school/, /where\s+(are\s+)?(you|u)\s+(live|from)/, /are\s+you\s+alone/,
  /quantos\s+anos/, /onde\s+(voce|vc)\s+mora/, /de\s+onde\s+(voce|vc)/, /(ser|sos|be)\s+(mi|my|minha|meu)\s+(novi|girlfriend|boyfriend|gf|bf|namorad)/, /(quer|queres|quieres|want)\s+.*(novi[oa]|namorad|girlfriend|boyfriend)/,
  /(agrega|agregame|seguime|sigueme|buscame|escribime|escribeme|hablame|add|follow|text|dm)\s+(me|en|por|al)\b/, /\b(agregame|seguime|sigueme|buscame|escribime|escribeme)\b/, /tengo\s+(once|doce|trece|catorce|quince|dieci\w+)/, /\bi\s*(m|am)\s+\w+\s+years/, /cual\s+es\s+tu\s+(nombre|edad|numero)/, /tu\s+(nombre|numero)\s+(real|verdadero)/];
const NUMS = new Set(['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'um', 'dois', 'quatro', 'sete', 'oito', 'nove']);
const MALAS = LARGAS.concat(MAS_MALAS, ['sexual', 'desnud', 'nude', 'nudes', 'pack', 'garch', 'chingad', 'pendej', 'cabron', 'mamon', 'verg', 'culer', 'joto', 'negr', 'sudac', 'judi', 'kill', 'rape', 'nigg', 'fag', 'whore', 'slut', 'cunt', 'bastard', 'motherf', 'retard', 'suicid', 'matate', 'matarte', 'cortarte', 'morite']);
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/0/g, 'o').replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/[4@]/g, 'a').replace(/[5$]/g, 's').replace(/7/g, 't').replace(/8/g, 'b').replace(/9/g, 'g');
const sinRep = s => s.replace(/(.)\1+/g, '$1'); // puuuuta → puta
export function chatOk(raw) {
  let s = String(raw || '').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim();
  if (!s) return { r: 'vacio' };
  if (s.length > CHAT_MAX) return { r: 'largo' };
  if (!/^[\p{L}\p{N}\p{Emoji_Presentation}\p{Extended_Pictographic}\p{Emoji_Component} ¿?¡!.,;:'"()\-+*=%&~^_<>#/@$|]+$/u.test(s)) return { r: 'raro' };
  if (/(?!\p{Script=Latin})\p{L}/u.test(s)) return { r: 'raro' }; // solo letras latinas (así no se esquiva el filtro con letras parecidas de otros alfabetos)
  if ((s.match(/\d/g) || []).length >= 5) return { r: 'numeros' }; // teléfonos y códigos
  if (/@|https?:|www\.|\.(com|net|org|py|ar|mx|co|es|me|ly|gg|io|app|link|xyz|tv)\b|\b[a-z0-9-]+\s*(\.|punto|dot)\s*(com|net|org|py)\b/i.test(s)) return { r: 'link' };
  const n = norm(s), pal = n.split(/[^a-z]+/).filter(Boolean), palR = pal.map(sinRep);
  // letras sueltas separadas ("p u t a", "p.u.t.a") se juntan para revisarlas
  const sueltas = []; let run = ''; for (const p of pal) { if (p.length === 1) run += p; else { if (run.length > 2) sueltas.push(run, sinRep(run)); run = ''; } } if (run.length > 2) sueltas.push(run, sinRep(run));
  const todas = [...new Set([...pal, ...palR, ...sueltas])];
  if (todas.some(p => AFUERA.includes(p))) return { r: 'afuera' };
  for (const l of [pal, palR]) for (let i = 1; i < l.length; i++) if (REDES.includes(l[i - 1] + l[i]) || REDES.includes(l[i - 1] + l[i] + (l[i + 1] || ''))) return { r: 'afuera' }; // "tik tok", "tele gram"
  if (pal.filter(p => NUMS.has(p)).length + (s.match(/\d/g) || []).length >= 5 || pal.filter(p => NUMS.has(p)).length >= 4) return { r: 'numeros' }; // teléfonos dictados con palabras
  const plano = palR.join(' ');
  if (DATOS.some(re => re.test(plano) || re.test(pal.join(' ')))) return { r: 'datos' };
  if (todas.some(p => MALAS.some(m => p.startsWith(m)) || CORTAS.includes(p))) return { r: 'feo' };
  if (/(.)\1{7,}/.test(s)) return { r: 'spam' };
  if (s.length > 12 && s.replace(/[^\p{L}]/gu, '').length > 8 && s === s.toUpperCase() && /\p{Lu}/u.test(s)) s = s[0] + s.slice(1).toLowerCase(); // sin gritar todo en mayúsculas
  return { s };
}
