/* ==========================================================================
   Culto Café · detalles propios del sitio (se carga en todas las páginas, después de los scripts de la librería)
     - Linterna: un halo dorado sigue al cursor. En [data-linterna] se prende al entrar; en el navbar y el pie
       queda siempre prendida.
     - Home: al recargar vuelve arriba (la intro se ve de nuevo) y la línea que une los dos títulos se dibuja con el scroll.
     - Tazas de la infografía (Café y Menú): se dibujan en SVG desde data-taza.
     - Sedes: se marca el horario de hoy.
     - ?prueba=scroll: panel para probar el scroll en un iPhone.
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

  /* ---------- Home: al recargar vuelve arriba, así la intro se ve de nuevo ---------- */
  const nav = performance.getEntriesByType('navigation')[0];
  if (document.querySelector('.brand-stage') && nav && nav.type === 'reload' && !location.hash) {
    // ScrollTrigger guarda y repone su propio scrollRestoration: se le avisa a él.
    if (window.ScrollTrigger) ScrollTrigger.clearScrollMemory('manual');
    else history.scrollRestoration = 'manual';
    scrollTo({ top: 0, behavior: 'instant' });
    // En el load solo si la persona todavía no empezó a scrollear: con red lenta el load llega tarde y la mandaría al logo.
    let movio = false;
    const marcar = () => { movio = true; };
    ['touchstart', 'wheel', 'keydown'].forEach((t) => addEventListener(t, marcar, { passive: true, once: true }));
    addEventListener('load', () => { if (!movio) scrollTo({ top: 0, behavior: 'instant' }); });
  }

  /* ---------- Home: la línea que une "Todo empieza en un grano" con "Y se vuelve costumbre" se dibuja al llegar ---------- */
  const linea = document.querySelector('[data-story-line]');
  if (linea && window.gsap && window.ScrollTrigger && !reduced) {
    gsap.fromTo(linea, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: linea.closest('section'), start: 'top 65%', end: 'center center', scrub: .6 } });
  }

  /* ---------- Tazas de la infografía: data-taza="cafe:.3,leche:.4,espuma:.1" (capas de abajo hacia arriba) ---------- */
  // Cada número es la fracción de la taza que ocupa esa capa. Los colores están en culto.css (.capa-*).
  const CUERPO = 'M18 28 H82 V60 Q82 82 60 84 H40 Q18 82 18 60 Z';
  $$('[data-taza]').forEach((el, n) => {
    const id = `taza-${n}`;
    let y = 84;
    const capas = el.dataset.taza.split(',').map((c) => {
      const [k, v] = c.split(':');
      const h = parseFloat(v) * 56;
      y -= h;
      return `<rect class="capa-${k.trim()}" x="0" y="${y.toFixed(2)}" width="100" height="${(h + .4).toFixed(2)}"/>`;
    }).join('');
    el.innerHTML = `<svg viewBox="0 0 100 100"><defs><clipPath id="${id}"><path d="${CUERPO}"/></clipPath></defs>`
      + `<g clip-path="url(#${id})">${capas}</g><path class="taza__cuerpo" d="${CUERPO}"/>`
      + '<path class="taza__cuerpo" d="M82 38 Q95 38 95 50 Q95 62 81 66"/><path class="taza__plato" d="M8 91 H92"/></svg>';
  });

  /* ---------- Sedes: marca el horario de hoy ---------- */
  const hoy = String(new Date().getDay());
  $$('.sede__horas li[data-dias]').forEach((li) => li.classList.toggle('is-hoy', li.dataset.dias.split(',').includes(hoy)));

  /* ---------- Prueba para iPhone: ?prueba=scroll ---------- */
  // Abre un panel que anota cada refresh de ScrollTrigger, cada scrollTo hecho por código y cualquier salto
  // brusco del scroll (más de 400 px de golpe, o vuelta a la zona del logo desde más abajo).
  // Sirve para pedirle a quien prueba en un iPhone que repita el gesto y mande una captura del panel.
  if (new URLSearchParams(location.search).get('prueba') === 'scroll') {
    const panel = document.createElement('div');
    panel.className = 'culto-prueba';
    panel.innerHTML = '<b>Prueba de scroll</b><span data-y></span><ol></ol><button type="button">Borrar</button>';
    document.body.append(panel);
    const yEl = panel.querySelector('[data-y]'), ol = panel.querySelector('ol');
    const t0 = performance.now();
    const anotar = (txt, alerta) => {
      const li = document.createElement('li');
      li.textContent = `${((performance.now() - t0) / 1000).toFixed(1)}s · ${txt}`;
      if (alerta) li.className = 'is-alerta';
      ol.prepend(li);
      while (ol.children.length > 14) ol.lastChild.remove();
    };
    panel.querySelector('button').addEventListener('click', () => { ol.innerHTML = ''; });
    const orig = window.scrollTo.bind(window);
    window.scrollTo = (...a) => { const top = typeof a[0] === 'object' ? a[0].top : a[1]; anotar(`scrollTo(${Math.round(top)}) desde ${Math.round(scrollY)}`); return orig(...a); };
    if (window.ScrollTrigger) {
      ScrollTrigger.addEventListener('refreshInit', () => anotar(`refresh en y=${Math.round(scrollY)}`));
      ScrollTrigger.addEventListener('refresh', () => anotar(`refresh terminado, y=${Math.round(scrollY)}`));
    }
    let tocando = false;
    addEventListener('touchstart', () => { tocando = true; }, { passive: true });
    addEventListener('touchend', () => { tocando = false; }, { passive: true });
    const stage = document.querySelector('.brand-stage');
    let last = scrollY;
    addEventListener('scroll', () => {
      const y = scrollY, d = y - last;
      yEl.textContent = `y=${Math.round(y)} · alto=${document.documentElement.scrollHeight}${tocando ? ' · dedo' : ''}`;
      const zonaLogo = stage ? stage.offsetHeight - innerHeight : innerHeight;
      if (Math.abs(d) > 400) anotar(`SALTO ${Math.round(last)} → ${Math.round(y)}${tocando ? ' (con el dedo)' : ''}`, true);
      if (last > zonaLogo + 200 && y < zonaLogo && d < -200) anotar(`VOLVIÓ AL LOGO desde ${Math.round(last)}`, true);
      last = y;
    }, { passive: true });
    anotar(`inicio · ${navigator.userAgent.match(/(iPhone|iPad|Android|Mac OS X|Windows)[^;)]*/)?.[0] || 'navegador'}`);
  }
})();
