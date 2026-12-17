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
