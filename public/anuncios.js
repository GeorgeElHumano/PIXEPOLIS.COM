/* Espacios de publicidad de Pixépolis ("Anunciá acá").
   Lo usan el sitio y la ciudad. Cualquier elemento con data-anuncio="lugar" se llena solo (también los que aparecen después, como ventanas y juegos)
   con un anuncio activo del panel o, si no hay, con la invitación a anunciar. La ciudad dibuja sus carteles con window.PXAD.para(clave).
   Cuenta cuántas veces se vio cada anuncio y los toques pasan por /api/anuncios/ir para contarlos. */
(() => {
  if (window.PXAD) return;
  const S = { lista: [], contacto: 'https://wa.me/595981187259?text=Hola%21%20Quiero%20anunciar%20mi%20marca%20en%20Pix%C3%A9polis%20%F0%9F%93%A2', alcance: null, cola: new Set(), visto: new Set() };
  const css = document.createElement('style');
  css.textContent = `
  .pxad { display:block; margin:14px 0; }
  .pxad a { position:relative; display:block; text-decoration:none; color:#14121F; background:var(--pxadc, #FFE14D); border:4px solid #14121F; border-radius:14px; box-shadow:5px 5px 0 #14121F; padding:12px 14px 12px; font:600 14px/1.35 Inter, system-ui, sans-serif; text-align:left; }
  .pxad a:active { transform:translate(2px,2px); box-shadow:3px 3px 0 #14121F; }
  .pxad small { display:block; font:7px/1.4 'Press Start 2P', monospace; letter-spacing:.5px; opacity:.7; margin-bottom:6px; }
  .pxad b { display:block; font:13px/1.45 'Press Start 2P', monospace; margin-bottom:4px; word-break:break-word; }
  .pxad span { display:block; }
  .pxad em { display:inline-block; margin-top:8px; font-style:normal; font-weight:800; font-size:13px; background:#fff; border:3px solid #14121F; border-radius:8px; padding:3px 9px; }
  .pxad.oscuro a { color:#fff; } .pxad.oscuro em { color:#14121F; }
  /* espacio libre: bien llamativo para que las marcas lo vean */
  .pxad.libre a { background:#14121F; color:#fff; border-color:#14121F; padding:14px 14px 14px; overflow:hidden; text-align:center; }
  .pxad.libre a::before { content:''; position:absolute; inset:0; border-radius:10px; padding:4px; background:linear-gradient(90deg,#FF3D7F,#FFE14D,#27AE60,#35E0FF,#9B51E0,#FF3D7F); background-size:300% 100%; animation:pxadArco 3s linear infinite;
    -webkit-mask:linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite:xor; mask-composite:exclude; pointer-events:none; }
  .pxad.libre small { color:#FFE14D; opacity:1; }
  .pxad.libre b { font-size:20px; line-height:1.3; margin:2px 0 8px; background:linear-gradient(90deg,#FF3D7F,#FFE14D,#35E0FF,#FF3D7F); background-size:300% 100%; -webkit-background-clip:text; background-clip:text; color:transparent; animation:pxadArco 4s linear infinite; }
  .pxad.libre span { font-size:14px; color:#E8E6F5; }
  .pxad.libre .cifras { display:flex; justify-content:center; gap:8px; margin:10px 0 2px; flex-wrap:wrap; }
  .pxad.libre .cifras i { font:700 11px Inter, sans-serif; font-style:normal; background:#2A2545; border:2px solid #35E0FF; border-radius:8px; padding:4px 8px; color:#fff; }
  .pxad.libre .cifras i b { display:inline; font:12px 'Press Start 2P', monospace; color:#FFE14D; background:none; -webkit-background-clip:border-box; animation:none; margin:0 2px 0 0; }
  .pxad.libre em { background:#25D366; color:#fff; border-color:#fff; font-size:14px; padding:6px 14px; margin-top:12px; animation:pxadLate 1.6s ease-in-out infinite; }
  @keyframes pxadArco { to { background-position:300% 0; } }
  @keyframes pxadLate { 50% { transform:scale(1.06); } }
  @media (prefers-reduced-motion: reduce) { .pxad.libre a::before, .pxad.libre b, .pxad.libre em { animation:none; } }`;
  document.head.appendChild(css);
  const hash = s => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const oscuro = col => { const m = /^#([0-9a-f]{6})$/i.exec(col || ''); if (!m) return false; const n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return r * 0.3 + g * 0.59 + b * 0.11 < 128; };
  // qué anuncio va en cada lugar: fijo por lugar y cambia cada 20 s entre los activos
  const elegir = clave => S.lista.length ? S.lista[(hash(clave) + Math.floor(Date.now() / 20000)) % S.lista.length] : null;
  const ir = a => a ? '/api/anuncios/ir?id=' + a.id : S.contacto;
  function vista(a) { if (!a || S.visto.has(a.id)) return; S.visto.add(a.id); S.cola.add(a.id); clearTimeout(vista.t); vista.t = setTimeout(mandar, 3000); }
  function mandar() { const ids = [...S.cola]; S.cola.clear(); if (ids.length) fetch('/api/anuncios/visto', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ids }), keepalive: true }).catch(() => {}); }
  addEventListener('pagehide', mandar);
  function pintar(el) {
    const a = elegir(el.dataset.anuncio); el.dataset.adId = a ? a.id : '0'; el.classList.add('pxad'); el.classList.toggle('oscuro', !!a && oscuro(a.color)); el.classList.toggle('libre', !a);
    el.style.setProperty('--pxadc', a ? (a.color || '#FFE14D') : '#FFE14D');
    el.innerHTML = a
      ? `<a href="${ir(a)}" target="_blank" rel="noopener sponsored"><small>PUBLICIDAD</small><b>${esc(a.marca)}</b>${a.texto ? `<span>${esc(a.texto)}</span>` : ''}<em>Ver más →</em></a>`
      : `<a href="${esc(S.contacto)}" target="_blank" rel="noopener"><small>📢 ESPACIO DISPONIBLE</small><b>TU MARCA ACÁ</b><span>Aparecé en la web, en los juegos y en los carteles de la ciudad de Pixépolis.</span>${cifras()}<em>💬 Anunciá por WhatsApp</em></a>`;
    if (a) vista(a);
  }
  const miles = n => Number(n).toLocaleString('es-PY');
  const cifras = () => { const a = S.alcance; if (!a) return ''; const c = []; if (a.seguidores) c.push(`<i><b>${miles(a.seguidores)}</b> seguidores</i>`); if (a.pixelitos) c.push(`<i><b>${miles(a.pixelitos)}</b> pixelitos</i>`); c.push('<i><b>13+</b> juegos</i>'); return `<div class="cifras">${c.join('')}</div>`; };
  const todos = () => document.querySelectorAll('[data-anuncio]').forEach(el => { if (el.dataset.adId === undefined) pintar(el); });
  new MutationObserver(todos).observe(document.documentElement, { childList: true, subtree: true });
  // los lugares que siguen a la vista rotan cada 20 s
  setInterval(() => document.querySelectorAll('[data-anuncio]').forEach(el => { if (S.lista.length > 1 && el.offsetParent) pintar(el); }), 20000);
  window.PXAD = {
    // para los carteles dibujados (ciudad): { marca, texto, color, anuncio: bool }
    para(clave) { const a = elegir(clave); if (a) { vista(a); return { marca: a.marca, texto: a.texto || '', color: a.color || '#FFE14D', anuncio: true }; } return { marca: 'TU MARCA ACÁ!', texto: 'Anunciá en Pixépolis', color: '#FFE14D', anuncio: false }; },
    abrir(clave) { const a = elegir(clave); window.open(ir(a), '_blank', 'noopener'); },
    get contacto() { return S.contacto; },
  };
  fetch('/api/anuncios', { cache: 'no-cache' }).then(r => r.json()).then(r => { S.lista = Array.isArray(r.lista) ? r.lista : []; if (r.contacto) S.contacto = r.contacto; if (r.alcance) S.alcance = r.alcance; document.querySelectorAll('[data-anuncio]').forEach(pintar); }).catch(() => {});
  todos();
})();
