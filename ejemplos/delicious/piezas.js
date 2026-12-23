/* Delicious · Piezas compartidas: cinta que se pega al menú y franja con parallax. */
(() => {
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Cinta: cambia de color cuando toca el menú ---------- */
  document.querySelectorAll('[data-cinta]').forEach((cinta) => {
    const alto = () => parseFloat(getComputedStyle(cinta).top);
    const mirar = () => cinta.classList.toggle('is-pegada', cinta.getBoundingClientRect().top <= alto() + 1);
    addEventListener('scroll', mirar, { passive: true });
    addEventListener('resize', mirar);
    mirar();
  });

  /* ---------- Franja: la foto se mueve más lento que la página ---------- */
  if (window.gsap && window.ScrollTrigger && !quieto) {
    document.querySelectorAll('[data-banda]').forEach((img) => {
      gsap.fromTo(img, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }
})();
