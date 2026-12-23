/* Traiano · Inicio
   - El logo del cartel viaja al menú con el scroll (idea de "scroll-logo-al-navbar").
   - Mosaico de venecitas en canvas, con el dibujo de las mesas de la vereda; se arma con el scroll.
   - Rieles que se arrastran (de Café Gutiérrez), carrusel de sedes, menú, aviso y videos. */
(() => {
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const entre = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* ---------- Aviso ---------- */
  const aviso = $('[data-aviso]');
  if (new Date() >= new Date(2027, 0, 2)) $('[data-fiestas]').innerHTML = '<b>Abrimos todos los días</b> <span>Laprida 2102, Recoleta</span> <span>Av. Comodoro M. Rivadavia 2096, Núñez</span>';
  try { aviso.hidden = sessionStorage.getItem('tr-aviso') === '1'; } catch { /* sin almacenamiento: se muestra */ }
  $('[data-cerrar]').addEventListener('click', () => { aviso.hidden = true; try { sessionStorage.setItem('tr-aviso', '1'); } catch { /* idem */ } pedir(); });

  /* ---------- Menú ---------- */
  const barra = $('[data-barra]'), menu = $('[data-menu]'), hambur = $('[data-hambur]');
  const abrir = (si) => { barra.classList.toggle('abierta', si); menu.classList.toggle('abierto', si); hambur.setAttribute('aria-expanded', si); menu.inert = !si; document.documentElement.style.overflow = si ? 'hidden' : ''; pedir(); };
  menu.inert = true;
  hambur.addEventListener('click', () => abrir(!menu.classList.contains('abierto')));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('abierto')) { abrir(false); hambur.focus(); } });
  $$('a', menu).forEach((a) => a.addEventListener('click', () => abrir(false)));

  /* ---------- Logo: del cartel al menú ---------- */
  const cartel = $('[data-cartel] svg'), hueco = $('[data-cartel]'), mini = $('[data-mini]');
  const logo = () => {
    const c = hueco.getBoundingClientRect(), m = mini.getBoundingClientRect();
    const cy = c.top + c.height / 2, my = m.top + m.height / 2;
    const total = Math.max(1, cy + scrollY - m.height / 2 - (m.top + m.height / 2 - m.height / 2));
    const crudo = entre(scrollY / total), p = quieto ? +(crudo >= 1) : crudo;
    const fijo = p >= 1;
    barra.classList.toggle('con-logo', fijo);
    cartel.style.visibility = fijo ? 'hidden' : '';
    if (!fijo && !quieto) {
      const s = 1 + (m.width / c.width - 1) * p, y = (my - cy) * p;
      cartel.style.transform = `translate3d(${((m.left + m.width / 2) - (c.left + c.width / 2)) * p}px, ${y}px, 0) scale(${s})`;
    }
  };

  /* ---------- Venecitas ---------- */
  // Dibujo de la mesa: rombos escalonados (verde, blanco, rojo, blanco, azul, blanco, celeste) con borde verde.
  const C = { v: ['#1f4a43', '#28574d', '#193d3a'], b: ['#eef0ec', '#e2e6e3', '#f6f6f2'], r: ['#c4222e', '#b01b28', '#d13440'], a: ['#1d3f93', '#274ba6', '#173480'], c: ['#39a3dc', '#4db1e4', '#2b92cc'] };
  const ruido = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
  const LADO = 26, MEDIO = LADO / 2;
  const mesaColor = (x, y) => {
    const u = ((x % LADO) + LADO) % LADO, w = ((y % LADO) + LADO) % LADO;
    const d = Math.floor(Math.abs(u - MEDIO)) + Math.floor(Math.abs(w - MEDIO));
    if (d < 3) return 'v'; if (d < 4) return 'b'; if (d < 6) return 'r'; if (d < 7) return 'b'; if (d < 9) return 'v'; if (d < 10) return 'b'; if (d < 12) return 'a'; if (d < 14) return 'b';
    return ruido(x, y) > .82 ? 'b' : 'c';
  };
  const guardaColor = (x, y, filas) => {
    if (y === 0 || y === filas - 1) return 'v';
    const d = Math.abs(((x % 8) + 8) % 8 - 4) + Math.abs(y - (filas - 1) / 2);
    return d < 1 ? 'r' : d < 2 ? 'b' : d < 3 ? 'a' : d < 4 ? 'b' : 'c';
  };
  const mosaicos = $$('[data-venecitas]').map((cv) => {
    const ctx = cv.getContext('2d'), guarda = cv.dataset.venecitas === 'guarda';
    let W = 0, H = 0, t = 22, hecho = -1;
    const medir = () => {
      const r = cv.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2);
      W = r.width; H = r.height; t = guarda ? H / 7 : innerWidth < 700 ? 17 : 23;
      cv.width = Math.round(W * k); cv.height = Math.round(H * k); ctx.setTransform(k, 0, 0, k, 0, 0); hecho = -1;
    };
    const dibujar = (p) => {
      p = Math.round(p * 120) / 120; if (p === hecho || !W) return; hecho = p;
      ctx.fillStyle = '#8f9995'; ctx.fillRect(0, 0, W, H);
      const cols = Math.ceil(W / t / 2) + 1, filas = guarda ? 7 : Math.ceil(H / t), radio = Math.hypot(W, H) / 2, junta = t * .07;
      for (let y = 0; y < filas; y++) for (let x = -cols; x < cols; x++) {
        const n = ruido(x, y), px = W / 2 + x * t, py = y * t;
        // Cada pieza espera su turno: del centro hacia afuera, con un poco de desorden.
        const turno = guarda ? Math.abs(px - W / 2) / (W / 2) : Math.hypot(px - W / 2, py - H / 2) / radio;
        const e = entre((p * 1.45 - turno * .95 - n * .22) / .28); if (e <= 0) continue;
        const s = (t - junta * 2) * (1 - (1 - e) ** 3), o = (t - s) / 2;
        const tono = C[guarda ? guardaColor(x, y, filas) : mesaColor(x + MEDIO, y + MEDIO - Math.round(filas / 2))];
        ctx.fillStyle = tono[Math.floor(n * 3)]; ctx.fillRect(px + o, py + o, s, s);
        ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(px + o, py + o, s, s * .14);
      }
    };
    medir();
    new ResizeObserver(() => { medir(); pedir(); }).observe(cv);
    return () => {
      const r = cv.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) return;
      dibujar(quieto ? 1 : entre((innerHeight - r.top) / (innerHeight * (guarda ? .3 : cv.classList.contains('sedes__venecitas') ? .45 : .85))));
    };
  });

  /* ---------- Milkshake: sube un poco más rápido que la banda ---------- */
  const lugar = $('[data-lugar]');
  const flotar = () => {
    if (quieto) return;
    const r = lugar.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    const p = entre((innerHeight - r.top) / (innerHeight + r.height));
    lugar.style.setProperty('--corre', (p - .5).toFixed(3));
  };

  let cuadro = 0;
  function pedir() { if (!cuadro) cuadro = requestAnimationFrame(() => { cuadro = 0; logo(); flotar(); mosaicos.forEach((m) => m()); }); }
  addEventListener('scroll', pedir, { passive: true }); addEventListener('resize', pedir); addEventListener('load', pedir);
  if (document.fonts) document.fonts.ready.then(pedir);
  pedir();

  /* ---------- Vidriera ---------- */
  const videos = $$('.vidriera video'), pausa = $('[data-pausa]');
  let parado = quieto;
  const alDia = () => { pausa.setAttribute('aria-pressed', parado); $('.sr', pausa).textContent = parado ? 'Reproducir los videos' : 'Pausar los videos'; };
  const mirar = new IntersectionObserver((es) => es.forEach((e) => { e.target.dataset.visible = e.isIntersecting ? '1' : ''; if (e.isIntersecting && !parado) e.target.play().catch(() => {}); else e.target.pause(); }));
  videos.forEach((v) => mirar.observe(v));
  pausa.addEventListener('click', () => { parado = !parado; videos.forEach((v) => (parado || !v.dataset.visible ? v.pause() : v.play().catch(() => {}))); alDia(); });
  alDia();
  setTimeout(() => $('[data-vidriera]').classList.add('abierta'), quieto ? 0 : 700);

  /* ---------- Rieles ---------- */
  $$('[data-riel]').forEach((caja) => {
    const ul = $('ul', caja), quietoRiel = quieto ? 'auto' : 'smooth';
    const flecha = (dir, d, texto) => { const b = document.createElement('button'); b.type = 'button'; b.className = `flecha flecha--${dir}`; b.setAttribute('aria-label', texto); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`; caja.append(b); b.addEventListener('click', () => ul.scrollBy({ left: (dir === 'izq' ? -1 : 1) * ul.firstElementChild.offsetWidth * 1.5, behavior: quietoRiel })); return b; };
    const izq = flecha('izq', 'M15 5l-7 7 7 7', 'Anteriores'), der = flecha('der', 'M9 5l7 7-7 7', 'Siguientes');
    const estado = () => { const max = ul.scrollWidth - ul.clientWidth; izq.hidden = ul.scrollLeft < 8; der.hidden = ul.scrollLeft > max - 8; };
    ul.addEventListener('scroll', estado, { passive: true }); new ResizeObserver(estado).observe(ul); estado();
    let x0 = null, ini = 0, ult = 0, vel = 0, raf = 0, movido = false;
    ul.addEventListener('dragstart', (e) => e.preventDefault());
    ul.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button) return; cancelAnimationFrame(raf); x0 = ult = e.clientX; ini = ul.scrollLeft; vel = 0; movido = false; });
    addEventListener('pointermove', (e) => { if (x0 === null) return; if (Math.abs(e.clientX - x0) > 4) { movido = true; ul.classList.add('arrastre'); } vel = ult - e.clientX; ult = e.clientX; ul.scrollLeft = ini - (e.clientX - x0); });
    const soltar = () => { if (x0 === null) return; x0 = null; ul.classList.remove('arrastre'); if (quieto) return; const seguir = () => { if (Math.abs(vel) < .5) return; ul.scrollLeft += vel; vel *= .93; raf = requestAnimationFrame(seguir); }; seguir(); };
    addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
    ul.addEventListener('click', (e) => { if (movido) { e.preventDefault(); movido = false; } }, true);
  });
  // Los productos se apoyan de a uno cuando el riel entra en pantalla.
  const entrar = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('servidos'); entrar.unobserve(e.target); } }), { threshold: .25 });
  $$('[data-riel]').forEach((r) => entrar.observe(r));

  /* ---------- Sedes ---------- */
  const SEDES = [
    { dir: 'Laprida 2102', barrio: 'Recoleta, Buenos Aires. Abierto todos los días.', mapa: 'Traiano Laprida 2102, Recoleta, Buenos Aires', foto: ['recoleta-fachada', 'Frente de Traiano en Recoleta: cartel azul, puertas de vidrio y pizarras en la vereda'] },
    { dir: 'Av. Comodoro Martín Rivadavia 2096', barrio: 'Núñez, esquina Arcos. Abierto todos los días.', mapa: 'Traiano Av. Comodoro Martin Rivadavia 2096, Nuñez, Buenos Aires', foto: ['nunez-frente', 'Esquina de Traiano en Núñez: toldo negro, canteros con plantas y mesas en la vereda'] },
  ];
  const FOTOS = [
    [0, 'recoleta-cartel', 'Cartel luminoso con la leyenda Helado artesanal, Traiano'],
    [0, 'recoleta-vereda', 'Mesa de venecitas en la vereda de Recoleta, un día de lluvia'],
    [1, 'nunez-salon', 'Mesas de madera junto a la ventana en la sede de Núñez'],
    [1, 'nunez-vereda', 'Canteros y sillas en la vereda de Núñez'],
  ];
  const caja = $('[data-sedes]'), foto = $('[data-foto]'), chica = $('[data-chica]');
  let i = 0, sede = 0;
  const cambiar = (img, [src, alt]) => {
    const nueva = `img/${src}.jpg`; if (img.getAttribute('src') === nueva) return;
    const vieja = img.cloneNode(); ['data-foto', 'data-chica', 'loading'].forEach((a) => vieja.removeAttribute(a)); vieja.alt = '';
    vieja.className = 'sale'; img.src = nueva; img.alt = alt;
    if (quieto) return; img.after(vieja); vieja.addEventListener('animationend', () => vieja.remove());
  };
  const ir = (n) => {
    i = (n + FOTOS.length) % FOTOS.length; const [s, src, alt] = FOTOS[i];
    cambiar(chica, [src, alt]); $('[data-n]').textContent = i + 1;
    if (s === sede) return; sede = s; const S = SEDES[s];
    cambiar(foto, S.foto); $('[data-dir]').textContent = S.dir; $('[data-barrio]').textContent = S.barrio;
    $('[data-mapa]').href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(S.mapa);
    $$('[data-sede]', caja).forEach((b) => b.setAttribute('aria-pressed', +b.dataset.sede === s));
  };
  $('[data-sig]').addEventListener('click', () => ir(i + 1));
  $$('[data-sede]', caja).forEach((b) => b.addEventListener('click', () => ir(FOTOS.findIndex((f) => f[0] === +b.dataset.sede))));

  /* ---------- Pie: palabra que rota ---------- */
  const rota = $('[data-rota]'), palabras = ['Helados', 'Café', 'Recoleta', 'Núñez'];
  if (!quieto) { let n = 0; setInterval(() => { if (document.hidden) return; rota.classList.add('gira'); setTimeout(() => { rota.textContent = palabras[n = (n + 1) % palabras.length]; rota.classList.remove('gira'); }, 280); }, 2400); }
})();
