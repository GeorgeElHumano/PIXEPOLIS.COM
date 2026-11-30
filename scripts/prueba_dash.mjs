// Comprueba que el recorrido de Pixel Dash siempre se puede pasar: un bot que mira 1 segundo adelante juega muchos días distintos.
import fs from 'fs';
const src = fs.readFileSync(process.argv[2] || new URL('../public/juegos2.js', import.meta.url).pathname, 'utf8');
const motor = src.slice(src.indexOf('/*DASH-MOTOR*/'), src.indexOf('/*FIN-DASH-MOTOR*/'));
const dashMotor = new Function(motor + '; return dashMotor;')();
const semilla = str => { let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h = (h + 0x6D2B79F5) | 0; let x = Math.imul(h ^ (h >>> 15), 1 | h); x ^= x + Math.imul(x ^ (x >>> 7), 61 | x); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
const PASO = 1 / 120, DEC = 6; // decide cada 50 ms
// para poder "probar" el futuro hay que clonar el estado, y el generador usa rnd: se rehace el motor con la misma semilla y se repiten las acciones
function jugar(sem, meta) {
  const acciones = []; // por decisión: [apretado, toque]
  const correr = lista => { const M = dashMotor(semilla(sem)); for (const [ap, tq] of lista) { for (let k = 0; k < DEC && !M.muerto; k++) M.paso(PASO, ap, k === 0 && tq); if (M.muerto) break; } return M; };
  let M = correr(acciones), nodos = 0; const modos = {};
  while (!M.muerto && M.x < meta) {
    // busca en profundidad una secuencia que sobreviva 1,1 s
    const PROF = 22; let hallada = null;
    const dfs = (lista, prof) => { if (hallada || nodos++ > 4e6) return; const m = correr(lista); if (m.muerto) return; if (prof === 0) { hallada = lista; return; }
      const nave = m.modo === 'nave', ult = lista.length ? lista[lista.length - 1] : [false, false];
      const ops = nave ? (ult[0] ? [[true, false], [false, false]] : [[false, false], [true, false]]) : [[false, false], [false, true]];
      for (const o of ops) { dfs(lista.concat([o]), prof - 1); if (hallada) return; } };
    // para no recalcular desde cero en cada rama se limita la búsqueda a las últimas decisiones
    dfs(acciones.slice(), PROF);
    if (!hallada) return { ok: false, x: M.x, modo: M.modo, modos };
    acciones.push(hallada[acciones.length]); M = correr(acciones); modos[M.modo + (M.turbo ? '+turbo' : '')] = 1;
  }
  return { ok: !M.muerto, x: M.x, modo: M.modo, modos };
}
const meta = +(process.argv[3] || 9000); let mal = 0; const vistos = {};
for (let d = +(process.argv[5] || 1); d < +(process.argv[5] || 1) + +(process.argv[4] || 6); d++) { const r = jugar('dash3-2026-12-' + String(d).padStart(2, '0'), meta); Object.assign(vistos, r.modos); if (!r.ok) { mal++; console.log('NO PASA', d, Math.round(r.x / 30) + ' m', r.modo); } }
console.log(mal ? mal + ' recorridos trabados' : 'todos pasables', '· modos vistos:', Object.keys(vistos).join(', '));
