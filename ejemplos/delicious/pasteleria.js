/* Delicious · Pastelería: la foto de la mesa se acerca a la torta del texto que está en pantalla. */
(() => {
  const mesa = document.querySelector('[data-mesa]');
  if (!mesa) return;
  const foto = mesa.querySelector('[data-mesa-foto]');
  const caja = foto.parentElement;
  const pasos = [...mesa.querySelectorAll('[data-foco]')];
  let actual = -1;

  // El foco está en fracciones de la foto original: se traduce al recorte que deja object-fit: cover.
  const enfocar = () => {
    if (!foto.naturalWidth) return;
    const [fx, fy, z] = pasos[actual].dataset.foco.split(',').map(Number);
    const W = caja.clientWidth, H = caja.clientHeight;
    const e = Math.max(W / foto.naturalWidth, H / foto.naturalHeight);
    const w = foto.naturalWidth * e, h = foto.naturalHeight * e;
    const [px, py] = getComputedStyle(foto).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
    const x = fx * w + (W - w) * px, y = fy * h + (H - h) * py;
    const tx = Math.min(0, Math.max(W - W * z, W / 2 - x * z));
    const ty = Math.min(0, Math.max(H - H * z, H / 2 - y * z));
    foto.style.transform = `translate(${tx}px, ${ty}px) scale(${z})`;
  };
  const mirar = () => {
    // En el teléfono la foto tapa la parte de arriba: se mide en el espacio libre que queda debajo.
    const c = caja.getBoundingClientRect(), angosto = matchMedia('(max-width: 760px)').matches;
    const linea = angosto ? (Math.min(c.bottom, innerHeight) + innerHeight) / 2 : innerHeight * .6;
    let n = 0;
    pasos.forEach((p, i) => { if (p.getBoundingClientRect().top <= linea) n = i; });
    if (n === actual) return;
    actual = n;
    pasos.forEach((p, i) => p.classList.toggle('is-on', i === n));
    enfocar();
  };
  addEventListener('scroll', mirar, { passive: true });
  addEventListener('resize', () => { mirar(); enfocar(); });
  foto.addEventListener('load', enfocar);
  mirar();
})();
