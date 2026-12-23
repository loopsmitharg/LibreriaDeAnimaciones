/* Café Gutiérrez · Inicio: aviso que se cierra y tira de fotos que arranca centrada y se arrastra
   con el mouse (con el dedo se desliza sola, con el scroll del navegador). */
(() => {
  const aviso = document.querySelector('[data-aviso]');
  if (aviso) {
    const clave = 'gz-aviso-cerrado';
    try { aviso.hidden = sessionStorage.getItem(clave) === '1'; } catch { /* sin almacenamiento: se muestra */ }
    aviso.querySelector('[data-cerrar]').addEventListener('click', () => {
      aviso.hidden = true;
      try { sessionStorage.setItem(clave, '1'); } catch { /* idem */ }
    });
  }

  document.querySelectorAll('[data-riel]').forEach((riel) => {
    // Arranca con la foto data-centro en el medio de la pantalla; se recentra al cambiar el ancho hasta que alguien la mueva.
    const centro = riel.querySelector('[data-centro]');
    let tocada = false;
    const centrar = () => {
      if (tocada || !centro) return;
      const r = riel.getBoundingClientRect(), f = centro.getBoundingClientRect();
      riel.scrollLeft += f.left + f.width / 2 - (r.left + r.width / 2);
    };
    ['pointerdown', 'wheel', 'keydown'].forEach((t) => riel.addEventListener(t, (e) => {
      if (t !== 'wheel' || e.deltaX || e.shiftKey) tocada = true;
    }, { passive: true }));
    centrar();
    if ('ResizeObserver' in window) new ResizeObserver(centrar).observe(riel);

    let x0 = null, inicio = 0, ultimo = 0, vel = 0, raf = 0;
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    riel.addEventListener('dragstart', (e) => e.preventDefault());
    riel.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button) return;
      cancelAnimationFrame(raf);
      x0 = ultimo = e.clientX; inicio = riel.scrollLeft; vel = 0;
      riel.classList.add('is-arrastre');
    });
    addEventListener('pointermove', (e) => {
      if (x0 === null) return;
      vel = ultimo - e.clientX; ultimo = e.clientX;
      riel.scrollLeft = inicio - (e.clientX - x0);
    });
    const soltar = () => {
      if (x0 === null) return;
      x0 = null; riel.classList.remove('is-arrastre');
      if (quieto) return;
      const seguir = () => { if (Math.abs(vel) < .5) return; riel.scrollLeft += vel; vel *= .93; raf = requestAnimationFrame(seguir); };
      seguir();
    };
    addEventListener('pointerup', soltar);
    addEventListener('pointercancel', soltar);
  });
})();
