/* Espacios de publicidad de Pixépolis ("Anunciá acá").
   Lo usan el sitio y la ciudad. Cualquier elemento con data-anuncio="lugar" se llena solo (también los que aparecen después, como ventanas y juegos)
   con un anuncio activo del panel o, si no hay, con la invitación a anunciar. La ciudad dibuja sus carteles con window.PXAD.para(clave).
   Cuenta cuántas veces se vio cada anuncio y los toques pasan por /api/anuncios/ir para contarlos. */
(() => {
  if (window.PXAD) return;
  const S = { lista: [], contacto: 'https://ig.me/m/somoslospixelitos', cola: new Set(), visto: new Set() };
  const css = document.createElement('style');
  css.textContent = `
  .pxad { display:block; margin:14px 0; }
  .pxad a { position:relative; display:block; text-decoration:none; color:#14121F; background:var(--pxadc, #FFE14D); border:4px solid #14121F; border-radius:14px; box-shadow:5px 5px 0 #14121F; padding:12px 14px 12px; font:600 14px/1.35 Inter, system-ui, sans-serif; text-align:left; }
  .pxad a:active { transform:translate(2px,2px); box-shadow:3px 3px 0 #14121F; }
  .pxad small { display:block; font:7px/1.4 'Press Start 2P', monospace; letter-spacing:.5px; opacity:.7; margin-bottom:6px; }
  .pxad b { display:block; font:13px/1.45 'Press Start 2P', monospace; margin-bottom:4px; word-break:break-word; }
  .pxad span { display:block; }
  .pxad em { display:inline-block; margin-top:8px; font-style:normal; font-weight:800; font-size:13px; background:#fff; border:3px solid #14121F; border-radius:8px; padding:3px 9px; }
  .pxad.oscuro a { color:#fff; } .pxad.oscuro em { color:#14121F; }`;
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
    const a = elegir(el.dataset.anuncio); el.dataset.adId = a ? a.id : '0'; el.classList.add('pxad'); el.classList.toggle('oscuro', !!a && oscuro(a.color));
    el.style.setProperty('--pxadc', a ? (a.color || '#FFE14D') : '#FFE14D');
    el.innerHTML = a
      ? `<a href="${ir(a)}" target="_blank" rel="noopener sponsored"><small>PUBLICIDAD</small><b>${esc(a.marca)}</b>${a.texto ? `<span>${esc(a.texto)}</span>` : ''}<em>Ver más →</em></a>`
      : `<a href="${esc(S.contacto)}" target="_blank" rel="noopener"><small>ESPACIO PUBLICITARIO</small><b>📢 ¡ANUNCIÁ ACÁ!</b><span>Tu marca en Pixépolis: la ven todos los pixelitos, en la web, en los juegos y en la ciudad.</span><em>Escribinos →</em></a>`;
    if (a) vista(a);
  }
  const todos = () => document.querySelectorAll('[data-anuncio]').forEach(el => { if (el.dataset.adId === undefined) pintar(el); });
  new MutationObserver(todos).observe(document.documentElement, { childList: true, subtree: true });
  // los lugares que siguen a la vista rotan cada 20 s
  setInterval(() => document.querySelectorAll('[data-anuncio]').forEach(el => { if (S.lista.length > 1 && el.offsetParent) pintar(el); }), 20000);
  window.PXAD = {
    // para los carteles dibujados (ciudad): { marca, texto, color, anuncio: bool }
    para(clave) { const a = elegir(clave); if (a) { vista(a); return { marca: a.marca, texto: a.texto || '', color: a.color || '#FFE14D', anuncio: true }; } return { marca: '¡ANUNCIÁ ACÁ!', texto: 'Tu marca en Pixépolis', color: '#FFE14D', anuncio: false }; },
    abrir(clave) { const a = elegir(clave); window.open(ir(a), '_blank', 'noopener'); },
    get contacto() { return S.contacto; },
  };
  fetch('/api/anuncios', { cache: 'no-cache' }).then(r => r.json()).then(r => { S.lista = Array.isArray(r.lista) ? r.lista : []; if (r.contacto) S.contacto = r.contacto; document.querySelectorAll('[data-anuncio]').forEach(pintar); }).catch(() => {});
  todos();
})();
