/* Pixépolis · música de fondo de la portada y de "Mi pixelito" (la ciudad y los juegos tienen la suya).
   8 bits, compuesta para Los Pixelitos y hecha en el momento (sin archivos). Do · Sol · La m · Fa, como la de los Reels.
   Los navegadores no dejan sonar nada hasta el primer toque: arranca ahí, salvo que la persona la haya apagado.
   La preferencia (localStorage pxMusica: '0' = apagada) es la misma que usa la ciudad. */
(() => {
  const _ = null;
  const T = { bpm: 132, raiz: 130.81, vol: 0.4,
    lead: [16, _, 19, _, 24, _, 19, _, 16, 19, _, 24, _, _, 26, 24,   23, _, 19, _, 26, _, 23, _, 19, 23, _, 26, _, _, 28, 26,
      24, _, 21, _, 28, _, 24, _, 21, 24, _, 28, _, _, 26, 24,   21, _, 24, _, 21, _, 17, _, 19, _, 21, _, 23, _, _, _,
      16, _, 19, _, 24, _, 19, _, 16, 19, _, 24, _, _, 26, 24,   23, _, 26, _, 23, _, 19, _, 21, _, 23, _, 26, _, _, _,
      29, _, 28, _, 26, _, 24, _, 21, _, 24, _, 26, _, 24, _,   23, _, 26, _, 31, _, 26, 23, 24, _, _, _, 24, 24, 24, _,
      // segunda parte: La m · Fa · Do · Sol, más arriba
      28, _, 28, 26, 24, _, 21, _, 24, _, 26, _, 28, _, _, _,   29, _, 29, 28, 26, _, 24, _, 21, _, 24, _, 26, _, _, _,
      28, _, 26, _, 24, _, 19, _, 24, _, 26, _, 28, _, 31, _,   26, _, _, 23, _, 19, _, 23, 26, _, _, _, _, _, _, _,
      28, _, 28, 26, 24, _, 21, _, 24, _, 26, _, 28, _, _, _,   29, _, 31, _, 33, _, 29, _, 26, _, 29, _, 28, _, 26, _,
      26, _, 28, _, 31, _, 28, _, 26, _, 23, _, 26, _, 31, _,   23, 23, _, 23, 26, _, 26, _, 28, _, 26, _, 23, _, _, _],
    acordes: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12], [0, 4, 7], [7, 11, 14], [5, 9, 12], [7, 11, 14],
      [9, 12, 16], [5, 9, 12], [0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12], [7, 11, 14], [7, 11, 14]] };
  let AC = null, g = null, ruido = null, iv = 0, paso = 0, sig = 0, on = false;
  const quiere = () => { try { return localStorage.getItem('pxMusica') !== '0'; } catch (e) { return true; } };
  const guardar = v => { try { localStorage.setItem('pxMusica', v ? '1' : '0'); } catch (e) {} };
  const b = document.createElement('button'); b.type = 'button'; b.id = 'bMusica';
  b.style.cssText = 'position:absolute;top:12px;right:12px;z-index:20;width:44px;height:44px;padding:0;font-size:19px;line-height:1;border:3px solid #14121F;border-radius:10px;background:#FFE14D;box-shadow:3px 3px 0 #14121F;cursor:pointer';
  const pinta = () => { b.textContent = on ? '🎵' : '🔇'; b.setAttribute('aria-label', on ? 'Apagar la música' : 'Prender la música'); b.setAttribute('aria-pressed', on); };
  const voz = (f, t, dur, tipo, vol) => { const o = AC.createOscillator(), v = AC.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(v); v.connect(g); o.start(t); o.stop(t + dur + 0.02); };
  const golpe = (t, hz, vol, dur) => { const s = AC.createBufferSource(), v = AC.createGain(), f = AC.createBiquadFilter(); s.buffer = ruido; f.type = 'highpass'; f.frequency.value = hz; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f); f.connect(v); v.connect(g); s.start(t); s.stop(t + dur + 0.02); };
  const hz = n => T.raiz * Math.pow(2, n / 12);
  function tocar(p, t, dt) {
    const c = T.acordes[(p >> 4) % T.acordes.length], s = p % 16, l = T.lead[p % T.lead.length];
    if (l != null) voz(hz(l), t, dt * 1.8, 'square', 0.05);
    if (s % 2 === 0) voz(hz(c[0] - 12 + (s % 4 === 2 ? 12 : 0)), t, dt * 1.7, 'triangle', 0.2); // bajo que salta de octava
    voz(hz(c[[0, 1, 2, 1][s % 4]] + 12 + (s % 8 === 7 ? 12 : 0)), t, dt * 0.9, 'square', 0.014);
    if (s % 4 === 0) { const o = AC.createOscillator(), v = AC.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.1); v.gain.setValueAtTime(0.25, t); v.gain.exponentialRampToValueAtTime(0.001, t + 0.13); o.connect(v); v.connect(g); o.start(t); o.stop(t + 0.15); }
    if (s % 8 === 4) golpe(t, 1500, 0.1, 0.12); // palmas
    if (s % 4 === 2) golpe(t, 7000, 0.035, 0.05);
  }
  function parar() { clearInterval(iv); iv = 0; if (g) { const v = g; g = null; try { v.gain.setTargetAtTime(0, AC.currentTime, 0.1); } catch (e) {} setTimeout(() => { try { v.disconnect(); } catch (e) {} }, 600); } }
  function arrancar() {
    parar(); AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state !== 'running') AC.resume();
    if (!ruido) { ruido = AC.createBuffer(1, AC.sampleRate * 0.2, AC.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    g = AC.createGain(); g.gain.value = 0.0001; g.gain.setTargetAtTime(T.vol, AC.currentTime, 0.4); g.connect(AC.destination);
    const dt = 60 / T.bpm / 4; paso = 0; sig = AC.currentTime + 0.1;
    iv = setInterval(() => { if (!g || document.hidden || AC.state !== 'running') { sig = AC.currentTime + 0.1; return; } while (sig < AC.currentTime + 0.2) { tocar(paso++, sig, dt); sig += dt; } }, 50);
  }
  // se calla mientras hay un juego abierto: cada juego tiene su música
  const jugando = () => document.body.classList.contains('jugando');
  function revisar() { if (on && !jugando()) { if (!iv) arrancar(); } else if (iv) parar(); }
  function poner(v) { on = v; try { revisar(); } catch (e) { on = false; } pinta(); }
  b.onclick = e => { e.stopPropagation(); soltar(); poner(!on); guardar(on); };
  const EV = ['click', 'touchend', 'keydown'];
  const primero = e => { if (b.contains(e.target)) return; soltar(); if (quiere()) poner(true); };
  const soltar = () => EV.forEach(x => document.removeEventListener(x, primero, true));
  EV.forEach(x => document.addEventListener(x, primero, true));
  document.addEventListener('visibilitychange', () => { if (AC && on) { if (document.hidden) AC.suspend(); else AC.resume(); } });
  pinta(); document.body.appendChild(b);
  window.pxMusica = { get on() { return on; }, poner, tocarEn(ac, seg) { AC = ac; ruido = ac.createBuffer(1, ac.sampleRate * 0.2, ac.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; g = ac.createGain(); g.gain.value = T.vol; g.connect(ac.destination); const dt = 60 / T.bpm / 4; for (let p = 0; p * dt < seg; p++) tocar(p, p * dt + 0.02, dt); } };
  new MutationObserver(revisar).observe(document.body, { attributes: true, attributeFilter: ['class'] });
})();
