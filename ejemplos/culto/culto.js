/* ==========================================================================
   Culto Café · detalles propios del sitio (se carga en todas las páginas, después de los scripts de la librería)
     - Linterna: un halo de bronce sigue al cursor. En [data-linterna] se prende al entrar; en el navbar y el pie
       queda siempre prendida.
     - Tarjetas de los mandamientos: toda la tarjeta lleva al enlace que tiene adentro.
     - Mandamientos: al recargar la página, y cada vez que se vuelve a la sección, la animación de apertura vuelve a correr.
     - Home: la línea que une "Todo empieza en un grano" con "Y se vuelve costumbre" se dibuja con el scroll.
     - Café: el título va encima de la escena y se va hacia arriba con el primer scroll.
     - Ola de granos en el teléfono: se toca para jugar; mientras tanto el dedo mueve la ola, y si no, se scrollea normal.
     - Sedes en el teléfono: tocar una sede despliega cómo llegar.
   ========================================================================== */
(() => {
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Linterna ---------- */
  if (finePointer) {
    const seguir = (el) => el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--lx', `${e.clientX - r.left}px`);
      el.style.setProperty('--ly', `${e.clientY - r.top}px`);
    });
    $$('[data-linterna]').forEach((el) => {
      seguir(el);
      el.addEventListener('pointerenter', () => el.classList.add('is-lit'));
      el.addEventListener('pointerleave', () => el.classList.remove('is-lit'));
    });
    // Navbar y pie: prendida todo el tiempo; al salir el halo se queda donde estaba.
    $$('.site-nav__inner, .culto-footer').forEach((el) => { el.classList.add('linterna-fija'); seguir(el); });
  }

  /* ---------- Mandamientos: la tarjeta entera es el enlace ---------- */
  $$('.cf-item[data-item]').forEach((item) => {
    const link = item.querySelector('.cf-more');
    if (!link) return;
    item.classList.add('is-link');
    item.addEventListener('click', (e) => {
      if (e.target.closest('a') || getSelection().toString()) return;
      if (e.ctrlKey || e.metaKey) window.open(link.href, '_blank', 'noopener');
      else location.href = link.href;
    });
  });

  /* ---------- Mandamientos: al recargar se vuelven a abrir con el scroll ---------- */
  // El navegador recuerda el scroll al recargar y cafe.js deja abiertas las tarjetas que ya pasaron.
  // En la home la recarga vuelve arriba, así la intro y los mandamientos se ven de nuevo desde el principio.
  const nav = performance.getEntriesByType('navigation')[0];
  if (document.querySelector('.brand-stage') && nav && nav.type === 'reload' && !location.hash) {
    // ScrollTrigger guarda y repone su propio scrollRestoration: se le avisa a él.
    if (window.ScrollTrigger) ScrollTrigger.clearScrollMemory('manual');
    else history.scrollRestoration = 'manual';
    scrollTo({ top: 0, behavior: 'instant' });
    addEventListener('load', () => scrollTo({ top: 0, behavior: 'instant' }));
  }

  /* ---------- Mandamientos: la apertura se repite cada vez que se vuelve a la sección ---------- */
  // cafe.js abre cada tarjeta al bajar y la cierra al subir por encima. Acá, cuando la lista sale de la pantalla
  // (por arriba o por abajo) se cierran, y al volver desde abajo se abren otra vez una tras otra.
  const lista = document.querySelector('.cf-items[data-items]');
  if (lista && window.ScrollTrigger) {
    const items = $$('[data-item]', lista).slice(1);   // la primera arranca abierta
    let timers = [];
    const cerrar = () => { timers.forEach(clearTimeout); timers = []; items.forEach((it) => it.classList.remove('is-open')); };
    const abrir = () => { timers.forEach(clearTimeout); timers = items.map((it, i) => setTimeout(() => it.classList.add('is-open'), 180 + i * 220)); };
    ScrollTrigger.create({ trigger: lista, start: 'top bottom', end: 'bottom top', onLeave: cerrar, onLeaveBack: cerrar, onEnterBack: abrir });
  }

  /* ---------- Escena del grano (home): la línea que une los dos títulos se dibuja al llegar ---------- */
  const linea = document.querySelector('[data-story-line]');
  if (linea && window.gsap && window.ScrollTrigger && !reduced) {
    gsap.fromTo(linea, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: linea.closest('.cf-story'), start: 'top 65%', end: 'center center', scrub: .6 } });
  }

  /* ---------- Café: el título va encima de la escena y se va hacia arriba con el primer scroll ---------- */
  const head = document.querySelector('[data-story-head]');
  if (head && window.gsap && window.ScrollTrigger && !reduced) {
    gsap.to(head, { yPercent: -60, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: head.closest('.cf-story'), start: 'top top', end: () => `+=${innerHeight * .6}`, scrub: .4 } });
  }

  /* ---------- Ola de granos: tocar para jugar (pantallas táctiles) ---------- */
  const wave = document.querySelector('[data-c3="wave"]');
  const frame = wave?.closest('.cf-frame');
  if (frame && matchMedia('(pointer: coarse)').matches && !reduced) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'culto-tap';
    frame.append(btn);
    let on = false;
    const set = (next) => {
      on = next;
      frame.classList.toggle('is-playing', on);
      // Solo mientras se juega el dedo no scrollea sobre la escena.
      wave.querySelectorAll('canvas').forEach((c) => { c.style.touchAction = on ? 'none' : ''; });
      btn.innerHTML = on
        ? '<span class="material-icons-round" aria-hidden="true">close</span>Listo'
        : '<span class="material-icons-round" aria-hidden="true">touch_app</span>Tocá para mover los granos';
      btn.setAttribute('aria-pressed', on);
    };
    set(false);
    btn.addEventListener('click', (e) => { e.stopPropagation(); set(!on); });
    // Un toque (no un scroll) en cualquier parte de la escena también la activa.
    frame.addEventListener('click', () => { if (!on) set(true); });
    document.addEventListener('pointerdown', (e) => { if (on && !frame.contains(e.target)) set(false); }, { passive: true });
    new IntersectionObserver(([e]) => { if (!e.isIntersecting && on) set(false); }).observe(frame);
  }

  /* ---------- Sedes: en el teléfono, tocar despliega cómo llegar ---------- */
  const sedes = $$('.service-accordion__item');
  if (sedes.length) {
    const mobile = matchMedia('(max-width: 900px)');
    const toggle = (item) => {
      const open = !item.classList.contains('is-open');
      sedes.forEach((s) => { s.classList.remove('is-open'); if (mobile.matches) s.setAttribute('aria-expanded', 'false'); });
      item.classList.toggle('is-open', open);
      item.setAttribute('aria-expanded', open);
    };
    sedes.forEach((item) => {
      item.addEventListener('click', (e) => { if (mobile.matches && !e.target.closest('a')) toggle(item); });
      item.addEventListener('keydown', (e) => {
        if (mobile.matches && e.target === item && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(item); }
      });
    });
    mobile.addEventListener('change', () => sedes.forEach((s) => s.classList.remove('is-open')));
  }
})();
