/* Pixépolis · juegos nuevos del Arcade + música de fondo para todos los juegos
   Pixel Dash · Salto de manzanas · Carrera de autos voladores · Encontrá al pixelito
   Mismo criterio que Memoria y Copiá el baile: solo diversión, sin coins, sin premios, sin azar pago.
   Usa el mismo puente window.PX y el mismo panel #juego que juegos.js, así que sirve igual en el sitio. */
(function () {
  const P_ = window.PX; if (!P_) return;
  const { $, drawHD, INK } = P_, ov = $('juego'); if (!ov) return;
  const CIAN = '#35E0FF', ROSA = '#FF3D7F', AMA = '#FFE14D', VERDE = '#00E676';
  const semilla = str => { let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h = (h + 0x6D2B79F5) | 0; let x = Math.imul(h ^ (h >>> 15), 1 | h); x ^= x + Math.imul(x ^ (x >>> 7), 61 | x); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
  const diaPy = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  const guardado = { get(k, d) { try { const v = localStorage.getItem('pxJ2:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('pxJ2:' + k, JSON.stringify(v)); } catch (e) {} } };

  /* ---------- sonido ---------- */
  let AC = null, master = null;
  const audio = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); if (!master) { master = AC.createGain(); master.gain.value = 1; master.connect(AC.destination); } } catch (e) {} };
  function nota(f, dur = 0.12, tipo = 'square', vol = 0.06) { if (!AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.02); }
  document.addEventListener('pointerdown', () => { if (!ov.hidden || AC) audio(); }, true); // iOS solo deja sonar si el audio arranca dentro de un toque
  const sube = () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => nota(f, 0.12), i * 80));
  const pierde = () => { nota(196, 0.25, 'sawtooth', 0.07); setTimeout(() => nota(130, 0.4, 'sawtooth', 0.07), 140); };

  /* ---------- música de fondo: una melodía 8 bits distinta por juego, hecha en el momento (sin archivos) ---------- */
  const N = null;
  const TEMAS = {
    dash: { bpm: 168, raiz: 110, bajo: [0, 0, 0, 0, 3, 3, 3, 3, 5, 5, 5, 5, 7, 7, 10, 7], lead: [12, N, 15, 12, 19, N, 15, N, 17, N, 15, 12, 10, 12, 15, N, 12, N, 15, 19, 24, N, 22, N, 19, 17, 15, N, 17, 19, 22, N] },
    salto: { bpm: 122, raiz: 130.8, bajo: [0, N, 7, N, 5, N, 7, N, 0, N, 7, N, 9, N, 7, N], lead: [12, N, 16, N, 19, N, 16, N, 17, N, 21, N, 19, N, N, N, 12, N, 16, N, 19, 21, 24, N, 21, N, 19, N, 16, N, N, N] },
    carrera: { bpm: 164, raiz: 98, bajo: [0, 0, 12, 0, 0, 12, 0, 12, 3, 3, 15, 3, 5, 5, 17, 7], lead: [N, N, 24, N, N, 22, N, 19, N, N, 24, N, 27, N, 24, N, N, N, 22, N, N, 19, N, 17, 19, N, 22, N, 24, N, N, N] },
    buscar: { bpm: 100, raiz: 146.8, bajo: [0, N, N, 7, N, N, 5, N, 0, N, N, 7, N, N, 9, N], lead: [12, N, 14, 16, N, 19, N, N, 17, N, 16, 14, N, 12, N, N, 12, N, 14, 16, N, 21, N, N, 19, N, 17, 16, N, 14, N, N] },
    memoria: { bpm: 96, raiz: 130.8, bajo: [0, N, N, N, 5, N, N, N, 9, N, N, N, 7, N, N, N], lead: [12, N, 19, N, 16, N, 19, N, 17, N, 21, N, 17, N, 21, N, 12, N, 21, N, 16, N, 21, N, 14, N, 19, N, 23, N, 19, N] },
    nado: { bpm: 140, raiz: 130.8, bajo: [0, 0, 7, 0, 5, 5, 7, 5, 0, 0, 7, 0, 9, 9, 7, 5], lead: [12, 16, 19, 16, 12, 16, 19, 24, 17, 21, 24, 21, 19, N, 16, N, 12, 16, 19, 16, 24, N, 19, N, 21, 19, 17, 16, 14, N, 12, N] },
    torre: { bpm: 108, raiz: 110, bajo: [0, N, 7, N, 0, N, 7, N, 5, N, 12, N, 7, N, 3, N], lead: [12, N, N, 15, N, N, 19, N, 17, N, N, 15, N, 12, N, N, 12, N, N, 15, N, N, 22, N, 19, N, 17, N, 15, N, N, N] },
    ramo: { bpm: 126, raiz: 146.8, bajo: [0, N, 7, 7, 5, N, 7, N, 0, N, 7, 7, 9, N, 12, N], lead: [16, N, 19, N, 24, N, 19, 16, 17, N, 21, N, 24, N, N, N, 16, N, 19, N, 28, N, 24, 19, 21, N, 19, N, 16, N, N, N] },
    conga: { bpm: 132, raiz: 123.5, bajo: [0, N, 0, 7, N, 7, 0, N, 5, N, 5, 12, N, 7, 10, N], lead: [12, 12, N, 15, N, 17, 19, N, 12, 12, N, 15, N, 17, 22, N, 19, 19, N, 17, N, 15, 12, N, 10, 12, N, 15, 17, N, N, N] },
    penales: { bpm: 124, raiz: 98, bajo: [0, 0, N, 0, 0, N, 7, N, 5, 5, N, 5, 5, N, 7, 10], lead: [N, N, 19, N, N, 19, 22, N, N, N, 24, N, N, 22, 19, N, N, N, 19, N, N, 19, 22, N, 24, N, 27, N, 24, N, N, N] },
    touch: { bpm: 150, raiz: 110, bajo: [0, 0, 12, 0, 3, 3, 15, 3, 5, 5, 17, 5, 7, 7, 19, 10], lead: [12, N, 12, 15, N, 12, 19, N, 15, N, 15, 19, N, 15, 22, N, 17, N, 17, 20, N, 17, 24, N, 22, 19, 17, 15, 19, N, N, N] },
    zoo: { bpm: 116, raiz: 123.5, bajo: [0, N, 7, N, 0, N, 7, N, 5, N, 12, N, 7, N, 4, N], lead: [12, N, 14, 16, N, 19, N, 16, 14, N, 12, N, 9, N, N, N, 12, N, 16, 19, N, 21, N, 19, 16, N, 14, N, 12, N, N, N] },
    fichas: { bpm: 138, raiz: 130.8, bajo: [0, N, 0, 12, 0, N, 0, 12, 5, N, 5, 17, 7, N, 7, 19], lead: [12, N, 16, N, 19, 24, N, 19, 16, N, 19, N, 24, N, 28, N, 29, N, 24, N, 21, 24, N, 21, 19, N, 23, N, 26, 23, 19, N] },
    bolos: { bpm: 118, raiz: 174.6, bajo: [0, N, 7, N, 0, N, 7, N, 5, N, 12, N, 7, N, 14, N], lead: [12, N, N, 14, 16, N, 12, N, 19, N, 17, 16, 14, N, N, N, 17, N, N, 16, 17, N, 21, N, 19, N, 16, 14, 12, N, N, N] },
    perros: { bpm: 124, raiz: 196.0, bajo: [0, N, 0, N, 5, N, 5, N, 7, N, 7, N, 5, N, 5, N], lead: [12, 14, 16, N, 19, N, 16, N, 14, 12, 14, N, 16, N, 12, N, 17, N, 16, 14, 12, N, 14, N, 16, N, 19, N, 21, N, N, N] },
    museo: { bpm: 96, raiz: 146.8, bajo: [0, N, N, N, 7, N, N, N, 5, N, N, N, 3, N, N, N], lead: [12, N, 15, N, 19, N, 15, N, 12, N, 14, N, 17, N, 14, N, 10, N, 14, N, 17, N, 19, N, 15, N, 12, N, N, N, N, N] },
    estatua: { bpm: 120, raiz: 130.8, bajo: [0, N, 7, N, 0, N, 7, N, 5, N, 12, N, 5, N, 7, N], lead: [12, N, 16, N, 19, N, 16, N, 12, N, 16, N, 19, 21, 19, N, 17, N, 14, N, 17, N, 21, N, 19, N, 16, N, 12, N, N, N] },
    box: { bpm: 150, raiz: 110, bajo: [0, N, 0, N, 7, N, 0, N, 3, N, 3, N, 10, N, 7, N], lead: [12, N, 15, N, 12, N, 19, N, 17, N, 15, N, 12, N, N, N, 12, N, 15, N, 17, N, 19, N, 22, N, 19, N, 17, N, N, N] },
    pizza: { bpm: 128, raiz: 146.8, bajo: [0, N, 7, N, 0, N, 7, N, 5, N, 12, N, 5, N, 7, N], lead: [12, 14, 16, N, 19, N, 16, N, 14, N, 12, N, 9, N, N, N, 12, 14, 16, N, 19, N, 21, N, 19, N, 16, N, 14, N, N, N] },
    buzo: { bpm: 96, raiz: 130.8, bajo: [0, N, N, 7, N, N, 5, N, 3, N, N, 10, N, N, 7, N], lead: [19, N, 17, N, 15, N, 12, N, N, N, 15, N, 17, N, 19, N, 22, N, 19, N, 17, N, 15, N, 12, N, N, N, 10, N, 12, N] },
    tobogan: { bpm: 140, raiz: 147, bajo: [0, N, 0, 7, N, 0, 5, N, 0, N, 0, 7, N, 3, 5, N], lead: [12, 14, 16, N, 19, N, 16, 14, 12, N, 9, N, 12, N, N, N, 14, 16, 17, N, 21, N, 19, 17, 16, N, 14, N, 12, N, N, N] },
    hielo: { bpm: 126, raiz: 131, bajo: [0, N, 7, N, 5, N, 7, N, 0, N, 7, N, 9, N, 7, N], lead: [12, N, 16, N, 19, N, 16, N, 17, N, 21, N, 19, N, 16, N, 12, N, 16, 19, 24, N, 21, N, 19, N, 17, N, 16, N, N, N] },
    shhh: { bpm: 112, raiz: 110, bajo: [0, N, 0, N, 3, N, 3, N, 5, N, 5, N, 3, N, 7, N], lead: [12, N, N, 15, N, 12, N, N, 10, N, 12, N, 15, N, 19, N, 17, N, N, 15, N, 12, N, 15, 14, N, 10, N, 12, N, N, N] },
    baile: { bpm: 118, raiz: 123.5, bajo: [0, N, 0, 12, N, 0, 10, N, 0, N, 0, 12, N, 3, 5, N], lead: [N, N, 12, N, 15, N, N, 12, N, 17, N, 15, N, N, 12, N, N, N, 12, N, 15, N, N, 19, N, 17, N, 15, N, 12, 10, N] },
  };
  const MUS = { on: guardado.get('musica', true), tema: null, iv: 0, paso: 0, sig: 0, g: null, ruido: null };
  function musica(tema) {
    clearInterval(MUS.iv); MUS.tema = tema; if (MUS.g) { try { MUS.g.gain.setTargetAtTime(0, AC.currentTime, 0.08); } catch (e) {} const viejo = MUS.g; setTimeout(() => { try { viejo.disconnect(); } catch (e) {} }, 500); MUS.g = null; }
    if (!tema || !MUS.on) return; audio(); if (!AC) return;
    const T = TEMAS[tema], dt = 60 / T.bpm / 4, g = MUS.g = AC.createGain(); g.gain.value = 0.0001; g.gain.setTargetAtTime(0.55, AC.currentTime, 0.2); g.connect(master);
    if (!MUS.ruido) { const b = AC.createBuffer(1, AC.sampleRate * 0.2, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; MUS.ruido = b; }
    const voz = (f, t, dur, tipo, vol) => { const o = AC.createOscillator(), v = AC.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(v); v.connect(g); o.start(t); o.stop(t + dur + 0.02); };
    MUS.paso = 0; MUS.sig = AC.currentTime + 0.08;
    MUS.iv = setInterval(() => { if (!MUS.g || document.hidden) { if (document.hidden) MUS.sig = AC.currentTime + 0.1; return; }
      while (MUS.sig < AC.currentTime + 0.18) { const p = MUS.paso, t = MUS.sig, b = T.bajo[p % T.bajo.length], l = T.lead[p % T.lead.length];
        if (b != null) voz(T.raiz * Math.pow(2, (b - 12) / 12), t, dt * 1.8, 'triangle', 0.16);
        if (l != null) voz(T.raiz * Math.pow(2, l / 12), t, dt * 1.6, 'square', 0.045);
        if (p % 4 === 0) { const o = AC.createOscillator(), v = AC.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.1); v.gain.setValueAtTime(0.22, t); v.gain.exponentialRampToValueAtTime(0.001, t + 0.12); o.connect(v); v.connect(g); o.start(t); o.stop(t + 0.14); }
        if (p % 2 === 1 || p % 8 === 4) { const s = AC.createBufferSource(), v = AC.createGain(), f = AC.createBiquadFilter(); s.buffer = MUS.ruido; f.type = 'highpass'; f.frequency.value = p % 8 === 4 ? 1800 : 6000; v.gain.setValueAtTime(p % 8 === 4 ? 0.09 : 0.035, t); v.gain.exponentialRampToValueAtTime(0.001, t + (p % 8 === 4 ? 0.11 : 0.04)); s.connect(f); f.connect(v); v.connect(g); s.start(t); s.stop(t + 0.13); }
        MUS.paso++; MUS.sig += dt; } }, 50);
  }
  // botón de música en la cabecera del panel (vale para todos los juegos)
  const bMus = document.createElement('button'); bMus.type = 'button'; bMus.id = 'jMus'; bMus.style.cssText = 'margin-left:auto;flex:none;width:44px;height:44px;padding:0;font-size:18px;border:4px solid #14121F;border-radius:10px;background:#fff;cursor:pointer';
  const pintaMus = () => { bMus.textContent = MUS.on ? '🎵' : '🔇'; bMus.setAttribute('aria-label', MUS.on ? 'Apagar la música' : 'Prender la música'); bMus.setAttribute('aria-pressed', MUS.on); };
  bMus.onclick = () => { MUS.on = !MUS.on; guardado.set('musica', MUS.on); pintaMus(); const t = MUS.tema || temaPorTitulo(); MUS.tema = null; musica(MUS.on ? t : null); if (!MUS.on) MUS.tema = t; };
  pintaMus(); const cab = ov.querySelector('.jhead'); if (cab) { cab.style.display = 'flex'; cab.style.alignItems = 'center'; cab.appendChild(bMus); }
  const temaPorTitulo = () => { const s = ($('jTit').textContent || '').toUpperCase(); return s.includes('NADO') ? 'nado' : s.includes('HOSTAL') || s.includes('BABEL') ? 'torre' : s.includes('RAMO') ? 'ramo' : s.includes('CONGA') ? 'conga' : s.includes('PENALES') ? 'penales' : s.includes('TOUCHDOWN') ? 'touch' : s.includes('BAILE') ? 'baile' : s.includes('MEMORIA') ? 'memoria' : s.includes('DASH') ? 'dash' : s.includes('SALTO') ? 'salto' : s.includes('CARRERA') ? 'carrera' : s.includes('ENCONTR') ? 'buscar' : null; };
  // Memoria y Copiá el baile no saben de esta música: se les pone sola cuando se abre el panel, y se corta al cerrarlo
  let vivo = null;
  new MutationObserver(() => { if (ov.hidden) { vivo = null; musica(null); } else setTimeout(() => { if (!ov.hidden) { const t = temaPorTitulo(); if (t && MUS.tema !== t) musica(t); } }, 60); }).observe(ov, { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(() => { if (!ov.hidden) { const t = temaPorTitulo(); if (t && MUS.tema !== t) musica(t); } }).observe($('jTit'), { childList: true, characterData: true, subtree: true });

  /* ---------- mando (gamepad) ----------
     Se traduce a lo que ya entienden la ciudad y los juegos: palanca izquierda o cruceta = flechas, A = barra espaciadora.
     La palanca derecha mueve un cursor; X o el gatillo derecho tocan donde está; B cierra o vuelve. */
  if (!window.__pxMando) { window.__pxMando = true;
    const est = {}; let cx = innerWidth / 2, cy = innerHeight / 2, visto = 0, corre = false, cur = null;
    const tecla = (tipo, key, code) => window.dispatchEvent(new KeyboardEvent(tipo, { key, code: code || key, bubbles: true, cancelable: true }));
    const poner = (id, on, key, code) => { if (!!est[id] === on) return false; est[id] = on; if (key) tecla(on ? 'keydown' : 'keyup', key, code); return on; };
    const tocar = () => { const el = document.elementFromPoint(cx, cy); if (!el) return; const o = { bubbles: true, cancelable: true, clientX: cx, clientY: cy, pointerId: 77, pointerType: 'mouse', button: 0, buttons: 1 }; el.dispatchEvent(new PointerEvent('pointerdown', o)); el.dispatchEvent(new PointerEvent('pointerup', { ...o, buttons: 0 })); el.dispatchEvent(new MouseEvent('click', o)); };
    const cerrar = () => { const v = el => el && el.offsetParent !== null, x = [document.getElementById('jX'), document.querySelector('#modal:not([hidden]) [data-x]'), document.getElementById('back')].find(v); if (x) x.click(); };
    const paso = now => { const g = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(x => x && x.connected); if (!g) { corre = false; if (cur) cur.style.display = 'none'; return; }
      const b = i => !!(g.buttons[i] && g.buttons[i].pressed), ax = g.axes[0] || 0, ay = g.axes[1] || 0, U = 0.45;
      poner('L', ax < -U || b(14), 'ArrowLeft'); poner('R', ax > U || b(15), 'ArrowRight'); poner('U', ay < -U || b(12), 'ArrowUp'); poner('D', ay > U || b(13), 'ArrowDown'); poner('A', b(0), ' ', 'Space');
      const rx = g.axes[2] || 0, ry = g.axes[3] || 0; if (Math.hypot(rx, ry) > 0.2) { cx = Math.max(4, Math.min(innerWidth - 4, cx + rx * 11)); cy = Math.max(4, Math.min(innerHeight - 4, cy + ry * 11)); visto = now;
        if (!cur) { cur = document.createElement('div'); cur.style.cssText = 'position:fixed;z-index:99999;width:26px;height:26px;margin:-13px 0 0 -13px;border:4px solid #14121F;border-radius:50%;background:rgba(255,225,77,.85);box-shadow:0 0 0 3px #fff;pointer-events:none'; document.body.appendChild(cur); } }
      if (cur) { cur.style.display = now - visto < 6000 ? 'block' : 'none'; cur.style.left = cx + 'px'; cur.style.top = cy + 'px'; }
      if (poner('X', b(2) || b(7))) { visto = now; tocar(); } if (poner('B', b(1))) cerrar();
      requestAnimationFrame(paso); };
    addEventListener('gamepadconnected', () => { if (!corre) { corre = true; requestAnimationFrame(paso); } }); }

  /* ---------- base común ---------- */
  const yo = () => P_.curMe(true);
  // todos los pixelitos reclamados si la página los tiene (P_.todos); si no, los pocos del desafío del día
  const todosLos = () => { const t = P_.todos && P_.todos(); return ((t && t.length ? t : null) || (P_.pixelitos && P_.pixelitos()) || (P_.demoInfo && P_.demoInfo().pixelitos) || []).filter(p => p && p.L); };
  const SPR = new Map();
  function sprite(L, acc, z) { // pixelito entero, con margen arriba para gorros y peinados
    const k = (L && L._k) || JSON.stringify([L.s, L.pa, L.h, L.k, L.style, L.outfit, L.traje, acc, z]); let cv = SPR.get(k + z); if (cv) return cv;
    cv = document.createElement('canvas'); cv.width = 16 * z; cv.height = 38 * z; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; drawHD(x, L, 0, 8 * z, z, { acc: acc || '' }); SPR.set(k + z, cv); return cv;
  }
  function cabeza(L, acc, lado) { // la cabeza del pixelito en un cuadrado (para el cubo del Dash y el auto)
    const z = 4, s = sprite(L, acc, z), cv = document.createElement('canvas'); cv.width = cv.height = lado; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
    x.drawImage(s, 0, 2 * z, 16 * z, 19 * z, 0, -lado * 0.12, lado, lado * 19 / 16); return cv;
  }
  function abrir(tit, tema, alto) {
    $('jTit').textContent = tit; const body = $('jBody'); body.innerHTML = ''; ov.hidden = false; document.body.classList.add('jugando'); audio(); musica(tema);
    const cv = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1), W = 360, cssW = Math.min(body.clientWidth || 340, 520), esc = cssW / W;
    cv.width = Math.round(W * esc * dpr); cv.height = Math.round(alto * esc * dpr); cv.style.cssText = `display:block;width:${cssW}px;height:${alto * esc}px;margin:0 auto;border:4px solid ${INK};border-radius:12px;box-shadow:6px 6px 0 ${INK};touch-action:none;background:#0B1030;image-rendering:pixelated`;
    cv.setAttribute('role', 'img'); body.appendChild(cv);
    const info = document.createElement('p'); info.style.cssText = 'margin:14px 0 0;text-align:center;font:600 14px Inter,sans-serif;color:#14121F;background:#fff;border:4px solid #14121F;border-radius:10px;padding:10px'; body.appendChild(info);
    const ad = document.createElement('div'); ad.dataset.anuncio = 'juego-' + tema; // espacio de publicidad de cada juego, arriba del top (lo llena anuncios.js)
    topsEl = document.createElement('div'); topsEl.hidden = true; topsEl.style.cssText = 'margin:14px 0 0;text-align:left;font:600 14px Inter,sans-serif;color:#14121F;background:#fff;border:4px solid #14121F;border-radius:10px;padding:10px 12px'; body.appendChild(ad); body.appendChild(topsEl); pintarTops();
    const c = cv.getContext('2d'); c.setTransform(esc * dpr, 0, 0, esc * dpr, 0, 0); c.imageSmoothingEnabled = false;
    const token = vivo = {}; const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * alto]; };
    const J = { c, cv, W, H: alto, info, pos, sigue: () => vivo === token && !ov.hidden, teclas: new Set(), tapSiempre: false, jugando: null };
    if (matchMedia('(pointer: fine)').matches) { const ay = document.createElement('p'); ay.style.cssText = 'margin:8px 0 0;text-align:center;font:600 12px Inter,sans-serif;color:#14121F;opacity:.75'; ay.textContent = 'En compu: flechas o W A S D, y barra espaciadora. También con mando.'; body.appendChild(ay); }
    // Teclado: W A S D valen como flechas; J.teclas dice cuáles están apretadas; espacio o Enter equivalen a tocar el juego
    // (siempre en los juegos de un solo toque; en los demás, solo para empezar o volver a jugar).
    const NORM = { a: 'ArrowLeft', d: 'ArrowRight', w: 'ArrowUp', s: 'ArrowDown' };
    const falso = () => { const r = cv.getBoundingClientRect(); return { preventDefault() {}, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerId: 0, buttons: 1, pointerType: 'mouse' }; };
    const kd = e => { if (!J.sigue()) { removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); return; } if (e.ctrlKey || e.metaKey || e.altKey) return;
      const n = NORM[(e.key || '').toLowerCase()]; if (n && !e._px) { e.preventDefault(); e.stopImmediatePropagation(); const f = new KeyboardEvent('keydown', { key: n, code: n, repeat: e.repeat, bubbles: true, cancelable: true }); f._px = 1; window.dispatchEvent(f); return; }
      if (/^Arrow/.test(e.key)) { J.teclas.add(e.key); e.preventDefault(); }
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (e.repeat) return; if ((J.tapSiempre || !J.jugando || !J.jugando()) && cv.onpointerdown) { J._esp = true; cv.onpointerdown(falso()); } } };
    const ku = e => { J.teclas.delete(NORM[(e.key || '').toLowerCase()] || e.key); if ((e.key === ' ' || e.key === 'Enter') && J._esp) { J._esp = false; if (cv.onpointerup) cv.onpointerup(falso()); } };
    addEventListener('keydown', kd, true); addEventListener('keyup', ku, true);
    return J;
  }
  const T = (c, s, x, y, sz, col, al = 'center') => { c.font = `${sz}px "Press Start 2P", monospace`; c.textAlign = al; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = Math.max(3, sz / 3); c.strokeStyle = INK; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); };
  function estrellas(c, W, H, t, n = 40) { c.fillStyle = '#FFFFFF'; for (let i = 0; i < n; i++) { const x = (i * 137.5 - t * (0.004 + (i % 3) * 0.004)) % W, y = (i * 71.3) % H; c.globalAlpha = 0.3 + (i % 5) * 0.14; c.fillRect((x + W) % W, y, i % 7 ? 2 : 3, i % 7 ? 2 : 3); } c.globalAlpha = 1; }
  function siluetas(c, W, base, t, vel, col, neon) { for (let i = 0; i < 14; i++) { const bw = 30 + (i * 37) % 34, bh = 40 + (i * 53) % 90, x = ((i * 58 - t * vel) % (W + 120) + W + 120) % (W + 120) - 60; c.fillStyle = col; c.fillRect(Math.round(x), base - bh, bw, bh); c.fillStyle = neon[i % neon.length]; c.fillRect(Math.round(x), base - bh, bw, 2); for (let wy = 8; wy < bh - 6; wy += 10) for (let wx = 5; wx < bw - 6; wx += 9) if ((wx + wy + i) % 3) c.fillRect(Math.round(x) + wx, base - bh + wy, 3, 4); } }
  // Récords del juego abierto: top 3 de todos los tiempos y top 5 de hoy (los trae el servidor; en el prototipo sin servidor no se muestra)
  let actual = null, topsEl = null;
  async function pintarTops() {
    const k = actual, el = topsEl; if (!k || !el || P_.DEMO || !LISTA[k]) return;
    try {
      const r = await (await fetch('/api/juegos/top?juego=' + encodeURIComponent(k) + (P_.token ? '&t=' + encodeURIComponent(P_.token) : ''), { cache: 'no-store' })).json(); if (r.error || el !== topsEl) return;
      const yoH = P_.me && P_.me.pixelito && P_.me.pixelito.handle, f = LISTA[k][3], e = P_.esc || (x => String(x).replace(/[&<>"]/g, ''));
      const lista = a => '<ol class="jtop5">' + a.map(x => `<li${x.handle === yoH ? ' class="yo"' : ''}><span>${e(x.handle)}</span><b>${e(f(x.valor))}</b></li>`).join('') + '</ol>';
      const tit = t => `<div style="font:10px 'Press Start 2P',monospace;color:#FF3D7F;margin:2px 0 4px">${t}</div>`;
      el.innerHTML = tit('🏆 TOP 3 DE TODOS LOS TIEMPOS') + (r.siempre.length ? lista(r.siempre) : '<p style="margin:4px 0;font-weight:400">Todavía nadie dejó su marca. ¡Sé el primero!</p>') + (r.hoy.length ? '<div style="height:12px"></div>' + tit('HOY') + lista(r.hoy) : '');
      el.hidden = false;
    } catch (err) {}
  }
  // el Dash con portales es otro juego: su récord guardado en el teléfono arranca de cero (clave propia); en el servidor sigue siendo 'dash'
  const LK = j => j === 'dash' ? 'dash#3' : j;
  function record(juego, valor, mayor = true) { const m = guardado.get('rec', {}), v = m[LK(juego)], mejor = v == null || (mayor ? valor > v : valor < v); if (mejor && valor > 0) { m[LK(juego)] = valor; guardado.set('rec', m); } if (P_.guardarJuego) P_.guardarJuego(juego, valor); setTimeout(pintarTops, 1500); if (window.juegos2 && window.juegos2.alTerminar) window.juegos2.alTerminar(); return { mejor: mejor && valor > 0, rec: m[LK(juego)] == null ? null : m[LK(juego)] }; }
  const recDe = j => guardado.get('rec', {})[LK(j)];
  function cartelFin(c, W, H, l1, l2, nuevo) { c.fillStyle = 'rgba(11,16,48,.78)'; c.fillRect(0, 0, W, H); T(c, l1, W / 2, H / 2 - 44, 20, AMA); T(c, l2, W / 2, H / 2 - 8, 11, '#FFFFFF'); if (nuevo) T(c, '¡NUEVO RÉCORD!', W / 2, H / 2 + 22, 11, ROSA); T(c, 'TOCÁ PARA JUGAR OTRA VEZ', W / 2, H / 2 + 58, 8, CIAN); }

  /* =================== PIXEL DASH ===================
     La cabeza de tu pixelito avanza sola y el recorrido va por tramos separados por PORTALES que cambian el juego:
     CUBO (saltar, con doble salto), AL REVÉS (lo mismo con la gravedad dada vuelta), NAVE (apretado sube, soltar baja)
     y BOLA (cada toque cambia de lado). Algunos portales además ponen TURBO. Cambia cada día y es igual para todos. */
  /*DASH-MOTOR*/
  // Toda la física y el armado del recorrido viven acá, sin dibujo: el juego lo usa para jugar y la prueba automática para comprobar que siempre se puede pasar.
  function dashMotor(rnd) {
    const SUELO = 232, TECHO = 36, PX = 80, G = 2300, VY = 720, VY2 = 650;
    const S = { x: 0, y: SUELO - 30, vy: 0, modo: 'cubo', gs: 1, turbo: false, enSuelo: true, saltos: 0, aire: 0, buf: -1, t: 0, n: 0, muerto: false, obs: [], portales: [], ev: [], SUELO, TECHO, PX };
    const GEN = { hasta: 520, modo: 'cubo', turbo: false, fin: 1500, n: 0, gapC: 134, lado: 0 };
    const dims = m => m === 'nave' ? [30, 20] : m === 'bola' ? [26, 26] : [30, 30];
    const base = d => 240 + Math.min(100, d / 60);
    S.dims = dims; S.vel = () => base(S.x) * (S.turbo ? 1.18 : 1);
    function generar() {
      while (GEN.hasta < S.x + 900) {
        const vg = base(GEN.hasta) * (GEN.turbo ? 1.18 : 1), d = GEN.hasta;
        if (d >= GEN.fin) { // fin del tramo: un portal, con lugar libre antes y después para acomodarse
          const ops = ['cubo', 'inv', 'nave', 'bola'].filter(m => m !== GEN.modo), m = ops[Math.floor(rnd() * ops.length)];
          GEN.n++; const turbo = GEN.n >= 2 && rnd() < 0.35, px = d + 170;
          S.portales.push({ x: px, modo: m, turbo, n: GEN.n });
          GEN.modo = m; GEN.turbo = turbo; GEN.hasta = px + 300; GEN.fin = GEN.hasta + 1200 + rnd() * 700; GEN.gapC = 134; GEN.lado = 0; continue;
        }
        if (GEN.modo === 'nave') { // columnas de arriba y de abajo con un hueco que sube y baja de a poco
          GEN.hasta += vg * 0.8; const gh = d < 4000 ? 108 : 98;
          GEN.gapC = Math.max(TECHO + gh / 2 + 14, Math.min(SUELO - gh / 2 - 14, GEN.gapC + (rnd() * 2 - 1) * 58));
          S.obs.push({ t: 'b', s: 0, x: GEN.hasta, w: 34, h: SUELO - (GEN.gapC + gh / 2) }, { t: 'b', s: 1, x: GEN.hasta, w: 34, h: GEN.gapC - gh / 2 - TECHO }); GEN.hasta += 34;
        } else if (GEN.modo === 'bola') { // hileras de pinches en el piso o en el techo: hay que estar del otro lado
          GEN.hasta += vg * (0.6 + rnd() * 0.3); const n = 3 + Math.floor(rnd() * 3), s = rnd() < 0.72 ? GEN.lado : 1 - GEN.lado;
          for (let k = 0; k < n; k++) S.obs.push({ t: 'p', s, x: GEN.hasta + k * 26 }); GEN.hasta += n * 26; GEN.lado = 1 - s;
        } else { // cubo (piso) y al revés (techo): las mismas piezas, que siempre se pueden pasar; primero las fáciles
          const s = GEN.modo === 'inv' ? 1 : 0, r = rnd(); GEN.hasta += vg * (0.72 + rnd() * 0.45);
          const pin = n => { for (let k = 0; k < n; k++) S.obs.push({ t: 'p', s, x: GEN.hasta + k * 26 }); GEN.hasta += n * 26; };
          const q = Math.floor(r * (d < 1500 ? 2 : d < 3000 ? 4 : d < 5000 ? 6 : 7));
          if (q === 0) pin(1);
          else if (q === 1) { const n = 1 + Math.floor(rnd() * 3); S.obs.push({ t: 'b', s, x: GEN.hasta, w: n * 30, h: 30 }); GEN.hasta += n * 30; }
          else if (q === 2) pin(2);
          else if (q === 3) { S.obs.push({ t: 'b', s, x: GEN.hasta, w: 90, h: 30 }, { t: 'b', s, x: GEN.hasta + 90, w: 90, h: 60 }); GEN.hasta += 180; }
          else if (q === 4) pin(3);
          else if (q === 5) { S.obs.push({ t: 'b', s, x: GEN.hasta, w: 60, h: 60 }); GEN.hasta += 60; }
          else pin(5);
        }
      }
    }
    const salto = doble => { S.vy = -(doble ? VY2 : VY) * S.gs; S.enSuelo = false; S.saltos = doble ? 2 : 1; S.buf = -1; S.ev.push(doble ? 'doble' : 'salto'); };
    // un paso de física. apretado = el dedo está abajo; toque = recién se apoyó
    S.paso = (dt, apretado, toque) => {
      if (S.muerto) return; S.t += dt; S.x += S.vel() * dt; let [w, h] = dims(S.modo);
      for (const p of S.portales) if (!p.ok && S.x + PX + w / 2 >= p.x) { p.ok = true; S.modo = p.modo; S.turbo = p.turbo; S.n = p.n; S.gs = p.modo === 'inv' ? -1 : 1; S.enSuelo = false; S.saltos = 1; S.buf = -1; if (p.modo === 'nave') S.vy *= 0.3; [w, h] = dims(S.modo); S.ev.push('portal'); }
      const cubo = S.modo === 'cubo' || S.modo === 'inv';
      if (cubo) { if (toque) { if (S.enSuelo || (S.saltos === 0 && S.aire < 0.11)) salto(false); else if (S.saltos < 2) salto(true); else S.buf = S.t; } S.vy += G * S.gs * dt; if (!S.enSuelo) S.aire += dt; }
      else if (S.modo === 'nave') S.vy = Math.max(-310, Math.min(310, S.vy + (apretado ? -1500 : 1100) * dt));
      else { if (toque && S.enSuelo) { S.gs = -S.gs; S.enSuelo = false; S.vy = 250 * S.gs; S.ev.push('lado'); } S.vy += 2600 * S.gs * dt; }
      S.y += S.vy * dt;
      let lo = TECHO, hi = SUELO - h; const px0 = S.x + PX + 4, px1 = S.x + PX + w - 4;
      for (const o of S.obs) { if (o.x > px1 + 40 || o.x + (o.w || 26) < px0 - 40) continue;
        if (o.t === 'p') { const a = o.s ? TECHO : SUELO - 16; if (px1 > o.x + 9 && px0 < o.x + 17 && S.y + h > a && S.y < a + 16) S.muerto = true; }
        else if (px1 > o.x && px0 < o.x + o.w) { const a = o.s ? TECHO : SUELO - o.h, b = o.s ? TECHO + o.h : SUELO;
          if (S.modo === 'cubo' && !o.s) { if (S.y + h <= a + 18 && S.vy >= 0) hi = Math.min(hi, a - h); else if (S.y + h > a + 18) S.muerto = true; }
          else if (S.modo === 'inv' && o.s) { if (S.y >= b - 18 && S.vy <= 0) lo = Math.max(lo, b); else if (S.y < b - 18) S.muerto = true; }
          else if (S.y + h > a + 3 && S.y < b - 3) S.muerto = true; } }
      if (S.muerto) return;
      let apoya = false;
      if (S.y >= hi) { S.y = hi; if (S.vy >= 0) { apoya = S.gs === 1; S.vy = 0; } }
      if (S.y <= lo) { S.y = lo; if (S.vy <= 0) { apoya = apoya || S.gs === -1; S.vy = 0; } }
      if (apoya) { const cayo = !S.enSuelo; S.enSuelo = true; S.saltos = 0; S.aire = 0; if (cayo) { S.ev.push('cae'); if (cubo && (apretado || (S.buf > 0 && S.t - S.buf < 0.17))) salto(false); } } else S.enSuelo = false;
      generar(); if (S.obs.length > 120) S.obs = S.obs.filter(o => o.x > S.x - 200); if (S.portales.length > 6) S.portales = S.portales.filter(p => p.x > S.x - 300);
    };
    generar(); return S;
  }
  /*FIN-DASH-MOTOR*/
  function dash() {
    const J = abrir('⚡ PIXEL DASH', 'dash', 300), { c, W, H } = J, m = yo(), cab = cabeza(m.L, m.acc, 30), PASO = 1 / 120;
    J.tapSiempre = true;
    // cada tramo tiene sus colores: [cielo arriba, cielo abajo, piso, luz, bloques]
    const PAL = [['#0B1030', '#3A1A5C', '#141A3C', CIAN, '#1E2A6A'], ['#2A0B3A', '#7A1650', '#2A1038', AMA, '#5A1E6A'], ['#04262E', '#0E5C5A', '#06232B', '#7CFFB2', '#0E4A52'], ['#30100A', '#8A2A12', '#2A0E0A', '#FFB02E', '#6A2414'], ['#0A1440', '#1B48B8', '#0A1236', '#FFFFFF', '#1A3C9A'], ['#1C0A40', '#5A1EC8', '#160A36', ROSA, '#3C1A8A']];
    const NOM = { cubo: ['CUBO', 'TOCÁ PARA SALTAR'], inv: ['¡AL REVÉS!', 'SALTÁS HACIA ABAJO'], nave: ['¡NAVE!', 'APRETADO SUBE · SOLTAR BAJA'], bola: ['¡BOLA!', 'CADA TOQUE CAMBIA DE LADO'] }, COLP = { cubo: CIAN, inv: AMA, nave: ROSA, bola: '#7CFFB2' };
    let M, estado, part, muerto, t0 = performance.now(), apretado = false, toque = false, intentos = 0, rot = 0, acum = 0, cartel = null, flash = 0, sacude = 0, fin = null;
    function empezar() { M = dashMotor(semilla('dash3-' + diaPy())); part = []; muerto = 0; rot = 0; acum = 0; cartel = null; flash = 0; sacude = 0; toque = false; estado = intentos ? 'juega' : 'espera'; }
    const toca = () => { audio(); if (estado === 'espera') { estado = 'juega'; toque = true; } else if (estado === 'fin') { if (performance.now() - muerto > 450) { intentos++; empezar(); } } else toque = true; };
    J.cv.onpointerdown = e => { e.preventDefault(); apretado = true; toca(); }; J.cv.onpointerup = J.cv.onpointercancel = J.cv.onpointerleave = () => { apretado = false; };
    const tecla = e => { if (!J.sigue()) return removeEventListener('keydown', tecla); if (e.code === 'ArrowUp') { e.preventDefault(); if (!e.repeat) toca(); } }; addEventListener('keydown', tecla);
    function morir() { estado = 'fin'; muerto = performance.now(); pierde(); sacude = 0.3; const [w, h] = M.dims(M.modo); for (let k = 0; k < 26; k++) part.push({ x: M.PX + w / 2, y: M.y + h / 2, vx: (Math.random() - 0.3) * 340, vy: (Math.random() - 0.6) * 420, v: 1, col: [ROSA, CIAN, AMA, '#FFFFFF'][k % 4] }); const mts = Math.floor(M.x / 30), r = record('dash', mts); fin = { mts, ...r }; pintaInfo(); }
    const pintaInfo = () => { const r = recDe('dash'); J.info.textContent = `Tocá para saltar · cada portal cambia el juego: gravedad, nave o bola · Récord: ${r ? r + ' m' : '—'}`; };
    empezar(); pintaInfo();
    let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; const t = now - t0;
      if (estado === 'juega') { acum += dt; const sube_ = apretado || J.teclas.has('ArrowUp');
        while (acum >= PASO && !M.muerto) { M.paso(PASO, sube_, toque); toque = false; acum -= PASO; }
        const [w, h] = M.dims(M.modo), cx = M.PX + w / 2;
        for (const e of M.ev.splice(0)) {
          if (e === 'salto') nota(520, 0.07, 'square', 0.04);
          else if (e === 'doble') { nota(740, 0.07, 'square', 0.04); for (let k = 0; k < 8; k++) part.push({ x: cx, y: M.y + h / 2, vx: Math.cos(k * 0.785) * 110, vy: Math.sin(k * 0.785) * 60, v: 0.35, col: AMA }); }
          else if (e === 'lado') nota(M.gs < 0 ? 880 : 440, 0.06, 'triangle', 0.06);
          else if (e === 'cae') for (let k = 0; k < 4; k++) part.push({ x: cx, y: M.gs > 0 ? M.y + h : M.y, vx: (Math.random() - 0.5) * 120, vy: -M.gs * Math.random() * 90, v: 0.5, col: PAL[M.n % PAL.length][3] });
          else if (e === 'portal') { cartel = { m: M.modo, turbo: M.turbo, t: now }; flash = 0.3; sacude = 0.18; [659, 880, 1175].forEach((f, i) => setTimeout(() => nota(f, 0.09, 'square', 0.05), i * 55)); for (let k = 0; k < 18; k++) part.push({ x: cx, y: M.y + h / 2, vx: (Math.random() - 0.5) * 420, vy: (Math.random() - 0.5) * 420, v: 0.6, col: COLP[M.modo] }); } }
        if (M.modo === 'bola') rot += dt * 13 * M.gs; else if (M.modo === 'nave') rot = Math.max(-0.5, Math.min(0.5, M.vy / 520)); else if (M.enSuelo) rot = Math.round(rot / (Math.PI / 2)) * (Math.PI / 2); else rot += dt * 9.5 * M.gs;
        if (Math.random() < (M.turbo ? 0.95 : 0.6)) part.push({ x: M.PX, y: M.y + h / 2 + (Math.random() - 0.5) * h * 0.7, vx: -M.vel() * 0.5, vy: (Math.random() - 0.5) * 30, v: 0.4, col: [COLP[M.modo], '#FFFFFF', ROSA][part.length % 3] });
        if (M.muerto) morir(); }
      // dibujo
      const P = PAL[M.n % PAL.length], x = M.x, SUELO = M.SUELO, TECHO = M.TECHO, lat = 0.5 + 0.5 * Math.sin(t / 1000 * (168 / 60) * 2 * Math.PI);
      flash = Math.max(0, flash - dt); sacude = Math.max(0, sacude - dt);
      c.save(); if (sacude > 0) c.translate((Math.random() - 0.5) * 10 * sacude / 0.3, (Math.random() - 0.5) * 10 * sacude / 0.3);
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, P[0]); g.addColorStop(1, P[1]); c.fillStyle = g; c.fillRect(-10, -10, W + 20, H + 20); estrellas(c, W, 170, t * (M.turbo ? 3 : 1.6));
      c.globalAlpha = 0.10 + 0.10 * lat; c.fillStyle = P[3]; c.fillRect(-10, TECHO, W + 20, SUELO - TECHO); c.globalAlpha = 1;
      siluetas(c, W, SUELO, x, 0.12, P[2], [P[4], P[4]]); siluetas(c, W, SUELO, x + 300, 0.3, P[4], [P[3], ROSA]);
      if (M.turbo) { c.fillStyle = 'rgba(255,255,255,.35)'; for (let k = 0; k < 9; k++) { const ly = TECHO + 10 + (k * 53) % (SUELO - TECHO - 20), lx = ((k * 97 - t * 1.4) % (W + 80) + W + 80) % (W + 80) - 40; c.fillRect(lx, ly, 34, 2); } }
      // piso y techo
      c.fillStyle = P[2]; c.fillRect(-10, SUELO, W + 20, H - SUELO + 10); c.fillRect(-10, -10, W + 20, TECHO + 10); c.fillStyle = P[3]; c.fillRect(-10, SUELO, W + 20, 3); c.fillRect(-10, TECHO - 3, W + 20, 3);
      c.globalAlpha = 0.25; for (let k = 0; k < 9; k++) { const gx = ((k * 50 - x) % 450 + 450) % 450 - 40; c.fillRect(gx, SUELO + 3, 2, H - SUELO); c.fillRect(gx, 0, 2, TECHO - 3); } c.fillRect(-10, SUELO + 26, W + 20, 2); c.globalAlpha = 1;
      // portales
      for (const p of M.portales) { const sx = p.x - x; if (sx < -60 || sx > W + 60) continue; const col = COLP[p.modo];
        c.globalAlpha = 0.22 + 0.2 * lat; c.fillStyle = col; c.fillRect(sx - 16, TECHO, 32, SUELO - TECHO); c.globalAlpha = 1;
        c.fillStyle = INK; c.fillRect(sx - 9, TECHO, 6, SUELO - TECHO); c.fillRect(sx + 3, TECHO, 6, SUELO - TECHO); c.fillStyle = col; c.fillRect(sx - 7, TECHO, 2, SUELO - TECHO); c.fillRect(sx + 5, TECHO, 2, SUELO - TECHO);
        for (let k = 0; k < 6; k++) { const yy = TECHO + ((k * 34 + t * 0.12) % (SUELO - TECHO)); c.fillStyle = '#FFFFFF'; c.fillRect(sx - 2, yy, 4, 4); }
        if (!p.ok) { T(c, NOM[p.modo][0].replace(/[¡!]/g, ''), sx, TECHO + 18, 7, col); if (p.turbo) T(c, '>> TURBO', sx, TECHO + 34, 6, '#FFFFFF'); } }
      // obstáculos (los del techo cuelgan)
      for (const o of M.obs) { const sx = o.x - x; if (sx < -140 || sx > W + 20) continue;
        if (o.t === 'b') { const a = o.s ? TECHO : SUELO - o.h; c.fillStyle = INK; c.fillRect(sx - 2, a - (o.s ? 0 : 2), o.w + 4, o.h + 2); c.fillStyle = P[4]; c.fillRect(sx, a, o.w, o.h); c.fillStyle = P[3]; c.fillRect(sx, o.s ? a + o.h - 4 : a, o.w, 4); c.globalAlpha = 0.35; for (let k = 6; k < o.w - 6; k += 12) for (let q = 10; q < o.h - 8; q += 16) c.fillRect(sx + k, a + (o.s ? o.h - q - 6 : q), 6, 6); c.globalAlpha = 1; }
        else { const sy = o.s ? TECHO : SUELO, d = o.s ? 1 : -1; c.fillStyle = INK; c.beginPath(); c.moveTo(sx - 2, sy); c.lineTo(sx + 13, sy + d * 29); c.lineTo(sx + 28, sy); c.fill(); c.fillStyle = ROSA; c.beginPath(); c.moveTo(sx + 2, sy); c.lineTo(sx + 13, sy + d * 23); c.lineTo(sx + 24, sy); c.fill(); c.fillStyle = '#FF9CBD'; c.fillRect(sx + 11, sy + (d < 0 ? -14 : 8), 3, 6); } }
      part = part.filter(p => (p.v -= dt) > 0); for (const p of part) { p.x += p.vx * dt; p.y += p.vy * dt; c.globalAlpha = Math.min(1, p.v * 2.5); c.fillStyle = p.col; c.fillRect(p.x, p.y, 5, 5); } c.globalAlpha = 1;
      // el pixelito: cubo, nave o bola
      if (estado !== 'fin') { const [w, h] = M.dims(M.modo); c.save(); c.translate(M.PX + w / 2, M.y + h / 2);
        if (M.modo === 'nave') { c.rotate(rot); if (apretado || J.teclas.has('ArrowUp')) { c.fillStyle = AMA; c.fillRect(-26 - Math.random() * 8, 2, 10, 6); c.fillStyle = ROSA; c.fillRect(-22, 3, 6, 4); }
          c.fillStyle = INK; c.fillRect(-20, -2, 40, 15); c.fillRect(16, 1, 9, 9); c.fillRect(-22, -8, 8, 10); c.fillStyle = COLP.nave; c.fillRect(-18, 0, 36, 11); c.fillRect(18, 3, 5, 5); c.fillRect(-20, -6, 4, 8); c.fillStyle = '#FFFFFF'; c.fillRect(-18, 0, 36, 2); c.fillStyle = INK; c.fillRect(-12, -19, 24, 22); c.drawImage(cab, -10, -17, 20, 20); }
        else if (M.modo === 'bola') { c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 15, 0, 6.3); c.fill(); c.rotate(rot); c.save(); c.beginPath(); c.arc(0, 0, 13, 0, 6.3); c.clip(); c.fillStyle = '#FFE9C8'; c.fillRect(-13, -13, 26, 26); c.drawImage(cab, -13, -13, 26, 26); c.restore(); c.fillStyle = COLP.bola; c.fillRect(-2, -15, 4, 4); c.fillRect(-2, 11, 4, 4); }
        else { c.rotate(rot); if (M.gs < 0) c.scale(1, -1); c.fillStyle = INK; c.fillRect(-17, -17, 34, 34); c.fillStyle = '#FFE9C8'; c.fillRect(-15, -15, 30, 30); c.drawImage(cab, -15, -15); }
        c.restore(); }
      if (flash > 0) { c.globalAlpha = flash / 0.3 * 0.7; c.fillStyle = '#FFFFFF'; c.fillRect(-10, -10, W + 20, H + 20); c.globalAlpha = 1; }
      c.restore();
      T(c, Math.floor(x / 30) + ' m', W - 12, 18, 12, '#FFFFFF', 'right'); T(c, NOM[M.modo][0].replace(/[¡!]/g, '') + (M.turbo ? ' >>' : ''), 12, 18, 8, COLP[M.modo], 'left');
      if (cartel && now - cartel.t < 1500 && estado === 'juega') { const k = (now - cartel.t) / 1500; c.globalAlpha = k < 0.75 ? 1 : (1 - k) * 4; T(c, NOM[cartel.m][0] + (cartel.turbo ? ' TURBO' : ''), W / 2, 92, 16, COLP[cartel.m]); T(c, NOM[cartel.m][1], W / 2, 116, 7, '#FFFFFF'); c.globalAlpha = 1; }
      if (estado === 'espera') { T(c, 'PIXEL DASH', W / 2, 92, 20, AMA); T(c, 'TOCÁ PARA SALTAR', W / 2, 126, 9, '#FFFFFF'); T(c, 'EN EL AIRE, OTRO TOQUE: DOBLE SALTO', W / 2, 146, 7, CIAN); T(c, 'CADA PORTAL CAMBIA EL JUEGO', W / 2, 166, 7, ROSA); T(c, 'GRAVEDAD · NAVE · BOLA · TURBO', W / 2, 184, 6, '#FFFFFF'); }
      if (estado === 'fin' && now - muerto > 350) cartelFin(c, W, H, fin.mts + ' m', 'RÉCORD ' + (fin.rec || 0) + ' m', fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* =================== SALTO DE MANZANAS ===================
     Dejá apretado para cargar el salto y soltá: hay que caer en el techo siguiente. Cada vez hay menos tiempo. */
  function salto() {
    const J = abrir('🏙️ SALTO DE MANZANAS', 'salto', 440), { c, W, H } = J, m = yo(), spr = sprite(m.L, m.acc, 2), TECHO = 300;
    J.tapSiempre = true;
    let rnd, ed, px, cam, carga, cargando, salta, puntos, racha, estado, tiempo, tMax, msg, fin = null, muerto = 0, t0 = performance.now();
    const nuevoEd = prev => { const dif = Math.min(1, puntos / 30), hueco = 36 + rnd() * (70 + dif * 60), w = Math.max(30, 86 - dif * 44 - rnd() * 22); return { x: prev.x + prev.w + hueco, w, col: ['#1E2A6A', '#2A1E6A', '#16365E', '#3A1A5C'][Math.floor(rnd() * 4)], alt: rnd() }; };
    function empezar() { rnd = semilla('salto-' + diaPy()); puntos = 0; racha = 0; ed = [{ x: 40, w: 80, col: '#1E2A6A', alt: 0.5 }]; for (let k = 0; k < 4; k++) ed.push(nuevoEd(ed[ed.length - 1])); px = ed[0].x + ed[0].w / 2; cam = 0; carga = 0; cargando = false; salta = null; tMax = 4.2; tiempo = tMax; msg = null; estado = 'espera'; }
    const pintaInfo = () => { const r = recDe('salto'); J.info.textContent = `Dejá apretado para cargar y soltá · Récord: ${r ? r + ' techos' : '—'}`; };
    function caer() { estado = 'cae'; muerto = performance.now(); pierde(); const r = record('salto', puntos); fin = { puntos, ...r }; pintaInfo(); }
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 900) empezar(); return; } if (estado === 'espera') estado = 'juega'; if (estado === 'juega' && !salta) { cargando = true; carga = 0; } };
    J.cv.onpointerup = J.cv.onpointercancel = () => { if (!cargando || estado !== 'juega') return; cargando = false; const d = 34 + carga * 230; salta = { x0: px, d, t: 0, dur: 0.36 + carga * 0.2 }; nota(420 + carga * 400, 0.1, 'square', 0.04); };
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; const t = now - t0;
      let py = TECHO, brazos = '';
      if (estado === 'juega') { if (cargando) carga = Math.min(1, carga + dt / 1.05); if (!salta) { tiempo -= dt; if (tiempo <= 0) { msg = { s: '¡SE ACABÓ EL TIEMPO!', v: 1.2, col: ROSA }; caer(); } }
        if (salta) { salta.t += dt / salta.dur; const q = Math.min(1, salta.t); px = salta.x0 + salta.d * q; py = TECHO - Math.sin(q * Math.PI) * (50 + salta.d * 0.28); brazos = 'up';
          if (q >= 1) { const e = ed.find(b => px >= b.x + 3 && px <= b.x + b.w - 3 && b !== ed[0]); salta = null;
            if (e) { const centro = Math.abs(px - (e.x + e.w / 2)) < 7; racha = centro ? racha + 1 : 0; puntos += centro ? 2 : 1; msg = centro ? { s: racha > 1 ? `¡PERFECTO x${racha}!` : '¡PERFECTO!', v: 1, col: AMA } : null; centro ? sube() : nota(660, 0.08, 'square', 0.05);
              while (ed[0] !== e) ed.shift(); while (ed.length < 5) ed.push(nuevoEd(ed[ed.length - 1])); tMax = Math.max(1.5, 4.2 - puntos * 0.085); tiempo = tMax; carga = 0; }
            else if (px <= ed[0].x + ed[0].w - 3) { carga = 0; } else caer(); } } }
      if (estado === 'cae') { py = TECHO + Math.min(260, ((now - muerto) / 1000) ** 2 * 900); if (now - muerto > 800) estado = 'fin'; }
      cam += (px - 90 - cam) * Math.min(1, dt * 7);
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0B1030'); g.addColorStop(0.7, '#3A1A5C'); g.addColorStop(1, '#FF3D7F'); c.fillStyle = g; c.fillRect(0, 0, W, H); estrellas(c, W, 220, t);
      c.fillStyle = '#FFB84D'; c.fillRect(264, 60, 46, 46); c.fillStyle = '#FF9F1C'; c.fillRect(264, 76, 46, 6); c.fillRect(264, 92, 46, 5);
      siluetas(c, W, H, cam, 0.15, '#1A1F4A', ['#2B3A8C', '#5A2A7A']);
      for (const b of ed) { const sx = b.x - cam; if (sx > W + 10 || sx + b.w < -10) continue; c.fillStyle = INK; c.fillRect(sx - 3, TECHO - 3, b.w + 6, H); c.fillStyle = b.col; c.fillRect(sx, TECHO, b.w, H); c.fillStyle = CIAN; c.fillRect(sx, TECHO, b.w, 5); c.fillStyle = AMA; c.fillRect(sx + b.w / 2 - 4, TECHO, 8, 5);
        for (let wy = 16; wy < H - TECHO; wy += 16) for (let wx = 7; wx < b.w - 9; wx += 13) { c.fillStyle = (wx * 3 + wy + Math.floor(b.alt * 9)) % 4 ? 'rgba(53,224,255,.55)' : AMA; c.fillRect(sx + wx, TECHO + wy, 6, 8); } }
      if (cargando || (estado === 'juega' && !salta && carga > 0)) { const d = 34 + carga * 230; c.fillStyle = 'rgba(255,255,255,.75)'; for (let k = 1; k <= 8; k++) { const q = k / 8; c.fillRect(px - cam + d * q - 2, TECHO - Math.sin(q * Math.PI) * (50 + d * 0.28) - 20, 4, 4); } }
      c.drawImage(spr, Math.round(px - cam - 16), Math.round(py - 60 - 16 + (cargando ? carga * 5 : 0)), 32, 76 - (cargando ? carga * 5 : 0));
      if (estado === 'juega' && !salta) { c.fillStyle = INK; c.fillRect(18, 44, W - 36, 14); c.fillStyle = tiempo / tMax < 0.3 ? ROSA : VERDE; c.fillRect(20, 46, (W - 40) * Math.max(0, tiempo / tMax), 10); }
      if (cargando) { c.fillStyle = INK; c.fillRect(px - cam - 27, py - 96, 54, 12); c.fillStyle = AMA; c.fillRect(px - cam - 25, py - 94, 50 * carga, 8); }
      T(c, String(puntos), W / 2, 24, 18, '#FFFFFF');
      if (msg && (msg.v -= dt) > 0) T(c, msg.s, W / 2, 110, 12, msg.col);
      if (estado === 'espera') { T(c, 'SALTO DE MANZANAS', W / 2, 150, 15, AMA); T(c, 'DEJÁ APRETADO Y SOLTÁ', W / 2, 182, 9, '#FFFFFF'); T(c, 'CAÉ EN EL MEDIO: VALE DOBLE', W / 2, 202, 7, CIAN); }
      if (estado === 'fin') cartelFin(c, W, H, fin.puntos + ' TECHOS', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* =================== CARRERA DE AUTOS VOLADORES ===================
     Tres carriles, tráfico de frente, cada vez más rápido. Tocá a la izquierda o a la derecha (o deslizá) para cambiar de carril. */
  function carrera() {
    const J = abrir('🚀 CARRERA VOLADORA', 'carrera', 480), { c, W, H } = J, m = yo(), cab = cabeza(m.L, m.acc, 30), HOR = 150, BASE = 440;
    J.jugando = () => estado === 'juega';
    let carril, cf, autos, dist, vel, sigFila, estado, muerto = 0, fin = null, t0 = performance.now(), toqueX = null, part = [], ultHueco = 1;
    const prof = z => { const q = Math.pow(1 - z, 1.9); return { y: HOR + (BASE - HOR) * q, s: 0.12 + 0.88 * q }; }, xDe = (l, s) => W / 2 + (l - 1) * 104 * s;
    function empezar() { carril = 1; cf = 1; autos = []; dist = 0; vel = 0.55; sigFila = 0.6; estado = 'espera'; part = []; ultHueco = 1; }
    const pintaInfo = () => { const r = recDe('carrera'); J.info.textContent = `Tocá a la izquierda o a la derecha para cambiar de carril · Récord: ${r ? r + ' m' : '—'}`; };
    const mover = d => { if (estado !== 'juega') return; const n = Math.max(0, Math.min(2, carril + d)); if (n !== carril) { carril = n; nota(d > 0 ? 620 : 520, 0.06, 'square', 0.04); } };
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); const [x] = J.pos(e); toqueX = x; if (estado === 'fin') { if (performance.now() - muerto > 600) empezar(); return; } if (estado === 'espera') { estado = 'juega'; return; } };
    J.cv.onpointerup = e => { if (toqueX == null || estado !== 'juega') { toqueX = null; return; } const [x] = J.pos(e), dx = x - toqueX; mover(Math.abs(dx) > 24 ? Math.sign(dx) : toqueX < W / 2 ? -1 : 1); toqueX = null; };
    const tecla = e => { if (!J.sigue()) return removeEventListener('keydown', tecla); if (e.code === 'ArrowLeft') mover(-1); else if (e.code === 'ArrowRight') mover(1); }; addEventListener('keydown', tecla);
    const COLS = [ROSA, AMA, '#FFFFFF', VERDE, '#FF9F1C', '#9B51E0'];
    function auto(x, y, s, col, yo2) { const w = 62 * s, h = 34 * s; c.fillStyle = 'rgba(53,224,255,.45)'; c.fillRect(x - w * 0.42, y + h * 0.18, w * 0.84, 5 * s); c.fillStyle = INK; c.fillRect(x - w / 2 - 2 * s, y - h - 2 * s, w + 4 * s, h + 4 * s); c.fillStyle = col; c.fillRect(x - w / 2, y - h, w, h); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(x - w / 2, y - h * 0.35, w, h * 0.35);
      c.fillStyle = '#CFF0FF'; c.fillRect(x - w * 0.3, y - h * 0.95, w * 0.6, h * 0.42); c.fillStyle = yo2 ? ROSA : '#FFF59D'; c.fillRect(x - w / 2 + 3 * s, y - h * 0.3, 9 * s, 6 * s); c.fillRect(x + w / 2 - 12 * s, y - h * 0.3, 9 * s, 6 * s); }
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; const t = now - t0;
      if (estado === 'juega') { vel = Math.min(1.75, vel + dt * 0.017); dist += vel * dt * 120; cf += (carril - cf) * Math.min(1, dt * 14);
        sigFila -= dt; if (sigFila <= 0) { sigFila = Math.max(0.36, 0.95 - vel * 0.32) * (0.85 + Math.random() * 0.4); let hueco = ultHueco + Math.floor(Math.random() * 3) - 1; hueco = Math.max(0, Math.min(2, hueco)); ultHueco = hueco; const dos = Math.random() < Math.min(0.75, 0.25 + vel * 0.25); const libres = [0, 1, 2].filter(l => l !== hueco), pon = dos ? libres : [libres[Math.floor(Math.random() * 2)]]; for (const l of pon) autos.push({ l, z: 1, col: COLS[Math.floor(Math.random() * COLS.length)] }); }
        for (const a of autos) { a.z -= vel * dt * 0.62; if (a.z < 0.075 && a.z > -0.03 && Math.abs(cf - a.l) < 0.55) { estado = 'fin'; muerto = now; pierde(); const mts = Math.floor(dist), r = record('carrera', mts); fin = { mts, ...r }; pintaInfo(); for (let k = 0; k < 24; k++) part.push({ x: xDe(cf, 1), y: BASE - 20, vx: (Math.random() - 0.5) * 380, vy: -Math.random() * 380, v: 1, col: [ROSA, AMA, CIAN, '#FFFFFF'][k % 4] }); break; } }
        autos = autos.filter(a => a.z > -0.08); }
      const g = c.createLinearGradient(0, 0, 0, HOR); g.addColorStop(0, '#0B1030'); g.addColorStop(1, '#5A2A7A'); c.fillStyle = g; c.fillRect(0, 0, W, HOR); estrellas(c, W, HOR, t); c.fillStyle = '#FFB84D'; c.fillRect(W / 2 - 26, HOR - 62, 52, 52);
      siluetas(c, W, HOR, t * 0.02, 0.2, '#1A1F4A', [CIAN, ROSA]);
      c.fillStyle = '#141A3C'; c.fillRect(0, HOR, W, H - HOR);
      c.fillStyle = '#1B2450'; c.beginPath(); c.moveTo(xDe(-0.5, 0.12), HOR); c.lineTo(xDe(2.5, 0.12), HOR); c.lineTo(xDe(2.5, 1.15), H); c.lineTo(xDe(-0.5, 1.15), H); c.fill();
      for (let k = 0; k < 14; k++) { const z = ((k / 14 + (dist / 260) % (1 / 14)) % 1), p = prof(1 - z); for (const l of [-0.5, 0.5, 1.5, 2.5]) { const borde = l < 0 || l > 2; c.fillStyle = borde ? (k % 2 ? ROSA : CIAN) : 'rgba(255,255,255,.7)'; c.fillRect(xDe(l, p.s) - 2 * p.s, p.y, 4 * p.s + 1, (borde ? 16 : 12) * p.s + 1); } }
      autos.sort((a, b) => b.z - a.z); for (const a of autos) { if (a.z > 1 || a.z < -0.06) continue; const p = prof(Math.max(0, a.z)); auto(xDe(a.l, p.s), p.y + 6 * p.s + (a.z < 0 ? -a.z * 900 : 0), p.s, a.col, false); }
      if (estado !== 'fin') { const px = xDe(cf, 1), py = BASE + Math.sin(t / 130) * 3; auto(px, py, 1, CIAN, true); c.fillStyle = INK; c.fillRect(px - 17, py - 62, 34, 34); c.fillStyle = '#FFE9C8'; c.fillRect(px - 15, py - 60, 30, 30); c.drawImage(cab, px - 15, py - 60); c.fillStyle = 'rgba(255,61,127,.8)'; c.fillRect(px - 20, py + 4, 12, 8 + Math.random() * 8); c.fillRect(px + 8, py + 4, 12, 8 + Math.random() * 8); }
      part = part.filter(p => (p.v -= dt) > 0); for (const p of part) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 800 * dt; c.fillStyle = p.col; c.fillRect(p.x, p.y, 6, 6); }
      T(c, Math.floor(dist) + ' m', W - 12, 22, 12, '#FFFFFF', 'right'); T(c, 'x' + (vel / 0.55).toFixed(1), 12, 22, 9, AMA, 'left');
      if (estado === 'espera') { T(c, 'CARRERA VOLADORA', W / 2, 210, 15, AMA); T(c, 'TOCÁ IZQUIERDA O DERECHA', W / 2, 242, 8, '#FFFFFF'); T(c, 'TOCÁ PARA ARRANCAR', W / 2, 264, 8, CIAN); }
      if (estado === 'fin' && now - muerto > 450) cartelFin(c, W, H, fin.mts + ' m', 'RÉCORD ' + (fin.rec || 0) + ' m', fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* =================== ENCONTRÁ AL PIXELITO ===================
     La plaza se llena de vecinos reales: buscá al que te piden y tocalo. 45 segundos; cada acierto suma tiempo. */
  function buscar() {
    const J = abrir('🔎 ENCONTRÁ AL PIXELITO', 'buscar', 480), { c, W, H } = J;
    J.jugando = () => estado === 'juega';
    let lista = todosLos();
    if (lista.length < 8) lista = lista.concat((P_.HOME_LOOKS || []).map((L, i) => ({ handle: '@pixelito' + (i + 1), L, acc: '' })));
    const propio = yo().name; lista = lista.filter(p => p.handle !== propio);
    let gente, meta, puntos, tiempo, estado, flash, fin = null, muerto = 0, t0 = performance.now(), ronda = 0;
    const TOP = 96;
    let usados = new Set();
    function nuevaRonda() { ronda++; if (usados.size >= lista.length) usados = new Set();
      const libres = lista.filter(p => !usados.has(p.handle)); meta = libres[Math.floor(Math.random() * libres.length)]; usados.add(meta.handle); // nadie se repite hasta que pasaron todos
      const n = Math.min(lista.length, 6 + puntos * 3, 44), pool = [meta].concat(lista.filter(p => p !== meta).sort(() => Math.random() - 0.5).slice(0, n - 1)).sort(() => Math.random() - 0.5);
      gente = pool.map(p => ({ p, x: 24 + Math.random() * (W - 48), y: TOP + 74 + Math.random() * (H - TOP - 84), vx: (Math.random() - 0.5) * (puntos >= 3 ? 26 + puntos * 2 : 0), vy: (Math.random() - 0.5) * (puntos >= 3 ? 14 + puntos : 0), fase: Math.random() * 6, mal: 0 })); }
    function empezar() { puntos = 0; tiempo = 45; estado = 'espera'; flash = null; ronda = 0; nuevaRonda(); }
    const pintaInfo = () => { const r = recDe('buscar'); J.info.textContent = `Tocá al vecino que te piden · Récord: ${r ? r + ' encontrados' : '—'}`; };
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 700) empezar(); return; } if (estado === 'espera') { estado = 'juega'; return; }
      const [x, y] = J.pos(e); const cand = gente.filter(g => Math.abs(x - g.x) < 19 && y > g.y - 66 && y < g.y + 6).sort((a, b) => b.y - a.y)[0]; if (!cand) return;
      if (cand.p === meta) { puntos++; tiempo = Math.min(60, tiempo + 3); sube(); flash = { col: 'rgba(0,230,118,.35)', v: 0.25, s: '+3 s', x: cand.x, y: cand.y - 70 }; nuevaRonda(); }
      else { tiempo = Math.max(0, tiempo - 3); cand.mal = 0.5; nota(160, 0.2, 'sawtooth', 0.07); flash = { col: 'rgba(255,61,127,.3)', v: 0.25, s: '-3 s', x: cand.x, y: cand.y - 70 }; } };
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; const t = now - t0;
      if (estado === 'juega') { tiempo -= dt; if (tiempo <= 0) { tiempo = 0; estado = 'fin'; muerto = now; const r = record('buscar', puntos); fin = { puntos, ...r }; pintaInfo(); r.mejor ? sube() : pierde(); }
        for (const g of gente) { g.x += g.vx * dt; g.y += g.vy * dt; if (g.x < 20 || g.x > W - 20) g.vx *= -1; if (g.y < TOP + 70 || g.y > H - 8) g.vy *= -1; g.x = Math.max(20, Math.min(W - 20, g.x)); g.y = Math.max(TOP + 70, Math.min(H - 8, g.y)); if (g.mal > 0) g.mal -= dt; } }
      for (let yy = TOP; yy < H; yy += 30) for (let xx = 0; xx < W; xx += 30) { c.fillStyle = ((xx + yy - TOP) / 30) % 2 ? '#FFE14D' : '#FFD23F'; c.fillRect(xx, yy, 30, 30); } c.fillStyle = '#FF5C93'; c.fillRect(0, TOP, W, 8); c.fillRect(0, H - 8, W, 8); c.fillRect(0, TOP, 8, H); c.fillRect(W - 8, TOP, 8, H); c.fillRect(W / 2 - 15, TOP, 30, H); c.fillRect(0, (TOP + H) / 2 - 15, W, 30);
      c.fillStyle = '#35E0FF'; c.fillRect(W / 2 - 34, (TOP + H) / 2 - 34, 68, 68); c.fillStyle = '#8FF0FF'; c.fillRect(W / 2 - 22, (TOP + H) / 2 - 22, 44, 44); c.fillStyle = '#FFFFFF'; c.fillRect(W / 2 - 4, (TOP + H) / 2 - 14 - Math.abs(Math.sin(t / 300)) * 8, 8, 20);
      gente.sort((a, b) => a.y - b.y); for (const g of gente) { const s = sprite(g.p.L, g.p.acc, 2), bob = g.vx || g.vy ? Math.abs(Math.sin(t / 140 + g.fase)) * 3 : 0, sh = g.mal > 0 ? Math.sin(t / 20) * 4 : 0; c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(g.x - 12, g.y - 3, 24, 5); c.drawImage(s, Math.round(g.x - 16 + sh), Math.round(g.y - 76 - bob)); if (g.mal > 0) T(c, '✖', g.x, g.y - 78, 12, ROSA); }
      c.fillStyle = INK; c.fillRect(0, 0, W, TOP); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, TOP - 4);
      if (estado !== 'espera') { const s = sprite(meta.L, meta.acc, 2); c.fillStyle = '#FFFFFF'; c.fillRect(10, 8, 52, 76); c.fillStyle = '#CFF0FF'; c.fillRect(13, 11, 46, 70); c.drawImage(s, 20, 10); T(c, 'BUSCÁ A', 72, 22, 8, AMA, 'left'); let h = meta.handle, sz = 11; c.font = `${sz}px "Press Start 2P", monospace`; while (c.measureText(h).width > 190 && sz > 6) { sz--; c.font = `${sz}px "Press Start 2P", monospace`; } T(c, h, 72, 44, sz, '#FFFFFF', 'left'); T(c, '✔ ' + puntos, 72, 70, 10, VERDE, 'left');
        c.fillStyle = INK; c.fillRect(W - 92, 58, 82, 22); c.fillStyle = tiempo < 10 ? ROSA : CIAN; c.fillRect(W - 90, 60, 78 * Math.min(1, tiempo / 45), 18); T(c, Math.ceil(tiempo) + ' s', W - 51, 30, 14, tiempo < 10 ? ROSA : '#FFFFFF'); }
      if (flash && (flash.v -= dt) > 0) { c.fillStyle = flash.col; c.fillRect(0, TOP, W, H - TOP); T(c, flash.s, flash.x, flash.y, 12, '#FFFFFF'); }
      if (estado === 'espera') { c.fillStyle = 'rgba(11,16,48,.78)'; c.fillRect(0, 0, W, H); T(c, 'ENCONTRÁ', W / 2, 180, 20, AMA); T(c, 'AL PIXELITO', W / 2, 212, 20, AMA); T(c, 'TE MUESTRO A UN VECINO:', W / 2, 256, 8, '#FFFFFF'); T(c, 'BUSCALO EN LA PLAZA Y TOCALO', W / 2, 276, 8, '#FFFFFF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 316, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.puntos + ' ENCONTRADOS', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }


  /* =================== JUEGOS DE LOS DÍAS ===================
     Cada uno nace de lo que hicieron los pixelitos en un Reel. Un mismo juego sirve para varios días (ver POR_ACCION). */
  function vecinos(n, sem) {
    let l = todosLos();
    if (l.length < n + 2) l = l.concat((P_.HOME_LOOKS || []).map((L, i) => ({ handle: '@pixelito' + (i + 1), L, acc: '' })));
    const propio = yo().name, r = semilla(sem + diaPy());
    return l.filter(p => p.handle !== propio).map(p => [r(), p]).sort((a, b) => a[0] - b[0]).map(x => x[1]).slice(0, n);
  }
  const velo = (c, W, H) => { c.fillStyle = 'rgba(11,16,48,.78)'; c.fillRect(0, 0, W, H); };

  /* ---------- CARRERA DE NADO: tocá izquierda y derecha, alternando, lo más rápido que puedas ---------- */
  function nado() {
    const J = abrir('🏊 CARRERA DE NADO', 'nado', 480), { c, W, H } = J, m = yo(), riv = vecinos(3, 'nado'), cabs = [cabeza(m.L, m.acc, 26)].concat(riv.map(p => cabeza(p.L, p.acc, 26)));
    J.jugando = () => estado === 'juega';
    const META = 50, TOP = 78, FONDO = 404, CX = [135, 45, 225, 315];
    let estado, nad, tiempo, ultimo, muerto = 0, fin = null, puesto, t0 = performance.now();
    function empezar() { const r = semilla('nadov' + diaPy()); nad = [{ d: 0, v: 0, br: 0 }].concat(riv.map((p, i) => ({ d: 0, v: 0, base: 2.6 + i * 0.32 + r() * 0.12, fase: r() * 6, br: 0, fin: 0 }))); tiempo = 0; ultimo = ''; estado = 'espera'; fin = null; puesto = 1; }
    const pintaInfo = () => { const r = recDe('nado'); J.info.textContent = `Tocá izquierda y derecha, una y una · Mejor tiempo: ${r ? (r / 10).toFixed(1) + ' s' : '—'}`; };
    function brazada(lado) { const yoN = nad[0]; if (lado === ultimo) { yoN.v *= 0.6; nota(150, 0.08, 'sawtooth', 0.05); } else { yoN.v = Math.min(5.4, yoN.v + 0.62); yoN.br++; nota(lado === 'L' ? 520 : 620, 0.04, 'square', 0.03); } ultimo = lado; }
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 700) empezar(); return; } if (estado === 'espera') { estado = 'juega'; sube(); return; } brazada(J.pos(e)[0] < W / 2 ? 'L' : 'R'); };
    const tecla = e => { if (!J.sigue()) return removeEventListener('keydown', tecla); if (estado !== 'juega') return; if (e.repeat) return; if (e.key === 'ArrowLeft') brazada('L'); if (e.key === 'ArrowRight') brazada('R'); }; addEventListener('keydown', tecla);
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; const t = now - t0;
      if (estado === 'juega') { tiempo += dt; const yoN = nad[0]; yoN.v *= Math.exp(-1.1 * dt); yoN.d += yoN.v * dt;
        for (let i = 1; i < 4; i++) { const n = nad[i]; if (n.d >= META) continue; n.v = n.base * (0.92 + 0.08 * Math.sin(tiempo * 1.3 + n.fase)) * Math.min(1, tiempo / 0.8); n.d += n.v * dt; n.br = tiempo * n.base * 1.6; if (n.d >= META) { n.d = META; n.fin = tiempo; } }
        if (yoN.d >= META || tiempo > 90) { yoN.d = Math.min(META, yoN.d); puesto = 1 + nad.slice(1).filter(n => n.fin).length; estado = 'fin'; muerto = now; const dec = Math.round(tiempo * 10), r = tiempo > 90 ? { mejor: false, rec: recDe('nado') } : record('nado', dec, false); fin = { dec, ...r }; pintaInfo(); puesto === 1 ? sube() : pierde(); } }
      // pileta
      c.fillStyle = '#0E6FB0'; c.fillRect(0, 0, W, H); c.fillStyle = '#1FA8E0'; c.fillRect(0, TOP - 26, W, FONDO - TOP + 60);
      for (let yy = TOP - 20; yy < FONDO + 30; yy += 22) for (let xx = 0; xx < W; xx += 40) { c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(xx + ((yy / 22) % 2) * 20 + Math.sin(t / 500 + yy) * 5, yy, 16, 3); }
      for (let i = 1; i < 4; i++) for (let yy = TOP - 26; yy < FONDO + 34; yy += 12) { c.fillStyle = (yy / 12 | 0) % 2 ? '#FFFFFF' : '#FF3D7F'; c.fillRect(i * 90 - 2, yy, 4, 8); }
      c.fillStyle = '#FFE14D'; c.fillRect(0, TOP - 30, W, 6); for (let xx = 0; xx < W; xx += 16) { c.fillStyle = (xx / 16) % 2 ? '#14121F' : '#FFFFFF'; c.fillRect(xx, TOP - 24, 16, 6); }
      c.fillStyle = '#C8D4E8'; c.fillRect(0, FONDO + 34, W, H - FONDO - 34); for (let i = 0; i < 4; i++) { c.fillStyle = i === 0 ? '#FFE14D' : '#FFFFFF'; c.fillRect(CX[i] - 26, FONDO + 34, 52, 10); }
      for (let i = 0; i < 4; i++) { const n = nad[i], x = CX[i], y = FONDO - n.d / META * (FONDO - TOP), b = Math.floor(n.br) % 2, mov = n.v > 0.3;
        c.fillStyle = 'rgba(255,255,255,.55)'; if (mov) { c.fillRect(x - 12, y + 26 + (t / 60 % 6), 5, 5); c.fillRect(x + 7, y + 30 + (t / 50 % 6), 5, 5); }
        c.fillStyle = '#FFFFFF'; c.fillRect(x + (b ? -20 : 14), y - (mov ? 4 : -6), 6, 14); c.fillRect(x + (b ? 14 : -20), y + 8, 6, 12);
        c.drawImage(cabs[i], x - 13, Math.round(y - 13)); if (i === 0) { c.fillStyle = AMA; c.fillRect(x - 3, y - 24, 6, 6); } }
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, tiempo.toFixed(1) + ' s', 12, 19, 12, '#FFFFFF', 'left'); T(c, Math.min(META, Math.floor(nad[0].d)) + '/' + META + ' m', W - 12, 19, 10, AMA, 'right');
      if (estado === 'juega') { const sig = ultimo === 'L' ? 'R' : ultimo === 'R' ? 'L' : ''; c.globalAlpha = 0.85; c.fillStyle = sig === 'R' ? '#16224A' : ROSA; c.fillRect(8, H - 38, W / 2 - 12, 32); c.fillStyle = sig === 'L' ? '#16224A' : CIAN; c.fillRect(W / 2 + 4, H - 38, W / 2 - 12, 32); c.globalAlpha = 1; T(c, '◀ IZQ', W / 4, H - 21, 10, '#FFFFFF'); T(c, 'DER ▶', W * 3 / 4, H - 21, 10, '#FFFFFF'); }
      if (estado === 'espera') { velo(c, W, H); T(c, 'CARRERA', W / 2, 170, 22, AMA); T(c, 'DE NADO', W / 2, 204, 22, AMA); T(c, 'TOCÁ IZQUIERDA Y DERECHA', W / 2, 250, 8, '#FFFFFF'); T(c, 'UNA Y UNA, BIEN RÁPIDO', W / 2, 270, 8, '#FFFFFF'); T(c, 'DOS VECES EL MISMO LADO TE FRENA', W / 2, 290, 7, '#FFFFFF'); T(c, 'TOCÁ PARA LARGAR', W / 2, 330, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, ['¡1.º PUESTO!', '2.º PUESTO', '3.º PUESTO', '4.º PUESTO'][puesto - 1], (fin.dec / 10).toFixed(1) + ' s · MEJOR ' + (fin.rec ? (fin.rec / 10).toFixed(1) + ' s' : '—'), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- APILAR PISOS: tocá para soltar el piso justo encima. Lo que sobra se cae. ---------- */
  function torre(variante) {
    const hostal = variante === 'hostal', J = abrir(hostal ? '🏨 CONSTRUÍ EL HOSTAL' : '🗼 TORRE DE BABEL', 'torre', 480), { c, W, H } = J, m = yo(), spr = sprite(m.L, m.acc, 2), PISO = 34, BASE = 446, ANCHO = 170;
    J.tapSiempre = true;
    const COLH = ['#FF8FB1', '#FFD23F', '#7FE3C4', '#8FB8FF', '#FFB36B', '#C9A2FF'];
    let pisos, act, cam, estado, muerto = 0, fin = null, cae, racha, cartel, t0 = performance.now();
    function nuevo() { const top = pisos[pisos.length - 1], izq = pisos.length % 2 === 0; act = { x: izq ? -top.w : W, w: top.w, dir: izq ? 1 : -1, v: Math.min(430, 150 + pisos.length * 9) }; }
    function empezar() { pisos = [{ x: (W - ANCHO) / 2, w: ANCHO }]; cae = []; cam = 0; racha = 0; cartel = null; fin = null; estado = 'espera'; nuevo(); }
    const pintaInfo = () => { const r = recDe('torre'); J.info.textContent = `Tocá para soltar el piso · Récord: ${r ? r + ' pisos' : '—'}`; };
    function soltar(now) { const top = pisos[pisos.length - 1], a = Math.max(act.x, top.x), b = Math.min(act.x + act.w, top.x + top.w), sol = b - a;
      if (sol <= 4) { cae.push({ x: act.x, w: act.w, y: 0, vy: 0, i: pisos.length }); estado = 'fin'; muerto = now; const n = pisos.length - 1, r = record('torre', n); fin = { n, ...r }; pintaInfo(); r.mejor ? sube() : pierde(); return; }
      if (Math.abs(act.x - top.x) < 6) { racha++; const w = Math.min(ANCHO, top.w + (racha >= 2 ? 8 : 0)), x = Math.max(0, Math.min(W - w, top.x - (w - top.w) / 2)); pisos.push({ x, w }); cartel = { s: racha >= 2 ? '¡PERFECTO x' + racha + '!' : '¡PERFECTO!', v: 0.7 }; nota(880 + racha * 60, 0.1); }
      else { racha = 0; pisos.push({ x: a, w: sol }); if (act.x < top.x) cae.push({ x: act.x, w: top.x - act.x, y: 0, vy: 0, i: pisos.length - 1 }); else cae.push({ x: b, w: act.x + act.w - b, y: 0, vy: 0, i: pisos.length - 1 }); nota(330, 0.07); }
      nuevo(); }
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); const now = performance.now(); if (estado === 'fin') { if (now - muerto > 700) empezar(); return; } if (estado === 'espera') { estado = 'juega'; return; } soltar(now); };
    function bloque(x, y, w, i) { x = Math.round(x); y = Math.round(y); c.fillStyle = INK; c.fillRect(x - 2, y - 2, w + 4, PISO + 2);
      if (hostal) { c.fillStyle = COLH[i % COLH.length]; c.fillRect(x, y, w, PISO - 2); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x, y, w, 4); for (let wx = x + 9; wx + 12 < x + w - 4; wx += 24) { c.fillStyle = INK; c.fillRect(wx - 1, y + 9, 14, 18); c.fillStyle = (wx + i * 7) % 3 ? '#FFF6B0' : '#9FE8FF'; c.fillRect(wx + 1, y + 11, 10, 14); } }
      else { c.fillStyle = i % 2 ? '#C9A66B' : '#B8925A'; c.fillRect(x, y, w, PISO - 2); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(x, y, w, 3); c.fillStyle = 'rgba(20,18,31,.28)'; for (let wx = x + (i % 2 ? 8 : 20); wx < x + w - 2; wx += 24) c.fillRect(wx, y + 3, 2, 12); for (let wx = x + (i % 2 ? 20 : 8); wx < x + w - 2; wx += 24) c.fillRect(wx, y + 17, 2, 13); c.fillRect(x, y + 15, w, 2); for (let wx = x + 14; wx + 10 < x + w - 6; wx += 36) { c.fillStyle = INK; c.fillRect(wx, y + 12, 10, 20); c.fillRect(wx + 2, y + 9, 6, 4); } } }
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; const t = now - t0;
      if (estado === 'juega') { act.x += act.dir * act.v * dt; if (act.x < -act.w * 0.75) act.dir = 1; if (act.x > W - act.w * 0.25) act.dir = -1; }
      const obj = Math.max(0, pisos.length - 6) * PISO; cam += (obj - cam) * Math.min(1, dt * 6); for (const k of cae) { k.vy += 1500 * dt; k.y += k.vy * dt; } cae = cae.filter(k => k.y < 700);
      const alt = Math.min(1, pisos.length / 40), g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, hostal ? '#5CC8FF' : `rgb(${Math.round(255 - alt * 200)},${Math.round(170 - alt * 120)},${Math.round(110 + alt * 20)})`); g.addColorStop(1, hostal ? '#D7F3FF' : '#FFE1A8'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 6; i++) { const y = ((i * 97 + cam * 0.4) % (H + 60)) - 30, x = ((i * 151 + t * 0.008 * (1 + i % 3)) % (W + 120)) - 60; c.fillRect(x, y, 54, 12); c.fillRect(x + 10, y - 8, 30, 8); }
      c.fillStyle = hostal ? '#3FAE5A' : '#D8B26A'; c.fillRect(0, BASE + cam, W, H); c.fillStyle = INK; c.fillRect(0, BASE + cam - 3, W, 3);
      const yDe = i => BASE - (i + 1) * PISO + cam; pisos.forEach((p, i) => { const y = yDe(i); if (y < H + 4 && y > -PISO) bloque(p.x, y, p.w, i); });
      for (const k of cae) bloque(k.x, yDe(k.i) + k.y, k.w, k.i);
      const top = pisos[pisos.length - 1]; if (estado !== 'fin') { bloque(act.x, yDe(pisos.length), act.w, pisos.length); c.fillStyle = INK; c.fillRect(Math.round(act.x + act.w / 2) - 1, 0, 2, Math.max(0, yDe(pisos.length))); }
      if (estado !== 'juega' || pisos.length < 2) c.drawImage(spr, Math.round(top.x + top.w / 2 - 16), Math.round(yDe(pisos.length - 1) - 76));
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, (pisos.length - 1) + ' PISOS', 12, 19, 12, '#FFFFFF', 'left'); T(c, 'RÉCORD ' + (recDe('torre') || 0), W - 12, 19, 8, AMA, 'right');
      if (cartel && (cartel.v -= dt) > 0) T(c, cartel.s, W / 2, 80, 12, VERDE);
      if (estado === 'espera') { velo(c, W, H); T(c, hostal ? 'CONSTRUÍ' : 'TORRE', W / 2, 170, 22, AMA); T(c, hostal ? 'EL HOSTAL' : 'DE BABEL', W / 2, 204, 22, AMA); T(c, 'TOCÁ PARA SOLTAR CADA PISO', W / 2, 250, 8, '#FFFFFF'); T(c, 'JUSTO ENCIMA DEL ANTERIOR', W / 2, 270, 8, '#FFFFFF'); T(c, 'LO QUE SOBRA SE CAE', W / 2, 290, 8, '#FFFFFF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 330, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 500) cartelFin(c, W, H, fin.n + ' PISOS', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- ATRAPÁ EL RAMO: mové a tu pixelito con el dedo. Atrapá los ramos y esquivá los zapatos. ---------- */
  function ramo(variante) {
    const SN = variante === 'snacks', DF = variante === 'disfraces', HV = variante === 'huevos', NT = variante === 'notas', KEY = SN ? 'snacks' : DF ? 'disfraces' : HV ? 'huevos' : NT ? 'notas' : 'ramo'; // notas: día 35, fiesta reggae en el espacio // huevos: día 34, el gato búho y sus huevos // disfraces: día 33, concurso de disfraces en la Pixel Con
    const J = abrir(SN ? '🍦 ATRAPÁ LOS SNACKS' : DF ? '🎭 ATRAPÁ LOS DISFRACES' : HV ? '🥚 ATRAPÁ LOS HUEVOS' : NT ? '🎵 ATRAPÁ LAS NOTAS' : '💐 ATRAPÁ EL RAMO', 'ramo', 480), { c, W, H } = J, m = yo(), spr = sprite(m.L, m.acc, 2), nov = vecinos(1, 'ramo')[0], sNov = nov ? sprite(nov.L, nov.acc, 2) : spr, SUELO = 452;
    J.jugando = () => estado === 'juega';
    let px, obj, vidas, puntos, sig, estado, muerto = 0, fin = null, flash, tJ, t0 = performance.now();
    function empezar() { px = W / 2; obj = []; vidas = 3; puntos = 0; sig = 0.6; tJ = 0; flash = null; fin = null; estado = 'espera'; }
    const pintaInfo = () => { const r = recDe(KEY); J.info.textContent = `Arrastrá para moverte · Récord: ${r ? r + (SN ? ' snacks' : DF ? ' disfraces' : HV ? ' huevos' : NT ? ' notas' : ' ramos') : '—'}`; };
    const mover = e => { px = Math.max(20, Math.min(W - 20, J.pos(e)[0])); };
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 700) empezar(); return; } if (estado === 'espera') { estado = 'juega'; return; } mover(e); };
    J.cv.onpointermove = e => { if (estado === 'juega' && (e.buttons || e.pointerType === 'touch')) mover(e); };
    J.cv.onpointerup = () => {};
    const perder = now => { vidas--; pierde(); flash = { col: 'rgba(255,61,127,.3)', v: 0.25 }; if (vidas <= 0) { estado = 'fin'; muerto = now; const r = record(KEY, puntos); fin = { puntos, ...r }; pintaInfo(); if (r.mejor) sube(); } };
    function dibRamo(x, y, g) { c.save(); c.translate(x, y); c.rotate(g); c.fillStyle = '#2E9E4F'; c.fillRect(-2, 2, 4, 14); c.fillStyle = INK; c.fillRect(-12, -12, 24, 16); c.fillStyle = '#FF5C93'; c.fillRect(-10, -10, 8, 8); c.fillStyle = '#FFFFFF'; c.fillRect(-2, -12, 8, 8); c.fillStyle = '#FFE14D'; c.fillRect(4, -8, 6, 8); c.fillStyle = '#FF9EC0'; c.fillRect(-6, -4, 8, 6); c.fillStyle = '#FFFFFF'; c.fillRect(-5, 6, 10, 3); c.restore(); }
    function dibSnack(x, y, g, k) { c.save(); c.translate(x, y); c.rotate(g * 0.5); c.fillStyle = INK;
      if (k === 0) { c.fillRect(-10, -14, 20, 30); c.fillStyle = '#D7A35B'; c.fillRect(-5, 0, 10, 14); c.fillStyle = '#FF8AB8'; c.fillRect(-8, -12, 16, 12); c.fillStyle = '#FFFFFF'; c.fillRect(-4, -12, 6, 4); }
      else if (k === 1) { c.fillRect(-9, -14, 18, 28); c.fillStyle = '#2F80ED'; c.fillRect(-7, -12, 14, 24); c.fillStyle = '#FFFFFF'; c.fillRect(-7, -4, 14, 6); c.fillStyle = '#B0BEC5'; c.fillRect(-5, -14, 10, 3); }
      else { c.fillRect(-11, -14, 22, 28); c.fillStyle = '#FFC300'; c.fillRect(-9, -12, 18, 24); c.fillStyle = '#E53935'; c.fillRect(-9, -3, 18, 6); c.fillStyle = '#E0A100'; c.fillRect(-9, -12, 18, 3); }
      c.restore(); }
    function dibHuevo(x, y, g, k) { c.save(); c.translate(x, y); c.rotate(g * 0.3); c.fillStyle = INK; c.fillRect(-8, -14, 16, 4); c.fillRect(-11, -10, 22, 6); c.fillRect(-13, -4, 26, 12); c.fillRect(-11, 8, 22, 4); c.fillRect(-7, 12, 14, 3);
      c.fillStyle = '#FFF3D6'; c.fillRect(-6, -12, 12, 4); c.fillRect(-9, -8, 18, 6); c.fillRect(-11, -2, 22, 10); c.fillRect(-9, 8, 18, 3); c.fillRect(-5, 11, 10, 2); c.fillStyle = '#FFFFFF'; c.fillRect(-8, -6, 3, 8);
      c.fillStyle = ['#FF8FB3', '#4FC3F7', '#6FDC8C'][k]; c.fillRect(-3, -6, 4, 4); c.fillRect(4, 1, 4, 4); c.fillRect(-7, 4, 3, 3); c.restore(); }
    function dibNota(x, y, g, k) { c.save(); c.translate(x, y); c.rotate(g * 0.3); const col = ['#2ECC40', '#FFD400', '#E53935'][k]; c.fillStyle = INK; c.fillRect(-13, 2, 14, 12); c.fillRect(-2, -16, 5, 28); c.fillRect(1, -16, 12, 9); c.fillStyle = col; c.fillRect(-11, 4, 10, 8); c.fillRect(0, -14, 2, 22); c.fillRect(2, -14, 9, 5); c.fillStyle = '#FFFFFF'; c.fillRect(-9, 5, 3, 2); c.restore(); }
    function dibAgujero(x, y, g) { c.save(); c.translate(x, y); for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283 + g * 3; c.fillStyle = ['#FFE14D', '#FF7A1A', '#FF3D7F', '#7E2FB5'][i % 4]; c.fillRect(Math.cos(an) * 12 - 3, Math.sin(an) * 12 - 3, 6, 6); } c.fillStyle = '#05030D'; c.fillRect(-9, -9, 18, 18); c.restore(); }
    function dibPina(x, y, g) { c.save(); c.translate(x, y); c.rotate(g); c.fillStyle = INK; c.fillRect(-9, -13, 18, 26); c.fillStyle = '#6D4C41'; c.fillRect(-7, -11, 14, 22); c.fillStyle = '#A1887F'; for (let i = 0; i < 6; i++) c.fillRect(-6 + (i % 2) * 6, -9 + Math.floor(i / 2) * 7, 5, 3); c.restore(); }
    function dibDisfraz(x, y, g, k) { c.save(); c.translate(x, y); c.rotate(g * 0.4); c.fillStyle = INK;
      if (k === 0) { c.fillRect(-14, 4, 28, 8); c.fillRect(-9, -6, 18, 12); c.fillRect(-5, -16, 10, 12); c.fillStyle = '#7E57C2'; c.fillRect(-12, 6, 24, 4); c.fillRect(-7, -4, 14, 10); c.fillRect(-3, -14, 6, 10); c.fillStyle = AMA; c.fillRect(-2, -2, 4, 4); }
      else if (k === 1) { c.fillRect(-13, -10, 26, 20); c.fillStyle = '#FFD54F'; c.fillRect(-11, 0, 22, 8); c.fillRect(-11, -8, 5, 8); c.fillRect(-2.5, -8, 5, 8); c.fillRect(6, -8, 5, 8); c.fillStyle = '#E53935'; c.fillRect(-2, 2, 4, 4); }
      else { c.fillRect(-14, -9, 28, 18); c.fillStyle = '#FF3D7F'; c.fillRect(-12, -7, 24, 14); c.fillStyle = INK; c.fillRect(-8, -3, 6, 5); c.fillRect(2, -3, 6, 5); c.fillStyle = AMA; c.fillRect(-12, -7, 24, 3); }
      c.restore(); }
    function dibTomate(x, y, g) { c.save(); c.translate(x, y); c.rotate(g); c.fillStyle = INK; c.fillRect(-12, -11, 24, 24); c.fillStyle = '#E53935'; c.fillRect(-10, -9, 20, 20); c.fillStyle = '#FF8A80'; c.fillRect(-7, -6, 5, 5); c.fillStyle = '#2E9E4F'; c.fillRect(-5, -13, 10, 5); c.restore(); }
    function dibBasura(x, y, g) { c.save(); c.translate(x, y); c.rotate(g); c.fillStyle = INK; c.fillRect(-12, -12, 24, 26); c.fillStyle = '#37474F'; c.fillRect(-10, -8, 20, 20); c.fillStyle = '#546E7A'; c.fillRect(-4, -12, 8, 6); c.fillStyle = '#263238'; c.fillRect(-6, 0, 12, 2); c.restore(); }
    function dibZapato(x, y, g) { c.save(); c.translate(x, y); c.rotate(g); c.fillStyle = INK; c.fillRect(-13, -8, 16, 18); c.fillRect(-13, 2, 28, 10); c.fillStyle = '#7A4A2A'; c.fillRect(-11, -6, 12, 14); c.fillRect(-11, 4, 24, 5); c.fillStyle = '#3A2414'; c.fillRect(-11, 9, 24, 2); c.restore(); }
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; const t = now - t0, nx = W / 2 + Math.sin(t / 900) * 120;
      if (estado === 'juega') { if (J.teclas.has('ArrowLeft')) px = Math.max(20, px - 330 * dt); if (J.teclas.has('ArrowRight')) px = Math.min(W - 20, px + 330 * dt); tJ += dt; sig -= dt; if (sig <= 0) { sig = Math.max(0.42, 1.05 - puntos * 0.018); const zap = puntos >= 4 && Math.random() < 0.24; obj.push({ x: nx, y: 96, vx: (Math.random() - 0.5) * 150, vy: Math.min(400, 150 + puntos * 5), g: 0, zap }); nota(700, 0.04, 'triangle', 0.03); }
        for (const o of obj) { o.x += o.vx * dt; o.y += o.vy * dt; o.g += dt * 4; if (o.x < 14 || o.x > W - 14) o.vx *= -1; if (!o.fuera && o.y > SUELO - 70 && o.y < SUELO - 22 && Math.abs(o.x - px) < 27) { o.fuera = true; if (o.zap) perder(now); else { puntos++; nota(660 + (puntos % 5) * 80, 0.09); flash = { col: 'rgba(0,230,118,.22)', v: 0.12 }; } } else if (!o.fuera && o.y > SUELO) { o.fuera = true; if (!o.zap && estado === 'juega') perder(now); } }
        obj = obj.filter(o => !o.fuera); }
      if (NT) { c.fillStyle = '#1B1440'; c.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) { c.fillStyle = (i + Math.floor(now / 300)) % 5 ? '#FFFFFF' : '#FFE14D'; c.fillRect((i * 97) % W, (i * 53) % 300, 2, 2); }
        c.fillStyle = '#FF9F1C'; c.fillRect(W - 90, 60, 50, 40); c.fillStyle = '#D9782B'; c.fillRect(W - 70, 60, 30, 40); c.fillStyle = '#FFE14D'; c.fillRect(W - 112, 76, 94, 6);
        [['#2ECC40', 290], ['#FFD400', 304], ['#E53935', 318]].forEach(([col, yy]) => { c.fillStyle = col; c.fillRect(0, yy, W, 14); }); }
      else if (HV) { c.fillStyle = '#8FD3FF'; c.fillRect(0, 0, W, H); c.fillStyle = '#6FDC8C'; c.fillRect(0, 300, W, 40); c.fillStyle = '#6D4C41'; c.fillRect(W - 60, 120, 22, 220); c.fillRect(0, 126, W - 40, 10); c.fillStyle = '#2E9E4F'; c.fillRect(W - 130, 30, 130, 100); c.fillStyle = '#35B35A'; c.fillRect(W - 110, 14, 100, 24);
        const bx = Math.round(nx); c.fillStyle = '#FFB300'; c.fillRect(bx - 6, 122, 5, 4); c.fillRect(bx + 2, 122, 5, 4); c.fillStyle = '#8D6E63'; c.fillRect(bx - 12, 98, 24, 24); c.fillStyle = '#EFE0C8'; c.fillRect(bx - 7, 103, 14, 16); c.fillStyle = '#5D4037'; c.fillRect(bx - 16, 100, 5, 16); c.fillRect(bx + 11, 100, 5, 16);
        c.fillStyle = '#9E9E9E'; c.fillRect(bx - 13, 78, 26, 20); c.fillRect(bx - 13, 72, 7, 7); c.fillRect(bx + 6, 72, 7, 7); c.fillStyle = '#FFE14D'; c.fillRect(bx - 9, 84, 7, 7); c.fillRect(bx + 2, 84, 7, 7); c.fillStyle = INK; c.fillRect(bx - 7, 85, 3, 5); c.fillRect(bx + 4, 85, 3, 5); c.fillStyle = '#FF8FB3'; c.fillRect(bx - 1, 92, 3, 2); }
      else if (DF) { c.fillStyle = '#8E1B1B'; c.fillRect(0, 0, W, H); for (let xx = 0; xx < W; xx += 24) { c.fillStyle = (xx / 24) % 2 ? '#B71C1C' : '#8E1B1B'; c.fillRect(xx, 40, 24, 300); } c.fillStyle = '#FFD54F'; c.fillRect(0, 40, W, 12); c.fillStyle = INK; c.fillRect(W / 2 - 92, 56, 184, 30); c.fillStyle = ROSA; c.fillRect(W / 2 - 89, 59, 178, 24); T(c, 'PIXEL CON', W / 2, 72, 12, AMA);
        for (let i = 0; i < 3; i++) { const jx = 40 + i * 40; c.fillStyle = INK; c.fillRect(jx - 9, 292, 18, 20); c.fillStyle = '#FFFFFF'; c.fillRect(jx - 7, 294, 14, 16); T(c, '10', jx, 302, 7, '#E53935'); } c.fillStyle = '#5D4037'; c.fillRect(16, 314, 128, 24);
        c.drawImage(sNov, Math.round(nx - 16), 88); }
      else if (SN) { c.fillStyle = '#ECEFF1'; c.fillRect(0, 0, W, H); c.fillStyle = '#1E88E5'; c.fillRect(0, 40, W, 34); T(c, 'TIENDITA 24H', W / 2, 57, 12, '#FFFFFF'); for (let xx = 0; xx < W; xx += 24) { c.fillStyle = (xx / 24) % 2 ? '#FFFFFF' : '#27AE60'; c.fillRect(xx, 74, 24, 12); }
        for (let r = 0; r < 3; r++) { c.fillStyle = '#90A4AE'; c.fillRect(0, 214 + r * 42, W, 4); for (let xx = 8; xx < W - 8; xx += 16) { c.fillStyle = ['#E53935', '#FFC300', '#27AE60', '#FF8AB8', '#2F80ED', '#9B51E0'][(xx / 16 + r * 2) % 6 | 0]; c.fillRect(xx, 196 + r * 42, 10, 18); } }
        c.drawImage(sNov, Math.round(nx - 16), 88); c.fillStyle = '#E53935'; c.fillRect(Math.round(nx - 14), 118, 28, 8); }
      else { c.fillStyle = '#FFD7E6'; c.fillRect(0, 0, W, H); for (let xx = 0; xx < W; xx += 36) { c.fillStyle = (xx / 36) % 2 ? '#FFC4DA' : '#FFE3EE'; c.fillRect(xx, 40, 36, 300); }
      for (let i = 0; i < 12; i++) { c.fillStyle = [ROSA, AMA, CIAN, VERDE][i % 4]; const bx = i * 32 + 4, by = 46 + Math.sin(i * 0.6) * 4; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + 22, by); c.lineTo(bx + 11, by + 20); c.fill(); }
      c.fillStyle = INK; c.fillRect(0, 168, W, 6); c.fillStyle = '#FFFFFF'; c.fillRect(0, 150, W, 18); for (let xx = 6; xx < W; xx += 18) { c.fillStyle = '#E9D4F5'; c.fillRect(xx, 152, 6, 14); }
      c.drawImage(sNov, Math.round(nx - 16), 74); c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(Math.round(nx - 15), 80, 30, 6); c.fillRect(Math.round(nx - 17), 86, 6, 26); c.fillRect(Math.round(nx + 11), 86, 6, 26); }
      for (let yy = 340; yy < H; yy += 28) for (let xx = 0; xx < W; xx += 28) { c.fillStyle = NT ? (((xx + yy) / 28) % 2 ? '#A9A3C9' : '#8E87B3') : HV ? (((xx + yy) / 28) % 2 ? '#6FDC8C' : '#63CF80') : DF ? (((xx + yy) / 28) % 2 ? '#B9773A' : '#A5672F') : SN ? (((xx + yy) / 28) % 2 ? '#FFFFFF' : '#CFD8DC') : ((xx + yy) / 28) % 2 ? '#F4E9D8' : '#E3D2B8'; c.fillRect(xx, yy, 28, 28); } c.fillStyle = INK; c.fillRect(0, 338, W, 3);
      for (const o of obj) NT ? (o.zap ? dibAgujero(o.x, o.y, o.g) : dibNota(o.x, o.y, o.g, o.k == null ? (o.k = Math.floor(Math.random() * 3)) : o.k)) : HV ? (o.zap ? dibPina(o.x, o.y, o.g) : dibHuevo(o.x, o.y, o.g, o.k == null ? (o.k = Math.floor(Math.random() * 3)) : o.k)) : DF ? (o.zap ? dibTomate(o.x, o.y, o.g) : dibDisfraz(o.x, o.y, o.g, o.k == null ? (o.k = Math.floor(Math.random() * 3)) : o.k)) : SN ? (o.zap ? dibBasura(o.x, o.y, o.g) : dibSnack(o.x, o.y, o.g, o.k == null ? (o.k = Math.floor(Math.random() * 3)) : o.k)) : (o.zap ? dibZapato : dibRamo)(o.x, o.y, o.g);
      c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(px - 14, SUELO - 3, 28, 6); c.drawImage(spr, Math.round(px - 16), SUELO - 76); c.fillStyle = INK; c.fillRect(px - 20, SUELO - 62, 4, 12); c.fillRect(px + 16, SUELO - 62, 4, 12);
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, (SN ? '🍦 ' : DF ? '🎭 ' : HV ? '🥚 ' : NT ? '🎵 ' : '💐 ') + puntos, 12, 19, 12, '#FFFFFF', 'left'); T(c, '♥'.repeat(Math.max(0, vidas)), W - 12, 19, 14, ROSA, 'right');
      if (flash && (flash.v -= dt) > 0) { c.fillStyle = flash.col; c.fillRect(0, 40, W, H); }
      if (estado === 'espera') { velo(c, W, H); T(c, 'ATRAPÁ', W / 2, 170, 22, AMA); T(c, SN ? 'LOS SNACKS' : DF ? 'LOS DISFRACES' : HV ? 'LOS HUEVOS' : NT ? 'LAS NOTAS' : 'EL RAMO', W / 2, 204, DF ? 18 : 22, AMA); T(c, 'ARRASTRÁ PARA MOVERTE', W / 2, 250, 8, '#FFFFFF'); T(c, SN ? 'ATRAPÁ HELADOS, LATAS Y PAPITAS' : DF ? 'ATRAPÁ SOMBREROS, CORONAS Y ANTIFACES' : HV ? 'ATRAPÁ LOS HUEVOS DEL GATO BÚHO' : NT ? 'ATRAPÁ LAS NOTAS DEL REGGAE' : 'ATRAPÁ LOS RAMOS', W / 2, 270, DF ? 7 : 8, '#FFFFFF'); T(c, SN ? 'Y ESQUIVÁ LAS BOLSAS DE BASURA' : DF ? 'Y ESQUIVÁ LOS TOMATES' : HV ? 'Y ESQUIVÁ LAS PIÑAS DEL ÁRBOL' : NT ? 'Y ESQUIVÁ LOS AGUJEROS NEGROS' : 'Y ESQUIVÁ LOS ZAPATOS', W / 2, 290, 8, '#FFFFFF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 330, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.puntos + (SN ? ' SNACKS' : DF ? ' DISFRACES' : HV ? ' HUEVOS' : NT ? ' NOTAS' : ' RAMOS'), 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- TIRO AL PATITO (isla del parque de diversiones, día 14): tocá los patitos de la feria antes de que se acabe el tiempo ---------- */
  function patitos() {
    const J = abrir('🎯 TIRO AL PATITO', 'baile', 480), { c, W, H } = J, m = yo(), spr = sprite(m.L, m.acc, 2), DUR = 30;
    J.jugando = () => estado === 'juega'; J.tapSiempre = true;
    const FILAS = [{ y: 150, v: 70, d: 1 }, { y: 225, v: 95, d: -1 }, { y: 300, v: 125, d: 1 }];
    let patos, puntos, tiros, resta, estado, muerto = 0, fin = null, flash, mira, chispas;
    function empezar() { patos = []; FILAS.forEach((f, i) => { for (let k = 0; k < 5; k++) patos.push({ fila: i, x: k * 84 + i * 30, caido: 0, oro: false }); }); puntos = 0; tiros = 0; resta = DUR; mira = [W / 2, 225]; chispas = []; flash = null; fin = null; estado = 'espera'; }
    const pintaInfo = () => { const r = recDe('patitos'); J.info.textContent = `Tocá los patitos · el dorado vale 3 · Récord: ${r ? r + ' puntos' : '—'}`; };
    function tiro(x, y) { tiros++; nota(880, 0.05, 'square', 0.05); let hit = null;
      for (const p of patos) { const f = FILAS[p.fila]; if (!p.caido && Math.abs(x - p.x) < 20 && y > f.y - 30 && y < f.y + 8) { hit = p; break; } }
      if (hit) { hit.caido = 0.01; const v = hit.oro ? 3 : 1; puntos += v; nota(hit.oro ? 1319 : 988, 0.12); for (let i = 0; i < 10; i++) chispas.push({ x: hit.x, y: FILAS[hit.fila].y - 14, vx: (Math.random() - 0.5) * 220, vy: -Math.random() * 200, l: 0.5, col: hit.oro ? AMA : '#FFFFFF' }); if (hit.oro) flash = { col: 'rgba(255,225,77,.25)', v: 0.15 }; }
      else { flash = { col: 'rgba(255,61,127,.12)', v: 0.08 }; } }
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 900) empezar(); return; } if (estado === 'espera') { estado = 'juega'; sube(); return; }
      if (e.pointerId === 0) tiro(mira[0], mira[1]); else { const [x, y] = J.pos(e); mira = [x, y]; tiro(x, y); } };
    function dibPato(x, y, oro, caido) { c.save(); c.translate(x, y); if (caido) c.scale(1, Math.max(0.05, 1 - caido * 3));
      const cu = oro ? '#FFC300' : '#FFE14D', ala = oro ? '#E0A100' : '#F2C230'; c.fillStyle = INK; c.fillRect(-17, -30, 30, 26); c.fillRect(-4, -40, 20, 16);
      c.fillStyle = cu; c.fillRect(-15, -28, 26, 22); c.fillRect(-2, -38, 16, 14); c.fillStyle = ala; c.fillRect(-11, -22, 12, 8); c.fillStyle = '#FF9F1C'; c.fillRect(14, -32, 8, 5); c.fillStyle = INK; c.fillRect(6, -34, 4, 4);
      if (oro) { c.fillStyle = '#FFFFFF'; c.fillRect(-12, -26, 3, 3); }
      c.fillStyle = '#8D6E63'; c.fillRect(-2, -4, 4, 8); c.restore(); }
    empezar(); pintaInfo(); let ant = performance.now(), t0 = ant;
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; const t = now - t0;
      if (estado === 'juega') { resta -= dt; const sp = 230 * dt;
        if (J.teclas.has('ArrowLeft')) mira[0] = Math.max(10, mira[0] - sp); if (J.teclas.has('ArrowRight')) mira[0] = Math.min(W - 10, mira[0] + sp);
        if (J.teclas.has('ArrowUp')) mira[1] = Math.max(110, mira[1] - sp); if (J.teclas.has('ArrowDown')) mira[1] = Math.min(330, mira[1] + sp);
        const acel = 1 + (DUR - resta) / DUR * 0.8;
        for (const p of patos) { const f = FILAS[p.fila]; p.x += f.v * f.d * acel * dt; if (p.x > W + 30) { p.x -= W + 80; p.caido = 0; p.oro = Math.random() < 0.12; } if (p.x < -50) { p.x += W + 80; p.caido = 0; p.oro = Math.random() < 0.12; } if (p.caido) p.caido += dt; }
        if (resta <= 0) { estado = 'fin'; muerto = now; const r = record('patitos', puntos); fin = { puntos, ...r }; pintaInfo(); if (r.mejor) sube(); else pierde(); } }
      for (const ch of chispas) { ch.x += ch.vx * dt; ch.y += ch.vy * dt; ch.vy += 500 * dt; ch.l -= dt; } chispas = chispas.filter(ch => ch.l > 0);
      c.fillStyle = '#2B1B4A'; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 14; i++) { const on = (Math.floor(t / 250) + i) % 2; c.fillStyle = on ? AMA : '#FF8AB8'; c.fillRect(i * 27 + 6, 46, 8, 8); }
      for (let xx = 0; xx < W; xx += 30) { c.fillStyle = (xx / 30) % 2 ? '#E53935' : '#FFFFFF'; c.fillRect(xx, 56, 30, 30); } c.fillStyle = INK; c.fillRect(0, 86, W, 4);
      T(c, 'FERIA PIXELITA', W / 2, 71, 12, AMA);
      FILAS.forEach((f, i) => { c.fillStyle = ['#1565C0', '#1E88E5', '#42A5F5'][i]; c.fillRect(0, f.y + 4, W, 14); c.fillStyle = '#90CAF9'; for (let xx = (t / 8 * f.d) % 24 - 24; xx < W; xx += 24) c.fillRect(xx, f.y + 4, 10, 3); });
      for (const p of patos) dibPato(p.x, FILAS[p.fila].y + 4, p.oro, p.caido);
      c.fillStyle = '#8D5524'; c.fillRect(0, 336, W, 24); c.fillStyle = INK; c.fillRect(0, 334, W, 3); c.fillStyle = '#E53935'; for (let xx = 0; xx < W; xx += 40) c.fillRect(xx, 340, 20, 16);
      c.drawImage(spr, W / 2 - 16, 368); c.fillStyle = '#5D4037'; c.fillRect(W / 2 + 10, 392, 34, 6); c.fillStyle = INK; c.fillRect(W / 2 + 40, 389, 6, 4);
      for (const ch of chispas) { c.fillStyle = ch.col; c.fillRect(ch.x - 3, ch.y - 3, 6, 6); }
      if (estado === 'juega') { c.strokeStyle = ROSA; c.lineWidth = 3; c.beginPath(); c.arc(mira[0], mira[1], 12, 0, Math.PI * 2); c.stroke(); c.fillStyle = ROSA; c.fillRect(mira[0] - 1.5, mira[1] - 18, 3, 10); c.fillRect(mira[0] - 1.5, mira[1] + 8, 3, 10); c.fillRect(mira[0] - 18, mira[1] - 1.5, 10, 3); c.fillRect(mira[0] + 8, mira[1] - 1.5, 10, 3); }
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, '🎯 ' + puntos, 12, 19, 12, '#FFFFFF', 'left'); T(c, '⏱ ' + Math.max(0, Math.ceil(resta)), W - 12, 19, 12, resta < 6 ? ROSA : '#FFFFFF', 'right');
      if (flash && (flash.v -= dt) > 0) { c.fillStyle = flash.col; c.fillRect(0, 40, W, H); }
      if (estado === 'espera') { velo(c, W, H); T(c, 'TIRO AL', W / 2, 170, 22, AMA); T(c, 'PATITO', W / 2, 204, 22, AMA); T(c, 'TOCÁ LOS PATITOS', W / 2, 250, 8, '#FFFFFF'); T(c, 'EL DORADO VALE 3', W / 2, 270, 8, '#FFFFFF'); T(c, 'TENÉS 30 SEGUNDOS', W / 2, 290, 8, '#FFFFFF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 330, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.puntos + ' PUNTOS', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- REGÁ EL PARQUE (isla "plaza y parque", día 5): las flores se van secando; regalas antes de que se marchiten. Cuidado con las abejas ---------- */
  function regar() {
    const J = abrir('🌷 REGÁ EL PARQUE', 'buscar', 480), { c, W, H } = J, m = yo(), spr = sprite(m.L, m.acc, 2);
    J.jugando = () => estado === 'juega'; J.tapSiempre = true;
    const COLS = 3, FILAS = 3, CW = W / COLS, Y0 = 70, CH = 120, FLOR = ['#FF3D7F', '#FFC300', '#9B51E0', '#FF7043', '#2F80ED'];
    let cel, cur, vidas, puntos, estado, muerto = 0, fin = null, flash, ritmo, sig, gotas;
    function empezar() { cel = [...Array(COLS * FILAS)].map(() => null); cur = 4; vidas = 3; puntos = 0; ritmo = 1.3; sig = 0.4; flash = null; fin = null; gotas = []; estado = 'espera'; }
    const pintaInfo = () => { const r = recDe('regar'); J.info.textContent = `Tocá las flores para regarlas antes de que se sequen · ¡a las abejas no! · Récord: ${r ? r + ' flores' : '—'}`; };
    function regarEn(i) { if (estado !== 'juega') return; const f = cel[i], x = (i % COLS) * CW + CW / 2, y = Y0 + Math.floor(i / COLS) * CH + 70;
      for (let k = 0; k < 7; k++) gotas.push({ x: x + (Math.random() - 0.5) * 30, y: y - 50, vy: 80 + Math.random() * 80, v: 0.5 });
      if (!f) { nota(220, 0.05); return; }
      if (f.abeja) { cel[i] = null; vidas--; pierde(); flash = { col: 'rgba(255,61,127,.3)', v: 0.25 }; if (vidas <= 0) terminar(); return; }
      puntos++; cel[i] = null; nota(660 + (puntos % 5) * 70, 0.09); flash = { col: 'rgba(0,230,118,.15)', v: 0.1 }; ritmo = Math.max(0.42, 1.3 - puntos * 0.03); }
    function terminar() { estado = 'fin'; muerto = performance.now(); const r = record('regar', puntos); fin = { puntos, ...r }; pintaInfo(); if (r.mejor) sube(); }
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 800) empezar(); return; } if (estado === 'espera') { estado = 'juega'; sube(); return; }
      if (e.pointerId === 0) { regarEn(cur); return; }
      const [x, y] = J.pos(e), col = Math.floor(x / CW), fil = Math.floor((y - Y0) / CH); if (col >= 0 && col < COLS && fil >= 0 && fil < FILAS) { cur = fil * COLS + col; regarEn(cur); } };
    let ant = performance.now(), tecla = {};
    empezar(); pintaInfo();
    function maceta(i, t) { const x = (i % COLS) * CW + CW / 2, y = Y0 + Math.floor(i / COLS) * CH + 92, f = cel[i];
      c.fillStyle = INK; c.fillRect(x - 30, y, 60, 22); c.fillStyle = '#8D5524'; c.fillRect(x - 27, y + 3, 54, 16); c.fillStyle = '#5D3A1A'; c.fillRect(x - 27, y + 3, 54, 4);
      if (!f) return;
      if (f.abeja) { const by = y - 40 + Math.sin(t / 120 + i) * 6, bx = x + Math.sin(t / 200 + i) * 10;
        c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(bx - 12, by - 12, 10, 8); c.fillRect(bx + 2, by - 12, 10, 8);
        c.fillStyle = INK; c.fillRect(bx - 11, by - 5, 22, 14); c.fillStyle = '#FFC300'; c.fillRect(bx - 9, by - 3, 18, 10); c.fillStyle = INK; c.fillRect(bx - 3, by - 3, 3, 10); c.fillRect(bx + 4, by - 3, 3, 10); c.fillRect(bx + 11, by + 1, 4, 2); return; }
      const v = Math.max(0, f.v), alto = 18 + 22 * v, cae = (1 - v) * 0.9, tallo = v > 0.3 ? '#27AE60' : '#9E9D24';
      c.save(); c.translate(x, y); c.rotate(cae * (i % 2 ? 0.6 : -0.6));
      c.fillStyle = INK; c.fillRect(-3, -alto - 1, 6, alto + 1); c.fillStyle = tallo; c.fillRect(-1.5, -alto, 3, alto); c.fillRect(1.5, -alto * 0.5, 8, 4); c.fillRect(-9.5, -alto * 0.35, 8, 4);
      const pc = v > 0.3 ? f.col : '#A1887F'; c.fillStyle = INK; c.fillRect(-13, -alto - 23, 26, 24); c.fillStyle = pc; c.fillRect(-11, -alto - 21, 22, 20); c.fillStyle = '#FFE14D'; c.fillRect(-4, -alto - 14, 8, 8);
      c.restore();
      c.fillStyle = INK; c.fillRect(x - 26, y + 26, 52, 6); c.fillStyle = v > 0.35 ? VERDE : ROSA; c.fillRect(x - 25, y + 27, 50 * v, 4); }
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now;
      if (estado === 'juega') {
        for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) { const on = J.teclas.has(k); if (on && !tecla[k]) { if (k === 'ArrowLeft' && cur % COLS) cur--; if (k === 'ArrowRight' && cur % COLS < COLS - 1) cur++; if (k === 'ArrowUp' && cur >= COLS) cur -= COLS; if (k === 'ArrowDown' && cur < COLS * (FILAS - 1)) cur += COLS; } tecla[k] = on; }
        sig -= dt; if (sig <= 0) { sig = ritmo; const libres = cel.map((f, i) => f ? -1 : i).filter(i => i >= 0); if (libres.length) { const i = libres[Math.floor(Math.random() * libres.length)]; cel[i] = Math.random() < Math.min(0.28, 0.08 + puntos * 0.008) ? { abeja: true, v: 1 } : { col: FLOR[Math.floor(Math.random() * FLOR.length)], v: 1 }; } }
        for (let i = 0; i < cel.length; i++) { const f = cel[i]; if (!f) continue; f.v -= dt / (f.abeja ? 2.2 : Math.max(2.4, 4.6 - puntos * 0.06)); if (f.v <= 0) { cel[i] = null; if (!f.abeja) { vidas--; pierde(); flash = { col: 'rgba(255,61,127,.3)', v: 0.25 }; if (vidas <= 0) { terminar(); break; } } } } }
      const t = now; c.fillStyle = '#9CE37D'; c.fillRect(0, 0, W, H); for (let yy = 40; yy < H; yy += 20) for (let xx = (yy / 20) % 2 * 10; xx < W; xx += 20) { c.fillStyle = '#8BD66B'; c.fillRect(xx, yy, 10, 10); }
      c.fillStyle = '#D9C59A'; c.fillRect(0, 432, W, 48); c.fillStyle = '#C9B17E'; for (let xx = 0; xx < W; xx += 28) c.fillRect(xx, 450, 14, 6);
      for (let i = 0; i < cel.length; i++) maceta(i, t);
      if (estado === 'juega' && matchMedia('(pointer: fine)').matches) { const x = (cur % COLS) * CW, y = Y0 + Math.floor(cur / COLS) * CH; c.strokeStyle = ROSA; c.lineWidth = 3; c.strokeRect(x + 8, y + 6, CW - 16, CH - 6); }
      gotas = gotas.filter(g => (g.v -= dt) > 0); for (const g of gotas) { g.y += g.vy * dt; c.fillStyle = '#35A7FF'; c.fillRect(g.x, g.y, 4, 7); }
      c.drawImage(spr, W - 40, 436); c.fillStyle = INK; c.fillRect(W - 60, 452, 22, 14); c.fillStyle = '#2F80ED'; c.fillRect(W - 58, 454, 18, 10); c.fillRect(W - 66, 450, 8, 4);
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#1B5E20'; c.fillRect(0, 0, W, 36); T(c, '🌷 ' + puntos, 12, 19, 12, '#FFFFFF', 'left'); T(c, '♥'.repeat(Math.max(0, vidas)), W - 12, 19, 14, ROSA, 'right');
      if (flash && (flash.v -= dt) > 0) { c.fillStyle = flash.col; c.fillRect(0, 40, W, H); }
      if (estado === 'espera') { velo(c, W, H); T(c, 'REGÁ', W / 2, 170, 22, AMA); T(c, 'EL PARQUE', W / 2, 204, 22, AMA); T(c, 'TOCÁ LAS FLORES PARA REGARLAS', W / 2, 250, 8, '#FFFFFF'); T(c, 'ANTES DE QUE SE SEQUEN', W / 2, 270, 8, '#FFFFFF'); T(c, '¡A LAS ABEJAS NO LAS TOQUES!', W / 2, 290, 8, '#FFFFFF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 330, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.puntos + ' FLORES', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- MOZO PIXELITO (isla del "teibol", día 14): cada comensal pide un plato; elegí el plato abajo y tocá al que lo pidió ---------- */
  function mozo() {
    const J = abrir('🍕 MOZO PIXELITO', 'ramo', 480), { c, W, H } = J, m = yo(), spr = sprite(m.L, m.acc, 2), gente = vecinos(5, 'mozo'), sps = gente.map(g => sprite(g.L, g.acc, 2));
    J.jugando = () => estado === 'juega'; J.tapSiempre = true;
    const PL = ['pizza', 'torta', 'gaseosa'], NOM = { pizza: 'PIZZA', torta: 'TORTA', gaseosa: 'GASEOSA' }, N = 5, XS = [...Array(N)].map((_, i) => 36 + i * 72);
    let pide, plato, cur, vidas, puntos, estado, muerto = 0, fin = null, flash, ritmo;
    function empezar() { pide = XS.map(() => null); plato = 0; cur = 2; vidas = 3; puntos = 0; ritmo = 1.6; flash = null; fin = null; estado = 'espera'; }
    const pintaInfo = () => { const r = recDe('mozo'); J.info.textContent = `Elegí el plato abajo y tocá al que lo pidió · Récord: ${r ? r + ' platos' : '—'}`; };
    function dibPlato(k, x, y, z = 1) { c.save(); c.translate(x, y); c.scale(z, z); c.fillStyle = INK;
      if (k === 'pizza') { c.fillRect(-13, -4, 26, 10); c.fillStyle = '#D7A35B'; c.fillRect(-11, -2, 22, 6); c.fillStyle = '#F2C230'; c.fillRect(-10, -3, 20, 3); c.fillStyle = '#E53935'; c.fillRect(-6, -3, 3, 2); c.fillRect(3, -3, 3, 2); }
      else if (k === 'torta') { c.fillRect(-11, -14, 22, 20); c.fillStyle = '#FF8AB8'; c.fillRect(-9, -6, 18, 10); c.fillStyle = '#FFFFFF'; c.fillRect(-7, -12, 14, 7); c.fillStyle = '#2F80ED'; c.fillRect(-1, -18, 2, 6); c.fillStyle = '#FFC300'; c.fillRect(-2, -21, 4, 3); }
      else { c.fillRect(-7, -16, 14, 22); c.fillStyle = '#27AE60'; c.fillRect(-5, -10, 10, 14); c.fillStyle = '#ECEFF1'; c.fillRect(-2, -16, 4, 6); c.fillStyle = '#FFFFFF'; c.fillRect(-5, -4, 10, 3); }
      c.restore(); }
    function servir(i) { if (estado !== 'juega') return; const p = pide[i]; if (!p) { nota(220, 0.06); return; }
      if (p.k === PL[plato]) { puntos++; pide[i] = null; nota(784 + (puntos % 4) * 60, 0.1); flash = { col: 'rgba(0,230,118,.18)', v: 0.12 }; ritmo = Math.max(0.55, 1.6 - puntos * 0.04); }
      else { vidas--; pide[i] = null; pierde(); flash = { col: 'rgba(255,61,127,.3)', v: 0.25 }; if (vidas <= 0) terminar(); } }
    function terminar() { estado = 'fin'; muerto = performance.now(); const r = record('mozo', puntos); fin = { puntos, ...r }; pintaInfo(); if (r.mejor) sube(); }
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 800) empezar(); return; } if (estado === 'espera') { estado = 'juega'; sube(); return; }
      if (e.pointerId === 0) { servir(cur); return; }
      const [x, y] = J.pos(e);
      if (y > 360) { plato = Math.max(0, Math.min(2, Math.floor(x / (W / 3)))); nota(523, 0.05); return; }
      const i = XS.findIndex(xx => Math.abs(x - xx) < 34); if (i >= 0) { cur = i; servir(i); } };
    let ant = performance.now(), sig = 0.5, tecla = {};
    empezar(); pintaInfo();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now;
      if (estado === 'juega') {
        for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) { const on = J.teclas.has(k); if (on && !tecla[k]) { if (k === 'ArrowLeft') cur = Math.max(0, cur - 1); if (k === 'ArrowRight') cur = Math.min(N - 1, cur + 1); if (k === 'ArrowUp') plato = (plato + 2) % 3; if (k === 'ArrowDown') plato = (plato + 1) % 3; } tecla[k] = on; }
        sig -= dt; if (sig <= 0) { sig = ritmo; const libres = pide.map((p, i) => p ? -1 : i).filter(i => i >= 0); if (libres.length) { const i = libres[Math.floor(Math.random() * libres.length)]; pide[i] = { k: PL[Math.floor(Math.random() * 3)], v: 1 }; } }
        for (let i = 0; i < N; i++) { const p = pide[i]; if (!p) continue; p.v -= dt / Math.max(2.6, 5 - puntos * 0.08); if (p.v <= 0) { pide[i] = null; vidas--; pierde(); flash = { col: 'rgba(255,61,127,.3)', v: 0.25 }; if (vidas <= 0) { terminar(); break; } } } }
      c.fillStyle = '#FFE9C7'; c.fillRect(0, 0, W, H); for (let xx = 0; xx < W; xx += 24) { c.fillStyle = (xx / 24) % 2 ? '#FFD9A0' : '#FFE9C7'; c.fillRect(xx, 40, 24, 200); }
      c.fillStyle = INK; c.fillRect(W / 2 - 82, 48, 164, 34); c.fillStyle = '#9B51E0'; c.fillRect(W / 2 - 79, 51, 158, 28); T(c, 'TEIBOL', W / 2, 66, 14, '#FFFFFF');
      for (let i = 0; i < N; i++) { const x = XS[i]; c.drawImage(sps[i % sps.length] || spr, x - 16, 196);
        const p = pide[i]; if (p) { c.fillStyle = INK; c.fillRect(x - 24, 118, 48, 50); c.fillStyle = '#FFFFFF'; c.fillRect(x - 21, 121, 42, 44); c.fillRect(x - 4, 166, 8, 6); dibPlato(p.k, x, 150, 1);
          c.fillStyle = INK; c.fillRect(x - 21, 174, 42, 6); c.fillStyle = p.v > 0.35 ? VERDE : ROSA; c.fillRect(x - 20, 175, 40 * Math.max(0, p.v), 4); }
        if (estado === 'juega' && i === cur && matchMedia('(pointer: fine)').matches) { c.strokeStyle = ROSA; c.lineWidth = 3; c.strokeRect(x - 30, 112, 60, 140); } }
      c.fillStyle = INK; c.fillRect(0, 244, W, 6); c.fillStyle = '#FFFFFF'; c.fillRect(0, 250, W, 22); for (let xx = 0; xx < W; xx += 20) { c.fillStyle = '#E53935'; c.fillRect(xx, 266, 10, 6); } c.fillStyle = '#8D5524'; c.fillRect(0, 272, W, 26); c.fillStyle = INK; c.fillRect(0, 298, W, 4);
      c.drawImage(spr, W / 2 - 16, 300); c.fillStyle = INK; c.fillRect(W / 2 + 16, 320, 26, 4); dibPlato(PL[plato], W / 2 + 29, 318, 0.8);
      for (let k = 0; k < 3; k++) { const bx = k * W / 3; c.fillStyle = INK; c.fillRect(bx + 6, 368, W / 3 - 12, 100); c.fillStyle = k === plato ? AMA : '#FFFFFF'; c.fillRect(bx + 9, 371, W / 3 - 18, 94); dibPlato(PL[k], bx + W / 6, 410, 1.4); T(c, NOM[PL[k]], bx + W / 6, 450, 8, k === plato ? ROSA : INK); }
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, '🍕 ' + puntos, 12, 19, 12, '#FFFFFF', 'left'); T(c, '♥'.repeat(Math.max(0, vidas)), W - 12, 19, 14, ROSA, 'right');
      if (flash && (flash.v -= dt) > 0) { c.fillStyle = flash.col; c.fillRect(0, 40, W, H); }
      if (estado === 'espera') { velo(c, W, H); T(c, 'MOZO', W / 2, 170, 22, AMA); T(c, 'PIXELITO', W / 2, 204, 22, AMA); T(c, 'ELEGÍ EL PLATO ABAJO', W / 2, 250, 8, '#FFFFFF'); T(c, 'Y TOCÁ AL QUE LO PIDIÓ', W / 2, 270, 8, '#FFFFFF'); T(c, '¡QUE NADIE SE QUEDE SIN COMER!', W / 2, 290, 8, '#FFFFFF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 330, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.puntos + ' PLATOS', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- RITMO DE FIESTA (isla de la fiesta, día 15): las notas caen en 4 carriles; tocá el carril cuando llegan a la línea ---------- */
  function ritmo() {
    const J = abrir('🪩 RITMO DE FIESTA', 'baile', 480), { c, W, H } = J, m = yo(), spr = sprite(m.L, m.acc, 2);
    J.jugando = () => estado === 'juega';
    const NC = 4, LW = W / NC, HY = 390, COL = ['#FF3D7F', '#FFE14D', '#00C2A8', '#9B51E0'], TECLA = ['ArrowLeft', 'ArrowDown', 'ArrowUp', 'ArrowRight'], FL = ['<', 'v', '^', '>'];
    let notas, puntos, combo, energia, estado, muerto = 0, fin = null, tt, sig, vel, golpe, txt;
    function empezar() { notas = []; puntos = 0; combo = 0; energia = 1; tt = 0; sig = 0.6; vel = 190; golpe = [0, 0, 0, 0]; txt = null; fin = null; estado = 'espera'; }
    const pintaInfo = () => { const r = recDe('ritmo'); J.info.textContent = `Tocá el carril cuando la nota llega a la línea · Récord: ${r ? r + ' puntos' : '—'}`; };
    function falla() { combo = 0; energia -= 0.12; txt = { s: '¡UPS!', col: ROSA, v: 0.4 }; if (energia <= 0) terminar(); }
    function toca(l) { if (estado !== 'juega') return; golpe[l] = 0.15; let best = null;
      for (const n of notas) if (n.l === l && !n.ok) { const d = Math.abs(n.y - HY); if (d < 38 && (!best || d < Math.abs(best.y - HY))) best = n; }
      if (best) { best.ok = true; const d = Math.abs(best.y - HY), p = d < 12 ? 3 : d < 24 ? 2 : 1; combo++; puntos += p * (1 + Math.floor(combo / 10)); energia = Math.min(1, energia + 0.03);
        txt = { s: p === 3 ? '¡PERFECTO!' : p === 2 ? '¡BIEN!' : 'OK', col: p === 3 ? AMA : '#FFFFFF', v: 0.35 }; nota(392 * Math.pow(2, [0, 4, 7, 12][l] / 12), 0.09); }
      else falla(); }
    function terminar() { estado = 'fin'; muerto = performance.now(); const r = record('ritmo', puntos); fin = { puntos, ...r }; pintaInfo(); if (r.mejor) sube(); else pierde(); }
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 800) empezar(); return; } if (estado === 'espera') { estado = 'juega'; sube(); return; }
      const [x] = J.pos(e); toca(Math.max(0, Math.min(NC - 1, Math.floor(x / LW)))); };
    const tecla = {}; empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now;
      if (estado === 'juega') { tt += dt; vel = 190 + tt * 4;
        TECLA.forEach((k, i) => { const on = J.teclas.has(k); if (on && !tecla[k]) toca(i); tecla[k] = on; });
        sig -= dt; if (sig <= 0) { const l = Math.floor(Math.random() * NC); notas.push({ l, y: -20, ok: false }); if (tt > 15 && Math.random() < 0.25) notas.push({ l: (l + 2) % NC, y: -20, ok: false }); sig = Math.max(0.28, 0.7 - tt * 0.008); }
        for (const n of notas) { n.y += vel * dt; if (!n.ok && n.y > HY + 40) { n.ok = true; falla(); if (estado !== 'juega') break; } }
        notas = notas.filter(n => !n.ok && n.y < H + 30); for (let i = 0; i < NC; i++) golpe[i] = Math.max(0, golpe[i] - dt); }
      c.fillStyle = '#1B1035'; c.fillRect(0, 0, W, H);
      for (let i = 0; i < NC; i++) { c.fillStyle = i % 2 ? '#24164A' : '#201340'; c.fillRect(i * LW, 40, LW, H); if (golpe[i] > 0) { c.fillStyle = COL[i] + '55'; c.fillRect(i * LW, 40, LW, H); } }
      for (let i = 0; i < 6; i++) { const a = now / 900 + i, x = W / 2 + Math.cos(a) * 160; c.fillStyle = ['#FF3D7F22', '#FFE14D22', '#00C2A822'][i % 3]; c.fillRect(x - 20, 40, 40, 330); }
      c.fillStyle = '#ECEFF1'; c.fillRect(W / 2 - 10, 46, 20, 20); c.fillStyle = '#B0BEC5'; c.fillRect(W / 2 - 4, 46, 4, 4); c.fillRect(W / 2 + 2, 56, 4, 4);
      for (let i = 0; i < NC; i++) { c.fillStyle = INK; c.fillRect(i * LW + 8, HY - 14, LW - 16, 28); c.fillStyle = golpe[i] > 0 ? COL[i] : '#3A2766'; c.fillRect(i * LW + 11, HY - 11, LW - 22, 22); T(c, FL[i], i * LW + LW / 2, HY, 12, '#FFFFFF'); }
      for (const n of notas) { const x = n.l * LW + LW / 2; c.fillStyle = INK; c.fillRect(x - 22, n.y - 12, 44, 24); c.fillStyle = COL[n.l]; c.fillRect(x - 19, n.y - 9, 38, 18); c.fillStyle = '#FFFFFF'; c.fillRect(x - 15, n.y - 7, 8, 4); }
      const bail = estado === 'juega' && combo > 0 ? Math.sin(now / 120) * 4 : 0; c.drawImage(spr, W / 2 - 16 + bail, 410 - Math.abs(bail));
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, '🪩 ' + puntos, 12, 19, 12, '#FFFFFF', 'left'); if (combo > 2) T(c, 'x' + combo, W / 2, 19, 11, AMA);
      c.fillStyle = INK; c.fillRect(W - 112, 12, 100, 14); c.fillStyle = energia > 0.3 ? VERDE : ROSA; c.fillRect(W - 110, 14, 96 * Math.max(0, energia), 10);
      if (txt && (txt.v -= dt) > 0) T(c, txt.s, W / 2, 300, 16, txt.col);
      if (estado === 'espera') { velo(c, W, H); T(c, 'RITMO', W / 2, 170, 22, AMA); T(c, 'DE FIESTA', W / 2, 204, 22, AMA); T(c, 'TOCÁ EL CARRIL CUANDO', W / 2, 250, 8, '#FFFFFF'); T(c, 'LA NOTA LLEGA A LA LÍNEA', W / 2, 270, 8, '#FFFFFF'); T(c, 'EN PC: LAS 4 FLECHAS', W / 2, 290, 8, '#FFFFFF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 330, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.puntos + ' PUNTOS', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- JUEGUITO DE LA PIXEL COPA (isla de la copa, día 16): tocá la pelota para que no toque el piso ---------- */
  function jueguito() {
    const J = abrir('🏆 JUEGUITO', 'penales', 480), { c, W, H } = J, m = yo(), spr = sprite(m.L, m.acc, 2);
    J.jugando = () => estado === 'juega'; J.tapSiempre = true;
    const PISO = 430, R = 16;
    let bx, by, vx, vy, puntos, estado, muerto = 0, fin = null, chis, px;
    function empezar() { bx = W / 2; by = 220; vx = 0; vy = 0; puntos = 0; chis = []; px = W / 2; fin = null; estado = 'espera'; }
    const pintaInfo = () => { const r = recDe('jueguito'); J.info.textContent = `Tocá la pelota para que no se caiga · Récord: ${r ? r + ' toques' : '—'}`; };
    function patea(x) { const d = x - bx; vy = -(430 + Math.min(160, puntos * 6)); vx = Math.max(-260, Math.min(260, -d * 7 + (Math.random() - 0.5) * (80 + puntos * 6))); puntos++; nota(660 + (puntos % 5) * 80, 0.07);
      for (let i = 0; i < 6; i++) chis.push({ x: bx, y: by + R, vx: (Math.random() - 0.5) * 160, vy: Math.random() * 80, l: 0.35 }); }
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 800) empezar(); return; } if (estado === 'espera') { estado = 'juega'; vy = -300; sube(); return; }
      let x, y; if (e.pointerId === 0) { x = bx; y = by; } else [x, y] = J.pos(e);
      if (Math.abs(x - bx) < R + 34 && Math.abs(y - by) < R + 44) patea(x); };
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now;
      if (estado === 'juega') { vy += (900 + Math.min(500, puntos * 15)) * dt; bx += vx * dt; by += vy * dt;
        if (bx < R) { bx = R; vx = Math.abs(vx); } if (bx > W - R) { bx = W - R; vx = -Math.abs(vx); }
        if (by > PISO - R) { by = PISO - R; estado = 'fin'; muerto = now; const r = record('jueguito', puntos); fin = { puntos, ...r }; pintaInfo(); if (r.mejor) sube(); else pierde(); } }
      px += (bx - px) * Math.min(1, dt * 6);
      for (const ch of chis) { ch.x += ch.vx * dt; ch.y += ch.vy * dt; ch.l -= dt; } chis = chis.filter(ch => ch.l > 0);
      c.fillStyle = '#16224A'; c.fillRect(0, 0, W, H);
      for (let r2 = 0; r2 < 4; r2++) for (let i = 0; i < 24; i++) { const sal = estado === 'juega' && (i + r2 + Math.floor(now / 200)) % 7 === 0 ? 3 : 0; c.fillStyle = ['#E53935', '#2F80ED', '#FFE14D', '#27AE60', '#FF8AB8'][(i * 3 + r2) % 5]; c.fillRect(i * 16 + 2, 48 + r2 * 18 - sal, 10, 10); c.fillStyle = '#F0C8A0'; c.fillRect(i * 16 + 4, 42 + r2 * 18 - sal, 6, 6); }
      c.fillStyle = INK; c.fillRect(0, 120, W, 6);
      for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? '#5DB043' : '#6CC24A'; c.fillRect(i * W / 10, 126, W / 10, H); }
      c.fillStyle = '#FFFFFF'; c.fillRect(0, PISO, W, 3); c.fillRect(W / 2 - 1.5, 126, 3, PISO - 126);
      c.fillStyle = INK; c.fillRect(W - 62, 140, 44, 52); c.fillStyle = '#FFC300'; c.fillRect(W - 58, 144, 36, 28); c.fillStyle = '#E0A100'; c.fillRect(W - 46, 172, 12, 10); c.fillStyle = '#8D5524'; c.fillRect(W - 54, 182, 28, 8); c.fillStyle = '#FFF3A0'; c.fillRect(W - 54, 148, 6, 18);
      c.drawImage(spr, Math.round(px - 16), PISO - 76);
      for (const ch of chis) { c.fillStyle = '#FFFFFF'; c.fillRect(ch.x - 2, ch.y - 2, 4, 4); }
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(bx - 12, PISO - 4, 24, 4);
      c.fillStyle = INK; c.fillRect(bx - R, by - R + 4, R * 2, R * 2 - 8); c.fillRect(bx - R + 4, by - R, R * 2 - 8, R * 2);
      c.fillStyle = '#FFFFFF'; c.fillRect(bx - R + 3, by - R + 6, R * 2 - 6, R * 2 - 12); c.fillRect(bx - R + 6, by - R + 3, R * 2 - 12, R * 2 - 6);
      c.fillStyle = INK; c.fillRect(bx - 4, by - 4, 8, 8); c.fillRect(bx - 12, by - 10, 5, 5); c.fillRect(bx + 7, by - 10, 5, 5); c.fillRect(bx - 12, by + 5, 5, 5); c.fillRect(bx + 7, by + 5, 5, 5);
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, '⚽ ' + puntos, 12, 19, 12, '#FFFFFF', 'left'); T(c, 'PIXEL COPA', W - 12, 19, 10, AMA, 'right');
      if (estado === 'espera') { velo(c, W, H); T(c, 'JUEGUITO', W / 2, 170, 22, AMA); T(c, 'DE LA COPA', W / 2, 204, 22, AMA); T(c, 'TOCÁ LA PELOTA', W / 2, 250, 8, '#FFFFFF'); T(c, 'PARA QUE NO TOQUE EL PISO', W / 2, 270, 8, '#FFFFFF'); T(c, 'EN PC: BARRA ESPACIADORA', W / 2, 290, 8, '#FFFFFF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 330, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.puntos + ' TOQUES', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- BOLITAS AL ARBOLITO (isla de Navidad, día 17): la bolita pasa arriba; soltala justo sobre un ganchito libre ---------- */
  function bolitas() {
    const J = abrir('🎄 BOLITAS', 'ramo', 480), { c, W, H } = J;
    J.jugando = () => estado === 'juega'; J.tapSiempre = true;
    const CB = ['#E53935', '#FFC300', '#2F80ED', '#FF8AB8', '#9B51E0', '#00C2A8'], TOP = 90, BASE = 420, CX = W / 2;
    let ganchos, bola, cae, puntos, vidas, estado, muerto = 0, fin = null, flash, nivel;
    function nuevosGanchos() { ganchos = []; for (let f = 0; f < 4; f++) { const yy = 170 + f * 62, half = 40 + f * 34, n = f + 2; for (let i = 0; i < n; i++) ganchos.push({ x: CX - half + (2 * half) * (n === 1 ? 0.5 : i / (n - 1)), y: yy, col: null }); } }
    function nuevaBola() { bola = { x: 30, d: 1, col: CB[Math.floor(Math.random() * 6)] }; cae = null; }
    function empezar() { nuevosGanchos(); nuevaBola(); puntos = 0; vidas = 3; nivel = 0; flash = null; fin = null; estado = 'espera'; }
    const pintaInfo = () => { const r = recDe('bolitas'); J.info.textContent = `Tocá para soltar la bolita sobre un ganchito libre · Récord: ${r ? r + ' bolitas' : '—'}`; };
    function soltar() { if (cae || estado !== 'juega') return; cae = { x: bola.x, y: TOP, vy: 0, col: bola.col }; nota(523, 0.05); }
    function terminar() { estado = 'fin'; muerto = performance.now(); const r = record('bolitas', puntos); fin = { puntos, ...r }; pintaInfo(); if (r.mejor) sube(); else pierde(); }
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 800) empezar(); return; } if (estado === 'espera') { estado = 'juega'; sube(); return; } soltar(); };
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now;
      if (estado === 'juega') {
        if (!cae) { const v = 150 + nivel * 45 + puntos * 4; bola.x += bola.d * v * dt; if (bola.x > W - 24) { bola.x = W - 24; bola.d = -1; } if (bola.x < 24) { bola.x = 24; bola.d = 1; } }
        else { cae.vy += 900 * dt; cae.y += cae.vy * dt;
          const g = ganchos.find(g => !g.col && Math.abs(g.x - cae.x) < 13 && cae.y >= g.y - 6 && cae.y <= g.y + 14);
          if (g) { g.col = cae.col; puntos++; nota(880 + (puntos % 5) * 60, 0.1); flash = { col: 'rgba(255,225,77,.18)', v: 0.12 };
            if (ganchos.every(g2 => g2.col)) { nivel++; sube(); setTimeout(() => { if (estado === 'juega') nuevosGanchos(); }, 400); }
            nuevaBola(); }
          else if (cae.y > BASE) { vidas--; pierde(); flash = { col: 'rgba(255,61,127,.3)', v: 0.25 }; nuevaBola(); if (vidas <= 0) terminar(); } } }
      c.fillStyle = '#0E2246'; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 40; i++) { const sx2 = (i * 53 + now / 40) % W, sy2 = (i * 97 + now / 18) % H; c.fillStyle = '#FFFFFF'; c.fillRect(sx2, sy2, 3, 3); }
      c.fillStyle = '#ECEFF1'; c.fillRect(0, BASE + 10, W, H - BASE);
      c.fillStyle = '#6D4C41'; c.fillRect(CX - 14, BASE - 20, 28, 32);
      for (let f = 0; f < 5; f++) { const yy = 130 + f * 62, half = 30 + f * 38; c.fillStyle = INK; c.beginPath(); c.moveTo(CX, yy - 50); c.lineTo(CX + half + 22, yy + 30); c.lineTo(CX - half - 22, yy + 30); c.closePath(); c.fill();
        c.fillStyle = f % 2 ? '#1E7B34' : '#27963F'; c.beginPath(); c.moveTo(CX, yy - 44); c.lineTo(CX + half + 16, yy + 26); c.lineTo(CX - half - 16, yy + 26); c.closePath(); c.fill(); }
      c.fillStyle = '#FFC300'; c.fillRect(CX - 10, 72, 20, 8); c.fillRect(CX - 4, 64, 8, 24);
      for (const g of ganchos) { if (g.col) { c.fillStyle = INK; c.fillRect(g.x - 9, g.y - 2, 18, 18); c.fillStyle = g.col; c.fillRect(g.x - 7, g.y, 14, 14); c.fillStyle = '#FFFFFF'; c.fillRect(g.x - 4, g.y + 2, 4, 4); }
        else { const pul = Math.floor(now / 300) % 2; c.fillStyle = pul ? AMA : '#FFF3A0'; c.fillRect(g.x - 3, g.y - 4, 6, 6); } }
      c.fillStyle = '#B0BEC5'; c.fillRect(0, TOP - 30, W, 3);
      const bb = cae || { x: bola.x, y: TOP, col: bola.col };
      if (!cae) { c.fillStyle = '#B0BEC5'; c.fillRect(bola.x - 1, TOP - 30, 2, 16); }
      c.fillStyle = INK; c.fillRect(bb.x - 10, bb.y - 10, 20, 20); c.fillStyle = bb.col; c.fillRect(bb.x - 8, bb.y - 8, 16, 16); c.fillStyle = '#FFFFFF'; c.fillRect(bb.x - 5, bb.y - 6, 5, 5); c.fillStyle = '#FFC300'; c.fillRect(bb.x - 3, bb.y - 14, 6, 4);
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, '🎄 ' + puntos, 12, 19, 12, '#FFFFFF', 'left'); T(c, '♥'.repeat(Math.max(0, vidas)), W - 12, 19, 14, ROSA, 'right');
      if (flash && (flash.v -= dt) > 0) { c.fillStyle = flash.col; c.fillRect(0, 40, W, H); }
      if (estado === 'espera') { velo(c, W, H); T(c, 'BOLITAS AL', W / 2, 170, 20, AMA); T(c, 'ARBOLITO', W / 2, 204, 22, AMA); T(c, 'TOCÁ PARA SOLTAR LA BOLITA', W / 2, 250, 8, '#FFFFFF'); T(c, 'JUSTO SOBRE UN GANCHITO', W / 2, 270, 8, '#FFFFFF'); T(c, 'EN PC: BARRA ESPACIADORA', W / 2, 290, 8, '#FFFFFF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 330, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.puntos + ' BOLITAS', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- TIJERITAS (día 18, taller de manualidades): seguí la línea punteada con la tijera. Deslizá arriba y abajo. ---------- */
  function tijeras() {
    const J = abrir('✂️ TIJERITAS', 'ramo', 480), { c, W, H } = J, SX = 110, PT = 80, PB = 440;
    J.jugando = () => estado === 'juega';
    const PAP = ['#FFD6E8', '#D7F5EE', '#FFF3C4', '#E6DAFF'];
    let mundo, sy, objY, cm, vidas, rasgo, estado, muerto = 0, fin = null, flash, rastro, estrellas, chispas, pap;
    const lineaY = x => 260 + Math.sin(x / 90) * (40 + Math.min(80, x / 60)) + Math.sin(x / 37 + 1) * Math.min(30, x / 150);
    function empezar() { mundo = 0; sy = objY = lineaY(SX); cm = 0; vidas = 3; rasgo = 0; flash = null; fin = null; rastro = []; estrellas = []; chispas = []; pap = 0; estado = 'espera'; for (let i = 1; i < 6; i++) estrellas.push({ x: 400 + i * 260, ok: false }); }
    const pintaInfo = () => { const r = recDe('tijeras'); J.info.textContent = `Deslizá arriba y abajo para cortar justo sobre la línea · Récord: ${r ? r + ' cm' : '—'}`; };
    function terminar() { estado = 'fin'; muerto = performance.now(); const n = Math.floor(cm), r = record('tijeras', n); fin = { n, ...r }; pintaInfo(); if (r.mejor) sube(); else pierde(); }
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 800) empezar(); return; } if (estado === 'espera') { estado = 'juega'; sube(); } objY = J.pos(e)[1]; };
    J.cv.onpointermove = e => { if (estado === 'juega' && (e.buttons || e.pointerType !== 'mouse')) objY = J.pos(e)[1]; };
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now;
      if (estado === 'juega') {
        if (J.teclas.has('ArrowUp')) objY -= 260 * dt; if (J.teclas.has('ArrowDown')) objY += 260 * dt;
        objY = Math.max(PT + 10, Math.min(PB - 10, objY)); sy += (objY - sy) * Math.min(1, dt * 14);
        const v = Math.min(260, 80 + mundo * 0.05); mundo += v * dt;
        const err = Math.abs(sy - lineaY(mundo + SX));
        if (err < 14) { cm += v * dt / 10; rasgo = Math.max(0, rasgo - dt); if (Math.random() < 0.3) chispas.push({ x: SX, y: sy, vx: -40 - Math.random() * 60, vy: (Math.random() - 0.5) * 80, v: 0.5, col: ['#FFE14D', '#FF8AB8', '#FFFFFF', '#00C2A8'][Math.floor(Math.random() * 4)] }); }
        else if (err > 22) { rasgo += dt; if (rasgo > 0.5) { rasgo = 0; vidas--; pierde(); flash = { col: 'rgba(255,61,127,.3)', v: 0.25 }; if (vidas <= 0) terminar(); } }
        rastro.push({ x: mundo + SX, y: sy, ok: err < 14 }); while (rastro.length && rastro[0].x < mundo - 10) rastro.shift();
        for (const s2 of estrellas) if (!s2.ok && Math.abs(s2.x - (mundo + SX)) < 10 && Math.abs(lineaY(s2.x) - sy) < 14) { s2.ok = true; cm += 5; nota(988, 0.12); flash = { col: 'rgba(255,225,77,.2)', v: 0.12 }; for (let i = 0; i < 18; i++) chispas.push({ x: SX, y: sy, vx: (Math.random() - 0.5) * 260, vy: (Math.random() - 0.5) * 260, v: 0.7, col: ['#FFE14D', '#FF8AB8', '#FFFFFF'][i % 3] }); }
        while (estrellas.length && estrellas[0].x < mundo - 20) estrellas.shift();
        while (estrellas.length < 5) estrellas.push({ x: (estrellas.length ? estrellas[estrellas.length - 1].x : mundo + W) + 200 + Math.random() * 160, ok: false });
        const np = Math.floor(mundo / 600); if (np !== pap) { pap = np; nota(660, 0.08); }
      }
      c.fillStyle = '#A9713B'; c.fillRect(0, 0, W, H); for (let i = 0; i < 12; i++) { c.fillStyle = '#946130'; c.fillRect(0, 48 + i * 38, W, 2); }
      // hojas de papel que pasan (cada 600 px cambia el color)
      for (let k = Math.floor(mundo / 600) - 1; k <= Math.floor((mundo + W) / 600) + 1; k++) { const x0 = k * 600 - mundo; c.fillStyle = INK; c.fillRect(x0, PT - 4, 600, PB - PT + 8); c.fillStyle = PAP[((k % 4) + 4) % 4]; c.fillRect(x0 + 3, PT, 594, PB - PT); }
      // línea punteada a cortar
      for (let x = 0; x < W; x += 4) { if (Math.floor((x + mundo) / 10) % 2) continue; const y = lineaY(x + mundo); c.fillStyle = '#5B4B8A'; c.fillRect(x, y - 1.5, 4, 3); }
      // lo ya cortado
      for (const r of rastro) { const x = r.x - mundo; c.fillStyle = r.ok ? '#FFFFFF' : '#E53935'; c.fillRect(x - 1, r.y - 1.5, 3, 3); }
      for (const s2 of estrellas) { if (s2.ok) continue; const x = s2.x - mundo, y = lineaY(s2.x), p2 = 1 + 0.15 * Math.sin(now / 150); c.fillStyle = INK; c.fillRect(x - 9 * p2, y - 3 * p2, 18 * p2, 6 * p2); c.fillRect(x - 3 * p2, y - 9 * p2, 6 * p2, 18 * p2); c.fillStyle = '#FFC300'; c.fillRect(x - 7 * p2, y - 2 * p2, 14 * p2, 4 * p2); c.fillRect(x - 2 * p2, y - 7 * p2, 4 * p2, 14 * p2); }
      for (const ch of chispas) { ch.x += ch.vx * dt; ch.y += ch.vy * dt; ch.v -= dt; c.fillStyle = ch.col; c.fillRect(ch.x - 2, ch.y - 2, 4, 4); } chispas = chispas.filter(ch => ch.v > 0);
      // la tijera
      const ab = Math.floor(now / 90) % 2 ? 6 : 2, tx = SX, ty = sy;
      c.fillStyle = INK; c.fillRect(tx - 2, ty - ab - 3, 26, 4); c.fillRect(tx - 2, ty + ab - 1, 26, 4);
      c.fillStyle = '#CFD8DC'; c.fillRect(tx, ty - ab - 2, 22, 2); c.fillRect(tx, ty + ab, 22, 2);
      c.fillStyle = INK; c.fillRect(tx - 22, ty - 14, 18, 12); c.fillRect(tx - 22, ty + 2, 18, 12); c.fillStyle = '#E53935'; c.fillRect(tx - 20, ty - 12, 14, 8); c.fillStyle = '#2F80ED'; c.fillRect(tx - 20, ty + 4, 14, 8);
      c.fillStyle = '#FFD6E8'; c.fillRect(tx - 16, ty - 10, 6, 4); c.fillRect(tx - 16, ty + 6, 6, 4); c.fillStyle = '#FFC300'; c.fillRect(tx - 3, ty - 2, 4, 4);
      c.fillStyle = INK; c.fillRect(0, 0, W, 44); c.fillStyle = '#FF3D7F'; c.fillRect(0, 0, W, 40); T(c, '✂️ ' + Math.floor(cm) + ' cm', 12, 21, 12, '#FFFFFF', 'left'); T(c, '♥'.repeat(Math.max(0, vidas)), W - 12, 21, 14, '#FFFFFF', 'right');
      if (estado === 'juega' && rasgo > 0.05) T(c, '¡OJO, TE SALISTE!', W / 2, 62, 9, '#E53935');
      if (flash && (flash.v -= dt) > 0) { c.fillStyle = flash.col; c.fillRect(0, 44, W, H); }
      if (estado === 'espera') { velo(c, W, H); T(c, 'TIJERITAS', W / 2, 180, 24, AMA); T(c, 'DESLIZÁ ARRIBA Y ABAJO', W / 2, 232, 8, '#FFFFFF'); T(c, 'Y CORTÁ JUSTO SOBRE LA LÍNEA', W / 2, 252, 8, '#FFFFFF'); T(c, 'LAS ESTRELLAS DAN +5 CM', W / 2, 272, 8, '#FFFFFF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 320, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.n + ' CM', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- ¡FICHAS DEL ARCADE! (día 30): tocá la maquinita que se prende en verde; si se prende en rojo, no la toques ---------- */
  function fichasJ() {
    const J = abrir('🕹️ ¡Fichas del arcade!', 'fichas', 480), { c, W, H } = J, me = yo(), cab = cabeza(me.L, me.acc, 30);
    const MC = ['#FF3D7F', '#2F80ED', '#FF9F1C', '#9B51E0', '#00A890', '#E53935', '#5C6BC0', '#D81B60', '#00897B'], CX = i => 14 + (i % 3) * 114, CY = i => 92 + Math.floor(i / 3) * 112;
    let maq, pts, vidas, gen, estado, muerto = 0, fin = null, msg, foco = 4;
    function empezar() { maq = Array.from({ length: 9 }, () => ({ v: 0, mala: false, ok: 0 })); pts = 0; vidas = 3; gen = 0.4; estado = 'espera'; fin = null; msg = null; }
    const pintaInfo = () => { const r = recDe('fichas'); J.info.textContent = `Tocá las maquinitas verdes antes de que se apaguen. ¡Las rojas no! · Récord: ${r ? r + ' fichas' : '—'}`; };
    function terminar() { estado = 'fin'; muerto = performance.now(); const r = record('fichas', pts); fin = { n: pts, ...r }; pintaInfo(); if (r.mejor) sube(); else pierde(); }
    const falla = t => { vidas--; pierde(); msg = { t, v: 0.8, col: ROSA }; if (vidas <= 0) terminar(); };
    function tocar(i) { const q = maq[i]; if (q.v <= 0) return; q.v = 0; if (q.mala) return falla('¡ESA NO!'); pts++; q.ok = 0.35; nota(520 + (pts % 8) * 70, 0.1); if (pts % 10 === 0) { sube(); msg = { t: '¡' + pts + ' FICHAS!', v: 0.9, col: AMA }; } }
    J.jugando = () => estado === 'juega'; J.tapSiempre = true;
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 800) empezar(); return; } if (estado === 'espera') { estado = 'juega'; return; }
      if (J._esp) return tocar(foco); const [x, y] = J.pos(e), i = maq.findIndex((_, k) => x >= CX(k) - 4 && x <= CX(k) + 108 && y >= CY(k) - 4 && y <= CY(k) + 106); if (i >= 0) { foco = i; tocar(i); } };
    const kd = e => { if (!J.sigue()) return removeEventListener('keydown', kd); if (estado !== 'juega' || e.repeat) return; const f = foco; if (e.key === 'ArrowLeft' && f % 3) foco--; if (e.key === 'ArrowRight' && f % 3 < 2) foco++; if (e.key === 'ArrowUp' && f > 2) foco -= 3; if (e.key === 'ArrowDown' && f < 6) foco += 3; if (foco !== f) J._tec = true; }; addEventListener('keydown', kd);
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now;
      if (estado === 'juega') { gen -= dt; const dura = Math.max(0.85, 1.9 - pts * 0.02);
        if (gen <= 0) { const l = maq.filter(q => q.v <= 0 && q.ok <= 0); if (l.length) { const q = l[Math.floor(Math.random() * l.length)]; q.v = q.d = dura; q.mala = pts > 3 && Math.random() < 0.26; } gen = Math.max(0.34, 0.95 - pts * 0.012); }
        for (const q of maq) { q.ok = Math.max(0, q.ok - dt); if (q.v > 0 && (q.v -= dt) <= 0 && !q.mala) { falla('¡SE APAGÓ!'); if (estado === 'fin') break; } } }
      c.fillStyle = '#1B1035'; c.fillRect(0, 0, W, H); for (let i = 0; i < W; i += 40) for (let j = 40; j < H; j += 40) if ((i + j) / 40 % 2) { c.fillStyle = '#23153F'; c.fillRect(i, j, 40, 40); }
      T(c, 'ARCADE', W / 2, 66, 16, Math.floor(now / 350) % 2 ? ROSA : CIAN);
      maq.forEach((q, i) => { const x = CX(i), y = CY(i), on = q.v > 0, sal = q.ok > 0 ? -5 : 0; c.fillStyle = INK; c.fillRect(x, y + sal, 104, 100); c.fillStyle = MC[i]; c.fillRect(x + 4, y + 4 + sal, 96, 92); c.fillStyle = INK; c.fillRect(x + 12, y + 18 + sal, 80, 48);
        c.fillStyle = on ? (q.mala ? '#FF1744' : '#00E676') : q.ok > 0 ? AMA : '#2A3350'; c.fillRect(x + 15, y + 21 + sal, 74, 42); c.fillStyle = '#FFFFFF'; c.fillRect(x + 30, y + 8 + sal, 44, 5);
        if (on) { const cx = x + 52, cy = y + 42; c.fillStyle = q.mala ? '#FFFFFF' : INK; if (q.mala) for (let k = -3; k <= 3; k++) { c.fillRect(cx + k * 4 - 3, cy + k * 4 - 3, 6, 6); c.fillRect(cx - k * 4 - 3, cy + k * 4 - 3, 6, 6); } else { c.fillRect(cx - 12, cy - 12, 24, 24); c.fillStyle = AMA; c.fillRect(cx - 9, cy - 9, 18, 18); c.fillStyle = '#E0A100'; c.fillRect(cx - 2, cy - 5, 4, 10); } c.fillStyle = INK; c.fillRect(x + 12, y + 68, 80, 4); c.fillStyle = '#FFFFFF'; c.fillRect(x + 12, y + 68, 80 * q.v / q.d, 4); }
        c.fillStyle = INK; c.fillRect(x + 14, y + 76 + sal, 76, 14); c.fillStyle = '#E53935'; c.fillRect(x + 22, y + 72 + sal, 8, 12); c.fillStyle = AMA; c.fillRect(x + 56, y + 80 + sal, 8, 6); c.fillStyle = CIAN; c.fillRect(x + 72, y + 80 + sal, 8, 6);
        if (J._tec && foco === i) { c.strokeStyle = '#FFFFFF'; c.lineWidth = 4; c.strokeRect(x - 1, y - 1, 106, 102); } });
      c.fillStyle = (me.L && me.L.s) || ROSA; c.fillRect(W / 2 - 18, H - 24, 36, 24); c.drawImage(cab, W / 2 - 24, H - 66 + (Math.floor(now / 300) % 2) * 2, 48, 48);
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, '🪙 ' + pts, 12, 19, 12, '#FFFFFF', 'left'); T(c, '❤'.repeat(Math.max(0, vidas)), W - 12, 19, 12, ROSA, 'right');
      if (msg && (msg.v -= dt) > 0) T(c, msg.t, W / 2, 250, 16, msg.col);
      if (estado === 'espera') { velo(c, W, H); T(c, '¡FICHAS', W / 2, 140, 22, AMA); T(c, 'DEL ARCADE!', W / 2, 176, 22, AMA); T(c, 'TOCÁ LAS VERDES', W / 2, 232, 10, VERDE); T(c, 'LAS ROJAS NO', W / 2, 258, 10, '#FF5A7A'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 326, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.n + ' FICHAS', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- BOLOS DE GATOS (día 31, gatos bola): primer toque elige el lugar, segundo toque la dirección; el gato bola rueda y voltea los bolos ---------- */
  function bolosJ() {
    const J = abrir('🎳 Bolos de gatos', 'bolos', 480), { c, W, H } = J, me = yo(), cab = cabeza(me.L, me.acc, 30);
    const COL = [['#F5A142', '#D9731F', '#FFE3BD'], ['#9AA5B1', '#66727F', '#E6EAEE'], ['#3A3645', '#22202B', '#6A6478'], ['#FFFFFF', '#F2B36B', '#FFF1DC'], ['#E9C896', '#8A5A3B', '#FFF4DF']], IZ = 46, DE = W - 46, SY = H - 96, RB = 21;
    let pinos, b, pts, vidas, tiros, estado, muerto = 0, fin = null, msg, ang = 0, t0 = 0, espera = 0, col = 0;
    const armar = () => { pinos = []; for (let f = 0; f < 4; f++) for (let k = 0; k <= f; k++) pinos.push({ x: W / 2 + (k - f / 2) * 44, y: 190 - f * 32, vx: 0, vy: 0, cae: 0 }); b = { x: W / 2, y: SY, vx: 0, vy: 0, g: 0 }; estado = 'lugar'; t0 = performance.now(); col = tiros % COL.length; };
    function empezar() { pts = 0; vidas = 3; tiros = 0; fin = null; msg = null; armar(); estado = 'espera'; }
    const pintaInfo = () => { const r = recDe('bolos'); J.info.textContent = `Un toque elige el lugar y otro la dirección. Si volteás menos de 5, perdés una vida · Récord: ${r ? r + ' bolos' : '—'}`; };
    function terminar() { estado = 'fin'; muerto = performance.now(); const r = record('bolos', pts); fin = { n: pts, ...r }; pintaInfo(); if (r.mejor) sube(); else pierde(); }
    J.jugando = () => estado !== 'espera' && estado !== 'fin'; J.tapSiempre = true;
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); const a = performance.now(); if (estado === 'fin') { if (a - muerto > 800) empezar(); return; } if (estado === 'espera') { estado = 'lugar'; t0 = a; return; }
      if (estado === 'lugar') { estado = 'angulo'; t0 = a; nota(440, 0.08); } else if (estado === 'angulo') { estado = 'rueda'; const v = 430; b.vx = Math.sin(ang) * v; b.vy = -Math.cos(ang) * v; espera = 0; nota(660, 0.12); } };
    const golpe = (p, vx, vy) => { if (p.cae) return; p.cae = 0.001; p.vx = vx; p.vy = vy; nota(300 + Math.random() * 300, 0.06, 'square', 0.05); };
    function paso(dt) { const rit = 1 + Math.min(1.2, tiros * 0.06), t = (performance.now() - t0) / 1000;
      if (estado === 'lugar') b.x = W / 2 + Math.sin(t * 2.1 * rit) * (DE - IZ - 2 * RB) / 2; if (estado === 'angulo') ang = Math.sin(t * 2.6 * rit) * 0.42;
      if (estado !== 'rueda') return; b.x += b.vx * dt; b.y += b.vy * dt; b.g += dt * 14; if (b.x < IZ + RB || b.x > DE - RB) { b.x = Math.max(IZ + RB, Math.min(DE - RB, b.x)); b.vx *= -0.7; nota(180, 0.06); }
      for (const p of pinos) { if (!p.cae) { const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy); if (d < RB + 10) { const n = d || 1; golpe(p, dx / n * 260 + b.vx * 0.3, dy / n * 200 - 120); b.vx -= dx / n * 34; } }
        else { p.cae += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96; if (p.cae < 0.45) for (const q of pinos) if (!q.cae && Math.hypot(q.x - p.x, q.y - p.y) < 21) golpe(q, (q.x - p.x) * 9 + p.vx * 0.4, (q.y - p.y) * 6 + p.vy * 0.4); } }
      if (b.y < 50) { espera += dt; if (espera > 0.75) { const n = pinos.filter(p => p.cae).length; pts += n; tiros++; if (n === 10) { sube(); vidas = Math.min(3, vidas + 1); msg = { t: '¡MIAUUU! ¡PLENO!', v: 1.3, col: AMA }; } else if (n < 5) { vidas--; pierde(); msg = { t: n ? '¡SOLO ' + n + '!' : '¡NINGUNO!', v: 1.1, col: ROSA }; if (vidas <= 0) return terminar(); } else msg = { t: '+' + n, v: 1, col: '#FFFFFF' }; armar(); } } }
    function gato(x, y, r, g, [P, O, C]) { const z = r / 10.5; c.save(); c.translate(x, y); if (g) c.rotate(Math.floor(g * 2) / 2); else { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0, r, r, r * 0.25, 0, 0, 7); c.fill(); } c.scale(z, z); const R = (a, d, w, h, q) => { c.fillStyle = q; c.fillRect(a, d, w, h); };
      for (const m of [0, 1]) for (let j = 0; j < 7; j++) R(m ? 8 - j : -9, -14 + j, j + 1, 1.5, j > 2 && j < 6 ? '#FF9DB5' : INK);
      for (let yy = -10; yy <= 10; yy++) { const w = Math.round(Math.sqrt(112 - yy * yy)); R(-w, yy, 2 * w, 1.5, INK); if (Math.abs(yy) < 10) { const w2 = Math.round(Math.sqrt(90 - yy * yy) || 0); R(-w2, yy, 2 * w2, 1.5, P); if (yy > 3) R(-Math.round(w2 * 0.6), yy, Math.round(w2 * 1.2), 1.5, C); } }
      for (const q of [-4, -0.7, 2.6]) R(q, -8, 1.4, 3, O); const oj = P === '#3A3645' ? AMA : INK; R(-6, -3, 3, 4, oj); R(3, -3, 3, 4, oj); R(-5.6, -2.7, 1.2, 1.2, '#FFFFFF'); R(3.4, -2.7, 1.2, 1.2, '#FFFFFF'); R(-1, 0.5, 2, 1.2, '#FF6F91'); R(-3, 1.7, 1, 1, INK); R(-2, 2.5, 1.6, 1, INK); R(0.4, 2.5, 1.6, 1, INK); R(2, 1.7, 1, 1, INK); c.restore(); }
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; if (J.jugando()) { paso(dt / 2); if (J.jugando()) paso(dt / 2); }
      c.fillStyle = '#3E2A5C'; c.fillRect(0, 0, W, H); for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? '#E8B56D' : '#DDA65B'; c.fillRect(IZ + k * (DE - IZ) / 8, 40, (DE - IZ) / 8 + 1, H - 40); } c.fillStyle = INK; c.fillRect(IZ - 8, 40, 8, H); c.fillRect(DE, 40, 8, H); c.fillStyle = '#2B1B4A'; c.fillRect(IZ, 40, DE - IZ, 22);
      c.fillStyle = '#A86F2D'; for (let k = -2; k <= 2; k++) { c.fillRect(W / 2 + k * 38 - 4, 290 + Math.abs(k) * 12, 8, 12); } c.fillRect(IZ, SY + 34, DE - IZ, 4);
      for (let k = 0; k < 4; k++) { const y = 110 + k * 92; gato(21, y + Math.sin(now / 300 + k) * 2, 14, 0, COL[(k + 1) % 5]); gato(W - 21, y + 40 + Math.cos(now / 280 + k) * 2, 14, 0, COL[(k + 3) % 5]); }
      for (const p of pinos.slice().sort((a, d) => a.y - d.y)) { if (p.cae > 0.8) continue; c.save(); c.translate(p.x, p.y); if (p.cae) { c.globalAlpha = 1 - p.cae / 0.8; c.rotate(p.cae * 7 * (p.vx < 0 ? -1 : 1)); } else { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(-9, 11, 18, 5); }
        c.fillStyle = INK; c.fillRect(-9, -8, 18, 24); c.fillRect(-6, -24, 12, 18); c.fillStyle = '#FFFFFF'; c.fillRect(-7, -6, 14, 20); c.fillRect(-4, -22, 8, 16); c.fillStyle = '#E53935'; c.fillRect(-4, -12, 8, 3); c.fillRect(-4, -7, 8, 2); c.restore(); }
      if (estado === 'angulo') { c.fillStyle = '#FFFFFF'; for (let k = 1; k < 9; k++) { const q = 30 + k * 17; c.fillRect(b.x + Math.sin(ang) * q - 4, b.y - Math.cos(ang) * q - 4, 8, 8); } }
      if (b.y > 44) gato(b.x, b.y, RB, estado === 'rueda' ? b.g : 0, COL[col]);
      c.fillStyle = (me.L && me.L.s) || ROSA; c.fillRect(W / 2 - 16, H - 18, 32, 18); c.drawImage(cab, W / 2 - 20, H - 54, 40, 40);
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, '🎳 ' + pts, 12, 19, 12, '#FFFFFF', 'left'); T(c, '❤'.repeat(Math.max(0, vidas)), W - 12, 19, 12, ROSA, 'right');
      if (msg && (msg.v -= dt) > 0) T(c, msg.t, W / 2, 250, 16, msg.col);
      if (estado === 'espera') { velo(c, W, H); T(c, 'BOLOS', W / 2, 136, 26, AMA); T(c, 'DE GATOS', W / 2, 176, 22, AMA); T(c, '1° TOQUE: EL LUGAR', W / 2, 228, 9, '#FFFFFF'); T(c, '2° TOQUE: LA DIRECCIÓN', W / 2, 252, 9, '#FFFFFF'); T(c, 'VOLTEÁ 5 O MÁS', W / 2, 276, 9, '#FFFFFF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 330, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.n + ' BOLOS', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- ¡BAILÁ CON LOS PERRITOS! (día 29, fiesta con perros bailarines): caen huesitos por dos carriles; tocá el lado correcto cuando pasan por la línea ---------- */
  function perrosJ() {
    const J = abrir('🐶 ¡Bailá con los perritos!', 'perros', 480), { c, W, H } = J, me = yo(), cab = cabeza(me.L, me.acc, 30);
    const LY = H - 120, CX = [W * 0.27, W * 0.73], PC = [['#A0522D', '#6B3410'], ['#E0B45C', '#A0722D']];
    let notas, vel, gen, pts, vidas, combo, estado, muerto = 0, fin = null, msg, t0 = performance.now(), paso = [0, 0];
    function empezar() { notas = []; vel = 150; gen = 0.6; pts = 0; vidas = 3; combo = 0; estado = 'espera'; fin = null; msg = null; }
    const pintaInfo = () => { const r = recDe('perros'); J.info.textContent = `Tocá a la izquierda o a la derecha cuando el huesito pasa por la línea · Récord: ${r ? r + ' pasos' : '—'}`; };
    function terminar() { estado = 'fin'; muerto = performance.now(); const r = record('perros', pts); fin = { n: pts, ...r }; pintaInfo(); if (r.mejor) sube(); else pierde(); }
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 800) empezar(); return; } if (estado === 'espera') { estado = 'juega'; return; }
      const [x] = J.pos(e), lado = x < W / 2 ? 0 : 1;
      let best = null; for (const n of notas) if (!n.ok && n.l === lado && Math.abs(n.y - LY) < 46 && (!best || Math.abs(n.y - LY) < Math.abs(best.y - LY))) best = n;
      if (best) { best.ok = true; pts++; combo++; paso[lado] = 0.3; nota(lado ? 660 : 523, 0.1); if (combo % 10 === 0) { sube(); msg = { t: '¡GUAU! x' + combo, v: 0.9, col: AMA }; } }
      else { combo = 0; vidas--; pierde(); msg = { t: '¡FUERA DE RITMO!', v: 0.8, col: ROSA }; if (vidas <= 0) terminar(); } };
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; const t = now - t0;
      if (estado === 'juega') { gen -= dt; if (gen <= 0) { notas.push({ l: Math.random() < 0.5 ? 0 : 1, y: -20, ok: false }); gen = Math.max(0.32, 0.8 - pts * 0.01); vel = Math.min(320, 150 + pts * 3); }
        for (const n of notas) n.y += vel * dt;
        for (const n of notas) if (!n.ok && !n.miss && n.y > LY + 46) { n.miss = true; combo = 0; vidas--; pierde(); msg = { t: '¡SE TE PASÓ!', v: 0.8, col: ROSA }; if (vidas <= 0) { terminar(); break; } }
        notas = notas.filter(n => n.y < H + 30 && !n.ok); paso[0] = Math.max(0, paso[0] - dt); paso[1] = Math.max(0, paso[1] - dt); }
      // pista de baile
      for (let i = 0; i < W; i += 40) for (let j = 40; j < H; j += 40) { const k = (Math.floor(i / 40) * 3 + Math.floor(j / 40) * 5 + Math.floor(t / 400)) % 6; c.fillStyle = k === 0 ? ['#FF3D7F', '#FFE14D', '#00C2A8'][Math.floor(i / 40) % 3] : ((i + j) / 40) % 2 ? '#2B1B4A' : '#3A2766'; c.fillRect(i, j, 40, 40); }
      for (let l = 0; l < 2; l++) { c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(CX[l] - 40, 40, 80, H); }
      c.fillStyle = '#FFFFFF'; c.fillRect(20, LY - 3, W - 40, 6); for (let l = 0; l < 2; l++) { c.strokeStyle = paso[l] ? AMA : '#FFFFFF'; c.lineWidth = 4; c.strokeRect(CX[l] - 34, LY - 24, 68, 48); }
      // huesitos
      for (const n of notas) { const x = CX[n.l], y = n.y; c.fillStyle = INK; c.fillRect(x - 24, y - 8, 48, 16); c.fillStyle = '#FFF8E1'; c.fillRect(x - 20, y - 5, 40, 10); c.fillRect(x - 26, y - 12, 12, 10); c.fillRect(x - 26, y + 2, 12, 10); c.fillRect(x + 14, y - 12, 12, 10); c.fillRect(x + 14, y + 2, 12, 10); }
      // perritos bailando a los costados y tu pixelito al medio
      for (let l = 0; l < 2; l++) { const [cc, oo] = PC[l], x = l ? W - 50 : 10, f = Math.floor(t / 250 + l) % 2, up = paso[l] > 0, y = H - 70 - (up ? 10 : 0);
        c.fillStyle = oo; c.fillRect(x + 8, y + 44, 8, 16); c.fillRect(x + 24, y + 44, 8, 16); c.fillStyle = cc; c.fillRect(x + 4, y + 18, 32, 28); c.fillRect(x + 2, y, 36, 22);
        c.fillStyle = oo; c.fillRect(x - 4, y + 2, 8, 16); c.fillRect(x + 36, y + 2, 8, 16); c.fillStyle = INK; c.fillRect(x + 10, y + 8, 5, 5); c.fillRect(x + 25, y + 8, 5, 5); c.fillRect(x + 16, y + 15, 8, 4);
        c.fillStyle = cc; c.fillRect(f || up ? x - 8 : x + 40, y + 20, 8, 10); }
      const px = W / 2, py = H - 24, f2 = Math.floor(t / 300) % 2; c.fillStyle = (me.L && me.L.s) || ROSA; c.fillRect(px - 18, py - 40, 36, 40); c.drawImage(cab, px - 24, py - 88 - f2 * 4, 48, 48);
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, '🐶 ' + pts, 12, 19, 12, '#FFFFFF', 'left'); T(c, '❤'.repeat(Math.max(0, vidas)), W - 12, 19, 12, ROSA, 'right');
      if (msg && (msg.v -= dt) > 0) T(c, msg.t, W / 2, 80, 13, msg.col);
      if (estado === 'espera') { velo(c, W, H); T(c, '¡BAILÁ CON', W / 2, 140, 20, AMA); T(c, 'LOS PERRITOS!', W / 2, 176, 20, AMA); T(c, 'TOCÁ IZQUIERDA O DERECHA', W / 2, 228, 8, '#FFFFFF'); T(c, 'CUANDO EL HUESITO', W / 2, 248, 8, '#FFFFFF'); T(c, 'PASA POR LA LÍNEA', W / 2, 268, 8, '#FFFFFF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 326, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.n + ' PASOS', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- ¡MEMORIA DEL MUSEO! (día 28, museo con monumento): los cuadros se iluminan en orden; repetí la secuencia, cada vez más larga ---------- */
  function museoJ() {
    const J = abrir('🖼️ ¡Memoria del museo!', 'museo', 480), { c, W, H } = J, me = yo(), cab = cabeza(me.L, me.acc, 30);
    const COL = ['#E53935', '#1E88E5', '#43A047', '#FFB300'], NOTA = [330, 392, 494, 587];
    const CW = (W - 60) / 2, CH = 96, CX = [20, 40 + CW], CY = [100, 214];
    let sec, paso, fase, tf, luz, pts, vidas, estado, muerto = 0, fin = null, msg, t0 = performance.now();
    function cuadro(i) { return [CX[i % 2], CY[Math.floor(i / 2)]]; }
    function nuevaRonda() { sec.push(Math.floor(Math.random() * 4)); paso = 0; fase = 'muestra'; tf = 0.7; luz = -1; }
    function empezar() { sec = []; pts = 0; vidas = 3; estado = 'espera'; fin = null; msg = null; fase = 'quieto'; luz = -1; }
    const pintaInfo = () => { const r = recDe('museo'); J.info.textContent = `Mirá qué cuadros se iluminan y tocalos en el mismo orden · Récord: ${r ? r + ' rondas' : '—'}`; };
    function terminar() { estado = 'fin'; muerto = performance.now(); const r = record('museo', pts); fin = { n: pts, ...r }; pintaInfo(); if (r.mejor) sube(); else pierde(); }
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 800) empezar(); return; } if (estado === 'espera') { estado = 'juega'; nuevaRonda(); return; }
      if (fase !== 'toca') return; const [x, y] = J.pos(e);
      let k = -1; for (let i = 0; i < 4; i++) { const [cx, cy] = cuadro(i); if (x >= cx && x <= cx + CW && y >= cy && y <= cy + CH) k = i; } if (k < 0) return;
      luz = k; tf = 0.25; nota(NOTA[k], 0.12);
      if (k !== sec[paso]) { vidas--; pierde(); msg = { t: '¡ESE NO ERA!', v: 1, col: ROSA }; if (vidas <= 0) { terminar(); return; } paso = 0; fase = 'muestra'; tf = 1.1; luz = -1; return; }
      paso++; if (paso >= sec.length) { pts++; sube(); msg = { t: '¡MUY BIEN!', v: 0.8, col: VERDE }; fase = 'pausa'; tf = 0.9; } };
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; const t = now - t0;
      if (estado === 'juega') { tf -= dt;
        if (fase === 'muestra' && tf <= 0) { if (luz >= 0) { luz = -1; tf = Math.max(0.12, 0.25 - pts * 0.01); paso++; if (paso >= sec.length) { paso = 0; fase = 'toca'; } } else { luz = sec[paso]; nota(NOTA[luz], 0.15); tf = Math.max(0.3, 0.55 - pts * 0.02); } }
        else if (fase === 'toca' && luz >= 0 && tf <= 0) luz = -1;
        else if (fase === 'pausa' && tf <= 0) nuevaRonda(); }
      // sala del museo
      c.fillStyle = '#F5E6C8'; c.fillRect(0, 0, W, H); for (let i = 0; i < W; i += 40) { c.fillStyle = '#EAD7B0'; c.fillRect(i, 40, 6, H * 0.72); }
      for (let i = 0; i < W; i += 32) for (let j = H - 110; j < H; j += 32) { c.fillStyle = ((i + j) / 32) % 2 ? '#ECEFF1' : '#CFD8DC'; c.fillRect(i, j, 32, 32); }
      T(c, 'MUSEO', W / 2, 66, 14, '#5D3A00');
      for (let i = 0; i < 4; i++) { const [cx, cy] = cuadro(i), on = luz === i;
        c.fillStyle = '#B8860B'; c.fillRect(cx - 6, cy - 6, CW + 12, CH + 12); c.fillStyle = on ? '#FFF59D' : '#FFD54F'; c.fillRect(cx - 3, cy - 3, CW + 6, CH + 6);
        c.fillStyle = on ? COL[i] : '#FFFDF5'; c.fillRect(cx, cy, CW, CH);
        c.fillStyle = on ? '#FFFFFF' : COL[i];
        if (i === 0) { c.fillRect(cx + CW / 2 - 24, cy + CH / 2 - 22, 44, 44); }
        else if (i === 1) { c.beginPath(); c.arc(cx + CW / 2, cy + CH / 2, 28, 0, 6.29); c.fill(); }
        else if (i === 2) { c.beginPath(); c.moveTo(cx + CW / 2, cy + 22); c.lineTo(cx + CW / 2 + 32, cy + CH - 22); c.lineTo(cx + CW / 2 - 32, cy + CH - 22); c.fill(); }
        else { for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * 2 * Math.PI / 5; c.fillRect(cx + CW / 2 + Math.cos(a) * 24 - 7, cy + CH / 2 + Math.sin(a) * 24 - 7, 14, 14); } c.fillRect(cx + CW / 2 - 10, cy + CH / 2 - 10, 20, 20); }
        if (on) { c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(cx - 10, cy - 10, CW + 20, CH + 20); } }
      // tu pixelito de guía
      const px = W / 2, py = H - 22, f = Math.floor(t / 300) % 2;
      c.fillStyle = (me.L && me.L.s) || ROSA; c.fillRect(px - 18, py - 40, 36, 40); c.drawImage(cab, px - 24, py - 88 - f * 3, 48, 48);
      if (estado === 'juega') T(c, fase === 'muestra' ? 'MIRÁ...' : fase === 'toca' ? '¡TU TURNO! ' + paso + '/' + sec.length : '', W / 2, CY[1] + CH + 24, 10, fase === 'toca' ? AMA : '#FFFFFF');
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, '🖼️ ' + pts, 12, 19, 12, '#FFFFFF', 'left'); T(c, '❤'.repeat(Math.max(0, vidas)), W - 12, 19, 12, ROSA, 'right');
      if (msg && (msg.v -= dt) > 0) T(c, msg.t, W / 2, 100, 14, msg.col);
      if (estado === 'espera') { velo(c, W, H); T(c, '¡MEMORIA', W / 2, 150, 22, AMA); T(c, 'DEL MUSEO!', W / 2, 186, 22, AMA); T(c, 'LOS CUADROS SE ILUMINAN', W / 2, 232, 8, '#FFFFFF'); T(c, 'TOCALOS EN EL MISMO ORDEN', W / 2, 252, 8, '#FFFFFF'); T(c, 'CADA RONDA SUMA UNO MÁS', W / 2, 272, 8, '#FFFFFF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 330, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.n + ' RONDAS', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- ¡ESTATUA! (día 27, estatua gigante): mantené apretado para caminar hasta la estatua; cuando grita "¡ESTATUA!", quedate quieto ---------- */
  function estatuaJ() {
    const J = abrir('🗿 ¡Estatua!', 'estatua', 480), { c, W, H } = J, me = yo(), cab = cabeza(me.L, me.acc, 30);
    let pos, mira, tf, pts, vidas, estado, muerto = 0, fin = null, apreta = false, msg, aviso, desde = 0, t0 = performance.now();
    const META = 1;
    function ronda() { pos = 0; mira = false; tf = 1.2 + Math.random() * 1.6; aviso = 0; }
    function empezar() { pts = 0; vidas = 3; estado = 'espera'; fin = null; msg = null; ronda(); }
    const pintaInfo = () => { const r = recDe('estatua'); J.info.textContent = `Mantené apretado (o la flecha →) para caminar; cuando grita ¡ESTATUA!, soltá · Récord: ${r ? r + ' estatuas' : '—'}`; };
    function terminar() { estado = 'fin'; muerto = performance.now(); const r = record('estatua', pts); fin = { n: pts, ...r }; pintaInfo(); if (r.mejor) sube(); else pierde(); }
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 800) empezar(); return; } if (estado === 'espera') estado = 'juega'; apreta = true; };
    J.cv.onpointerup = J.cv.onpointercancel = () => { apreta = false; };
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; const t = now - t0;
      const camina = (apreta || J.teclas.has('ArrowRight')) && estado === 'juega';
      if (estado === 'juega') {
        tf -= dt;
        if (!mira && tf < 0.35 && !aviso) { aviso = 1; nota(440, 0.08); }
        if (tf <= 0) { mira = !mira; aviso = 0; tf = mira ? 0.9 + Math.random() * 1.1 : Math.max(0.5, 1.6 - pts * 0.08) + Math.random() * 1.4; if (mira) { nota(220, 0.15); desde = 0; } }
        if (mira) desde += dt;
        if (camina) { pos += dt * (0.22 + pts * 0.015);
          if (mira && desde > 0.22) { vidas--; pierde(); msg = { t: '¡TE MOVISTE!', v: 0.9 }; pos = Math.max(0, pos - 0.3); mira = false; tf = 1.2; apreta = false; if (vidas <= 0) terminar(); } }
        if (pos >= META) { pts++; sube(); msg = { t: '¡LLEGASTE!', v: 0.8 }; ronda(); }
      }
      // plaza
      c.fillStyle = '#90CAF9'; c.fillRect(0, 0, W, H); for (let i = 0; i < W; i += 30) for (let j = H * 0.55; j < H; j += 30) { c.fillStyle = ((i + j) / 30) % 2 ? '#E0D6C2' : '#D2C6AE'; c.fillRect(i, j, 30, 30); }
      // estatua dorada (guardián) arriba
      const gx = W / 2, gy = 230; c.fillStyle = '#9E9E9E'; c.fillRect(gx - 70, gy + 60, 140, 40); c.fillStyle = '#FFC300'; c.fillRect(gx - 40, gy + 72, 80, 16);
      c.fillStyle = '#E0A100'; c.fillRect(gx - 30, gy - 60, 60, 60); c.fillRect(gx - 36, gy, 72, 60); c.fillStyle = '#FFE082'; c.fillRect(gx - 26, gy - 56, 20, 8);
      if (mira) { c.fillStyle = INK; c.fillRect(gx - 18, gy - 40, 10, 10); c.fillRect(gx + 8, gy - 40, 10, 10); c.fillStyle = ROSA; c.fillRect(gx - 12, gy - 16, 24, 6); }
      else { c.fillStyle = '#B8860B'; c.fillRect(gx - 30, gy - 60, 60, 20); }
      if (mira) T(c, '¡ESTATUA!', W / 2, 110, 22, ROSA); else if (aviso) T(c, '¡OJO!', W / 2, 110, 16, AMA);
      // vos caminando desde abajo
      const py = H - 70 - pos * (H - 70 - (gy + 140)), f = camina ? Math.floor(t / 120) % 2 : 0;
      c.fillStyle = (me.L && me.L.s) || ROSA; c.fillRect(W / 2 - 18, py - 40, 36, 40); c.fillStyle = (me.L && me.L.pa) || '#37474F'; c.fillRect(W / 2 - 16, py, 12, 22 - f * 6); c.fillRect(W / 2 + 4, py, 12, 16 + f * 6); c.drawImage(cab, W / 2 - 24, py - 88, 48, 48);
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, '🗿 ' + pts, 12, 19, 12, '#FFFFFF', 'left'); T(c, '❤'.repeat(Math.max(0, vidas)), W - 12, 19, 12, ROSA, 'right');
      if (msg && (msg.v -= dt) > 0) T(c, msg.t, W / 2, H / 2 + 40, 18, msg.t === '¡LLEGASTE!' ? VERDE : ROSA);
      if (estado === 'espera') { velo(c, W, H); T(c, '¡ESTATUA!', W / 2, 160, 24, AMA); T(c, 'MANTENÉ APRETADO PARA CAMINAR', W / 2, 220, 8, '#FFFFFF'); T(c, 'CUANDO GRITA ¡ESTATUA!, SOLTÁ', W / 2, 242, 8, '#FFFFFF'); T(c, 'LLEGÁ HASTA LA ESTATUA DORADA', W / 2, 264, 8, '#FFFFFF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 320, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.n + ' ESTATUAS', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- ¡ESQUIVÁ Y PEGÁ! (día 26, ring de box): el robot avisa con qué guante va a pegar; tocá del otro lado para esquivar y después pegale ---------- */
  function boxeo() {
    const J = abrir('🥊 ¡Esquivá y pegá!', 'box', 480), { c, W, H } = J, me = yo(), cab = cabeza(me.L, me.acc, 30);
    let fase, lado, tf, pts, vidas, estado, muerto = 0, fin = null, yoX, msg, sacude = 0, flashRojo = 0, t0 = performance.now();
    const RY = 190, PY = H - 150;
    function sig() { fase = 'aviso'; lado = Math.random() < 0.5 ? -1 : 1; tf = Math.max(0.45, 1.1 - pts * 0.03); }
    function empezar() { pts = 0; vidas = 3; estado = 'espera'; fin = null; yoX = 0; msg = null; fase = 'quieto'; tf = 1; }
    const pintaInfo = () => { const r = recDe('box'); J.info.textContent = `Tocá del lado contrario al guante que brilla para esquivar, y después tocá rápido para pegar · Récord: ${r ? r + ' golpes' : '—'}`; };
    function terminar() { estado = 'fin'; muerto = performance.now(); const r = record('box', pts); fin = { n: pts, ...r }; pintaInfo(); if (r.mejor) sube(); else pierde(); }
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 800) empezar(); return; } if (estado === 'espera') { estado = 'juega'; sig(); return; }
      const [x] = J.pos(e), toque = x < W / 2 ? -1 : 1;
      if (fase === 'aviso') { if (toque === -lado) { yoX = toque; fase = 'abierto'; tf = Math.max(0.5, 0.9 - pts * 0.02); nota(660, 0.05); } }
      else if (fase === 'abierto') { pts++; sube(); msg = { t: ['¡POW!', '¡PUM!', '¡ZAS!'][pts % 3], v: 0.5 }; sacude = 0.2; fase = 'pausa'; tf = 0.35; } };
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; const t = now - t0;
      if (estado === 'juega') { tf -= dt;
        if (tf <= 0) {
          if (fase === 'aviso') { if (yoX !== -lado) { vidas--; pierde(); msg = { t: '¡AY!', v: 0.6 }; sacude = 0.3; flashRojo = 0.25; if (vidas <= 0) { terminar(); } else { fase = 'pausa'; tf = 0.6; } } }
          else if (fase === 'abierto') { fase = 'pausa'; tf = 0.3; }
          else { yoX = 0; sig(); } } }
      const sx = sacude > 0 ? (Math.random() - 0.5) * 10 : 0; sacude = Math.max(0, sacude - dt);
      // ring
      c.fillStyle = '#1A237E'; c.fillRect(0, 0, W, H); for (let i = 0; i < 8; i++) { c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(i * 70 + Math.sin(t / 900 + i) * 20, 40, 30, H * 0.5); }
      c.fillStyle = '#ECEFF1'; c.fillRect(0, H * 0.55, W, H * 0.45); ['#E53935', '#FFFFFF', '#1E88E5'].forEach((col, j) => { c.fillStyle = col; c.fillRect(0, H * 0.42 + j * 16, W, 5); });
      c.fillStyle = '#E53935'; c.fillRect(8, H * 0.38, 10, H * 0.25); c.fillStyle = '#1E88E5'; c.fillRect(W - 18, H * 0.38, 10, H * 0.25);
      // robot rival
      const rx = W / 2 + sx, golpe = fase === 'pausa' && msg && msg.t === '¡AY!', abierto = fase === 'abierto';
      c.fillStyle = INK; c.fillRect(rx - 52, RY - 72, 104, 84); c.fillStyle = '#B0BEC5'; c.fillRect(rx - 48, RY - 68, 96, 76);
      c.fillStyle = abierto ? AMA : '#00E5FF'; c.fillRect(rx - 30, RY - 46, 20, 20); c.fillRect(rx + 10, RY - 46, 20, 20); c.fillStyle = '#455A64'; c.fillRect(rx - 20, RY - 14, 40, 8);
      c.fillStyle = '#9E9E9E'; c.fillRect(rx - 3, RY - 96, 6, 24); c.fillStyle = Math.floor(t / 300) % 2 ? '#FF3D3D' : AMA; c.fillRect(rx - 8, RY - 104, 16, 12);
      c.fillStyle = '#7E57C2'; c.fillRect(rx - 56, RY + 12, 112, 110);
      for (const sd of [-1, 1]) { const brilla = fase === 'aviso' && lado === sd, ext = (fase === 'pausa' && golpe && lado === sd) ? 60 : 0, gy = RY + 40 + (brilla ? -20 : 0) + ext;
        c.fillStyle = INK; c.fillRect(rx + sd * 84 - 32, gy - 32, 64, 64); c.fillStyle = brilla && Math.floor(t / 120) % 2 ? '#FF8A80' : '#C62828'; c.fillRect(rx + sd * 84 - 28, gy - 28, 56, 56); c.fillStyle = '#FFFFFF'; c.fillRect(rx + sd * 84 - 28, gy + 18, 56, 8);
        if (brilla) T(c, '!', rx + sd * 84, gy - 50, 20, AMA); }
      if (abierto) T(c, '¡AHORA!', W / 2, RY + 160, 16, AMA);
      // tu pixelito, de espaldas
      const px = W / 2 + yoX * 120;
      c.fillStyle = (me.L && me.L.s) || ROSA; c.fillRect(px - 34, PY, 68, 80); c.drawImage(cab, px - 30, PY - 62, 60, 60);
      c.fillStyle = INK; c.fillRect(px - 66, PY + 6, 40, 40); c.fillRect(px + 26, PY + 6, 40, 40); c.fillStyle = '#C62828'; c.fillRect(px - 63, PY + 9, 34, 34); c.fillRect(px + 29, PY + 9, 34, 34);
      // marcador
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, '🥊 ' + pts, 12, 19, 12, '#FFFFFF', 'left'); T(c, '❤'.repeat(Math.max(0, vidas)), W - 12, 19, 12, ROSA, 'right');
      if (msg && (msg.v -= dt) > 0) T(c, msg.t, W / 2, 80, 22, msg.t === '¡AY!' ? ROSA : AMA);
      if (flashRojo > 0) { flashRojo -= dt; c.fillStyle = 'rgba(229,57,53,.3)'; c.fillRect(0, 0, W, H); }
      if (estado === 'espera') { velo(c, W, H); T(c, '¡ESQUIVÁ', W / 2, 150, 22, AMA); T(c, 'Y PEGÁ!', W / 2, 186, 22, AMA); T(c, 'CUANDO UN GUANTE BRILLA,', W / 2, 232, 8, '#FFFFFF'); T(c, 'TOCÁ DEL OTRO LADO', W / 2, 252, 8, '#FFFFFF'); T(c, 'CUANDO LOS OJOS SE PONEN AMARILLOS,', W / 2, 282, 8, '#FFFFFF'); T(c, '¡TOCÁ PARA PEGAR!', W / 2, 302, 8, '#FFFFFF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 350, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.n + ' GOLPES', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- ¡ARMÁ LA PIZZA! (día 25, pizzería): el robot pide una pizza; tocá los ingredientes justos y entregala antes de que se acabe el tiempo ---------- */
  function pizza() {
    const J = abrir('🍕 ¡Armá la pizza!', 'pizza', 480), { c, W, H } = J;
    const ING = [['QUESO', '#FFE082'], ['PEPERONI', '#E53935'], ['ACEITUNA', '#263238'], ['HONGO', '#BCAAA4']];
    const BY = H - 96, BW = (W - 30) / 4, PX = W / 2, PY = 250, PR = 92;
    let pide, puesto, tops, pts, tiempo, estado, muerto = 0, fin = null, flash, msg, t0 = performance.now();
    function nuevo() { pide = [0, 0, 0, 0]; const n = 2 + Math.min(4, Math.floor(pts / 3)); for (let i = 0; i < n; i++) pide[Math.floor(Math.random() * 4)]++; puesto = [0, 0, 0, 0]; tops = []; }
    function empezar() { pts = 0; tiempo = 30; estado = 'espera'; fin = null; flash = null; msg = null; nuevo(); }
    const pintaInfo = () => { const r = recDe('pizza'); J.info.textContent = `Tocá los ingredientes que pide el robot, ni uno más · Récord: ${r ? r + ' pizzas' : '—'}`; };
    function terminar() { estado = 'fin'; muerto = performance.now(); const r = record('pizza', pts); fin = { n: pts, ...r }; pintaInfo(); if (r.mejor) sube(); else pierde(); }
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 800) empezar(); return; } if (estado === 'espera') { estado = 'juega'; sube(); return; }
      const [x, y] = J.pos(e); if (y < BY || y > BY + 70) return; const i = Math.max(0, Math.min(3, Math.floor((x - 15) / BW)));
      puesto[i]++; tops.push({ i, a: Math.random() * 6.28, r: 15 + Math.random() * (PR - 30) }); nota(523 + i * 110, 0.05);
      if (puesto[i] > pide[i]) { pierde(); tiempo = Math.max(0, tiempo - 3); msg = { t: '¡SE PASÓ! −3 s', col: ROSA, v: 1 }; flash = { col: 'rgba(229,57,53,.25)', v: 0.2 }; nuevo(); return; }
      if (puesto.every((v, k) => v === pide[k])) { pts++; tiempo = Math.min(45, tiempo + 4); sube(); msg = { t: '¡RIQUÍSIMA! +4 s', col: VERDE, v: 1 }; flash = { col: 'rgba(255,225,77,.25)', v: 0.15 }; nuevo(); } };
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; const t = now - t0;
      if (estado === 'juega') { tiempo -= dt; if (tiempo <= 0) { tiempo = 0; terminar(); } }
      c.fillStyle = '#3E2723'; c.fillRect(0, 0, W, H); for (let i = 0; i < W; i += 24) { c.fillStyle = (i / 24) % 2 ? '#E53935' : '#FFFFFF'; c.fillRect(i, 40, 24, 16); }
      // robot cliente con su pedido
      const rx = 70, ry = 70, bob = Math.sin(t / 300) * 3;
      c.fillStyle = INK; c.fillRect(rx - 26, ry + 6 + bob, 52, 46); c.fillStyle = '#B0BEC5'; c.fillRect(rx - 24, ry + 8 + bob, 48, 42); c.fillStyle = '#00E5FF'; c.fillRect(rx - 16, ry + 18 + bob, 10, 10); c.fillRect(rx + 6, ry + 18 + bob, 10, 10); c.fillStyle = '#455A64'; c.fillRect(rx - 12, ry + 36 + bob, 24, 5); c.fillStyle = '#9E9E9E'; c.fillRect(rx - 2, ry - 4 + bob, 4, 12); c.fillStyle = Math.floor(t / 400) % 2 ? '#FF3D3D' : AMA; c.fillRect(rx - 5, ry - 10 + bob, 10, 8);
      c.fillStyle = INK; c.fillRect(124, 66, W - 136, 74); c.fillStyle = '#FFFFFF'; c.fillRect(127, 69, W - 142, 68); c.fillRect(116, 96, 12, 10);
      T(c, 'QUIERO:', 140, 84, 10, '#FFFFFF', 'left'); let lx = 140;
      pide.forEach((v, i) => { if (!v) return; c.fillStyle = ING[i][1]; c.fillRect(lx, 100, 16, 16); c.fillStyle = INK; c.fillRect(lx, 100, 16, 2); T(c, 'x' + v, lx + 20, 109, 11, puesto[i] === v ? VERDE : '#FFFFFF', 'left'); lx += 56; });
      // la pizza
      c.fillStyle = INK; c.beginPath(); c.arc(PX, PY, PR + 4, 0, 6.29); c.fill(); c.fillStyle = '#D7A35B'; c.beginPath(); c.arc(PX, PY, PR, 0, 6.29); c.fill(); c.fillStyle = '#E64A19'; c.beginPath(); c.arc(PX, PY, PR - 10, 0, 6.29); c.fill();
      for (const o of tops) { const x = PX + Math.cos(o.a) * o.r, y = PY + Math.sin(o.a) * o.r; c.fillStyle = ING[o.i][1];
        if (o.i === 0) c.fillRect(x - 9, y - 4, 18, 8); else if (o.i === 1) { c.beginPath(); c.arc(x, y, 9, 0, 6.29); c.fill(); } else if (o.i === 2) { c.beginPath(); c.arc(x, y, 6, 0, 6.29); c.fill(); c.fillStyle = '#E64A19'; c.fillRect(x - 2, y - 2, 4, 4); } else { c.fillRect(x - 7, y - 6, 14, 6); c.fillRect(x - 3, y, 6, 6); } }
      // botones de ingredientes
      ING.forEach(([n, col], i) => { const x = 15 + i * BW; c.fillStyle = INK; c.fillRect(x + 3, BY, BW - 6, 70); c.fillStyle = '#FFF8E1'; c.fillRect(x + 6, BY + 3, BW - 12, 64); c.fillStyle = col; c.fillRect(x + BW / 2 - 12, BY + 12, 24, 22); T(c, n, x + BW / 2, BY + 52, 8, '#FFFFFF'); });
      // tiempo
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, '🍕 ' + pts, 12, 19, 12, '#FFFFFF', 'left'); T(c, Math.ceil(tiempo) + ' s', W - 12, 19, 12, tiempo < 6 ? ROSA : AMA, 'right');
      if (msg && (msg.v -= dt) > 0) T(c, msg.t, W / 2, PY - PR - 16, 11, msg.col);
      if (flash && (flash.v -= dt) > 0) { c.fillStyle = flash.col; c.fillRect(0, 40, W, H); }
      if (estado === 'espera') { velo(c, W, H); T(c, '¡ARMÁ LA', W / 2, 160, 20, AMA); T(c, 'PIZZA!', W / 2, 196, 22, AMA); T(c, 'EL ROBOT PIDE INGREDIENTES', W / 2, 240, 8, '#FFFFFF'); T(c, 'TOCÁ LOS JUSTOS, NI UNO MÁS', W / 2, 260, 8, '#FFFFFF'); T(c, 'CADA PIZZA DA +4 SEGUNDOS', W / 2, 280, 8, '#FFFFFF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 330, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.n + ' PIZZAS', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- BUCEO EN EL ACUARIO (día 24, acuario): tu pixelito bucea; mantené apretado para subir, esquivá medusas y tiburones y juntá perlas ---------- */
  function buzo() {
    const J = abrir('🐠 Buceo en el acuario', 'buzo', 480), { c, W, H } = J, me = yo(), cab = cabeza(me.L, me.acc, 24);
    let y, vy, cosas, pts, vel, estado, muerto = 0, fin = null, apreta = false, dist, sig, t0 = performance.now(), burb;
    const X = 90, TOP = 50, FONDO = H - 40;
    function empezar() { y = H / 2; vy = 0; cosas = []; pts = 0; vel = 120; estado = 'espera'; fin = null; dist = 0; sig = 0.8; burb = []; }
    const pintaInfo = () => { const r = recDe('buzo'); J.info.textContent = `Mantené apretado (o la flecha ↑) para subir; soltá para bajar · Récord: ${r ? r + ' perlas' : '—'}`; };
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 700) empezar(); return; } if (estado === 'espera') estado = 'juega'; apreta = true; };
    J.cv.onpointerup = J.cv.onpointercancel = () => { apreta = false; };
    empezar(); pintaInfo(); let ant = performance.now();
    function pez(x, y, col, k) { c.fillStyle = col; c.fillRect(x - 8 * k, y - 4 * k, 16 * k, 8 * k); c.fillRect(x + 8 * k, y - 5 * k, 5 * k, 10 * k); c.fillStyle = INK; c.fillRect(x - 5 * k, y - 2 * k, 2 * k, 2 * k); }
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; const t = now - t0;
      const sube_ = apreta || J.teclas.has(' ') || J.teclas.has('ArrowUp'); if (estado === 'espera' && (J.teclas.has(' ') || J.teclas.has('ArrowUp'))) estado = 'juega';
      if (estado === 'juega') {
        vy += (sube_ ? -420 : 300) * dt; vy = Math.max(-200, Math.min(200, vy)); y += vy * dt;
        if (y < TOP + 14) { y = TOP + 14; vy = 0; } if (y > FONDO - 14) { y = FONDO - 14; vy = 0; }
        vel = 120 + Math.min(200, dist / 30); dist += vel * dt;
        sig -= dt; if (sig <= 0) { const r = Math.random(), yy = TOP + 30 + Math.random() * (FONDO - TOP - 60);
          cosas.push(r < 0.42 ? { k: 'perla', x: W + 20, y: yy } : r < 0.8 ? { k: 'medusa', x: W + 20, y: yy, f: Math.random() * 6 } : { k: 'tibu', x: W + 60, y: yy });
          sig = Math.max(0.35, 0.9 - dist / 8000) * (0.7 + Math.random() * 0.6); }
        for (const o of cosas) { o.x -= vel * dt * (o.k === 'tibu' ? 1.8 : 1); if (o.k === 'medusa') o.y += Math.sin(t / 400 + o.f) * 40 * dt; }
        for (const o of cosas) { if (o.hit) continue; const d = Math.hypot(o.x - X, o.y - y);
          if (o.k === 'perla' && d < 24) { o.hit = 1; pts++; nota(880 + (pts % 6) * 60, 0.06); sube(); }
          else if (o.k === 'medusa' && d < 22 || o.k === 'tibu' && Math.abs(o.x - X) < 34 && Math.abs(o.y - y) < 16) { estado = 'fin'; muerto = now; pierde(); const r = record('buzo', pts); fin = { n: pts, ...r }; pintaInfo(); } }
        cosas = cosas.filter(o => o.x > -80 && !(o.k === 'perla' && o.hit));
        if (Math.random() < 0.25) burb.push({ x: X + 14, y: y - 12, v: 1.2 });
      }
      // agua, arena, algas y vidrio de la pecera
      for (let i = 0; i < H; i += 8) { c.fillStyle = i < H * 0.45 ? '#0288D1' : '#01579B'; c.fillRect(0, i, W, 8); }
      for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(179,229,252,.15)'; c.fillRect(((i * 140 - dist * 0.2) % (W + 80) + W + 80) % (W + 80) - 40, 0, 26, H * 0.7); }
      c.fillStyle = '#E6CF95'; c.fillRect(0, FONDO, W, H - FONDO);
      for (let i = 0; i < 10; i++) { const ax = ((i * 70 - dist * 0.6) % (W + 70) + W + 70) % (W + 70) - 20; c.fillStyle = i % 2 ? '#43A047' : '#FF7043'; for (let j = 0; j < 5; j++) c.fillRect(ax + Math.sin(t / 300 + i + j) * 3, FONDO - 8 - j * 8, 6, 8); }
      for (const o of cosas) {
        if (o.k === 'perla') { c.fillStyle = '#F8BBD0'; c.fillRect(o.x - 12, o.y + 2, 24, 6); c.fillStyle = '#FFFFFF'; c.fillRect(o.x - 7, o.y - 7, 14, 14); c.fillStyle = '#E1F5FE'; c.fillRect(o.x - 4, o.y - 4, 4, 4); }
        else if (o.k === 'medusa') { c.fillStyle = '#F48FB1'; c.fillRect(o.x - 13, o.y - 12, 26, 12); c.fillRect(o.x - 9, o.y - 16, 18, 4); for (let j = 0; j < 4; j++) c.fillRect(o.x - 11 + j * 7, o.y, 3, 12 + ((j + Math.floor(t / 200)) % 2) * 6); c.fillStyle = INK; c.fillRect(o.x - 5, o.y - 8, 3, 3); c.fillRect(o.x + 2, o.y - 8, 3, 3); }
        else { c.fillStyle = '#78909C'; c.fillRect(o.x - 30, o.y - 9, 60, 18); c.fillRect(o.x - 4, o.y - 22, 12, 13); c.fillRect(o.x + 30, o.y - 14, 10, 28); c.fillStyle = '#ECEFF1'; c.fillRect(o.x - 28, o.y + 2, 52, 6); c.fillStyle = INK; c.fillRect(o.x - 22, o.y - 4, 4, 4); c.fillStyle = '#FFFFFF'; for (let j = 0; j < 4; j++) c.fillRect(o.x - 28 + j * 5, o.y + 6, 3, 3); }
      }
      for (let i = 0; i < 4; i++) pez(((i * 160 + t / 12) % (W + 60)) - 30, 90 + i * 70 + Math.sin(t / 500 + i) * 10, ['#FFEB3B', '#FF7043', '#00E5FF', '#E91E63'][i], 0.9);
      for (const b of burb) { b.y -= 60 * dt; b.x -= vel * dt * 0.3; b.v -= dt; if (b.v > 0) { c.fillStyle = '#E1F5FE'; c.fillRect(b.x, b.y, 4, 4); } } burb = burb.filter(b => b.v > 0);
      if (estado !== 'fin') { const ang = Math.max(-0.4, Math.min(0.4, vy / 400)); c.save(); c.translate(X, y); c.rotate(ang);
        c.fillStyle = '#FFC107'; c.fillRect(-16, -10, 8, 18); c.fillStyle = (me.L && me.L.s) || ROSA; c.fillRect(-10, -6, 22, 14); c.fillStyle = (me.L && me.L.pa) || '#37474F'; c.fillRect(-24, -4, 14, 5); c.fillRect(-24, 2, 14, 5);
        c.fillStyle = '#212121'; c.fillRect(-32, -5, 8, 6); c.fillRect(-32, 2, 8, 6); c.drawImage(cab, 8, -22); c.fillStyle = '#00E5FF'; c.fillRect(14, -14, 14, 6); c.restore(); }
      c.fillStyle = '#263238'; c.fillRect(0, 36, W, 8); c.fillRect(0, H - 6, W, 6);
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, '🫧 ' + pts, 12, 19, 12, '#FFFFFF', 'left'); T(c, Math.floor(dist / 10) + ' m', W - 12, 19, 11, AMA, 'right');
      if (estado === 'espera') { velo(c, W, H); T(c, 'BUCEO', W / 2, 170, 22, AMA); T(c, 'MANTENÉ APRETADO PARA SUBIR', W / 2, 222, 8, '#FFFFFF'); T(c, 'SOLTÁ PARA BAJAR', W / 2, 244, 8, '#FFFFFF'); T(c, 'JUNTÁ PERLAS · ESQUIVÁ MEDUSAS Y TIBURONES', W / 2, 272, 7, CIAN); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 320, 9, AMA); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.n + ' PERLAS', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- ¡A COMER! (día 23, zoológico): cada animal pide su comida; tocá la correcta antes de que se enoje ---------- */
  function zoo() {
    const J = abrir('🦒 ¡A comer!', 'zoo', 480), { c, W, H } = J;
    J.tapSiempre = true;
    const AN = [ { n: 'MONO', col: '#795548', food: 0 }, { n: 'PINGÜINO', col: '#212121', food: 1 }, { n: 'JIRAFA', col: '#F4C542', food: 2 }, { n: 'ELEFANTE', col: '#90A4AE', food: 3 } ];
    const FOOD = [['🍌', 'banana'], ['🐟', 'pescado'], ['🌿', 'hojas'], ['🥜', 'maní']];
    let pide, pts, vidas, estado, muerto = 0, fin = null, lim, quedan, flash, cartel, t0 = performance.now(), btn = [];
    const BY = H - 96, BW = (W - 50) / 4;
    function nuevo() { const a = Math.floor(Math.random() * 4); pide = { a, k: 0 }; lim = Math.max(1.1, 3 - pts * 0.07); quedan = lim; }
    function empezar() { pts = 0; vidas = 3; estado = 'espera'; fin = null; flash = null; cartel = null; nuevo(); }
    const pintaInfo = () => { const r = recDe('zoo'); J.info.textContent = `Tocá la comida que pide cada animal · Récord: ${r ? r + ' animales' : '—'}`; };
    function errar(txt) { vidas--; pierde(); flash = { col: 'rgba(255,61,127,.28)', v: 0.25 }; cartel = { s: txt, v: 0.9, col: ROSA }; if (vidas <= 0) { estado = 'fin'; muerto = performance.now(); const r = record('zoo', pts); fin = { n: pts, ...r }; pintaInfo(); } else nuevo(); }
    function elegir(f) { if (estado !== 'juega') return; if (f === AN[pide.a].food) { pts++; nota(700 + (pts % 6) * 80, 0.07); sube(); cartel = { s: '¡ÑAM!', v: 0.5, col: VERDE }; nuevo(); } else errar('¡ESO NO COME!'); }
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 700) empezar(); return; } if (estado === 'espera') { estado = 'juega'; return; }
      const [x, y] = J.pos(e); if (y > BY - 10) { const i = Math.floor((x - 10) / (BW + 10)); if (i >= 0 && i < 4) elegir(i); } };
    const tecla = e => { if (!J.sigue()) return removeEventListener('keydown', tecla); const i = { '1': 0, '2': 1, '3': 2, '4': 3 }[e.key]; if (i != null) { if (estado === 'espera') estado = 'juega'; else elegir(i); } }; addEventListener('keydown', tecla);
    empezar(); pintaInfo(); let ant = performance.now();
    function animal(a, x, y, k, t) { const P = (dx, dy, w, h, col) => { c.fillStyle = col; c.fillRect(x + dx * k, y + dy * k, w * k, h * k); };
      if (a === 0) { P(-6, -10, 12, 12, '#795548'); P(-5, -18, 10, 9, '#795548'); P(-3, -16, 6, 5, '#FFCC80'); P(-2, -15, 1, 1, INK); P(1, -15, 1, 1, INK); P(6, -6 + Math.sin(t / 200) * 2, 6, 2, '#795548'); }
      else if (a === 1) { P(-5, -16, 10, 16, '#212121'); P(-3, -13, 6, 11, '#FFFFFF'); P(-1, -14, 2, 1, '#FF9F1C'); P(-2, -16, 1, 1, '#FFFFFF'); P(1, -16, 1, 1, '#FFFFFF'); }
      else if (a === 2) { P(-8, -12, 14, 8, '#F4C542'); P(-7, -4, 2, 6, '#E0A100'); P(3, -4, 2, 6, '#E0A100'); P(2, -30, 3, 18, '#F4C542'); P(0, -34, 8, 5, '#F4C542'); P(6, -33, 1, 1, INK); P(-5, -10, 2, 2, '#8D5524'); P(1, -9, 2, 2, '#8D5524'); P(2, -22, 2, 2, '#8D5524'); }
      else { P(-12, -14, 20, 12, '#90A4AE'); P(-11, -2, 4, 4, '#78909C'); P(3, -2, 4, 4, '#78909C'); P(6, -19, 10, 10, '#90A4AE'); P(4, -18, 4, 7, '#B0BEC5'); P(13, -16, 1, 1, INK); P(14, -12, 2, 9, '#90A4AE'); } }
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; const t = now - t0;
      if (estado === 'juega') { quedan -= dt; if (quedan <= 0) errar('¡SE ENOJÓ!'); }
      c.fillStyle = '#A5D6A7'; c.fillRect(0, 0, W, H); for (let i = 0; i < 14; i++) { c.fillStyle = '#81C784'; c.fillRect((i * 67) % W, 60 + (i * 41) % 260, 6, 4); }
      c.fillStyle = '#E6D3A3'; c.fillRect(30, 90, W - 60, 230); for (let x = 30; x < W - 30; x += 10) { c.fillStyle = '#8D6E63'; c.fillRect(x, 300, 4, 22); } c.fillStyle = '#6D4C41'; c.fillRect(30, 306, W - 60, 4);
      if (pide) { const q = estado === 'juega' ? quedan / lim : 1, bob = Math.sin(t / 150) * 3;
        animal(pide.a, W / 2, 290 + bob, 5, t); T(c, AN[pide.a].n, W / 2, 112, 12, '#FFFFFF');
        c.fillStyle = INK; c.fillRect(W / 2 + 40, 150, 70, 56); c.fillStyle = '#FFFFFF'; c.fillRect(W / 2 + 43, 153, 64, 50); T(c, '?', W / 2 + 75, 180, 20, ROSA);
        c.fillStyle = INK; c.fillRect(50, 330, W - 100, 10); c.fillStyle = q > 0.4 ? VERDE : ROSA; c.fillRect(52, 332, (W - 104) * q, 6); }
      for (let i = 0; i < 4; i++) { const x = 10 + i * (BW + 10); c.fillStyle = INK; c.fillRect(x, BY, BW, 80); c.fillStyle = '#FFF8E1'; c.fillRect(x + 3, BY + 3, BW - 6, 74); c.font = '32px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(FOOD[i][0], x + BW / 2, BY + 32); T(c, FOOD[i][1].toUpperCase(), x + BW / 2, BY + 64, 6, '#FFFFFF'); }
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, '🦒 ' + pts, 12, 19, 12, '#FFFFFF', 'left'); T(c, '♥'.repeat(Math.max(0, vidas)), W - 12, 19, 14, ROSA, 'right');
      if (flash && (flash.v -= dt) > 0) { c.fillStyle = flash.col; c.fillRect(0, 40, W, H); }
      if (cartel && (cartel.v -= dt) > 0) T(c, cartel.s, W / 2, 70, 12, cartel.col);
      if (estado === 'espera') { velo(c, W, H); T(c, '¡A COMER!', W / 2, 170, 22, AMA); T(c, 'CADA ANIMAL PIDE SU COMIDA', W / 2, 222, 8, '#FFFFFF'); T(c, 'TOCALA ANTES DE QUE SE ENOJE', W / 2, 244, 8, '#FFFFFF'); T(c, '🍌 MONO · 🐟 PINGÜINO', W / 2, 272, 8, CIAN); T(c, '🌿 JIRAFA · 🥜 ELEFANTE', W / 2, 292, 8, CIAN); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 336, 9, AMA); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.n + ' ANIMALES', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- TOBOGÁN GIGANTE (día 22, parque acuático): bajás por un tobogán que dobla; arrastrá para quedarte adentro del tubo y juntá flotadores ---------- */
  function tobogan() {
    const J = abrir('🌊 Tobogán gigante', 'tobogan', 480), { c, W, H } = J, me = yo(), cab = cabeza(me.L, me.acc, 26);
    let x, tx, dist, vel, pts, estado, muerto = 0, fin = null, aros, sig, t0 = performance.now(), salpi;
    const PY = H - 120, ANCHO = () => Math.max(96, 190 - dist / 160);
    const centro = d => W / 2 + Math.sin(d / 260) * (W * 0.26) + Math.sin(d / 97) * (W * 0.08) * Math.min(1, d / 2000);
    function empezar() { dist = 0; x = tx = centro(H - PY); vel = 210; pts = 0; estado = 'espera'; fin = null; aros = []; sig = 300; salpi = []; }
    const pintaInfo = () => { const r = recDe('tobogan'); J.info.textContent = `Arrastrá a los costados (o flechas) para quedarte en el tubo · Récord: ${r ? r + ' m' : '—'}`; };
    const mover = e => { const [px] = J.pos(e); tx = px; };
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 700) empezar(); return; } if (estado === 'espera') { estado = 'juega'; return; } mover(e); };
    J.cv.onpointermove = e => { if (estado === 'juega' && (e.buttons || e.pointerType === 'touch')) mover(e); };
    J.cv.onpointerup = () => {};
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; const t = now - t0;
      const tec = (J.teclas.has('ArrowLeft') ? -1 : 0) + (J.teclas.has('ArrowRight') ? 1 : 0); if (estado === 'espera' && tec) estado = 'juega';
      if (estado === 'juega') {
        if (tec) tx += tec * 320 * dt; tx = Math.max(10, Math.min(W - 10, tx)); x += (tx - x) * Math.min(1, dt * 12);
        vel = 210 + Math.min(260, dist / 18); dist += vel * dt;
        if (dist > sig) { const d = dist + PY + 60; aros.push({ d, off: (Math.random() - 0.5) * 0.6 }); sig = dist + 180 + Math.random() * 160; }
        const cx = centro(dist + (H - PY)); const lim = ANCHO() / 2 - 12;
        for (const a of aros) { if (a.hit) continue; const ay = PY - (a.d - (dist + (H - PY))) ; const ax = centro(a.d) + a.off * ANCHO(); if (Math.abs(ay - PY) < 18 && Math.abs(ax - x) < 22) { a.hit = 1; pts++; nota(880 + (pts % 6) * 70, 0.06); sube(); } }
        aros = aros.filter(a => a.d > dist - 40);
        if (Math.abs(x - cx) > lim) { estado = 'fin'; muerto = now; pierde(); const m = Math.floor(dist / 10); const r = record('tobogan', m); fin = { n: m, ...r }; pintaInfo(); for (let i = 0; i < 30; i++) salpi.push({ x, y: PY, vx: (Math.random() - 0.5) * 300, vy: -Math.random() * 300, v: 1 }); }
      }
      // fondo: pileta y pasto
      c.fillStyle = '#6CC24A'; c.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 4) { const d = dist + (H - y); const cx = centro(d), w = ANCHO();
        c.fillStyle = '#0D47A1'; c.fillRect(cx - w / 2 - 6, y, w + 12, 4); c.fillStyle = '#1E88E5'; c.fillRect(cx - w / 2, y, w, 4); c.fillStyle = '#4FC3F7'; c.fillRect(cx - w / 2 + 8, y, w - 16, 4);
        if (Math.floor((d) / 40) % 2 === 0) { c.fillStyle = '#B3E5FC'; c.fillRect(cx - 4, y, 8, 4); } }
      for (const a of aros) { if (a.hit) continue; const ay = PY - (a.d - (dist + (H - PY))); if (ay < -20 || ay > H + 20) continue; const ax = centro(a.d) + a.off * ANCHO();
        c.fillStyle = INK; c.fillRect(ax - 14, ay - 6, 28, 12); c.fillStyle = ['#FF3D7F', '#FFE14D', '#00C2A8', '#FF9F1C'][Math.floor(a.d) % 4]; c.fillRect(ax - 12, ay - 4, 24, 8); c.fillStyle = '#4FC3F7'; c.fillRect(ax - 5, ay - 2, 10, 4); c.fillStyle = '#FFFFFF'; c.fillRect(ax - 9, ay - 4, 3, 8); c.fillRect(ax + 6, ay - 4, 3, 8); }
      if (estado !== 'fin') { c.fillStyle = (me.L && me.L.s) || ROSA; c.fillRect(x - 10, PY - 2, 20, 14); c.fillStyle = (me.L && me.L.k) || '#FFD3A5'; c.fillRect(x - 16, PY - 14, 6, 12); c.fillRect(x + 10, PY - 14, 6, 12); c.drawImage(cab, x - 13, PY - 28);
        c.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 4; i++) c.fillRect(x - 12 + Math.random() * 24, PY + 12 + Math.random() * 10, 4, 3); }
      for (const p of salpi) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt; p.v -= dt; if (p.v > 0) { c.fillStyle = '#B3E5FC'; c.fillRect(p.x - 3, p.y - 3, 6, 6); } }
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, Math.floor(dist / 10) + ' m', 12, 19, 12, '#FFFFFF', 'left'); T(c, '🛟 ' + pts, W - 12, 19, 11, AMA, 'right');
      if (estado === 'espera') { velo(c, W, H); T(c, 'TOBOGÁN', W / 2, 170, 22, AMA); T(c, 'ARRASTRÁ A LOS COSTADOS', W / 2, 222, 8, '#FFFFFF'); T(c, 'PARA NO SALIRTE DEL TUBO', W / 2, 244, 8, '#FFFFFF'); T(c, 'JUNTÁ FLOTADORES 🛟', W / 2, 272, 8, CIAN); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 320, 9, AMA); }
      if (estado === 'fin' && now - muerto > 400) cartelFin(c, W, H, fin.n + ' METROS', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- PATINAJE SOBRE HIELO (día 21, pista de hielo): el hielo resbala; mantené apretado a un lado para doblar, juntá copos y esquivá conos y patinadores ---------- */
  function hielo() {
    const J = abrir('⛸️ Patinaje sobre hielo', 'hielo', 480), { c, W, H } = J, me = yo(), cab = cabeza(me.L, me.acc, 26), gente = vecinos(8, 'hielo'), cabs = gente.map(p => cabeza(p.L, p.acc, 22));
    let x, vx, cosas, pts, vel, estado, muerto = 0, fin = null, lado = 0, dist, sig, t0 = performance.now(), rastro;
    function empezar() { x = W / 2; vx = 0; cosas = []; pts = 0; vel = 150; estado = 'espera'; fin = null; dist = 0; sig = 0.6; rastro = []; }
    const pintaInfo = () => { const r = recDe('hielo'); J.info.textContent = `Mantené apretado a la izquierda o la derecha (o las flechas): el hielo resbala · Récord: ${r ? r + ' copos' : '—'}`; };
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 700) empezar(); return; } if (estado === 'espera') { estado = 'juega'; } const [px] = J.pos(e); lado = px < W / 2 ? -1 : 1; };
    J.cv.onpointerup = J.cv.onpointercancel = () => { lado = 0; };
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; const t = now - t0;
      const tec = (J.teclas.has('ArrowLeft') ? -1 : 0) + (J.teclas.has('ArrowRight') ? 1 : 0); if (estado === 'espera' && tec) estado = 'juega';
      if (estado === 'juega') {
        const dir = tec || lado; vx += dir * 520 * dt; vx *= Math.pow(0.55, dt); vx = Math.max(-260, Math.min(260, vx)); x += vx * dt;
        if (x < 34) { x = 34; vx = Math.abs(vx) * 0.5; } if (x > W - 34) { x = W - 34; vx = -Math.abs(vx) * 0.5; }
        vel = 150 + Math.min(230, dist / 40); dist += vel * dt;
        sig -= dt; if (sig <= 0) { const r = Math.random(); cosas.push({ x: 40 + Math.random() * (W - 80), y: -30, k: r < 0.45 ? 'copo' : r < 0.75 ? 'cono' : 'pati', vx: (Math.random() - 0.5) * 60, i: Math.floor(Math.random() * Math.max(1, cabs.length)) }); sig = Math.max(0.28, 0.75 - dist / 9000) * (0.6 + Math.random() * 0.7); }
        for (const o of cosas) { o.y += vel * dt * (o.k === 'pati' ? 0.6 : 1); if (o.k === 'pati') { o.x += o.vx * dt; if (o.x < 40 || o.x > W - 40) o.vx *= -1; } }
        const py = H - 90;
        for (const o of cosas) { if (o.hit) continue; const d = Math.hypot(o.x - x, o.y - py);
          if (o.k === 'copo' && d < 26) { o.hit = 1; pts++; nota(990 + (pts % 6) * 50, 0.06); sube(); }
          else if (o.k !== 'copo' && d < (o.k === 'cono' ? 20 : 24)) { estado = 'fin'; muerto = now; pierde(); const r = record('hielo', pts); fin = { n: pts, ...r }; pintaInfo(); } }
        cosas = cosas.filter(o => o.y < H + 40 && !(o.k === 'copo' && o.hit));
        rastro.push({ x, y: py + 14 }); if (rastro.length > 40) rastro.shift(); for (const r of rastro) r.y += vel * dt;
      }
      // pista
      c.fillStyle = '#D2EEFF'; c.fillRect(0, 0, W, H);
      const off = (dist % 60); for (let y = -60 + off; y < H; y += 60) { c.fillStyle = '#C3E5F7'; c.fillRect(0, y, W, 2); }
      c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, 22, H); c.fillRect(W - 22, 0, 22, H); c.fillStyle = '#2F80ED'; c.fillRect(18, 0, 4, H); c.fillRect(W - 22, 0, 4, H);
      for (let y = -40 + (dist % 40); y < H; y += 40) { c.fillStyle = ['#FFE14D', '#FF3D7F', '#00C2A8'][Math.floor((y + dist) / 40) % 3 & 3] || '#FFE14D'; c.fillRect(6, y, 6, 6); c.fillRect(W - 12, y + 20, 6, 6); }
      c.fillStyle = 'rgba(160,200,230,.7)'; for (const r of rastro) c.fillRect(r.x - 6, r.y, 3, 3), c.fillRect(r.x + 4, r.y, 3, 3);
      for (const o of cosas) {
        if (o.k === 'copo') { c.fillStyle = '#FFFFFF'; c.fillRect(o.x - 9, o.y - 2, 18, 4); c.fillRect(o.x - 2, o.y - 9, 4, 18); c.fillStyle = '#90CAF9'; c.fillRect(o.x - 3, o.y - 3, 6, 6); }
        else if (o.k === 'cono') { c.fillStyle = INK; c.fillRect(o.x - 12, o.y + 8, 24, 5); c.fillStyle = '#FF9F1C'; c.beginPath(); c.moveTo(o.x - 10, o.y + 9); c.lineTo(o.x, o.y - 14); c.lineTo(o.x + 10, o.y + 9); c.fill(); c.fillStyle = '#FFFFFF'; c.fillRect(o.x - 5, o.y - 2, 10, 3); }
        else { c.fillStyle = '#7E57C2'; c.fillRect(o.x - 9, o.y - 2, 18, 16); c.fillStyle = '#37474F'; c.fillRect(o.x - 8, o.y + 14, 6, 8); c.fillRect(o.x + 2, o.y + 14, 6, 8); c.fillStyle = '#ECEFF1'; c.fillRect(o.x - 10, o.y + 22, 9, 3); c.fillRect(o.x + 1, o.y + 22, 9, 3);
          if (cabs.length) c.drawImage(cabs[o.i % cabs.length], Math.round(o.x - 11), Math.round(o.y - 24)); else { c.fillStyle = '#FFD3A5'; c.fillRect(o.x - 9, o.y - 20, 18, 18); } }
      }
      const py = H - 90, lean = Math.max(-1, Math.min(1, vx / 200));
      c.save(); c.translate(x, py); c.rotate(lean * 0.25);
      c.fillStyle = (me.L && me.L.s) || ROSA; c.fillRect(-10, -4, 20, 18); c.fillStyle = (me.L && me.L.pa) || '#37474F'; c.fillRect(-9, 14, 7, 10); c.fillRect(2, 14, 7, 10);
      c.fillStyle = '#ECEFF1'; c.fillRect(-11, 24, 10, 4); c.fillRect(1, 24, 10, 4); c.fillStyle = '#90A4AE'; c.fillRect(-12, 28, 12, 2); c.fillRect(0, 28, 12, 2);
      c.fillStyle = (me.L && me.L.k) || '#FFD3A5'; c.fillRect(-18 - lean * 4, -2, 8, 5); c.fillRect(10 - lean * 4, -2, 8, 5);
      c.drawImage(cab, -13, -30); c.restore();
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, '❄ ' + pts, 12, 19, 12, '#FFFFFF', 'left'); T(c, Math.floor(dist / 100) + ' m', W - 12, 19, 10, CIAN, 'right');
      if (estado === 'espera') { velo(c, W, H); T(c, 'PATINAJE', W / 2, 170, 20, AMA); T(c, 'MANTENÉ APRETADO', W / 2, 220, 9, '#FFFFFF'); T(c, 'A UN LADO PARA DOBLAR', W / 2, 242, 9, '#FFFFFF'); T(c, '¡EL HIELO RESBALA!', W / 2, 268, 9, CIAN); T(c, 'JUNTÁ COPOS ❄ ESQUIVÁ CONOS', W / 2, 296, 8, '#FFFFFF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 340, 9, AMA); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.n + ' COPOS', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- ¡SHHH! (día 20, cine): en la sala oscura alguien se para a hablar o prende el celu. Tocalo antes de que arme lío. ---------- */
  function shhh() {
    const J = abrir('🎬 ¡SHHH!', 'shhh', 480), { c, W, H } = J, gente = vecinos(12, 'cine'), cabs = gente.map(p => cabeza(p.L, p.acc, 30));
    J.tapSiempre = true;
    const COLS = 4, FIL = 3, X0 = 30, Y0 = 220, DX = (W - 60) / COLS, DY = 76;
    let asientos, pts, vidas, estado, muerto = 0, fin = null, sig, flash, cartel, t0 = performance.now();
    const silla = i => ({ x: X0 + (i % COLS) * DX + DX / 2, y: Y0 + Math.floor(i / COLS) * DY });
    function empezar() { asientos = Array.from({ length: COLS * FIL }, (_, i) => ({ i, k: i % Math.max(1, cabs.length), lio: 0, tipo: 0, calma: 0 })); pts = 0; vidas = 3; sig = 1.2; flash = null; cartel = null; fin = null; estado = 'espera'; }
    const pintaInfo = () => { const r = recDe('shhh'); J.info.textContent = `Tocá al que habla o prende el celu, no a los que miran tranquilos · Récord: ${r ? r + ' shhh' : '—'}`; };
    const quedan = () => Math.max(1.1, 2.6 - pts * 0.05);
    function perder(s2) { vidas--; pierde(); flash = { col: 'rgba(255,61,127,.28)', v: 0.25 }; cartel = { s: s2, v: 0.8, col: ROSA }; if (vidas <= 0) { estado = 'fin'; muerto = performance.now(); const r = record('shhh', pts); fin = { n: pts, ...r }; pintaInfo(); } }
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 700) empezar(); return; } if (estado === 'espera') { estado = 'juega'; return; }
      const [x, y] = J.pos(e); let mejor = null, dm = 1e9; for (const a of asientos) { const p = silla(a.i), d = Math.hypot(x - p.x, y - (p.y - 10)); if (d < dm) { dm = d; mejor = a; } }
      if (!mejor || dm > 46) return;
      if (mejor.lio > 0) { mejor.lio = 0; mejor.calma = 0.6; pts++; nota(880 + (pts % 5) * 60, 0.08); cartel = { s: '¡SHHH!', v: 0.5, col: AMA }; }
      else if (mejor.calma <= 0) { mejor.calma = 0.5; perder('¡ESE MIRABA TRANQUILO!'); } };
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; const t = now - t0;
      if (estado === 'juega') {
        sig -= dt; if (sig <= 0) { const libres = asientos.filter(a => !a.lio && a.calma <= 0); if (libres.length) { const a = libres[Math.floor(Math.random() * libres.length)]; a.lio = quedan(); a.tipo = Math.random() < 0.5 ? 0 : 1; } sig = Math.max(0.35, 1.15 - pts * 0.03) * (0.7 + Math.random() * 0.6); }
        for (const a of asientos) { if (a.calma > 0) a.calma -= dt; if (a.lio > 0) { a.lio -= dt; if (a.lio <= 0) { a.lio = 0; a.calma = 0.4; perder(a.tipo ? '¡EL CELU ENCANDILÓ A TODOS!' : '¡NO DEJA ESCUCHAR!'); } } } }
      // sala
      c.fillStyle = '#1A1028'; c.fillRect(0, 0, W, H);
      c.fillStyle = '#ECEFF1'; c.fillRect(24, 52, W - 48, 118); c.fillStyle = '#0E0B1E'; c.fillRect(28, 56, W - 56, 110);
      for (let i = 0; i < 26; i++) { c.fillStyle = '#FFFFFF'; c.fillRect(28 + ((i * 47 - t / 30 * (1 + i % 3)) % (W - 60) + (W - 60)) % (W - 60), 58 + (i * 29) % 104, 2, 2); }
      const cx = 28 + ((t / 12) % (W - 40)), cy = 100 + Math.sin(t / 300) * 14; c.fillStyle = '#E53935'; c.fillRect(cx - 22, cy + 4, 14, 12); c.fillStyle = AMA; c.fillRect(cx - 28, cy + 7, 6, 6); c.fillStyle = '#FFD3A5'; c.fillRect(cx - 8, cy - 4, 16, 16); c.fillStyle = '#633806'; c.fillRect(cx - 8, cy - 4, 16, 5); c.fillStyle = ROSA; c.fillRect(cx - 8, cy + 12, 16, 12);
      c.fillStyle = '#C62828'; c.fillRect(10, 46, 16, 128); c.fillRect(W - 26, 46, 16, 128); c.fillRect(10, 42, W - 20, 10);
      // la luz del proyector
      c.fillStyle = 'rgba(255,255,220,.05)'; c.beginPath(); c.moveTo(W / 2 - 10, H); c.lineTo(28, 60); c.lineTo(W - 28, 60); c.lineTo(W / 2 + 10, H); c.fill();
      for (let f = 0; f < FIL; f++) for (const a of asientos.filter(a => Math.floor(a.i / COLS) === f)) {
        const p = silla(a.i), arriba = a.lio > 0 ? 14 : 0, bob = a.lio > 0 ? Math.abs(Math.sin(t / 90)) * 3 : 0;
        c.fillStyle = INK; c.fillRect(p.x - 26, p.y - 18, 52, 40); c.fillStyle = '#B71C1C'; c.fillRect(p.x - 24, p.y - 16, 48, 34);
        if (cabs.length) c.drawImage(cabs[a.k], Math.round(p.x - 15), Math.round(p.y - 30 - arriba - bob));
        else { c.fillStyle = '#FFD3A5'; c.fillRect(p.x - 12, p.y - 28 - arriba, 24, 24); }
        c.fillStyle = '#8E1B1B'; c.fillRect(p.x - 26, p.y + 2, 52, 22);
        if (a.lio > 0) { const q = a.lio / quedan();
          if (a.tipo) { c.fillStyle = 'rgba(180,230,255,.35)'; c.fillRect(p.x - 34, p.y - 70 - arriba, 68, 46); c.fillStyle = INK; c.fillRect(p.x + 12, p.y - 22 - arriba, 12, 18); c.fillStyle = '#B3E5FC'; c.fillRect(p.x + 14, p.y - 20 - arriba, 8, 13); }
          else { c.fillStyle = INK; c.fillRect(p.x - 30, p.y - 68 - arriba, 60, 24); c.fillRect(p.x - 4, p.y - 46 - arriba, 8, 6); c.fillStyle = '#FFFFFF'; c.fillRect(p.x - 28, p.y - 66 - arriba, 56, 20); c.fillRect(p.x - 2, p.y - 47 - arriba, 4, 4); T(c, 'BLA', p.x, p.y - 56 - arriba, 9, ROSA); }
          c.fillStyle = INK; c.fillRect(p.x - 22, p.y + 26, 44, 6); c.fillStyle = q > 0.4 ? AMA : ROSA; c.fillRect(p.x - 21, p.y + 27, 42 * q, 4); }
        else if ((a.i + Math.floor(t / 700)) % 4 === 0) { c.fillStyle = '#FFFFFF'; c.fillRect(p.x + 14, p.y - 8, 10, 10); c.fillStyle = '#E53935'; c.fillRect(p.x + 16, p.y - 8, 2, 10); c.fillRect(p.x + 20, p.y - 8, 2, 10); c.fillStyle = '#FFF3B0'; c.fillRect(p.x + 14, p.y - 12, 10, 4); }
        if (a.calma > 0 && a.lio <= 0) T(c, 'shh', p.x, p.y - 44, 7, CIAN);
      }
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, '🤫 ' + pts, 12, 19, 12, '#FFFFFF', 'left'); T(c, '♥'.repeat(Math.max(0, vidas)), W - 12, 19, 14, ROSA, 'right');
      if (flash && (flash.v -= dt) > 0) { c.fillStyle = flash.col; c.fillRect(0, 40, W, H); }
      if (cartel && (cartel.v -= dt) > 0) T(c, cartel.s, W / 2, 196, cartel.s.length > 12 ? 8 : 14, cartel.col);
      if (estado === 'espera') { velo(c, W, H); T(c, '¡SHHH!', W / 2, 180, 26, AMA); T(c, 'EMPIEZA LA PELÍCULA', W / 2, 228, 8, '#FFFFFF'); T(c, 'TOCÁ AL QUE HABLA', W / 2, 250, 8, '#FFFFFF'); T(c, 'O PRENDE EL CELU', W / 2, 270, 8, '#FFFFFF'); T(c, 'NO A LOS QUE MIRAN TRANQUILOS', W / 2, 290, 8, '#FFFFFF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 330, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.n + ' SHHH', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- LÍNEA DE CONGA: sumá vecinos a la fila sin chocarte. Deslizá para doblar. ---------- */
  function conga() {
    const J = abrir('💃 LÍNEA DE CONGA', 'conga', 480), { c, W, H } = J, m = yo(), gente = vecinos(40, 'conga'), CEL = 30, COLS = 12, FIL = 14, OY = 60;
    J.jugando = () => estado === 'juega';
    const cabs = [cabeza(m.L, m.acc, 26)], cabDe = i => cabs[i] || (cabs[i] = cabeza(gente[(i - 1) % gente.length].L, gente[(i - 1) % gente.length].acc, 26));
    let cuerpo, dir, prox, inv, acum, estado, muerto = 0, fin = null, ini = null, t0 = performance.now();
    const puntos = () => cuerpo.length - 1;
    function invitar() { let p, n = 0; do { p = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * FIL) }; } while (n++ < 400 && cuerpo.some(s => s.x === p.x && s.y === p.y)); inv = p; }
    function empezar() { cuerpo = [{ x: 4, y: 7 }]; dir = prox = { x: 1, y: 0 }; acum = 0; fin = null; estado = 'espera'; invitar(); }
    const pintaInfo = () => { const r = recDe('conga'); J.info.textContent = `Deslizá para doblar · Récord: ${r ? r + ' en la fila' : '—'}`; };
    const girar = d => { if (d.x === -dir.x && d.y === -dir.y && cuerpo.length > 1) return; prox = d; };
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 700) empezar(); return; } if (estado === 'espera') { estado = 'juega'; return; } ini = J.pos(e); };
    J.cv.onpointermove = e => { if (!ini || estado !== 'juega') return; const [x, y] = J.pos(e), dx = x - ini[0], dy = y - ini[1]; if (Math.hypot(dx, dy) > 22) { girar(Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) }); ini = [x, y]; ini.mov = true; } };
    J.cv.onpointerup = e => { if (ini && !ini.mov && estado === 'juega') { const [x, y] = J.pos(e), h = cuerpo[0], hx = h.x * CEL + 15, hy = OY + h.y * CEL + 15; girar(dir.x ? { x: 0, y: y < hy ? -1 : 1 } : { x: x < hx ? -1 : 1, y: 0 }); } ini = null; };
    const tecla = e => { if (!J.sigue()) return removeEventListener('keydown', tecla); const d = { ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 } }[e.key]; if (d && estado === 'juega') { e.preventDefault(); girar(d); } }; addEventListener('keydown', tecla);
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; const t = now - t0, paso = Math.max(0.115, 0.27 - puntos() * 0.006);
      if (estado === 'juega') { acum += dt; while (acum >= paso && estado === 'juega') { acum -= paso; dir = prox; const h = cuerpo[0], nh = { x: h.x + dir.x, y: h.y + dir.y }, come = nh.x === inv.x && nh.y === inv.y;
          if (nh.x < 0 || nh.y < 0 || nh.x >= COLS || nh.y >= FIL || cuerpo.slice(0, come ? cuerpo.length : -1).some(s => s.x === nh.x && s.y === nh.y)) { estado = 'fin'; muerto = now; const n = puntos(), r = record('conga', n); fin = { n, ...r }; pintaInfo(); r.mejor ? sube() : pierde(); break; }
          cuerpo.unshift(nh); if (come) { nota(520 + (puntos() % 6) * 70, 0.09); invitar(); } else cuerpo.pop(); } }
      for (let y = 0; y < FIL; y++) for (let x = 0; x < COLS; x++) { const on = (x + y + Math.floor(t / 400)) % 5 === 0; c.fillStyle = on ? ['#7B3FE4', '#E43F9A', '#3FA9E4'][(x * 3 + y) % 3] : (x + y) % 2 ? '#2A1B52' : '#231645'; c.fillRect(x * CEL, OY + y * CEL, CEL, CEL); }
      c.fillStyle = ROSA; c.fillRect(0, OY, W, 3); c.fillRect(0, H - 3, W, 3); c.fillRect(0, OY, 3, H); c.fillRect(W - 3, OY, 3, H);
      const bx = inv.x * CEL + 2, by = OY + inv.y * CEL + 2 - Math.abs(Math.sin(t / 180)) * 5; c.fillStyle = AMA; c.fillRect(inv.x * CEL + 3, OY + inv.y * CEL + 25, 24, 3); c.drawImage(cabDe(cuerpo.length), bx, Math.round(by));
      const k = estado === 'juega' ? acum / paso : 1; for (let i = cuerpo.length - 1; i >= 0; i--) { const s = cuerpo[i], a = i === 0 ? { x: s.x - dir.x, y: s.y - dir.y } : cuerpo[i - 1] && cuerpo.length > i ? s : s, px = s.x * CEL + 2, py = OY + s.y * CEL + 2 - (Math.floor(t / 160 + i) % 2 ? 2 : 0); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(px + 2, OY + s.y * CEL + 25, 22, 3); c.drawImage(cabDe(i), px, py); if (i === 0) { c.fillStyle = AMA; c.fillRect(px + 10, py - 5, 6, 4); } }
      c.fillStyle = INK; c.fillRect(0, 0, W, OY); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, OY - 4); T(c, puntos() + ' EN LA FILA', 12, 28, 12, '#FFFFFF', 'left'); T(c, 'RÉCORD ' + (recDe('conga') || 0), W - 12, 28, 8, AMA, 'right');
      if (estado === 'espera') { velo(c, W, H); T(c, 'LÍNEA', W / 2, 170, 22, AMA); T(c, 'DE CONGA', W / 2, 204, 22, AMA); T(c, 'DESLIZÁ PARA DOBLAR', W / 2, 250, 8, '#FFFFFF'); T(c, 'SUMÁ VECINOS A LA FILA', W / 2, 270, 8, '#FFFFFF'); T(c, 'SIN CHOCAR CON NADIE', W / 2, 290, 8, '#FFFFFF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 330, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.n + ' EN LA FILA', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- PENALES: la flecha se mueve sola. Tocá para patear adonde apunta. ---------- */
  function penales() {
    const J = abrir('⚽ PENALES', 'penales', 480), { c, W, H } = J, m = yo(), spr = sprite(m.L, m.acc, 2), arq = vecinos(1, 'penal')[0], sArq = arq ? sprite(arq.L, arq.acc, 2) : spr;
    J.tapSiempre = true;
    const GX0 = 60, GX1 = 300, GY0 = 96, GY1 = 180, BX = 180, BY = 400;
    let goles, fallos, estado, muerto = 0, fin = null, ta, tk, kx, tiro, cartel, t0 = performance.now();
    function empezar() { goles = 0; fallos = 0; ta = 0; tk = 1; kx = 180; tiro = null; cartel = null; fin = null; estado = 'espera'; }
    const pintaInfo = () => { const r = recDe('penales'); J.info.textContent = `Tocá para patear adonde apunta la flecha · Récord: ${r ? r + ' goles' : '—'}`; };
    const mira = () => 180 + Math.sin(ta) * 150;
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 700) empezar(); return; } if (estado === 'espera') { estado = 'apunta'; return; } if (estado === 'apunta') { tiro = { x: mira(), p: 0 }; estado = 'vuela'; nota(220, 0.08, 'square', 0.07); } };
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; const t = now - t0;
      if (estado === 'apunta') { ta += dt * (2.2 + goles * 0.22); tk += dt * (1.6 + goles * 0.15); kx = 180 + Math.sin(tk) * 92; }
      if (estado === 'vuela') { tiro.p += dt / 0.42; const d = tiro.x - kx, paso = (70 + goles * 12) * dt; kx += Math.abs(d) < paso ? d : Math.sign(d) * paso;
        if (tiro.p >= 1) { const afuera = tiro.x < GX0 + 8 || tiro.x > GX1 - 8, ataj = !afuera && Math.abs(tiro.x - kx) < 28;
          if (afuera || ataj) { fallos++; cartel = { s: afuera ? '¡AFUERA!' : '¡ATAJADA!', col: ROSA, v: 0.9 }; pierde(); } else { goles++; cartel = { s: '¡GOOOL!', col: VERDE, v: 0.9 }; sube(); }
          estado = 'pausa'; tiro.fin = now; } }
      if (estado === 'pausa' && now - tiro.fin > 900) { if (fallos >= 3) { estado = 'fin'; muerto = now; const r = record('penales', goles); fin = { goles, ...r }; pintaInfo(); } else { estado = 'apunta'; tiro = null; } }
      for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#2FA24B' : '#3AB558'; c.fillRect(0, i * 40, W, 40); }
      c.fillStyle = '#7EC8F2'; c.fillRect(0, 0, W, 60); for (let xx = 0; xx < W; xx += 14) { c.fillStyle = [ROSA, AMA, CIAN, '#FFFFFF', VERDE][(xx / 14 + Math.floor(t / 300)) % 5 | 0]; c.fillRect(xx + 2, 44 + (xx % 28 ? 0 : 4), 10, 12); } c.fillStyle = '#16224A'; c.fillRect(0, 56, W, 8);
      c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(GX0, GY0, GX1 - GX0, GY1 - GY0); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; c.beginPath(); for (let x = GX0; x <= GX1; x += 12) { c.moveTo(x, GY0); c.lineTo(x, GY1); } for (let y = GY0; y <= GY1; y += 12) { c.moveTo(GX0, y); c.lineTo(GX1, y); } c.stroke();
      c.fillStyle = '#FFFFFF'; c.fillRect(GX0 - 6, GY0 - 6, GX1 - GX0 + 12, 6); c.fillRect(GX0 - 6, GY0 - 6, 6, GY1 - GY0 + 6); c.fillRect(GX1, GY0 - 6, 6, GY1 - GY0 + 6); c.fillRect(20, GY1, W - 40, 3); c.fillRect(BX - 3, BY + 8, 6, 3);
      c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(kx - 14, GY1 - 2, 28, 5); c.drawImage(sArq, Math.round(kx - 16), GY1 - 76); c.fillStyle = AMA; c.fillRect(Math.round(kx - 22), GY1 - 50, 6, 8); c.fillRect(Math.round(kx + 16), GY1 - 50, 6, 8);
      if (estado === 'apunta') { const mx = mira(), fuera = mx < GX0 + 8 || mx > GX1 - 8; c.fillStyle = fuera ? ROSA : AMA; for (let k = 1; k <= 8; k++) { const q = k / 9; c.fillRect(BX + (mx - BX) * q - 2, BY + (GY1 - 34 - BY) * q - 2, 5, 5); } c.fillRect(mx - 9, GY1 - 43, 18, 4); c.fillRect(mx - 2, GY1 - 50, 4, 18); }
      let bx = BX, by = BY, br = 9; if (tiro) { const p = Math.min(1, tiro.p); bx = BX + (tiro.x - BX) * p; by = BY + (GY1 - 34 - BY) * p - Math.sin(p * Math.PI) * 40; br = 9 - 3.5 * p; }
      c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(bx - br, (tiro ? BY + (GY1 - 6 - BY) * Math.min(1, tiro.p) : BY + 8), br * 2, 3); c.fillStyle = INK; c.fillRect(bx - br - 2, by - br - 2, br * 2 + 4, br * 2 + 4); c.fillStyle = '#FFFFFF'; c.fillRect(bx - br, by - br, br * 2, br * 2); c.fillStyle = INK; c.fillRect(bx - 2, by - 2, 4, 4);
      c.drawImage(spr, BX - 62, BY - 62);
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, '⚽ ' + goles, 12, 19, 12, '#FFFFFF', 'left'); T(c, '✖'.repeat(fallos) + '·'.repeat(Math.max(0, 3 - fallos)), W - 12, 19, 12, ROSA, 'right');
      if (cartel && (cartel.v -= dt) > 0) T(c, cartel.s, W / 2, 250, 20, cartel.col);
      if (estado === 'espera') { velo(c, W, H); T(c, 'PENALES', W / 2, 190, 24, AMA); T(c, 'LA FLECHA SE MUEVE SOLA', W / 2, 240, 8, '#FFFFFF'); T(c, 'TOCÁ PARA PATEAR', W / 2, 260, 8, '#FFFFFF'); T(c, 'TRES FALLOS Y SE TERMINA', W / 2, 280, 8, '#FFFFFF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 320, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.goles + ' GOLES', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- LA PIEDRA PESCA (día 46, fiesta en el río): mové el anzuelo con el dedo, enganchá hasta 4 peces y subilos al bote. Más peces juntos = más puntos; las medusas y botas te hacen soltar todo. ---------- */
  function pescapiedra() {
    const J = abrir('🎣 LA PIEDRA PESCA', 'buzo', 480), { c, W, H } = J, R = (x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h); };
    J.jugando = () => estado === 'juega';
    const SUP = 116, COL = ['#FF6FA8', '#7FD8FF', '#FFE14D', '#8CF29B', '#C9A8FF']; let hx, hy, tx, ty, pe, eng, car, pts, reloj, prox, estado, gotas, golpe, muerto = 0, fin = null;
    function empezar() { hx = tx = 180; hy = ty = 170; pe = []; eng = []; car = []; gotas = []; pts = 0; reloj = 45; prox = 0; golpe = 0; fin = null; estado = 'espera'; for (let i = 0; i < 5; i++) nuevo(true); }
    const pintaInfo = () => { const r = recDe('pescapiedra'); J.info.textContent = `Enganchá peces y subilos · Récord: ${r ? r + ' puntos' : '—'}`; };
    function nuevo(adentro) { const d = Math.random() < 0.5 ? 1 : -1, q = Math.random(), lleva = 45 - reloj, tipo = q < 0.05 + lleva * 0.0006 ? 'oro' : q < 0.2 + lleva * 0.004 ? 'medusa' : q < 0.3 ? 'bota' : 'pez'; pe.push({ tipo, d, x: adentro ? 30 + Math.random() * 300 : d > 0 ? -30 : W + 30, y: 170 + Math.random() * 270, v: (34 + Math.random() * 46 + lleva * 0.8) * (tipo === 'oro' ? 1.7 : tipo === 'pez' ? 1 : 0.6), k: COL[Math.floor(Math.random() * 5)], f: Math.random() * 6 }); }
    const mover = e => { const [x, y] = J.pos(e); tx = Math.max(12, Math.min(W - 12, x)); ty = Math.max(SUP - 6, Math.min(458, y - 26)); };
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 700) empezar(); return; } if (estado === 'espera') { estado = 'juega'; return; } mover(e); };
    J.cv.onpointermove = e => { if (estado === 'juega') mover(e); }; J.cv.onpointerup = () => {};
    function pez(x, y, d, k, e = 1, oro = false, feliz = false) { const r = (a, b, w, h, q) => R(d > 0 ? x + a * e : x - (a + w) * e, y + b * e, w * e, h * e, q); r(-19, -9, 9, 18, INK); r(-17, -7, 6, 14, k); r(-11, -9, 24, 18, INK); r(-7, -11, 16, 22, INK); r(12, -6, 4, 12, INK); r(-9, -7, 22, 14, k); r(-6, -9, 14, 18, k); r(-7, 3, 18, 4, '#FFFFFF'); r(-3, -9, 3, 12, oro ? '#FFF6C8' : 'rgba(0,0,0,.18)'); r(5, -5, 6, 6, '#FFFFFF'); r(feliz ? 7 : 8, -3, 3, 3, INK); }
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; golpe = Math.max(0, golpe - dt);
      const vm = 420 * dt, dx = tx - hx, dy = ty - hy, dd = Math.hypot(dx, dy); if (estado === 'juega') { if (dd > vm) { hx += dx / dd * vm; hy += dy / dd * vm; } else { hx = tx; hy = ty; }
        reloj -= dt; if ((prox -= dt) <= 0 && pe.length < 12) { nuevo(); prox = 0.55 + Math.random() * 0.5; }
        for (const q of pe) { q.x += q.d * q.v * dt; q.y += Math.sin(now / 500 + q.f) * 9 * dt; }
        for (const q of [...pe]) { if (Math.hypot(q.x + q.d * 8 - hx, q.y - hy) < 17) { if (q.tipo === 'medusa' || q.tipo === 'bota') { if (golpe <= 0) { golpe = 1; pierde(); car.push({ x: hx, y: hy - 20, s: q.tipo === 'bota' ? '¡UNA BOTA!' : '¡AUCH!', t: 0, k: '#FF8A80' }); for (const z of eng) pe.push({ ...z, x: hx, y: hy, d: Math.random() < 0.5 ? 1 : -1, v: 130 }); eng = []; if (q.tipo === 'bota') pe.splice(pe.indexOf(q), 1); } } else if (eng.length < 4 && golpe <= 0) { eng.push(q); pe.splice(pe.indexOf(q), 1); nota(420 + eng.length * 90, 0.1); } } }
        pe = pe.filter(q => q.x > -50 && q.x < W + 50);
        if (hy < SUP + 6 && eng.length) { const n = eng.length, g = eng.reduce((a, q) => a + (q.tipo === 'oro' ? 5 : 1), 0) * n; pts += g; car.push({ x: Math.max(60, Math.min(300, hx)), y: SUP - 8, s: n > 2 ? '¡x' + n + '! +' + g : '+' + g, t: 0, k: '#FFE14D' }); eng = []; sube(); for (let i = 0; i < 16; i++) gotas.push({ x: hx, y: SUP, vx: (Math.random() - 0.5) * 200, vy: -Math.random() * 200, t: 0 }); }
        if (reloj <= 0) { reloj = 0; estado = 'fin'; muerto = performance.now(); if (pts) fin = { pts, ...record('pescapiedra', pts) }; else fin = { pts: 0, rec: recDe('pescapiedra') || 0 }; pintaInfo(); if (fin.mejor) sube(); } }
      for (const g of gotas) { g.t += dt; g.x += g.vx * dt; g.y += g.vy * dt; g.vy += 500 * dt; } gotas = gotas.filter(g => g.t < 0.7); for (const q of car) q.t += dt; car = car.filter(q => q.t < 1);
      R(0, 0, W, SUP, '#8FDBFF'); for (let i = 0; i < 12; i++) { const h = 26 + (i * 37) % 18; R(i * 32 - 4, SUP - h - 2, 31, h, '#2E8B3D'); R(i * 32, SUP - h + 2, 10, 6, '#5CBF6A'); } for (let i = 0; i < 7; i++) R(0, SUP + i * 52, W, 53, ['#2D9BF5', '#258DE6', '#1E7FD6', '#1870C4', '#1361B0', '#0E529B', '#0A4486'][i]); for (let i = 0; i < 9; i++) R((i * 46 + now / 30) % (W + 30) - 30, SUP + 2 + (i % 2) * 5, 22, 3, '#CDEEFF'); R(0, 462, W, 18, '#D9B668'); for (let i = 0; i < 6; i++) { const s = Math.sin(now / 500 + i) * 3; R(24 + i * 62 + s, 430 + (i % 3) * 8, 6, 36, '#1E8E5A'); R(34 + i * 62 - s, 442, 5, 24, '#27A86B'); }
      // bote con la piedra; la línea baja desde la caña
      const by = SUP - 4 + Math.sin(now / 600) * 2; const px = 62; R(px - 50, by - 12, 100, 22, INK); R(px - 47, by - 10, 94, 8, '#B9803F'); R(px - 40, by - 2, 80, 9, '#8D5524'); const rr = (a, b, w, h, k) => R(px - 8 + a * 1.35, by - 11 + b * 1.35, w * 1.35, h * 1.35, k); rr(-17, -16, 34, 16, INK); rr(-13, -22, 26, 8, INK); rr(-15.5, -14.5, 31, 13, '#90A4AE'); rr(-11.5, -20.5, 23, 8, '#B0BEC5'); rr(-4, -11, 3, 3, INK); rr(5, -11, 3, 3, INK); rr(-1, -5, 5, 1.6, INK); for (let i = 0; i < 4; i++) rr(-6 + i * 1.4, -24 - i * 3, 12 - i * 2.8, 3.2, i % 2 ? '#FFE14D' : '#FF3D7F');
      c.lineWidth = 5; c.strokeStyle = '#8D5524'; c.beginPath(); c.moveTo(px + 14, by - 22); c.lineTo(px + 62, by - 52); c.stroke(); c.lineWidth = 1.6; c.strokeStyle = '#FFFFFF'; c.beginPath(); c.moveTo(px + 62, by - 52); c.quadraticCurveTo((px + 62 + hx) / 2, by - 40, hx, hy - 8); c.stroke();
      for (const q of pe) { if (q.tipo === 'pez') pez(q.x, q.y, q.d, q.k); else if (q.tipo === 'oro') { pez(q.x, q.y, q.d, '#FFC300', 1.3, true); if (Math.floor(now / 120) % 2) { R(q.x - 22, q.y - 18, 4, 4, '#FFFFFF'); R(q.x + 18, q.y + 12, 4, 4, '#FFFFFF'); } } else if (q.tipo === 'medusa') { const s = Math.sin(now / 200 + q.f) * 3; R(q.x - 14, q.y - 14, 28, 18, INK); R(q.x - 12, q.y - 12, 24, 14, '#E94FA0'); R(q.x - 9, q.y - 10, 8, 4, '#FF9BD0'); R(q.x - 6, q.y - 4, 3, 4, INK); R(q.x + 4, q.y - 4, 3, 4, INK); for (let i = 0; i < 4; i++) R(q.x - 11 + i * 6.5 + (i % 2 ? s : -s), q.y + 4, 3, 13, '#E94FA0'); } else { R(q.x - 10, q.y - 15, 14, 24, INK); R(q.x - 10, q.y + 1, 24, 12, INK); R(q.x - 8, q.y - 13, 10, 20, '#8D5524'); R(q.x - 8, q.y + 3, 20, 5, '#8D5524'); R(q.x - 8, q.y + 8, 20, 3, '#5D3A1A'); } }
      if (golpe <= 0 || Math.floor(now / 70) % 2) { R(hx - 2, hy - 10, 4, 14, INK); R(hx - 7, hy + 3, 9, 4, INK); R(hx - 8, hy - 3, 4, 8, INK); R(hx - 1, hy - 9, 2, 12, '#ECEFF1'); R(hx - 4, hy - 14, 8, 6, '#E53935'); } eng.forEach((q, i) => { c.save(); c.translate(hx + (i % 2 ? 9 : -9), hy + 14 + Math.floor(i / 2) * 13); c.rotate(-1.57 + Math.sin(now / 90 + i) * 0.25); pez(0, 0, 1, q.tipo === 'oro' ? '#FFC300' : q.k, 0.8, q.tipo === 'oro', true); c.restore(); });
      for (const g of gotas) R(g.x, g.y, 4, 4, '#FFFFFF'); for (const q of car) T(c, q.s, q.x, q.y - q.t * 36, 13, q.k);
      R(0, 0, W, 40, INK); R(0, 0, W, 36, '#16224A'); T(c, '🐟 ' + pts, 12, 19, 12, '#FFFFFF', 'left'); T(c, Math.ceil(reloj) + 's', W - 12, 19, 13, reloj < 8 ? ROSA : AMA, 'right'); if (estado === 'juega' && eng.length > 1) T(c, 'x' + eng.length + (eng.length === 4 ? ' ¡SUBÍ!' : ''), W / 2 + 40, 60, 14, AMA);
      if (estado === 'espera') { velo(c, W, H); T(c, 'LA PIEDRA', W / 2, 130, 24, AMA); T(c, 'PESCA', W / 2, 168, 24, AMA); T(c, 'MOVÉ EL ANZUELO CON EL DEDO', W / 2, 224, 8, '#FFFFFF'); T(c, 'ENGANCHÁ PECES Y SUBILOS', W / 2, 244, 8, '#FFFFFF'); T(c, 'MÁS PECES JUNTOS = MÁS PUNTOS', W / 2, 272, 8, '#FFE14D'); T(c, 'OJO CON MEDUSAS Y BOTAS', W / 2, 294, 8, '#FF9FBF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 336, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.pts + (fin.pts === 1 ? ' PUNTO' : ' PUNTOS'), 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- CADENA DE FUEGOS (día 45, Año Nuevo): suben cohetes; tocá uno y su explosión enciende a los que tiene cerca. Cuanto más larga la cadena, más puntos. ---------- */
  function fuegos() {
    const J = abrir('🎆 CADENA DE FUEGOS', 'memoria', 480), { c, W, H } = J, R = (x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h); };
    J.jugando = () => estado === 'juega';
    const COL = ['#FFE14D', '#FF6FA8', '#7FD8FF', '#8CF29B', '#C9A8FF', '#FF9F1C'];
    let co, ex, car, pts, reloj, prox, estado, muerto = 0, fin = null, tiros, mejorC;
    function empezar() { co = []; ex = []; car = []; pts = 0; reloj = 40; prox = 0; tiros = 0; mejorC = 0; fin = null; estado = 'espera'; }
    const pintaInfo = () => { const r = recDe('fuegos'); J.info.textContent = `Tocá un cohete y armá cadenas · Récord: ${r ? r + ' puntos' : '—'}`; };
    const suelta = () => { co.push({ x: 30 + Math.random() * 300, y: 420, vx: (Math.random() - 0.5) * 34, vy: -(120 + Math.random() * 70 + (40 - reloj) * 1.4), k: COL[Math.floor(Math.random() * 6)], oro: Math.random() < 0.08 }); };
    function boom(q, n, id) { co.splice(co.indexOf(q), 1); ex.push({ x: q.x, y: q.y, k: q.oro ? '#FFFFFF' : q.k, t: 0, n, id, r: q.oro ? 92 : 62 }); const g = n * (q.oro ? 3 : 1); pts += g; id.n = Math.max(id.n, n); id.s += g; mejorC = Math.max(mejorC, n); nota(360 + Math.min(n, 12) * 60, 0.12); car.push({ x: q.x, y: q.y, s: '+' + g, t: 0 }); }
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 700) empezar(); return; } if (estado === 'espera') { estado = 'juega'; for (let i = 0; i < 4; i++) suelta(); return; }
      const [x, y] = J.pos(e); let m = null, d0 = 40; for (const q of co) { const d = Math.hypot(q.x - x, q.y - y); if (d < d0) { d0 = d; m = q; } } if (m) boom(m, 1, { n: 1, s: 0 }); };
    J.cv.onpointermove = () => {}; J.cv.onpointerup = () => {};
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now;
      if (estado === 'juega') { reloj -= dt; if ((prox -= dt) <= 0 && reloj > 0) { suelta(); if (Math.random() < 0.35) suelta(); prox = Math.max(0.2, 0.52 - (40 - reloj) * 0.007); }
        for (const q of co) { q.x += q.vx * dt; q.y += q.vy * dt; if (q.x < 14 || q.x > W - 14) q.vx *= -1; } co = co.filter(q => q.y > 30);
        for (const e of [...ex]) if (e.t > 0.09 && e.t < 0.5) { const r = e.r * Math.min(1, e.t / 0.22); for (const q of [...co]) if (Math.hypot(q.x - e.x, q.y - e.y) < r + 6) boom(q, e.n + 1, e.id); }
        if (reloj <= 0) { reloj = 0; if (!ex.length) { estado = 'fin'; muerto = performance.now(); if (pts) fin = { pts, ...record('fuegos', pts) }; else fin = { pts: 0, rec: recDe('fuegos') || 0 }; pintaInfo(); if (fin.mejor) sube(); } } }
      for (const e of ex) { e.t += dt; if (e.t > 0.9 && !e.fin) e.fin = 1; } for (const e of ex) if (e.fin === 1) { e.fin = 2; if (e.n === e.id.n && e.id.n > 2 && !e.id.v) { e.id.v = 1; car.push({ x: W / 2, y: 120, s: '¡CADENA x' + e.id.n + '!', t: -0.5, g: 1 }); if (e.id.n > 4) sube(); } } ex = ex.filter(e => e.t < 0.95); for (const q of car) q.t += dt; car = car.filter(q => q.t < 0.8);
      ['#0B0A2A', '#120F3A', '#1A154B', '#241C5E', '#30246F', '#3D2C80'].forEach((k, i) => R(0, 36 + i * 64, W, 65, k)); for (let i = 0; i < 46; i++) R((i * 79) % W, 44 + (i * 47) % 290, 2, 2, (i + Math.floor(now / 300)) % 6 ? '#8E88C9' : '#FFFFFF');
      for (let i = 0; i < 13; i++) { const h = 50 + (i * 37) % 64; R(i * 29 - 6, 440 - h, 28, h, '#0D0B22'); for (let a = 0; a < 3; a++) for (let b = 0; b < h / 14 - 1; b++) if ((i * 3 + a * 5 + b * 7) % 4) R(i * 29 - 2 + a * 8, 446 - h + b * 14, 4, 6, (i + a + b) % 3 ? '#FFE27A' : '#7FD8FF'); } R(0, 436, W, 44, INK); R(0, 440, W, 40, '#2E8B57');
      for (let i = 0; i < 9; i++) { const x = 22 + i * 40, y = 474 - Math.abs(Math.sin(now / 220 + i)) * (ex.length ? 9 : 2), k = COL[i % 6]; R(x - 8, y - 30, 16, 26, INK); R(x - 6, y - 28, 12, 10, '#FFD3A5'); R(x - 6, y - 28, 12, 4, i % 2 ? '#5D2E1F' : '#212121'); R(x - 6, y - 18, 12, 12, k); if (ex.length) { R(x - 12, y - 32, 4, 16, '#FFD3A5'); R(x + 8, y - 32, 4, 16, '#FFD3A5'); } }
      for (const q of co) { for (let i = 0; i < 5; i++) R(q.x - 2 - (q.vx > 0 ? i : -i) * 0.8, q.y + 14 + i * 7, 4, 5, i < 2 ? '#FFFFFF' : i < 4 ? '#FFE14D' : '#FF9F1C'); R(q.x - 7, q.y - 14, 14, 28, INK); R(q.x - 5, q.y - 12, 10, 24, q.oro ? '#FFC300' : q.k); R(q.x - 5, q.y - 4, 10, 5, '#FFFFFF'); R(q.x - 3, q.y - 19, 6, 6, q.oro ? '#FFFFFF' : '#E53935'); if (q.oro && Math.floor(now / 90) % 2) { R(q.x - 13, q.y - 2, 4, 4, '#FFF6C8'); R(q.x + 9, q.y - 8, 4, 4, '#FFF6C8'); } }
      for (const e of ex) { const r = e.r * (1 - Math.exp(-e.t * 9)), z = Math.max(1, 8 * (1 - e.t / 0.95)); c.globalAlpha = Math.max(0, 0.2 - e.t * 0.3); c.fillStyle = e.k; c.beginPath(); c.arc(e.x, e.y, r, 0, 7); c.fill(); c.globalAlpha = 1; for (let a = 0; a < 14; a++) for (const f of [1, 0.6]) R(e.x + Math.cos(a * 0.449) * r * f - z / 2, e.y + Math.sin(a * 0.449) * r * f + e.t * e.t * 30 - z / 2, z, z, (a + Math.floor(e.t * 16)) % 3 ? e.k : '#FFFFFF'); }
      for (const q of car) if (q.t > -0.5) T(c, q.s, q.x, q.y - Math.max(0, q.t) * 40, q.g ? 18 : 12, q.g ? AMA : '#FFFFFF');
      R(0, 0, W, 40, INK); R(0, 0, W, 36, '#16224A'); T(c, '🎆 ' + pts, 12, 19, 12, '#FFFFFF', 'left'); T(c, Math.ceil(reloj) + 's', W - 12, 19, 13, reloj < 8 ? ROSA : AMA, 'right');
      if (estado === 'espera') { velo(c, W, H); T(c, 'CADENA', W / 2, 130, 24, AMA); T(c, 'DE FUEGOS', W / 2, 168, 24, AMA); T(c, 'TOCÁ UN COHETE CERCA DE OTROS', W / 2, 226, 8, '#FFFFFF'); T(c, 'LA EXPLOSIÓN LOS ENCIENDE', W / 2, 246, 8, '#FFFFFF'); T(c, 'CADENA LARGA = MÁS PUNTOS', W / 2, 280, 8, '#FF9FBF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 326, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.pts + (fin.pts === 1 ? ' PUNTO' : ' PUNTOS'), 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- FIRMÁ LA LEY (día 44, la alcaldesa): llegan leyes al escritorio; firmá las buenas y rechazá las malas antes de que se acabe el tiempo de cada una. ---------- */
  function leyes() {
    const J = abrir('🏛️ FIRMÁ LA LEY', 'memoria', 480), { c, W, H } = J, R = (x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h); };
    J.jugando = () => estado === 'juega';
    const SI = ['SIESTA PARA TODOS', 'TOSTADAS GRATIS', 'MÁS GATOS EN LA PLAZA', 'HELADO LOS VIERNES', 'PLANTAR MIL ÁRBOLES', 'WIFI EN EL PARQUE', 'ABRAZOS OBLIGATORIOS', 'OTRA PILETA GIGANTE', 'RECREO MÁS LARGO', 'CUIDAR A LOS PERRITOS', 'PIZZA EN LA ALCALDÍA', 'MÚSICA EN LA CALLE', 'BICISENDA CON CORAZONES', 'FERIADO DE LA PIEDRA', 'CINE BAJO LAS ESTRELLAS', 'TOBOGÁN EN LA ESCUELA'],
      NO = ['PROHIBIDO JUGAR', 'HELADO SIN SABOR', 'LUNES DOS VECES', 'APAGAR LAS ESTRELLAS', 'PIZZA SIN QUESO', 'PROHIBIDO REÍRSE', 'TIRAR BASURA AL LAGO', 'ECHAR A LA PIEDRA', 'MEDIAS SIEMPRE MOJADAS', 'CORTAR TODOS LOS ÁRBOLES', 'MÚSICA A LAS 4 AM', 'PILETA SIN AGUA', 'TOSTADAS QUEMADAS', 'GATOS SIN SIESTA', 'WIFI SOLO LOS MARTES', 'COLA DE 9 HORAS'];
    let ley, buena, t0, dura, pts, vidas, racha, estado, sello = 0, bien = true, sale = 0, usadas, muerto = 0, fin = null, prox = 0;
    const P = (s, x, y, sz, k = INK) => { c.font = `${sz}px "Press Start 2P", monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = k; c.fillText(s, x, y); };
    function nueva() { buena = Math.random() < 0.5; const L = buena ? SI : NO; let q = L.filter(l => !usadas.includes(l)); if (!q.length) { usadas = []; q = L; } ley = q[Math.floor(Math.random() * q.length)]; usadas.push(ley); dura = Math.max(1.5, 4.6 - pts * 0.09); t0 = dura; sello = 0; prox = 0; sale = 0; }
    function empezar() { pts = 0; vidas = 3; racha = 0; usadas = []; fin = null; estado = 'espera'; nueva(); }
    const pintaInfo = () => { const r = recDe('leyes'); J.info.textContent = `Firmá las buenas, rechazá las malas · Récord: ${r || '—'}`; };
    function decide(v) { if (sello) return; bien = v === buena; sello = v === null ? 3 : v ? 1 : 2; prox = 0.55; if (bien) { pts++; racha++; nota(480 + Math.min(racha, 12) * 40, 0.12); if (pts % 10 === 0) { sube(); vidas = Math.min(3, vidas + 1); } } else { vidas--; racha = 0; prox = 0.95; pierde(); } }
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 700) empezar(); return; } if (estado === 'espera') { estado = 'juega'; return; } const [x, y] = J.pos(e); if (y > 370) decide(x > W / 2); };
    J.cv.onpointermove = () => {}; J.cv.onpointerup = () => {};
    const parte = s => { const o = []; let l = ''; for (const w of s.split(' ')) { if ((l + ' ' + w).trim().length > 14) { o.push(l); l = w; } else l = (l + ' ' + w).trim(); } o.push(l); return o; };
    const cora = (x, y, u, k) => { for (const [a, b, w] of [[-3, 0, 2], [1, 0, 2], [-4, 1, 8], [-4, 2, 8], [-3, 3, 6], [-2, 4, 4], [-1, 5, 2]]) R(x + a * u, y + b * u, w * u, u + 0.5, k); };
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now;
      if (estado === 'juega') { if (sello) { sale += dt; if ((prox -= dt) <= 0) { if (vidas <= 0) { estado = 'fin'; muerto = performance.now(); if (pts) fin = { pts, ...record('leyes', pts) }; else fin = { pts: 0, rec: recDe('leyes') || 0 }; pintaInfo(); if (fin.mejor) sube(); } else nueva(); } } else if ((t0 -= dt) <= 0) decide(null); }
      R(0, 0, W, H, '#C9A877'); for (let j = 0; j < 12; j++) for (let i = 0; i < 10; i++) R(i * 40 - (j % 2) * 20, 48 + j * 18, 38, 1.5, '#B08E5E'); for (const x of [6, 326]) { R(x - 3, 36, 34, 240, INK); R(x, 36, 28, 240, '#F2E3C2'); R(x + 18, 36, 10, 240, '#D8C49A'); }
      // la alcaldesa y su ayudante, atrás del escritorio
      const cx = 92, ay = Math.abs(Math.sin(now / 260)) * 3, f = sello && !bien; R(cx - 22, 214 - ay, 44, 62, INK); R(cx - 19, 217 - ay, 38, 60, '#1FB5A3'); R(cx - 24, 166 - ay, 48, 56, INK); R(cx - 21, 169 - ay, 42, 50, '#E0562B'); R(cx - 15, 178 - ay, 30, 30, '#FFD3A5'); R(cx - 9, 190 - ay, 5, 6, INK); R(cx + 5, 190 - ay, 5, 6, INK); if (f) R(cx - 5, 201 - ay, 10, 3, '#B23A1E'); else R(cx - 7, 200 - ay, 14, 4, '#B23A1E'); R(cx - 14, 168 - ay, 8, 6, '#FF3D7F'); R(cx - 2, 168 - ay, 8, 6, '#FF3D7F'); R(cx - 6, 169 - ay, 4, 4, '#FFE14D');
      const px = 272; R(px - 42, 236, 84, 42, INK); R(px - 32, 220, 64, 20, INK); R(px - 39, 239, 78, 40, '#90A4AE'); R(px - 29, 223, 58, 20, '#B0BEC5'); R(px - 20, 246, 8, 8, INK); R(px + 4, 246, 8, 8, INK); R(px - 10, 262, 13, 3, INK); for (let i = 0; i < 6; i++) R(px - 17 + i * 2.7, 218 - i * 7, 34 - i * 5.4, 7.4, i % 2 ? '#FFE14D' : '#FF3D7F'); if (f) P('...', px, 164, 14, '#FFFFFF');
      R(0, 274, W, 206, INK); R(0, 278, W, 202, '#8D5524'); R(0, 278, W, 8, '#B9803F');
      if (estado !== 'espera') { const k = sello && prox < 0.25 ? (0.25 - prox) * 4 : 0, Y = 62 - k * 420 * (k > 0 ? 1 : 0) + 0, y = sello ? Y : 62 + Math.max(0, (t0 - dura + 0.18) / 0.18) * -260; R(47, y + 5, 266, 112, INK); R(43, y, 266, 112, INK); R(46, y + 3, 260, 106, '#FFF6DC'); P('LEY N° ' + (pts + (sello && bien ? 0 : 1)), W / 2 - 4, y + 21, 8, '#2F80ED'); const ls = parte(ley); ls.forEach((l, i) => P(l, W / 2 - 4, y + 62 + (i - (ls.length - 1) / 2) * 22, 13)); if (!sello) { R(56, y + 95, 240, 8, '#E7D5A8'); R(56, y + 95, 240 * Math.max(0, t0 / dura), 8, t0 / dura < 0.3 ? '#E53935' : '#43A047'); }
        if (sello) { c.save(); c.translate(W / 2 + 60, y + 72); c.rotate(-0.22); const col = sello === 1 ? '#2E7D32' : '#C62828', tx = sello === 3 ? 'TARDE' : sello === 1 ? 'FIRMADA' : 'RECHAZADA', w = tx.length * 12 + 18; R(-w / 2, -17, w, 34, col); R(-w / 2 + 3, -14, w - 6, 28, '#FFF6DC'); P(tx, 0, 1, 11, col); c.restore(); } }
      for (const [x, k, s, tx] of [[14, '#FF6F61', 0, 'RECHAZAR'], [184, '#6FDC8C', 1, 'FIRMAR']]) { const on = sello === (s ? 1 : 2); R(x + 4, 384, 162, 82, 'rgba(0,0,0,.4)'); R(x, 380 + (on ? 4 : 0), 162, 82, INK); R(x + 3, 383 + (on ? 4 : 0), 156, 76, on ? '#FFFFFF' : k); if (s) cora(x + 81, 394 + (on ? 4 : 0), 4, INK); else for (let i = -3; i <= 3; i++) { R(x + 78 + i * 5, 405 + i * 5, 7, 7, INK); R(x + 78 + i * 5, 405 - i * 5, 7, 7, INK); } P(tx, x + 81, 444 + (on ? 4 : 0), 11); }
      if (sello && !bien && estado === 'juega') P(sello === 3 ? '¡MUY LENTO!' : buena ? '¡ERA BUENA!' : '¡ERA MALÍSIMA!', W / 2, 324, 15, '#FFE14D'); else if (racha > 2 && estado === 'juega') P('¡RACHA x' + racha + '!', W / 2, 324, 14, '#FFE14D');
      R(0, 0, W, 40, INK); R(0, 0, W, 36, '#16224A'); T(c, '🏛️ ' + pts, 12, 19, 12, '#FFFFFF', 'left'); T(c, '♥'.repeat(Math.max(0, vidas)), W - 12, 19, 14, ROSA, 'right');
      if (estado === 'espera') { velo(c, W, H); T(c, 'FIRMÁ', W / 2, 130, 24, AMA); T(c, 'LA LEY', W / 2, 168, 24, AMA); T(c, 'FIRMÁ LAS LEYES BUENAS', W / 2, 226, 9, '#FFFFFF'); T(c, 'Y RECHAZÁ LAS MALAS', W / 2, 246, 9, '#FFFFFF'); T(c, 'CADA VEZ HAY MENOS TIEMPO', W / 2, 280, 9, '#FF9FBF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 326, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.pts + (fin.pts === 1 ? ' LEY' : ' LEYES'), 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- SEGUÍ LA COREO (día 43, Pixel-Pop): la piedra marca los pasos y hay que repetirlos en orden. Cada ronda suma un paso y va más rápido. ---------- */
  function coreo() {
    const J = abrir('🎤 SEGUÍ LA COREO', 'memoria', 480), { c, W, H } = J, R = (x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h); };
    J.jugando = () => estado === 'mira' || estado === 'repite';
    const COL = ['#FF6FA8', '#7FD8FF', '#FFE27A', '#B388FF'], NOM = ['ARRIBA', 'IZQUIERDA', 'DERECHA', 'CORAZÓN'], TONO = [660, 440, 550, 880], BX = [[14, 306], [184, 306], [14, 384], [184, 384]];
    let sec, paso, t0, estado, pose = -1, hasta = 0, pts, muerto = 0, fin = null, reloj = 0, mal = 0;
    const P = (s, x, y, sz, k = INK) => { c.font = `${sz}px "Press Start 2P", monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = k; c.fillText(s, x, y); };
    const cora = (x, y, u, k) => { for (const [a, b, w] of [[-3, 0, 2], [1, 0, 2], [-4, 1, 8], [-4, 2, 8], [-3, 3, 6], [-2, 4, 4], [-1, 5, 2]]) R(x + a * u, y + b * u, w * u, u + 0.5, k); };
    const vel = () => Math.max(300, 620 - pts * 26);
    function ronda() { let n; do n = Math.floor(Math.random() * 4); while (sec.length > 1 && n === sec[sec.length - 1] && n === sec[sec.length - 2]); sec.push(n); paso = -1; estado = 'mira'; pose = -1; t0 = performance.now() + 700; }
    function empezar() { sec = []; pts = 0; fin = null; pose = -1; mal = 0; estado = 'espera'; }
    const pintaInfo = () => { const r = recDe('coreo'); J.info.textContent = `Repetí los pasos en orden · Récord: ${r ? r + (r === 1 ? ' ronda' : ' rondas') : '—'}`; };
    function perder() { estado = 'fin'; muerto = performance.now(); mal = 0.6; pierde(); if (pts) fin = { pts, ...record('coreo', pts) }; else fin = { pts: 0, rec: recDe('coreo') || 0 }; pintaInfo(); if (fin.mejor) sube(); }
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 700) empezar(); return; } if (estado === 'espera') { ronda(); ronda(); return; } if (estado !== 'repite') return;
      const [x, y] = J.pos(e), i = BX.findIndex(([a, b]) => x >= a - 4 && x <= a + 166 && y >= b - 4 && y <= b + 74); if (i < 0) return;
      pose = i; hasta = performance.now() + 240; if (i !== sec[paso]) { perder(); return; } nota(TONO[i], 0.14); reloj = 5; if (++paso === sec.length) { pts++; estado = 'bien'; t0 = performance.now(); setTimeout(() => sube(), 160); } };
    J.cv.onpointermove = () => {}; J.cv.onpointerup = () => {};
    // bailarín: x, y = pies, p = paso (-1 quieto), e = escala
    function baila(x, y, p, e, ropa, pelo) { const dx = p === 1 ? -9 : p === 2 ? 9 : 0, h = p === 0 || p === 3 ? 7 : 0, r = (a, b, w, z, k) => R(x + dx + a * e, y - h + b * e, w * e, z * e, k), b = (a, q, w, z) => { r(a - 1, q - 1, w + 2, z + 2, INK); r(a, q, w, z, '#FFD3A5'); };
      R(x - 10 * e, y - 2, 20 * e, 5, 'rgba(0,0,0,.35)'); if (p === 0) { b(-11, -34, 3, 13); b(8, -34, 3, 13); } else if (p === 1) { b(-19, -20, 12, 3); b(7, -30, 3, 10); } else if (p === 2) { b(7, -20, 12, 3); b(-10, -30, 3, 10); } else if (p === 3) { b(-9, -38, 3, 14); b(6, -38, 3, 14); b(-6, -40, 12, 3); } else { b(-11, -20, 3, 11); b(8, -20, 3, 11); }
      r(-8, -21, 16, 15, INK); r(-7, -20, 14, 13, ropa); r(-6, -7, 5, 7, INK); r(1, -7, 5, 7, INK); r(-8, -36, 16, 16, INK); r(-7, -35, 14, 14, '#FFD3A5'); r(-7, -35, 14, 5, pelo); r(-4, -28, 2.4, 3, INK); r(2, -28, 2.4, 3, INK); r(-2.4, -23.6, 5, 1.6, '#C0392B'); }
    function roca(x, y, p) { const dx = p === 1 ? -16 : p === 2 ? 16 : 0, h = p === 0 ? 20 : p === 3 ? 8 : 0, r = (a, b, w, z, k) => R(x + dx + a * 1.9, y - h + b * 1.9, w * 1.9, z * 1.9, k); r(-17, -16, 34, 16, INK); r(-13, -22, 26, 8, INK); r(-15.5, -14.5, 31, 13, '#90A4AE'); r(-11.5, -20.5, 23, 8, '#B0BEC5'); r(6, -13, 9, 11, '#78909C'); r(-8, -12, 3.4, 3.4, INK); if (p === 3) r(0.4, -10.6, 4.6, 1.2, INK); else r(1, -12, 3.4, 3.4, INK); r(-4, -6, 5, 1.4, INK); for (let i = 0; i < 6; i++) r(-7 + i * 1.1, -23 - i * 3, 14 - i * 2.2, 3.2, i % 2 ? '#FFE14D' : '#FF3D7F'); r(-2, -43, 4, 4, '#FFFFFF'); if (p === 3) cora(x, y - 122, 4, '#FF3D7F'); }
    function dibIcono(i, x, y) { if (i === 3) { cora(x, y - 12, 4, INK); return; } for (let k = 0; k < 4; k++) { const a = k * 6; if (i === 0) R(x - 3 - a, y - 14 + a, 6 + a * 2, 6.5, INK); else { const s = i === 1 ? -1 : 1; R(x + s * (17 - a) - 3.2, y - 3 - a, 6.5, 6 + a * 2, INK); } } if (i === 0) R(x - 5, y + 8, 10, 10, INK); else R(x + (i === 1 ? -4 : -18), y - 5, 22, 10, INK); }
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; mal = Math.max(0, mal - dt); let guia = -1;
      if (estado === 'mira') { const v = vel(), q = (now - t0) / v, i = Math.floor(q); if (i >= sec.length) { estado = 'repite'; paso = 0; reloj = 6; } else if (i >= 0) { if (i !== paso) { paso = i; nota(TONO[sec[i]], 0.16); } if (q - i < 0.72) guia = sec[i]; } }
      else if (estado === 'repite') { if ((reloj -= dt) <= 0) perder(); } else if (estado === 'bien' && now - t0 > 750) ronda();
      if (now > hasta) pose = -1; const pb = Math.floor(now / 420), fest = estado === 'bien' ? [0, 3][Math.floor(now / 180) % 2] : -1;
      R(0, 0, W, 292, '#1E1440'); for (let j = 0; j < 8; j++) for (let i = 0; i < 12; i++) R(i * 30, 36 + j * 26, 29, 25, (i * 3 + j * 5 + pb) % 9 === 0 ? ['#7A3FB0', '#A23C93', '#3F5FC0'][(i + pb) % 3] : (i + j) % 2 ? '#33205F' : '#3A2569'); R(0, 222, W, 72, '#7E5FD6'); for (let i = 0; i < 12; i++) if ((i + pb) % 4 === 0) R(i * 30, 222, 29, 72, '#9A7BEA'); R(0, 218, W, 4, INK); R(0, 290, W, H - 290, '#1B1236'); R(0, 288, W, 5, '#FF3D7F');
      cora(46, 62, 5, '#FF3D7F'); cora(314, 62, 5, '#FF3D7F'); const gp = fest >= 0 ? fest : guia; roca(180, 238, gp); const up = fest >= 0 ? fest : pose; baila(66, 268, up, 1.5, '#FF6FA8', '#5D2E1F'); baila(294, 268, up, 1.5, '#7FD8FF', '#212121'); baila(180, 282, up, 1.35, '#FFE27A', '#E0A044');
      BX.forEach(([x, y], i) => { const on = guia === i || pose === i; R(x + 4, y + 4, 162, 70, '#000000'); R(x, y, 162, 70, INK); R(x + 3, y + 3, 156, 64, on ? '#FFFFFF' : COL[i]); c.globalAlpha = estado === 'mira' && !on ? 0.45 : 1; dibIcono(i, x + 81, y + 28); P(NOM[i], x + 81, y + 56, 8); c.globalAlpha = 1; });
      R(0, 0, W, 40, INK); R(0, 0, W, 36, '#16224A'); T(c, '🎤 ' + pts, 12, 19, 12, '#FFFFFF', 'left'); if (estado === 'repite') { R(190, 11, 158, 16, INK); R(192, 13, 154 * Math.max(0, Math.min(1, reloj / 6)), 12, reloj < 2 ? ROSA : '#6FDC8C'); }
      if (estado === 'mira') T(c, 'MIRÁ A LA PIEDRA', W / 2, 60, 11, AMA); if (estado === 'repite') T(c, '¡TE TOCA! ' + (paso + 1) + '/' + sec.length, W / 2, 60, 11, '#6FDC8C'); if (estado === 'bien') T(c, '¡IMPECABLE!', W / 2, 60, 15, AMA);
      if (estado === 'espera') { velo(c, W, H); T(c, 'SEGUÍ', W / 2, 130, 24, AMA); T(c, 'LA COREO', W / 2, 168, 24, AMA); T(c, 'MIRÁ LOS PASOS DE LA PIEDRA', W / 2, 226, 9, '#FFFFFF'); T(c, 'Y REPETILOS EN ORDEN', W / 2, 246, 9, '#FFFFFF'); T(c, 'CADA RONDA SUMA UN PASO', W / 2, 280, 9, '#FF9FBF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 326, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.pts + (fin.pts === 1 ? ' RONDA' : ' RONDAS'), 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- EL PUNTO JUSTO (día 42, Tostatrón): hay varias ranuras tostando a la vez; tocá cada una cuando la tostada está dorada. Cruda o quemada pierde una vida. ---------- */
  function tostadas() {
    const J = abrir('🍞 EL PUNTO JUSTO', 'dash', 480), { c, W, H } = J, R = (x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h); };
    J.jugando = () => estado === 'juega';
    const A0 = 0.62, A1 = 0.86, XS = [22, 131, 240]; let ran, pts, vidas, racha, vue, estado, muerto = 0, fin = null, risa = 0;
    const P = (s, x, y, sz, k = INK) => { c.font = `${sz}px "Press Start 2P", monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = k; c.fillText(s, x, y); };
    const nueva = i => { ran[i] = { t: -0.3 - Math.random() * 1.1, v: Math.min(0.75, 0.2 + pts * 0.008) * (0.8 + Math.random() * 0.5) }; };
    const abiertas = () => pts < 4 ? 1 : pts < 12 ? 2 : 3;
    function empezar() { pts = 0; vidas = 3; racha = 0; vue = []; ran = [null, null, null]; fin = null; estado = 'espera'; nueva(1); ran[1].t = 0; }
    const pintaInfo = () => { const r = recDe('tostadas'); J.info.textContent = `Sacá las tostadas doradas · Récord: ${r || '—'}`; };
    const color = p => p < 0.3 ? '#FFF0CF' : p < A0 ? '#F6D79A' : p < A1 ? '#E0A044' : p < 1 ? '#8A4F24' : '#33231D';
    function falla(i, que) { vidas--; racha = 0; risa = 0.9; vue.push({ x: XS[i] + 49, y: 250, vx: (i - 1) * 60 + 20, vy: -330, k: que === 'CRUDA' ? '#FFF0CF' : '#33231D', s: '¡' + que + '!', c: '#E53935', t: 0 }); pierde(); nueva(i); if (vidas <= 0) { estado = 'fin'; muerto = performance.now(); if (pts) fin = { pts, ...record('tostadas', pts) }; else fin = { pts: 0, rec: recDe('tostadas') || 0 }; pintaInfo(); if (fin.mejor) sube(); } }
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 700) empezar(); return; } if (estado === 'espera') { estado = 'juega'; return; }
      const [x, y] = J.pos(e); if (y < 120) return; const i = Math.min(2, Math.max(0, Math.floor(x / 120))), r = ran[i]; if (!r || r.t < 0.08) return;
      if (r.t >= A0 && r.t < A1) { pts++; racha++; nota(520 + Math.min(racha, 12) * 40, 0.12); vue.push({ x: XS[i] + 49, y: 250, vx: (i - 1) * 40, vy: -360, k: '#E0A044', s: racha > 2 ? '¡x' + racha + '!' : '¡DORADA!', c: '#2E7D32', t: 0 }); if (pts % 10 === 0) { sube(); vidas = Math.min(3, vidas + 1); } nueva(i); } else falla(i, r.t < A0 ? 'CRUDA' : 'QUEMADA'); };
    J.cv.onpointermove = () => {}; J.cv.onpointerup = () => {};
    function tosti(x, y, k) { R(x - 27, y, 54, 56, INK); R(x - 32, y + 3, 64, 24, INK); R(x - 24, y + 3, 48, 50, k); R(x - 29, y + 6, 58, 18, k); R(x - 12, y + 18, 5, 6, INK); R(x + 7, y + 18, 5, 6, INK); R(x - 6, y + 30, 12, 3, INK); }
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; risa = Math.max(0, risa - dt);
      if (estado === 'juega') { const ab = abiertas(); [1, 0, 2].forEach((i, o) => { if (o < ab && !ran[i]) nueva(i); }); for (let i = 0; i < 3 && estado === 'juega'; i++) if (ran[i]) { ran[i].t += ran[i].v * dt; if (ran[i].t >= 1.06) falla(i, 'QUEMADA'); } }
      for (const v of vue) { v.t += dt; v.x += v.vx * dt; v.y += v.vy * dt; v.vy += 620 * dt; } vue = vue.filter(v => v.t < 1.1);
      R(0, 0, W, H, '#FFE0B2'); for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) if ((i + j) % 2) R(i * 60, 36 + j * 64, 60, 64, '#FFD08F');
      for (let i = 0; i < 3; i++) { const r = ran[i], x = XS[i] + 49; if (r && r.t > 0) { const y = 196 + Math.max(0, 0.12 - r.t) * -300; tosti(x, y, color(r.t)); if (r.t > A1) for (let h = 0; h < 3; h++) R(x - 16 + h * 14 + Math.sin(now / 120 + h) * 3, 178 - ((now / 14 + h * 13) % 34), 7, 7, '#757575'); } }
      R(8, 238, 344, 150, INK); R(12, 242, 336, 142, '#B0BEC5'); R(12, 242, 336, 12, '#ECEFF1'); R(12, 368, 336, 16, '#78909C'); R(40, 388, 34, 24, INK); R(286, 388, 34, 24, INK); R(30, 408, 54, 14, '#E53935'); R(276, 408, 54, 14, '#E53935');
      for (let i = 0; i < 3; i++) { R(XS[i] + 10, 240, 78, 7, INK); const r = ran[i], X = XS[i] + 6; R(X, 356, 86, 14, INK); R(X + 2, 358, 82, 10, '#FFF6DC'); R(X + 2 + 82 * A0 / 1.06, 358, 82 * (A1 - A0) / 1.06, 10, '#43A047'); if (r && r.t > 0) R(X + 82 * Math.min(1.06, r.t) / 1.06 - 1, 353, 5, 20, '#E53935'); if (!r) P('...', XS[i] + 49, 340, 10, '#546E7A'); }
      const ojo = risa > 0; for (const d of [-1, 1]) { R(180 + d * 62 - 24, 272, 48, 34, '#FFFFFF'); R(180 + d * 62 - 8 - d * 5, 282, 17, 20, '#E53935'); R(180 + d * 62 - 3 - d * 5, 287, 7, 9, INK); for (let q = 0; q < 6; q++) R(180 + d * (24 + q * 12) - 7, 278 - q * 4, 14, 9, INK); } const bh = ojo ? 24 + Math.abs(Math.sin(now / 60)) * 8 : 15; R(130, 316, 100, bh, INK); for (let q = 0; q < 6; q++) R(134 + q * 16, 317, 11, 7, '#FFFFFF');
      for (const v of vue) { tosti(v.x, v.y - 30, v.k); T(c, v.s, Math.max(70, Math.min(290, v.x)), Math.max(70, v.y - 48), 11, v.c === '#E53935' ? '#FF8A80' : '#B9F6CA'); }
      R(0, 0, W, 40, INK); R(0, 0, W, 36, '#16224A'); T(c, '🍞 ' + pts, 12, 19, 12, '#FFFFFF', 'left'); T(c, '♥'.repeat(Math.max(0, vidas)), W - 12, 19, 14, ROSA, 'right');
      if (estado === 'juega') P('TOCÁ CUANDO LLEGUE AL VERDE', W / 2, 450, 9, '#6D4C41');
      if (estado === 'espera') { velo(c, W, H); T(c, 'EL PUNTO', W / 2, 140, 22, AMA); T(c, 'JUSTO', W / 2, 176, 22, AMA); T(c, 'SACÁ CADA TOSTADA', W / 2, 232, 9, '#FFFFFF'); T(c, 'CUANDO ESTÉ DORADA', W / 2, 252, 9, '#FFFFFF'); T(c, 'NI CRUDA NI QUEMADA', W / 2, 286, 9, '#FF9FBF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 330, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.pts + (fin.pts === 1 ? ' TOSTADA' : ' TOSTADAS'), 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- ARMÁ LA HISTORIETA (día 41, tienda de cómics): las viñetas salen mezcladas; tocalas en el orden en que pasa la historia antes de que se acabe el tiempo. ---------- */
  function historieta() {
    const J = abrir('📚 ARMÁ LA HISTORIETA', 'memoria', 480), { c, W, H } = J, FON = ['#35B6FF', '#FFB74D', '#B388FF', '#6FDC8C', '#FF8FB3', '#FFE14D'];
    J.jugando = () => estado === 'juega';
    let vin, n, sig, pts, reloj, idea, ant2 = -1, temb = 0, malo = -1, listo = 0, estado, muerto = 0, fin = null;
    const R = (x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h); };
    const P = (s, x, y, sz, k = INK) => { c.font = `${sz}px "Press Start 2P", monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = k; c.fillText(s, x, y); };
    const cara = (x, y, k, triste) => { R(x - 11, y - 34, 22, 20, INK); R(x - 9, y - 32, 18, 16, '#FFD3A5'); R(x - 9, y - 34, 18, 5, '#5D2E1F'); R(x - 5, y - 26, 3, 4, INK); R(x + 3, y - 26, 3, 4, INK); R(x - 3, y - 20, 6, 2, triste ? '#1565C0' : '#C0392B'); R(x - 9, y - 15, 18, 15, k); R(x - 7, y, 5, 8, '#37474F'); R(x + 2, y, 5, 8, '#37474F'); };
    // cada historia dibuja su momento p (0 = principio, 1 = final) en una viñeta de 96 x 96
    const HIST = [
      ['LA PLANTA CRECE', p => { R(0, 74, 96, 22, '#8D5524'); const a = 8 + p * 50; R(46, 74 - a, 4, a, '#2E7D32'); for (let i = 0; i < Math.round(p * 5); i++) R(i % 2 ? 50 : 32, 66 - i * 9, 14, 6, '#43A047'); if (p > 0.95) { R(36, 6, 24, 20, '#FF3D7F'); R(43, 11, 10, 10, '#FFE14D'); } }],
      ['DESPEGA EL COHETE', p => { R(0, 82, 96, 14, '#546E7A'); const y = 80 - p * 32; R(39, y - 34, 18, 34, INK); R(41, y - 32, 14, 30, '#FFFFFF'); R(44, y - 42, 8, 10, '#E53935'); R(44, y - 24, 8, 8, '#35E0FF'); R(34, y - 8, 6, 10, '#E53935'); R(56, y - 8, 6, 10, '#E53935'); if (p > 0.05) { R(42, y, 12, 8 + p * 14, '#FF9F1C'); R(45, y, 6, 5 + p * 8, '#FFE14D'); } }],
      ['SE COMEN LA TORTA', p => { R(8, 78, 80, 6, '#8D5524'); const w = 66 * (1 - p); if (w > 3) { R(15, 40, w, 38, INK); R(17, 42, Math.max(1, w - 4), 34, '#FF8FB3'); R(17, 42, Math.max(1, w - 4), 10, '#FFFFFF'); } if (p < 0.02) { R(46, 28, 4, 12, '#35E0FF'); R(45, 21, 6, 7, '#FFE14D'); } for (let i = 0; i < Math.round(p * 7); i++) R(80 - i * 10, 72 - (i % 2) * 4, 4, 4, '#C2185B'); }],
      ['SE INFLA EL GLOBO', p => { R(47, 60, 2, 30, INK); if (p < 0.97) { const r = 7 + p * 27; R(48 - r, 58 - r * 1.7, r * 2, r * 1.7, INK); R(50 - r, 60 - r * 1.7, r * 2 - 4, r * 1.7 - 4, '#E53935'); R(53 - r, 63 - r * 1.7, r * 0.4, r * 0.4, '#FFFFFF'); } else { for (let i = 0; i < 9; i++) { const a = i * 0.698; R(45 + Math.cos(a) * 32, 34 + Math.sin(a) * 26, 7, 7, '#E53935'); } P('¡PUM!', 49, 38, 13); } }],
      ['SUBE EL AGUA', p => { cara(48, 74, '#FF9F1C', p > 0.9); const a = 6 + p * 66; c.globalAlpha = 0.78; R(0, 96 - a, 96, a, '#1E88E5'); c.globalAlpha = 1; R(0, 96 - a, 96, 3, '#FFFFFF'); }],
      ['LA PIEDRA SE ACERCA', p => { R(0, 80, 96, 16, '#4E9E35'); cara(16, 72, '#9B51E0', p > 0.4); const r = 9 + p * 21, x = 86 - p * 24; R(x - r, 82 - r * 1.7, r * 2, r * 1.7, INK); R(x - r + 2, 84 - r * 1.7, r * 2 - 4, r * 1.7 - 4, '#90A4AE'); R(x - r * 0.6, 82 - r * 1.1, r * 0.4, r * 0.35, INK); R(x + r * 0.2, 82 - r * 1.1, r * 0.4, r * 0.35, INK); R(x - r * 0.4, 82 - r * 0.45, r * 0.8, r * 0.2, INK); }],
      ['SE HACE DE NOCHE', p => { R(0, 0, 96, 96, ['#81D4FA', '#FFCC80', '#FF8A65', '#7E57C2', '#311B92', '#140A3A'][Math.min(5, Math.floor(p * 5.99))]); R(38, 14 + p * 66, 20, 20, '#FFE14D'); if (p > 0.6) for (let i = 0; i < Math.round((p - 0.5) * 16); i++) R(8 + (i * 37) % 80, 6 + (i * 23) % 40, 3, 3, '#FFFFFF'); R(0, 76, 96, 20, '#2E7D32'); }],
      ['CONSTRUYEN LA TORRE', p => { R(0, 84, 96, 12, '#6CC24A'); const k = 1 + Math.round(p * 5); for (let i = 0; i < k; i++) { R(30 + (i % 2) * 3, 72 - i * 12, 34, 12, INK); R(32 + (i % 2) * 3, 74 - i * 12, 30, 9, FON[i]); } }]
    ];
    function arma() { n = Math.min(6, 3 + Math.floor(pts / 2)); do idea = Math.floor(Math.random() * HIST.length); while (idea === ant2); ant2 = idea; const o = [...Array(n).keys()]; do for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } while (o.every((v, i) => v === i)); vin = o.map(k => ({ k, ok: 0 })); sig = 0; listo = 0; }
    const lugar = i => { const col = n === 4 ? 2 : 3, filas = Math.ceil(n / col); return [(W - col * 108) / 2 + (i % col) * 108 + 6, 270 - filas * 57 + Math.floor(i / col) * 114 + 9]; };
    function empezar() { pts = 0; reloj = 30; fin = null; estado = 'espera'; ant2 = -1; arma(); }
    const pintaInfo = () => { const r = recDe('historieta'); J.info.textContent = `Tocá las viñetas en orden · Récord: ${r ? r + ' historias' : '—'}`; };
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 700) empezar(); return; } if (estado === 'espera') { estado = 'juega'; return; } if (listo > 0) return;
      const [x, y] = J.pos(e); const i = vin.findIndex((v, q) => { const [a, b] = lugar(q); return x >= a - 4 && x <= a + 100 && y >= b - 4 && y <= b + 100; }); if (i < 0 || vin[i].ok) return;
      if (vin[i].k === sig) { vin[i].ok = ++sig; nota(440 + sig * 90, 0.1); if (sig === n) { pts++; reloj = Math.min(40, reloj + n + 1); listo = 0.75; sube(); } } else { reloj -= 3; temb = 0.35; malo = i; pierde(); } };
    J.cv.onpointermove = () => {}; J.cv.onpointerup = () => {};
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; temb = Math.max(0, temb - dt);
      if (estado === 'juega') { if (listo > 0) { if ((listo -= dt) <= 0) arma(); } else if ((reloj -= dt) <= 0) { reloj = 0; estado = 'fin'; muerto = performance.now(); if (pts) { const r = record('historieta', pts); fin = { pts, ...r }; } else fin = { pts: 0, rec: recDe('historieta') || 0 }; pintaInfo(); if (fin.mejor) sube(); } }
      R(0, 0, W, H, '#FFF6DC'); c.fillStyle = '#F6DDB4'; for (let j = 0; j < 30; j++) for (let i = 0; i < 20; i++) c.fillRect(i * 20 + (j % 2) * 10, 40 + j * 16, 4, 4);
      if (estado !== 'espera') vin.forEach((v, i) => { let [x, y] = lugar(i); if (temb > 0 && malo === i) x += Math.sin(now / 18) * 5; R(x - 2, y - 2, 106, 106, INK); R(x - 5, y - 5, 106, 106, v.ok ? '#6FDC8C' : temb > 0 && malo === i ? '#E53935' : INK); c.save(); c.beginPath(); c.rect(x, y, 96, 96); c.clip(); c.translate(x, y); R(0, 0, 96, 96, FON[idea % 6 === 3 ? 0 : (idea + 2) % 6]); HIST[idea][1](v.k / (n - 1)); c.restore(); if (v.ok) { R(x + 68, y + 2, 26, 26, INK); R(x + 70, y + 4, 22, 22, AMA); P(String(v.ok), x + 82, y + 16, 12); } });
      R(0, 0, W, 40, INK); R(0, 0, W, 36, '#16224A'); T(c, '📚 ' + pts, 12, 19, 12, '#FFFFFF', 'left'); R(120, 11, 184, 16, INK); R(122, 13, 180 * Math.min(1, reloj / 40), 12, reloj < 8 ? ROSA : '#6FDC8C'); T(c, Math.ceil(reloj) + 's', W - 12, 19, 11, AMA, 'right');
      if (estado === 'juega') { R(30, 58, W - 60, 40, INK); R(33, 61, W - 66, 34, AMA); P(listo > 0 ? '¡MUY BIEN!' : HIST[idea][0], W / 2, 80, 11); P(sig ? '¿Y DESPUÉS?' : '¿QUÉ PASÓ PRIMERO?', W / 2, 446, 11, '#C2185B'); }
      if (estado === 'espera') { velo(c, W, H); T(c, 'ARMÁ LA', W / 2, 140, 20, AMA); T(c, 'HISTORIETA', W / 2, 176, 22, AMA); T(c, 'TOCÁ LAS VIÑETAS EN EL', W / 2, 232, 9, '#FFFFFF'); T(c, 'ORDEN EN QUE PASARON', W / 2, 252, 9, '#FFFFFF'); T(c, 'SI TE EQUIVOCÁS: -3 SEGUNDOS', W / 2, 286, 8, '#FF9FBF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 330, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.pts + (fin.pts === 1 ? ' HISTORIA' : ' HISTORIAS'), 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- CONTÁ LAS HORMIGAS (día 40, nadie comentó): pasan hormigas mezcladas con otros bichos; al final elegís cuántas eran. Cada ronda pasan más y más rápido. ---------- */
  function hormigas() {
    const J = abrir('🐜 CONTÁ LAS HORMIGAS', 'buscar', 480), { c, W, H } = J;
    J.jugando = () => estado === 'juega';
    let B, ronda, pts, vidas, fase, tf, ops, bien, eleg, estado, muerto = 0, fin = null;
    const azar = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    function arma() { const n = azar(2 + ronda, 4 + Math.floor(ronda * 1.6)), otros = ronda < 2 ? 0 : azar(1, Math.min(9, ronda)), v = Math.min(210, 74 + ronda * 11), l = []; for (let i = 0; i < n + otros; i++) l.push(i < n ? 'h' : Math.random() < 0.5 ? 'v' : 'c'); l.sort(() => Math.random() - 0.5); const carril = [0, 0, 0, 0, 0]; B = l.map(t => { const k = carril.indexOf(Math.min(...carril)), d = carril[k] + azar(34, 74); carril[k] = d; return { t, y: 128 + k * 62 + azar(-9, 9), x: -d, v: v * (0.92 + Math.random() * 0.16), f: Math.random() * 6 }; });
      bien = n; const g1 = azar(1, 2), g2 = azar(1, 2), pos = azar(0, 2); ops = pos === 0 ? [n, n + g1, n + g1 + g2] : pos === 1 ? [n - g1, n, n + g2] : [n - g1 - g2, n - g2, n]; if (ops[0] < 1) ops = [n, n + g1, n + g1 + g2]; fase = 'mira'; eleg = -1; }
    function empezar() { ronda = 1; pts = 0; vidas = 3; fin = null; estado = 'espera'; arma(); }
    const pintaInfo = () => { const r = recDe('hormigas'); J.info.textContent = `Contá solo las hormigas · Récord: ${r ? r + ' hormigas' : '—'}`; };
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 700) empezar(); return; } if (estado === 'espera') { estado = 'juega'; return; } if (fase !== 'elige') return;
      const [x, y] = J.pos(e); if (y < 230 || y > 340) return; const i = Math.floor((x - 24) / 108); if (i < 0 || i > 2) return; eleg = i; fase = 'dice'; tf = 1.3; if (ops[i] === bien) { pts += bien; nota(660, 0.15); sube(); } else { vidas--; pierde(); } };
    J.cv.onpointermove = () => {}; J.cv.onpointerup = () => {};
    function bicho(b, now) { const x = b.x, y = b.y, p = Math.sin(now / 45 + b.f) * 2; if (b.t === 'h') { c.fillStyle = INK; for (const d of [-6, 0, 6]) { c.fillRect(x + d - 1 + p, y + 4, 2, 6); c.fillRect(x + d - 1 - p, y - 9, 2, 6); } c.fillStyle = '#5D2E1F'; c.fillRect(x - 14, y - 6, 11, 11); c.fillRect(x - 4, y - 3, 7, 6); c.fillRect(x + 3, y - 5, 9, 9); c.fillStyle = INK; c.fillRect(x + 8, y - 3, 2, 2); c.fillRect(x + 11, y - 9, 2, 5); c.fillRect(x + 14, y - 7, 2, 4); return; }
      const col = b.t === 'v' ? '#E53935' : '#2F80ED'; c.fillStyle = INK; for (const d of [-5, 1, 7]) { c.fillRect(x + d - 2 + p * 0.6, y + 7, 2, 4); c.fillRect(x + d - 2 - p * 0.6, y - 11, 2, 4); } c.fillRect(x - 12, y - 9, 22, 18); c.fillRect(x + 8, y - 5, 7, 10); c.fillStyle = col; c.fillRect(x - 10, y - 7, 18, 14); c.fillStyle = INK; c.fillRect(x - 10, y - 1, 18, 2); if (b.t === 'v') { c.fillRect(x - 6, y - 5, 3, 3); c.fillRect(x + 2, y + 3, 3, 3); c.fillRect(x - 5, y + 3, 3, 3); c.fillRect(x + 3, y - 5, 3, 3); } c.fillStyle = '#FFFFFF'; c.fillRect(x + 11, y - 3, 2, 2); }
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now;
      if (estado === 'juega') { if (fase === 'mira') { for (const b of B) b.x += b.v * dt; if (B.every(b => b.x > W + 24)) fase = 'elige'; } else if (fase === 'dice' && (tf -= dt) <= 0) { if (vidas <= 0) { estado = 'fin'; muerto = performance.now(); const r = record('hormigas', pts); fin = { pts, ...r }; pintaInfo(); if (r.mejor) sube(); } else { if (ops[eleg] === bien) ronda++; arma(); } } }
      c.fillStyle = '#6CC24A'; c.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) { c.fillStyle = i % 3 ? '#5DB03E' : '#4E9E35'; const x = (i * 83) % W, y = 46 + (i * 57) % (H - 50); c.fillRect(x, y, 3, 9); c.fillRect(x + 5, y + 3, 3, 6); } for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(141,85,36,.28)'; c.fillRect(0, 118 + i * 62, W, 24); }
      if (estado === 'juega' && fase === 'mira') { for (const b of B) if (b.x > -30 && b.x < W + 30) bicho(b, now); }
      const px = 180, py = 462; c.fillStyle = INK; c.fillRect(px - 27, py - 25, 54, 25); c.fillRect(px - 20, py - 34, 40, 12); c.fillStyle = '#90A4AE'; c.fillRect(px - 24, py - 22, 48, 19); c.fillStyle = '#B0BEC5'; c.fillRect(px - 17, py - 31, 34, 11); c.fillStyle = INK; c.fillRect(px - 11, py - 19, 5, 5); c.fillRect(px + 6, py - 19, 5, 5); c.fillRect(px - 4, py - 9, 8, 2); for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? AMA : ROSA; c.fillRect(px - 11 + i * 2, py - 37 - i * 4, 22 - i * 4, 4); }
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, '🐜 ' + pts, 12, 19, 12, '#FFFFFF', 'left'); T(c, 'RONDA ' + ronda, W / 2, 19, 10, AMA); T(c, '♥'.repeat(Math.max(0, vidas)), W - 12, 19, 14, ROSA, 'right');
      if (estado === 'juega' && fase !== 'mira') { T(c, '¿CUÁNTAS HORMIGAS?', W / 2, 180, 13, '#FFFFFF'); ops.forEach((o, i) => { const x = 24 + i * 108, ok = fase === 'dice' && o === bien, mal = fase === 'dice' && i === eleg && o !== bien; c.fillStyle = INK; c.fillRect(x - 3, 237, 102, 96); c.fillStyle = ok ? '#6FDC8C' : mal ? '#FF6B6B' : '#FFFFFF'; c.fillRect(x, 240, 96, 90); T(c, String(o), x + 48, 287, 30, ok || mal ? '#FFFFFF' : AMA); }); if (fase === 'dice') T(c, ops[eleg] === bien ? '¡EXACTO!' : 'ERAN ' + bien, W / 2, 372, 15, ops[eleg] === bien ? AMA : '#FFFFFF'); }
      if (estado === 'espera') { velo(c, W, H); T(c, 'CONTÁ LAS', W / 2, 150, 20, AMA); T(c, 'HORMIGAS', W / 2, 186, 22, AMA); bicho({ t: 'h', x: 130, y: 236, f: 0 }, now); T(c, 'SÍ', 164, 238, 11, '#6FDC8C', 'left'); bicho({ t: 'v', x: 212, y: 236, f: 1 }, now); T(c, 'NO', 240, 238, 11, '#FF6B6B', 'left'); T(c, 'CADA RONDA PASAN MÁS', W / 2, 280, 9, '#FFFFFF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 322, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.pts + ' HORMIGAS', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- BOLICHÓN REBOTÓN (día 39, gigante): la bola de espejos rebota de isla en isla cada vez más alto. Mové el dedo (o el mouse) para guiarla; las islas rajadas se rompen, las que brillan dan un súper rebote. ---------- */
  function boing() {
    const J = abrir('🪩 BOLICHÓN REBOTÓN', 'baile', 480), { c, W, H } = J, R0 = 19, COL = ['#F4F7FF', '#C9D3F2', '#9FB0E3', '#FF8FB3', '#8FEBFF', '#FFF0A0', '#C9A9FF'];
    J.jugando = () => estado === 'juega';
    let b, P, cam, alto, estado, muerto = 0, fin = null, meta, top, humo, izq = 0;
    const nueva = (y, i) => { const m = alto / 10, w = Math.max(50, 92 - m * 0.05), r = Math.random(), k = i < 5 ? 'isla' : r < 0.1 ? 'super' : r < 0.1 + Math.min(0.3, m / 900) ? 'rota' : 'isla'; return { x: 8 + Math.random() * (W - w - 16), y, w, k, v: i > 8 && Math.random() < Math.min(0.55, m / 700) ? (Math.random() < 0.5 ? -1 : 1) * (40 + Math.min(80, m / 12)) : 0, t: 0 }; };
    function empezar() { alto = 0; cam = 0; b = { x: W / 2, y: 380, v: 0, g: 0, q: 0 }; meta = W / 2; P = [{ x: W / 2 - 60, y: 420, w: 120, k: 'isla', v: 0, t: 0 }]; top = 420; for (let i = 0; i < 9; i++) { top -= 62; P.push(nueva(top, i)); } humo = []; fin = null; estado = 'espera'; }
    const pintaInfo = () => { const r = recDe('boing'); J.info.textContent = `Mové el dedo para guiar a Bolichón · Récord: ${r ? r + ' m' : '—'}`; };
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 700) empezar(); return; } meta = J.pos(e)[0]; if (estado === 'espera') { estado = 'juega'; b.v = -590; } };
    J.cv.onpointermove = e => { if (estado === 'juega') meta = J.pos(e)[0]; }; J.cv.onpointerup = () => {};
    function bola(x, y, now) { const q = b.q, rx = R0 * (1 + q * 0.25), ry = R0 * (1 - q * 0.25), n = 7; c.fillStyle = INK; for (const s of [-1, 1]) { c.fillRect(x + s * 9 - 3, y + ry - 3, 5, 9); c.fillStyle = ROSA; c.fillRect(x + s * 10 - 6, y + ry + 5, 12, 5); c.fillStyle = INK; const up = b.v < 0 ? 13 : -7; c.fillRect(x + s * (rx + 5) - 3, y - 2 + up, 6, 9); c.fillStyle = '#FFFFFF'; c.fillRect(x + s * (rx + 7) - 4, y + up + (up > 0 ? 6 : -8), 8, 8); c.fillStyle = INK; }
      for (let j = 0; j < n; j++) { const yy = (j + 0.5) / n * 2 - 1, w = Math.sqrt(1 - yy * yy) * rx; c.fillRect(x - w - 2, y + yy * ry - ry / n - 1.5, w * 2 + 4, ry * 2 / n + 3); }
      for (let j = 0; j < n; j++) { const yy = (j + 0.5) / n * 2 - 1, w = Math.sqrt(1 - yy * yy) * rx, m = Math.max(2, Math.round(w / 3)), l = w * 2 / m; for (let i = 0; i < m; i++) { const g = i + j * 2 + Math.floor(b.g); c.fillStyle = (i * 5 + j * 3 + Math.floor(now / 140)) % 9 === 0 ? '#FFFFFF' : g % 3 === 0 ? COL[3 + (g / 3 | 0) % 4 & 7] || COL[4] : COL[i < m / 3 ? 0 : i < m * 0.7 ? 1 : 2]; c.fillRect(x - w + i * l + 0.5, y + yy * ry - ry / n + 0.5, l - 1, ry * 2 / n - 1); } }
      c.fillStyle = INK; c.fillRect(x - 14, y - 7, 28, 3); c.fillRect(x - 13, y - 6, 11, 8); c.fillRect(x + 2, y - 6, 11, 8); c.fillStyle = CIAN; c.fillRect(x - 11, y - 4, 4, 2); c.fillRect(x + 4, y - 4, 4, 2); c.fillStyle = INK; c.fillRect(x - 6, y + 6, 12, 5); c.fillStyle = '#FFFFFF'; c.fillRect(x - 5, y + 6, 10, 2); c.fillStyle = AMA; c.fillRect(x - 3, y - ry - 5, 6, 5); }
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; b.q *= Math.pow(0.001, dt);
      if (estado === 'juega') { const y0 = b.y; b.v += 1050 * dt; b.y += b.v * dt; const dx = Math.max(-560 * dt, Math.min(560 * dt, meta - b.x)); b.x = Math.max(R0, Math.min(W - R0, b.x + dx)); b.g += dx * 0.05 + dt * 3;
        for (const p of P) { if (p.v) { p.x += p.v * dt; if (p.x < 6 || p.x + p.w > W - 6) { p.v *= -1; p.x = Math.max(6, Math.min(W - 6 - p.w, p.x)); } } if (p.roto) { p.t += dt; p.y += 420 * p.t * dt * 2; continue; }
          if (b.v > 0 && y0 + R0 + 9 <= p.y + 2 && b.y + R0 + 9 >= p.y && b.x > p.x - 9 && b.x < p.x + p.w + 9) { b.y = p.y - R0 - 9; b.v = p.k === 'super' ? -980 : -590; b.q = 1; p.t = 0.2; nota(p.k === 'super' ? 880 : 330 + (Math.floor(alto / 40) % 8) * 40, 0.12); if (p.k === 'super') sube(); if (p.k === 'rota') p.roto = true; for (let i = 0; i < 6; i++) humo.push({ x: b.x, y: p.y, vx: (i - 2.5) * 34, vy: -40 - Math.random() * 50, t: 0.4, col: p.k === 'super' ? AMA : '#FFFFFF' }); break; } if (p.t > 0) p.t -= dt; }
        cam = Math.min(cam, b.y - 210); alto = Math.max(alto, 380 - b.y); while (top > cam - 60) { const m = alto / 10; top -= Math.min(122, 62 + m * 0.07 + Math.random() * 18); P.push(nueva(top, 20)); } P = P.filter(p => p.y < cam + H + 40);
        if (b.y - cam > H + 30) { estado = 'fin'; muerto = performance.now(); pierde(); const r = record('boing', Math.max(1, Math.floor(alto / 10))); fin = { pts: Math.floor(alto / 10), ...r }; pintaInfo(); if (r.mejor) sube(); } }
      for (const h of humo) { h.t -= dt; h.x += h.vx * dt; h.y += h.vy * dt; } humo = humo.filter(h => h.t > 0);
      const m = alto / 10; ['#0B1030', '#141A4A', '#21215E', '#3A2B77', '#54368C'].forEach((col, i) => { c.fillStyle = col; c.fillRect(0, i * H / 5, W, H / 5 + 1); }); for (let i = 0; i < 34; i++) { const y = ((i * 97 - cam * (0.12 + (i % 3) * 0.06)) % H + H) % H; c.fillStyle = i % 4 ? '#FFFFFF' : AMA; const s = Math.sin(now / 300 + i) > -0.4 ? 2 : 1; c.fillRect((i * 71) % W, y, s, s); }
      c.save(); c.globalAlpha = 0.14; for (let i = 0; i < 4; i++) { const a = now / 1300 + i * 1.57; c.fillStyle = [ROSA, CIAN, AMA, '#6FDC8C'][i]; c.beginPath(); c.moveTo(b.x, b.y - cam); c.lineTo(b.x + Math.cos(a) * 700, b.y - cam + Math.sin(a) * 700); c.lineTo(b.x + Math.cos(a + 0.3) * 700, b.y - cam + Math.sin(a + 0.3) * 700); c.fill(); } c.restore();
      for (const p of P) { const y = p.y - cam + (p.t > 0 && !p.roto ? 4 : 0); if (y < -20 || y > H + 20) continue; c.fillStyle = INK; c.fillRect(p.x - 2, y - 2, p.w + 4, 17); c.fillStyle = p.k === 'super' ? (Math.floor(now / 120) % 2 ? AMA : '#FFFFFF') : p.k === 'rota' ? '#B0BEC5' : '#6CC24A'; c.fillRect(p.x, y, p.w, 7); c.fillStyle = p.k === 'super' ? ROSA : p.k === 'rota' ? '#78909C' : '#8D5524'; c.fillRect(p.x, y + 7, p.w, 6); if (p.k === 'rota') { c.fillStyle = INK; for (let i = 1; i < 4; i++) { c.fillRect(p.x + p.w * i / 4, y, 2, 6); c.fillRect(p.x + p.w * i / 4 + 2, y + 6, 2, 7); } } else if (p.k === 'super') T(c, '▲', p.x + p.w / 2, y + 7, 8, INK); }
      for (const h of humo) { c.fillStyle = h.col; const s = 3 + h.t * 12; c.fillRect(h.x - s / 2, h.y - cam - s / 2, s, s); }
      bola(b.x, b.y - cam, now);
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, '🪩 ' + Math.floor(m) + ' m', 12, 19, 12, '#FFFFFF', 'left');
      if (estado === 'espera') { velo(c, W, H); T(c, 'BOLICHÓN', W / 2, 150, 22, AMA); T(c, 'REBOTÓN', W / 2, 184, 22, AMA); T(c, 'MOVÉ EL DEDO PARA GUIARLO', W / 2, 232, 9, '#FFFFFF'); T(c, 'LAS ISLAS GRISES SE ROMPEN', W / 2, 254, 9, '#FFFFFF'); T(c, 'LAS QUE BRILLAN TE LANZAN', W / 2, 276, 9, '#FFFFFF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 318, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.pts + ' METROS', 'RÉCORD ' + (fin.rec || 0) + ' m', fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- PRENDÉ LAS LINTERNAS (día 38, recital): se cortó la luz. Tocá a los pixelitos que levantan la mano antes de que se les acabe el tiempo; a los que duermen (Z) no los toques. Con las 16 prendidas vuelve la luz y empieza otra ronda más rápida. ---------- */
  function linternas() {
    const J = abrir('🔦 PRENDÉ LAS LINTERNAS', 'baile', 480), { c, W, H } = J, N = 4, X0 = 18, Y0 = 156, CW = (W - 36) / N, CH = 76, ROPA = ['#FF3D7F', '#35E0FF', '#FFE14D', '#6FDC8C', '#B388FF', '#FF9F1C'], PELO = ['#633806', '#14121F', '#C68642', '#8D3B1B'];
    J.jugando = () => estado === 'juega';
    let g, pts, vidas, ronda, sig, estado, muerto = 0, fin = null, flash, show, tt;
    const limpia = () => { g = Array.from({ length: 16 }, () => ({ e: 'nada', t: 0, tot: 1 })); };
    function empezar() { limpia(); pts = 0; vidas = 3; ronda = 1; sig = 0.5; flash = null; show = 0; tt = 0; fin = null; estado = 'espera'; }
    const pintaInfo = () => { const r = recDe('linternas'); J.info.textContent = `Tocá a los que levantan la mano · Récord: ${r ? r + ' linternas' : '—'}`; };
    const golpe = () => { vidas--; pierde(); flash = { col: 'rgba(255,61,61,.4)', v: 0.3 }; if (vidas <= 0) { estado = 'fin'; muerto = performance.now(); const r = record('linternas', pts); fin = { pts, ...r }; pintaInfo(); if (r.mejor) sube(); } };
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 700) empezar(); return; } if (estado === 'espera') { estado = 'juega'; return; } if (show > 0) return;
      const [x, y] = J.pos(e), q = Math.floor((x - X0) / CW), r = Math.floor((y - Y0) / CH); if (q < 0 || q >= N || r < 0 || r >= N) return; const o = g[r * N + q];
      if (o.e === 'pide') { o.e = 'luz'; pts++; nota(440 + g.filter(k => k.e === 'luz').length * 40, 0.12); if (g.every(k => k.e === 'luz')) { show = 1.6; ronda++; sube(); } }
      else if (o.e === 'zzz') { o.e = 'nada'; golpe(); } };
    J.cv.onpointermove = () => {}; J.cv.onpointerup = () => {};
    function fan(o, i, now, claro) { const x = X0 + (i % N + 0.5) * CW, y = Y0 + Math.floor(i / N) * CH + 40, on = o.e === 'luz' || claro, pide = o.e === 'pide', b = on ? Math.abs(Math.sin(now / 170 + i)) * 4 : pide ? Math.abs(Math.sin(now / 70)) * 3 : 0;
      if (on) { c.fillStyle = 'rgba(255,241,168,.16)'; c.fillRect(x - 34, y - 38, 68, 70); c.fillStyle = 'rgba(255,241,168,.22)'; c.fillRect(x - 24, y - 38, 48, 58); }
      c.save(); c.globalAlpha = on ? 1 : pide ? 0.95 : 0.34; c.fillStyle = '#FFD3A5'; c.fillRect(x - 9, y - 16 - b, 18, 14); c.fillStyle = PELO[i % 4]; c.fillRect(x - 9, y - 21 - b, 18, 6); c.fillStyle = INK; if (o.e === 'zzz' && !claro) { c.fillRect(x - 6, y - 9 - b, 5, 2); c.fillRect(x + 2, y - 9 - b, 5, 2); } else { c.fillRect(x - 5, y - 11 - b, 3, 4); c.fillRect(x + 3, y - 11 - b, 3, 4); }
      c.fillStyle = ROPA[(i * 5 + 1) % 6]; c.fillRect(x - 9, y - 2 - b, 18, 15); c.fillStyle = '#1F3A93'; c.fillRect(x - 8, y + 13 - b, 6, 9); c.fillRect(x + 2, y + 13 - b, 6, 9); c.fillStyle = '#FFD3A5'; c.fillRect(x - 14, y - b, 5, 12);
      if (on || pide) { c.fillRect(x + 9, y - 18 - b, 5, 18); c.fillStyle = INK; c.fillRect(x + 7, y - 30 - b, 10, 14); c.fillStyle = on ? '#FFFFFF' : '#5B5378'; c.fillRect(x + 9, y - 28 - b, 6, 8); } else c.fillRect(x + 9, y - b, 5, 12); c.restore();
      if (pide) { const k = Math.max(0, o.t / o.tot); c.fillStyle = INK; c.fillRect(x - 22, y + 25, 44, 8); c.fillStyle = k > 0.4 ? '#6FDC8C' : '#FF3D3D'; c.fillRect(x - 20, y + 27, 40 * k, 4); }
      if (o.e === 'zzz' && !claro) T(c, 'Z', x + 18, y - 24 - (now / 90) % 8, 13, '#B388FF'); }
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; tt += dt;
      if (estado === 'juega') { if (show > 0) { show -= dt; if (show <= 0) { limpia(); sig = 0.4; } } else { sig -= dt; const libres = g.filter(o => o.e === 'nada');
          if (sig <= 0 && libres.length) { const o = libres[Math.floor(Math.random() * libres.length)], z = pts >= 5 && libres.length > 1 && !g.some(k => k.e === 'zzz') && Math.random() < 0.3; o.e = z ? 'zzz' : 'pide'; o.tot = o.t = z ? 1.6 : Math.max(0.85, 2.5 - ronda * 0.22 - pts * 0.006); sig = Math.max(0.36, 1.02 - ronda * 0.09 - pts * 0.003); }
          for (const o of g) if (o.e === 'pide' || o.e === 'zzz') { o.t -= dt; if (o.t <= 0) { const p = o.e === 'pide'; o.e = 'nada'; if (p) { golpe(); if (estado !== 'juega') break; } } } } }
      const claro = show > 0, luces = g.filter(o => o.e === 'luz').length; c.fillStyle = claro ? '#473082' : '#0B0A18'; c.fillRect(0, 0, W, H); c.fillStyle = claro ? '#6CC24A' : '#141225'; c.fillRect(0, 148, W, H - 148);
      c.fillStyle = claro ? '#2B2638' : '#110F1E'; c.fillRect(20, 46, W - 40, 88); c.fillStyle = claro ? '#8D6E63' : '#1E1830'; c.fillRect(12, 126, W - 24, 14); for (let i = 0; i < 6; i++) { c.fillStyle = claro ? ROPA[(i + Math.floor(now / 120)) % 6] : '#241F38'; c.fillRect(38 + i * 53, 50, 18, 9); if (claro) { c.save(); c.globalAlpha = 0.28; c.fillRect(32 + i * 53, 59, 30, 68); c.restore(); } }
      [['#7CE38B', 86], ['#B388FF', 180], ['#FFB74D', 274]].forEach(([col, x], k) => { const y = 124 - (claro ? Math.abs(Math.sin(now / 90 + k)) * 6 : 0); c.save(); c.globalAlpha = claro ? 1 : 0.3; c.fillStyle = col; c.fillRect(x - 12, y - 40, 24, 20); c.fillRect(x - 12, y - 47, 6, 8); c.fillRect(x + 6, y - 47, 6, 8); c.fillRect(x - 8, y - 20, 16, 20); c.fillStyle = INK; c.fillRect(x - 8, y - 34, 5, 7); c.fillRect(x + 3, y - 34, 5, 7); c.fillStyle = k === 1 ? '#FFE14D' : '#FF3D7F'; c.fillRect(x - 13, y - 14, 26, 9); c.restore(); });
      g.forEach((o, i) => fan(o, i, now, claro));
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, '🔦 ' + pts, 12, 19, 12, '#FFFFFF', 'left'); T(c, luces + '/16', W / 2, 19, 11, AMA); T(c, '♥'.repeat(Math.max(0, vidas)), W - 12, 19, 14, ROSA, 'right');
      if (claro) T(c, '¡VOLVIÓ LA LUZ!', W / 2, 92, 17, AMA);
      if (flash && (flash.v -= dt) > 0) { c.fillStyle = flash.col; c.fillRect(0, 40, W, H); }
      if (estado === 'espera') { velo(c, W, H); T(c, 'PRENDÉ LAS', W / 2, 170, 20, AMA); T(c, 'LINTERNAS', W / 2, 206, 22, AMA); T(c, 'TOCÁ A LOS QUE LEVANTAN LA MANO', W / 2, 252, 8, '#FFFFFF'); T(c, 'NO DESPIERTES A LOS QUE DUERMEN', W / 2, 272, 8, '#FFFFFF'); T(c, 'CON 16 VUELVE LA LUZ', W / 2, 292, 8, '#FFFFFF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 332, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.pts + ' LINTERNAS', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- LLUVIA DE METEORITOS (día 37, superpoderes): tocá los meteoritos para tirarles un rayo antes de que caigan sobre la ciudad. Los grandes aguantan 3 rayos. No toques las estrellas de colores: dan una vida si las dejás llegar. ---------- */
  function meteoros() {
    const J = abrir('☄️ LLUVIA DE METEORITOS', 'box', 480), { c, W, H } = J, PISO = H - 62, COLS = ['#35E0FF', '#FF3D7F', '#6FDC8C', '#B388FF', '#FF9F1C'];
    J.jugando = () => estado === 'juega';
    let met, pts, vidas, sig, t, estado, muerto = 0, fin = null, flash, ray, chis;
    function empezar() { met = []; pts = 0; vidas = 3; sig = 0.4; t = 0; flash = null; ray = []; chis = []; fin = null; estado = 'espera'; }
    const pintaInfo = () => { const r = recDe('meteoros'); J.info.textContent = `Tocá los meteoritos · Récord: ${r ? r + ' meteoritos' : '—'}`; };
    const explota = (x, y, n, cols) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 50 + Math.random() * 130; chis.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, v: 0.5, col: cols[i % cols.length], z: 3 + Math.random() * 4 }); } };
    const golpe = () => { vidas--; pierde(); flash = { col: 'rgba(255,61,61,.4)', v: 0.3 }; if (vidas <= 0) { estado = 'fin'; muerto = performance.now(); const r = record('meteoros', pts); fin = { pts, ...r }; pintaInfo(); if (r.mejor) sube(); } };
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 700) empezar(); return; } if (estado === 'espera') { estado = 'juega'; return; }
      const [x, y] = J.pos(e); let m = null, d = 1e9; for (const o of met) { const q = Math.hypot(o.x - x, o.y - y); if (q < o.r + 22 && q < d) { m = o; d = q; } }
      ray.push({ x: m ? m.x : x, y: m ? m.y : y, v: 0.16, col: COLS[Math.floor(Math.random() * 5)] }); if (!m) { nota(180, 0.05); return; }
      if (m.est) { met.splice(met.indexOf(m), 1); explota(m.x, m.y, 8, ['#FFE14D']); nota(140, 0.15); return; }
      m.vida--; m.y -= 6; nota(420 + m.vida * 90, 0.08); if (m.vida <= 0) { met.splice(met.indexOf(m), 1); pts++; explota(m.x, m.y, m.r > 24 ? 22 : 12, ['#8D6E63', '#FF9F1C', '#FFE14D', '#6D4C41']); nota(640 + (pts % 6) * 70, 0.1); } };
    J.cv.onpointermove = () => {}; J.cv.onpointerup = () => {};
    function roca(o) { const u = Math.max(3, Math.round(o.r / 6)); for (let j = 1; j < 7; j++) { const a = o.r * (1 - j * 0.13); c.fillStyle = ['#FFE14D', '#FF9F1C', '#FF5722', '#C62828'][(j + Math.floor(t * 14)) % 4]; c.fillRect(o.x - a - o.vx * j * 0.05, o.y - a - j * o.r * 0.42, a * 2, a * 1.6); }
      for (let j = -6; j <= 6; j++) { const q = o.r * o.r - (j * u) * (j * u); if (q <= 0) continue; const w = Math.round(Math.sqrt(q) / u) * u; c.fillStyle = '#6D4C41'; c.fillRect(o.x - w, o.y + j * u, w * 2, u + 0.5); c.fillStyle = '#8D6E63'; c.fillRect(o.x - w, o.y + j * u, w * 0.6, u + 0.5); }
      c.fillStyle = '#3E2723'; c.fillRect(o.x - o.r * 0.4, o.y - o.r * 0.4, o.r * 0.35, o.r * 0.3); c.fillRect(o.x + o.r * 0.15, o.y + o.r * 0.1, o.r * 0.4, o.r * 0.32); if (o.tot > 1 && o.vida < o.tot) { c.fillStyle = '#FFF59D'; for (let i = 0; i < (o.tot - o.vida) * 4; i++) c.fillRect(o.x - o.r * 0.7 + (i * 11) % (o.r * 1.4), o.y - o.r * 0.5 + (i * 17) % o.r, 4, 4); } }
    function estrella(o) { c.save(); c.translate(o.x, o.y); c.fillStyle = INK; c.fillRect(-7, -16, 14, 32); c.fillRect(-16, -7, 32, 14); c.fillStyle = COLS[Math.floor(t * 8) % 5]; c.fillRect(-5, -14, 10, 28); c.fillRect(-14, -5, 28, 10); c.fillStyle = '#FFFFFF'; c.fillRect(-4, -4, 8, 8); c.restore(); }
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; t += dt;
      if (estado === 'juega') { sig -= dt; if (sig <= 0) { const g = pts >= 6 && Math.random() < 0.22, est = vidas < 3 && Math.random() < 0.08, r = est ? 16 : g ? 32 : 17 + Math.random() * 6; met.push({ x: r + 8 + Math.random() * (W - 2 * r - 16), y: 30, r, est, vx: (Math.random() - 0.5) * 34, vy: (g ? 44 : 74) + Math.min(120, pts * 1.6) * (g ? 0.5 : 1), vida: g ? 3 : 1, tot: g ? 3 : 1 }); sig = Math.max(0.34, 1.05 - pts * 0.012); }
        for (const o of met.slice()) { o.x += o.vx * dt; o.y += o.vy * dt; if (o.x < o.r || o.x > W - o.r) o.vx *= -1; if (o.y > PISO - 8) { met.splice(met.indexOf(o), 1); if (o.est) { if (vidas < 3) vidas++; nota(880, 0.2); explota(o.x, PISO - 10, 14, COLS); } else { explota(o.x, PISO - 10, 20, ['#FF5722', '#FFE14D', '#C62828']); golpe(); if (estado !== 'juega') break; } } } }
      c.fillStyle = '#171C4F'; c.fillRect(0, 0, W, H); c.fillStyle = '#2D266B'; c.fillRect(0, 210, W, H - 210); c.fillStyle = '#473082'; c.fillRect(0, 340, W, H - 340); for (let i = 0; i < 34; i++) { c.fillStyle = (i + Math.floor(now / 300)) % 5 ? '#FFFFFF' : '#FFE14D'; c.fillRect((i * 97) % W, 44 + (i * 61) % 320, 2, 2); }
      for (let i = 0; i < 9; i++) { const bw = W / 9, bh = 40 + (i * 37) % 58; c.fillStyle = ['#2B2638', '#3A3350'][i % 2]; c.fillRect(i * bw, PISO - bh, bw - 3, bh); for (let y = PISO - bh + 7; y < PISO - 8; y += 12) for (let x = 0; x < 3; x++) { c.fillStyle = (i * 3 + x + Math.floor(y / 12)) % 3 ? '#FFE14D' : '#5B5378'; c.fillRect(i * bw + 6 + x * 11, y, 5, 5); } }
      c.fillStyle = '#6CC24A'; c.fillRect(0, PISO, W, H - PISO); c.fillStyle = '#9BE36A'; c.fillRect(0, PISO, W, 5);
      const hx = W / 2, hy = PISO + 34 + Math.sin(now / 180) * 2; for (let i = -3; i <= 3; i++) { const a = 44 - Math.abs(i) * 9 + 8 * Math.sin(now / 70 + i * 2); c.fillStyle = '#35E0FF'; c.fillRect(hx + i * 7 - 4, hy + 8 - a, 8, a); c.fillStyle = '#B8F6FF'; c.fillRect(hx + i * 5 - 3, hy + 8 - a * 0.66, 6, a * 0.66); }
      c.fillStyle = '#FFD3A5'; c.fillRect(hx - 8, hy - 24, 16, 12); c.fillStyle = '#633806'; c.fillRect(hx - 8, hy - 28, 16, 5); c.fillStyle = INK; c.fillRect(hx - 4, hy - 20, 3, 4); c.fillRect(hx + 3, hy - 20, 3, 4); c.fillStyle = '#FF3D7F'; c.fillRect(hx - 8, hy - 12, 16, 13); c.fillStyle = '#FFE14D'; c.fillRect(hx - 3, hy - 9, 6, 6); c.fillStyle = '#FFD3A5'; c.fillRect(hx - 12, hy - 26, 4, 14); c.fillRect(hx + 8, hy - 26, 4, 14); c.fillStyle = '#1F3A93'; c.fillRect(hx - 7, hy + 1, 5, 8); c.fillRect(hx + 2, hy + 1, 5, 8);
      for (const o of met) o.est ? estrella(o) : roca(o);
      for (const r of ray) { r.v -= dt; c.strokeStyle = r.col; c.lineWidth = 9 * r.v / 0.16 + 2; c.beginPath(); c.moveTo(hx, hy - 28); c.lineTo(r.x, r.y); c.stroke(); c.strokeStyle = '#FFFFFF'; c.lineWidth = 3; c.stroke(); } ray = ray.filter(r => r.v > 0);
      for (const h of chis) { h.v -= dt; h.x += h.vx * dt; h.y += h.vy * dt; h.vy += 260 * dt; c.fillStyle = h.col; c.fillRect(h.x, h.y, h.z, h.z); } chis = chis.filter(h => h.v > 0);
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, '☄️ ' + pts, 12, 19, 12, '#FFFFFF', 'left'); T(c, '♥'.repeat(Math.max(0, vidas)), W - 12, 19, 14, ROSA, 'right');
      if (flash && (flash.v -= dt) > 0) { c.fillStyle = flash.col; c.fillRect(0, 40, W, H); }
      if (estado === 'espera') { velo(c, W, H); T(c, 'LLUVIA DE', W / 2, 170, 20, AMA); T(c, 'METEORITOS', W / 2, 206, 22, AMA); T(c, 'TOCALOS PARA TIRARLES RAYOS', W / 2, 252, 8, '#FFFFFF'); T(c, 'LOS GRANDES AGUANTAN 3', W / 2, 272, 8, '#FFFFFF'); T(c, 'DEJÁ CAER LAS ESTRELLAS: DAN VIDA', W / 2, 292, 7, '#FFFFFF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 332, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.pts + ' METEORITOS', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- MIMOS A LOS ALIENS (día 36, gatos alienígenas): se asoman gatos por los cráteres; tocá a los buenos para mimarlos y no toques a los enojados. ---------- */
  function mimos() {
    const J = abrir('👽 MIMOS A LOS ALIENS', 'zoo', 480), { c, W, H } = J, CX = [W * 0.19, W * 0.5, W * 0.81], CY = [190, 306, 422], COL = [['#7CE38B', '#4CB563', '#D6FFD9'], ['#B388FF', '#8455D6', '#EBDDFF'], ['#4DD0E1', '#2596A8', '#D5F9FF'], ['#FFB74D', '#DB8A1F', '#FFEBCB']];
    J.jugando = () => estado === 'juega';
    let hoyos, pts, vidas, sig, estado, muerto = 0, fin = null, flash, cor, ult = -1;
    function empezar() { hoyos = Array.from({ length: 9 }, () => null); pts = 0; vidas = 3; sig = 0.5; flash = null; cor = []; fin = null; estado = 'espera'; }
    const pintaInfo = () => { const r = recDe('mimos'); J.info.textContent = `Tocá a los gatos buenos · Récord: ${r ? r + ' mimos' : '—'}`; };
    const perder = () => { vidas--; pierde(); flash = { col: 'rgba(255,61,127,.35)', v: 0.25 }; if (vidas <= 0) { estado = 'fin'; muerto = performance.now(); const r = record('mimos', pts); fin = { pts, ...r }; pintaInfo(); if (r.mejor) sube(); } };
    const tocar = i => { const g = hoyos[i]; if (!g || g.listo) return; g.listo = true; g.fin = 0.35; if (g.malo) { g.rasga = true; perder(); } else { pts++; nota(600 + (pts % 6) * 80, 0.1); cor.push({ x: CX[i % 3], y: CY[Math.floor(i / 3)] - 70, v: 0.8 }); } };
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 700) empezar(); return; } if (estado === 'espera') { estado = 'juega'; return; } const [x, y] = J.pos(e); for (let i = 0; i < 9; i++) if (Math.abs(x - CX[i % 3]) < W * 0.155 && y < CY[Math.floor(i / 3)] + 24 && y > CY[Math.floor(i / 3)] - 90) { tocar(i); break; } };
    J.cv.onpointermove = () => {}; J.cv.onpointerup = () => {};
    function dibGato(x, y, g) { const [a, o, b] = COL[g.k], R = (dx, dy, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x + dx), Math.round(y + dy), w, h); };
      R(-8, -78, 4, 16, o); R(4, -78, 4, 16, o); R(-10, -84, 8, 8, g.malo ? '#FF3D3D' : AMA); R(2, -84, 8, 8, g.malo ? '#FF3D3D' : AMA);
      R(-26, -66, 52, 42, INK); R(-28, -76, 16, 18, INK); R(12, -76, 16, 18, INK); R(-24, -64, 48, 38, a); R(-26, -74, 12, 16, a); R(14, -74, 12, 16, a); R(-22, -70, 5, 8, '#FF8FB3'); R(17, -70, 5, 8, '#FF8FB3'); R(-18, -26, 36, 40, INK); R(-16, -26, 32, 40, a); R(-9, -20, 18, 34, b);
      if (g.listo && !g.malo) { [-17, 5].forEach(q => { R(q, -48, 4, 3, INK); R(q + 4, -52, 5, 3, INK); R(q + 9, -48, 4, 3, INK); }); R(-22, -42, 6, 4, '#FF8FB3'); R(16, -42, 6, 4, '#FF8FB3'); }
      else { R(-19, -56, 15, 16, INK); R(4, -56, 15, 16, INK); R(-16, -53, 5, 5, g.malo ? '#FF3D3D' : '#FFFFFF'); R(7, -53, 5, 5, g.malo ? '#FF3D3D' : '#FFFFFF'); if (g.malo) { R(-22, -61, 16, 5, o); R(6, -61, 16, 5, o); } }
      R(-3, -40, 6, 3, '#FF8FB3'); if (g.malo) { R(-9, -35, 18, 8, '#712B13'); R(-8, -35, 4, 4, '#FFFFFF'); R(4, -35, 4, 4, '#FFFFFF'); } else { R(-6, -36, 5, 2, INK); R(1, -36, 5, 2, INK); } }
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now;
      if (estado === 'juega') { sig -= dt; if (sig <= 0) { const lib = hoyos.map((g, i) => g || i === ult ? -1 : i).filter(i => i >= 0); if (lib.length) { const i = lib[Math.floor(Math.random() * lib.length)]; ult = i; hoyos[i] = { k: Math.floor(Math.random() * 4), malo: pts >= 3 && Math.random() < 0.28, t: 0, dura: Math.max(0.85, 1.9 - pts * 0.02) }; } sig = Math.max(0.36, 0.95 - pts * 0.012); }
        for (let i = 0; i < 9; i++) { const g = hoyos[i]; if (!g) continue; g.t += dt; if (g.listo) { g.fin -= dt; if (g.fin <= 0) hoyos[i] = null; } else if (g.t > g.dura) { hoyos[i] = null; if (!g.malo) { perder(); if (estado !== 'juega') break; } } } }
      c.fillStyle = '#171C4F'; c.fillRect(0, 0, W, H); for (let i = 0; i < 30; i++) { c.fillStyle = (i + Math.floor(now / 300)) % 5 ? '#FFFFFF' : '#B9F6CA'; c.fillRect((i * 97) % W, 42 + (i * 53) % 62, 2, 2); }
      const nx = W / 2 + Math.sin(now / 1100) * W * 0.3, ny = 84 + Math.sin(now / 400) * 3; c.fillStyle = '#4DD0E1'; c.fillRect(nx - 14, ny - 16, 28, 12); c.fillStyle = ROSA; c.fillRect(nx - 13, ny - 24, 6, 8); c.fillRect(nx + 7, ny - 24, 6, 8); c.fillStyle = '#90A4AE'; c.fillRect(nx - 34, ny - 6, 68, 8); for (let j = 0; j < 5; j++) { c.fillStyle = [AMA, ROSA, VERDE][(j + Math.floor(now / 160)) % 3]; c.fillRect(nx - 29 + j * 13, ny - 4, 5, 4); }
      for (let yy = 112; yy < H; yy += 28) for (let xx = 0; xx < W; xx += 28) { c.fillStyle = ((xx + yy) / 28) % 2 ? '#6CC24A' : '#62B541'; c.fillRect(xx, yy, 28, 28); }
      for (let i = 0; i < 9; i++) { const x = CX[i % 3], y = CY[Math.floor(i / 3)], g = hoyos[i]; c.fillStyle = '#4E9A2E'; c.fillRect(x - 46, y - 8, 92, 24); c.fillStyle = '#3B2414'; c.fillRect(x - 38, y - 4, 76, 16);
        if (g) { const q = g.listo ? Math.min(1, Math.max(0, g.fin / 0.2)) : Math.min(1, g.t / 0.14, Math.max(0, (g.dura - g.t) / 0.14)); c.save(); c.beginPath(); c.rect(x - 60, y - 110, 120, 116); c.clip(); dibGato(x, y + 6 + (1 - q) * 88, g); c.restore(); }
        c.fillStyle = '#57A838'; c.fillRect(x - 42, y + 6, 84, 10); }
      for (const h of cor) { h.v -= dt; T(c, '♥', h.x, h.y - (0.8 - h.v) * 50, 24, ROSA); } cor = cor.filter(h => h.v > 0);
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, '😺 ' + pts, 12, 19, 12, '#FFFFFF', 'left'); T(c, '♥'.repeat(Math.max(0, vidas)), W - 12, 19, 14, ROSA, 'right');
      if (flash && (flash.v -= dt) > 0) { c.fillStyle = flash.col; c.fillRect(0, 40, W, H); }
      if (estado === 'espera') { velo(c, W, H); T(c, 'MIMOS', W / 2, 170, 24, AMA); T(c, 'A LOS ALIENS', W / 2, 206, 18, AMA); T(c, 'TOCÁ A LOS GATOS', W / 2, 252, 8, '#FFFFFF'); T(c, 'ANTES DE QUE SE ESCONDAN', W / 2, 272, 8, '#FFFFFF'); T(c, 'NO TOQUES A LOS DE OJOS ROJOS', W / 2, 292, 8, '#FFFFFF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 332, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.pts + ' MIMOS', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  /* ---------- TOUCHDOWN: corré con la pelota esquivando a los que te quieren tacklear. ---------- */
  function touch() {
    const J = abrir('🏈 TOUCHDOWN', 'touch', 480), { c, W, H } = J, m = yo(), spr = sprite(m.L, m.acc, 2), riv = vecinos(6, 'touch'), sRiv = riv.map(p => sprite(p.L, p.acc, 2)), PY = 400;
    J.jugando = () => estado === 'juega';
    let px, obj, dist, td, sig, estado, muerto = 0, fin = null, cartel, t0 = performance.now();
    function empezar() { px = W / 2; obj = []; dist = 0; td = 0; sig = 0.8; cartel = null; fin = null; estado = 'espera'; }
    const pintaInfo = () => { const r = recDe('touch'); J.info.textContent = `Arrastrá para esquivar · Récord: ${r ? r + ' yardas' : '—'}`; };
    const mover = e => { px = Math.max(22, Math.min(W - 22, J.pos(e)[0])); };
    J.cv.onpointerdown = e => { e.preventDefault(); audio(); if (estado === 'fin') { if (performance.now() - muerto > 700) empezar(); return; } if (estado === 'espera') { estado = 'juega'; return; } mover(e); };
    J.cv.onpointermove = e => { if (estado === 'juega' && (e.buttons || e.pointerType === 'touch')) mover(e); };
    J.cv.onpointerup = () => {};
    empezar(); pintaInfo(); let ant = performance.now();
    (function loop(now) { if (!J.sigue()) return; const dt = Math.min(0.033, (now - ant) / 1000); ant = now; const t = now - t0, vel = Math.min(340, 150 + td * 24);
      if (estado === 'juega') { if (J.teclas.has('ArrowLeft')) px = Math.max(22, px - 330 * dt); if (J.teclas.has('ArrowRight')) px = Math.min(W - 22, px + 330 * dt); const antes = Math.floor(dist / 1000); dist += vel * dt; if (Math.floor(dist / 1000) > antes) { td++; cartel = { s: '¡TOUCHDOWN!', v: 1.1 }; sube(); }
        sig -= dt; if (sig <= 0) { sig = Math.max(0.36, 0.8 - td * 0.06) * (0.8 + Math.random() * 0.4); obj.push({ x: 30 + Math.random() * (W - 60), y: -30, k: Math.floor(Math.random() * sRiv.length) }); }
        for (const o of obj) { o.y += (vel + 45) * dt; if (o.y < PY - 70) { const d = px - o.x, lim = (42 + td * 8) * dt; o.x += Math.abs(d) < lim ? d : Math.sign(d) * lim; } if (Math.abs(o.x - px) < 21 && Math.abs(o.y - PY) < 24) { estado = 'fin'; muerto = now; const y = Math.floor(dist / 10), r = record('touch', y); fin = { y, ...r }; pintaInfo(); r.mejor ? sube() : pierde(); } }
        obj = obj.filter(o => o.y < H + 90); }
      const off = dist % 80; for (let i = -1; i < 8; i++) { c.fillStyle = (Math.floor(dist / 80) + i) % 2 ? '#2F9E49' : '#38B356'; c.fillRect(0, H - (i + 1) * 80 + off, W, 80); }
      c.fillStyle = 'rgba(255,255,255,.75)'; for (let yd = Math.floor(dist / 100) * 100; yd < dist + 600; yd += 100) { const y = PY - (yd - dist); if (y < -10 || y > H + 10) continue; const zona = yd % 1000 === 0 && yd > 0; if (zona) { c.fillStyle = ROSA; c.fillRect(0, y - 46, W, 46); T(c, 'TOUCHDOWN', W / 2, y - 23, 14, '#FFFFFF'); c.fillStyle = 'rgba(255,255,255,.75)'; } c.fillRect(0, y, W, 3); if (!zona) { const n = (yd / 10) % 100; T(c, String(n > 50 ? 100 - n : n), 34, y - 14, 10, '#FFFFFF'); T(c, String(n > 50 ? 100 - n : n), W - 34, y - 14, 10, '#FFFFFF'); c.fillStyle = 'rgba(255,255,255,.75)'; } }
      for (let i = 0; i < 12; i++) { const y = ((i * 40 + dist) % 480); c.fillRect(8, y, 8, 2); c.fillRect(W - 16, y, 8, 2); }
      const todo = obj.map(o => ({ y: o.y, d: () => { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(o.x - 14, o.y + 30, 28, 5); c.drawImage(sRiv[o.k], Math.round(o.x - 16), Math.round(o.y - 44 + Math.abs(Math.sin(t / 90 + o.x)) * -3)); c.fillStyle = '#D92B4B'; c.fillRect(Math.round(o.x - 9), Math.round(o.y - 36), 18, 5); c.fillStyle = INK; c.fillRect(Math.round(o.x - 9), Math.round(o.y - 31), 18, 2); } }));
      todo.push({ y: PY, d: () => { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(px - 14, PY + 30, 28, 5); c.drawImage(spr, Math.round(px - 16), Math.round(PY - 44 - Math.abs(Math.sin(t / 80)) * 3)); c.fillStyle = INK; c.fillRect(px + 9, PY - 2, 14, 10); c.fillStyle = '#8A4B22'; c.fillRect(px + 11, PY, 10, 6); c.fillStyle = '#FFFFFF'; c.fillRect(px + 14, PY + 2, 4, 2); } });
      todo.sort((a, b) => a.y - b.y).forEach(o => o.d());
      c.fillStyle = INK; c.fillRect(0, 0, W, 40); c.fillStyle = '#16224A'; c.fillRect(0, 0, W, 36); T(c, Math.floor(dist / 10) + ' YD', 12, 19, 12, '#FFFFFF', 'left'); T(c, '🏈 ' + td, W - 12, 19, 12, AMA, 'right');
      if (cartel && (cartel.v -= dt) > 0) T(c, cartel.s, W / 2, 120, 16, AMA);
      if (estado === 'espera') { velo(c, W, H); T(c, 'TOUCHDOWN', W / 2, 190, 22, AMA); T(c, 'ARRASTRÁ PARA ESQUIVAR', W / 2, 240, 8, '#FFFFFF'); T(c, 'CADA 100 YARDAS, TOUCHDOWN', W / 2, 260, 8, '#FFFFFF'); T(c, 'Y TODO VA MÁS RÁPIDO', W / 2, 280, 8, '#FFFFFF'); T(c, 'TOCÁ PARA EMPEZAR', W / 2, 320, 9, CIAN); }
      if (estado === 'fin' && now - muerto > 300) cartelFin(c, W, H, fin.y + ' YARDAS', 'RÉCORD ' + (fin.rec || 0), fin.mejor);
      requestAnimationFrame(loop); })(ant);
  }

  const LISTA = { pescapiedra: ['🎣', 'La piedra pesca', pescapiedra, v => v + (v === 1 ? ' punto' : ' puntos')], fuegos: ['🎆', 'Cadena de fuegos', fuegos, v => v + (v === 1 ? ' punto' : ' puntos')], leyes: ['🏛️', 'Firmá la ley', leyes, v => v + (v === 1 ? ' ley' : ' leyes')], coreo: ['🎤', 'Seguí la coreo', coreo, v => v + (v === 1 ? ' ronda' : ' rondas')], tostadas: ['🍞', 'El punto justo', tostadas, v => v + (v === 1 ? ' tostada' : ' tostadas')], historieta: ['📚', 'Armá la historieta', historieta, v => v + (v === 1 ? ' historia' : ' historias')], hormigas: ['🐜', 'Contá las hormigas', hormigas, v => v + ' hormigas'], boing: ['🪩', 'Bolichón rebotón', boing, v => v + ' m'], linternas: ['🔦', 'Prendé las linternas', linternas, v => v + ' linternas'], meteoros: ['☄️', 'Lluvia de meteoritos', meteoros, v => v + ' meteoritos'], mimos: ['👽', 'Mimos a los aliens', mimos, v => v + ' mimos'], dash: ['⚡', 'Pixel Dash', dash, v => v + ' m'], salto: ['🏙️', 'Salto de manzanas', salto, v => v + ' techos'], carrera: ['🚀', 'Carrera voladora', carrera, v => v + ' m'], buscar: ['🔎', 'Encontrá al pixelito', buscar, v => v + ' encontrados'],
    nado: ['🏊', 'Carrera de nado', nado, v => (v / 10).toFixed(1) + ' s'], torre: ['🗼', 'Apilar pisos', torre, v => v + ' pisos'], ramo: ['💐', 'Atrapá el ramo', ramo, v => v + ' ramos'], snacks: ['🍦', 'Atrapá los snacks', () => ramo('snacks'), v => v + ' snacks'], disfraces: ['🎭', 'Atrapá los disfraces', () => ramo('disfraces'), v => v + ' disfraces'], huevos: ['🥚', 'Atrapá los huevos', () => ramo('huevos'), v => v + ' huevos'], notas: ['🎵', 'Atrapá las notas', () => ramo('notas'), v => v + ' notas'], patitos: ['🎯', 'Tiro al patito', patitos, v => v + ' puntos'], mozo: ['🍕', 'Mozo pixelito', mozo, v => v + ' platos'], ritmo: ['🪩', 'Ritmo de fiesta', ritmo, v => v + ' puntos'], jueguito: ['🏆', 'Jueguito de la copa', jueguito, v => v + ' toques'], bolitas: ['🎄', 'Bolitas al arbolito', bolitas, v => v + ' bolitas'], tijeras: ['✂️', 'Tijeritas', tijeras, v => v + ' cm'], regar: ['🌷', 'Regá el parque', regar, v => v + ' flores'], shhh: ['🎬', '¡Shhh!', shhh, v => v + ' shhh'], hielo: ['⛸️', 'Patinaje sobre hielo', hielo, v => v + ' copos'], tobogan: ['🌊', 'Tobogán gigante', tobogan, v => v + ' m'], zoo: ['🦒', '¡A comer!', zoo, v => v + ' animales'], buzo: ['🐠', 'Buceo en el acuario', buzo, v => v + ' perlas'], pizza: ['🍕', '¡Armá la pizza!', pizza, v => v + ' pizzas'], box: ['🥊', '¡Esquivá y pegá!', boxeo, v => v + ' golpes'], estatua: ['🗿', '¡Estatua!', estatuaJ, v => v + ' estatuas'], museo: ['🖼️', '¡Memoria del museo!', museoJ, v => v + ' rondas'], perros: ['🐶', '¡Bailá con los perritos!', perrosJ, v => v + ' pasos'], fichas: ['🕹️', '¡Fichas del arcade!', fichasJ, v => v + ' fichas'], bolos: ['🎳', 'Bolos de gatos', bolosJ, v => v + ' bolos'], conga: ['💃', 'Línea de conga', conga, v => v + ' en la fila'], penales: ['⚽', 'Penales', penales, v => v + ' goles'], touch: ['🏈', 'Touchdown', touch, v => v + ' yardas'] };
  // qué juego le toca a cada acción de los Reels: [juego, variante]. 'baile' es Copiá el baile, que vive en juegos.js
  const POR_ACCION = { rio: ['pescapiedra'], oficina: ['fuegos'], alcaldia: ['leyes'], kpop: ['coreo'], tostatron: ['tostadas'], comics: ['historieta'], aburridos: ['hormigas'], gigante: ['boing'], recital: ['linternas'], poderes: ['meteoros'], aliens: ['mimos'], reggae: ['notas'], buhos: ['huevos'], cosplay: ['disfraces'], piscina: ['nado'], olimpica: ['nado'], hostal: ['torre', 'hostal'], torre: ['torre'], boda: ['ramo'], conga: ['conga'], futbol: ['penales'], americano: ['touch'], quince: ['baile'], pareja: ['baile'], tienda: ['snacks'], diversiones: ['patitos'], banquete: ['mozo'], fiesta: ['ritmo'], copa: ['jueguito'], navidad: ['bolitas'], manualidades: ['tijeras'], parque: ['regar'], cine: ['shhh'], hielo: ['hielo'], acuatico: ['tobogan'], zoo: ['zoo'], acuario: ['buzo'], pizzeria: ['pizza'], box: ['box'], estatua: ['estatua'], museo: ['museo'], perros: ['perros'], arcade: ['fichas'], gatos: ['bolos'] };
  // cada isla tiene SU juego temático (pedido de George, 29/11/2026): la rutina diaria arma uno nuevo para cada acción nueva, no se reusan los del Arcade
  const juegoDe = act => POR_ACCION[act] || null;
  window.juegos2 = { lista: Object.entries(LISTA).map(([k, [e, n]]) => ({ k, e, n })), record: k => { const v = recDe(k); return v == null ? '—' : LISTA[k][3](v); }, abrir(k, variante) { if (!LISTA[k]) return false; if (!P_.me || !P_.me.claim) return false; actual = k; LISTA[k][2](variante); return true; },
    // juego del día según la acción del Reel: { k, variante, e, n } o null si ese día todavía no tiene
    deAccion(act) { const a = juegoDe(act); if (!a) return null; if (a[0] === 'baile') return { k: 'baile', e: '🕺', n: 'Copiá el baile' }; return { k: a[0], variante: a[1], e: LISTA[a[0]][0], n: a[1] === 'hostal' ? 'Construí el hostal' : a[0] === 'torre' ? 'Torre de Babel' : LISTA[a[0]][1] }; } };
})();
