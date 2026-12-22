/* Delicious · carruseles del teléfono.
   [data-rail]: fila con scroll-snap horizontal (en la compu es una grilla común y no hace nada).
   [data-rail-dots]: el contenedor hermano donde van los puntos; marcan la tarjeta visible y llevan a cada una. */
(() => {
  const rails = document.querySelectorAll('[data-rail]');
  rails.forEach((rail) => {
    const dots = rail.parentElement.querySelector('[data-rail-dots]');
    if (!dots) return;
    const items = [...rail.children];
    dots.innerHTML = items.map(() => '<i></i>').join('');
    const marks = [...dots.children];

    const activo = () => {
      const centro = rail.scrollLeft + rail.clientWidth / 2;
      let mejor = 0, dist = Infinity;
      items.forEach((it, i) => {
        const d = Math.abs(it.offsetLeft + it.offsetWidth / 2 - centro);
        if (d < dist) { dist = d; mejor = i; }
      });
      // Al llegar al final, el último aunque no quede centrado.
      if (rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4) mejor = items.length - 1;
      marks.forEach((m, i) => m.classList.toggle('is-on', i === mejor));
    };
    const visible = () => dots.classList.toggle('is-off', rail.scrollWidth <= rail.clientWidth + 4);

    marks.forEach((m, i) => m.addEventListener('click', () => {
      rail.scrollTo({ left: items[i].offsetLeft - parseFloat(getComputedStyle(rail).scrollPaddingLeft || 0), behavior: 'smooth' });
    }));
    let raf = 0;
    rail.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(activo); }, { passive: true });
    addEventListener('resize', () => { visible(); activo(); });
    visible(); activo();
  });
})();

/* Arrastre con el mouse en los carruseles (con el dedo ya se deslizan solos, con el scroll del navegador). */
document.querySelectorAll('[data-rail], [data-riel]').forEach((rail) => {
  let x0 = null, inicio = 0, movido = false, espera = 0;
  rail.addEventListener('dragstart', (e) => e.preventDefault());
  rail.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button || rail.scrollWidth <= rail.clientWidth + 4) return;
    clearTimeout(espera);
    x0 = e.clientX; inicio = rail.scrollLeft; movido = false;
  });
  addEventListener('pointermove', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0;
    if (!movido && Math.abs(dx) < 6) return;
    movido = true;
    rail.style.scrollSnapType = 'none';
    rail.style.userSelect = 'none';
    rail.scrollLeft = inicio - dx;
  });
  const soltar = () => {
    if (x0 === null) return;
    x0 = null;
    if (!movido) return;
    // Sigue hasta la tarjeta más cercana en el sentido del arrastre y recién ahí vuelve el scroll-snap.
    const items = [...rail.children], base = items[0].offsetLeft, dir = Math.sign(rail.scrollLeft - inicio);
    const metas = items.map((it) => it.offsetLeft - base);
    const pos = rail.scrollLeft + dir * (metas[1] || 0) * .3;
    const meta = metas.reduce((a, b) => (Math.abs(b - pos) < Math.abs(a - pos) ? b : a));
    rail.scrollTo({ left: meta, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    espera = setTimeout(() => { rail.style.scrollSnapType = ''; rail.style.userSelect = ''; }, 600);
  };
  addEventListener('pointerup', soltar);
  addEventListener('pointercancel', soltar);
  // Soltar después de arrastrar no cuenta como clic en la tarjeta.
  rail.addEventListener('click', (e) => { if (movido) { e.preventDefault(); e.stopPropagation(); movido = false; } }, true);
});
