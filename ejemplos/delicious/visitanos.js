/* Delicious · Visitanos: los cuadros cuelgan de un clavo y se hamacan con el scroll o al pasarles el mouse. */
(() => {
  const cuadros = [...document.querySelectorAll('[data-cuadro]')];
  if (!cuadros.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const estado = cuadros.map((el, i) => ({ el, a: 0, v: i % 2 ? -.35 : .35, rigidez: i % 2 ? .011 : .007 }));
  let raf = 0, antes = scrollY, previo = 0;

  // Péndulo amortiguado, a paso fijo de 60 por segundo para que se mueva igual en cualquier pantalla.
  const cuadro = (t) => {
    let pasos = Math.min(4, Math.max(1, Math.round((t - previo) / 16.7)));
    previo = t;
    let vivo = false;
    while (pasos--) estado.forEach((s) => { s.v = (s.v - s.a * s.rigidez) * .982; s.a = Math.max(-7, Math.min(7, s.a + s.v)); });
    estado.forEach((s) => {
      s.el.style.setProperty('--giro', `${s.a.toFixed(3)}deg`);
      if (Math.abs(s.a) > .02 || Math.abs(s.v) > .004) vivo = true;
    });
    raf = vivo ? requestAnimationFrame(cuadro) : 0;
  };
  const despertar = () => { if (!raf) { previo = performance.now(); raf = requestAnimationFrame(cuadro); } };

  addEventListener('scroll', () => {
    const dy = scrollY - antes; antes = scrollY;
    if (scrollY > innerHeight * 1.6) return;
    estado.forEach((s, i) => { s.v += Math.max(-.12, Math.min(.12, dy * .003)) * (i % 2 ? -1 : 1); });
    despertar();
  }, { passive: true });
  estado.forEach((s) => s.el.addEventListener('pointerenter', (e) => {
    const r = s.el.getBoundingClientRect();
    s.v += e.clientX < r.left + r.width / 2 ? -.3 : .3;   // lo empuja hacia el lado contrario al que entra el mouse
    despertar();
  }));
  despertar();
})();
