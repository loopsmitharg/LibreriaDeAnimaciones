/* Delicious · Inicio: fotos de portada, carrusel de productos, cinta pegada, franja con parallax. */
(() => {
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Fotos de la portada: se funden solas; al arrastrarlas o elegir una con los puntos, quedan quietas ---------- */
  const fotos = document.querySelector('[data-fotos]');
  if (fotos) {
    const imgs = [...fotos.querySelectorAll('img')];
    const puntos = fotos.querySelector('[data-puntos]');
    let i = 0, reloj = 0;
    const ver = (n) => {
      i = (n + imgs.length) % imgs.length;
      imgs.forEach((im, k) => { im.classList.toggle('is-on', k === i); im.setAttribute('aria-hidden', k !== i); });
      [...puntos.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    };
    const parar = () => clearInterval(reloj);
    imgs.forEach((im, k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', `Foto ${k + 1} de ${imgs.length}`);
      b.addEventListener('click', () => { parar(); ver(k); });
      puntos.append(b);
    });
    puntos.hidden = false;
    ver(0);
    if (!quieto) reloj = setInterval(() => { if (!document.hidden && !fotos.matches(':hover')) ver(i + 1); }, 5500);

    /* Arrastrar a los costados (dedo o mouse): la foto vecina entra pegada a la actual. */
    let x0 = null, y0 = 0, t0 = 0, dx = 0, activo = false, vecina = null, fin = 0;
    const limpiar = () => {
      clearTimeout(fin); fin = 0;
      fotos.classList.remove('is-soltada');
      fotos.classList.add('is-arrastre');
      imgs.forEach((im) => { im.style.transform = ''; im.style.opacity = ''; });
      void fotos.offsetWidth;                        // aplica el estado final sin fundido
      fotos.classList.remove('is-arrastre');
      vecina = null;
    };
    const mover = () => {
      const lado = dx < 0 ? 1 : -1, n = (i + lado + imgs.length) % imgs.length, w = fotos.clientWidth;
      if (vecina !== null && vecina !== n) { imgs[vecina].style.opacity = ''; imgs[vecina].style.transform = ''; }
      vecina = n;
      imgs[n].style.opacity = 1;
      imgs[n].style.transform = `translateX(${dx + lado * w}px)`;
      imgs[i].style.transform = `translateX(${dx}px)`;
    };
    imgs.forEach((im) => { im.draggable = false; im.loading = 'eager'; });
    fotos.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button || e.target.closest('button')) return;
      if (fin) limpiar();
      x0 = e.clientX; y0 = e.clientY; t0 = e.timeStamp; dx = 0; activo = false;
    });
    fotos.addEventListener('pointermove', (e) => {
      if (x0 === null || !e.isPrimary) return;
      dx = e.clientX - x0;
      if (!activo) {
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - y0)) return;
        activo = true; parar();
        fotos.setPointerCapture(e.pointerId);
        fotos.classList.add('is-arrastre');
      }
      mover();
    });
    const soltar = (e) => {
      if (x0 === null || !e.isPrimary) return;
      const seguia = activo; x0 = null; activo = false;
      if (!seguia) return;
      const w = fotos.clientWidth, lado = dx < 0 ? 1 : -1;
      const rapido = Math.abs(dx) / Math.max(e.timeStamp - t0, 1) > .45 && Math.abs(dx) > 24;
      const cambia = e.type === 'pointerup' && (rapido || Math.abs(dx) > w * .22);
      fotos.classList.remove('is-arrastre');
      fotos.classList.add('is-soltada');
      imgs[i].style.transform = `translateX(${cambia ? -lado * w : 0}px)`;
      imgs[vecina].style.transform = `translateX(${cambia ? 0 : lado * w}px)`;
      if (cambia) { const sale = imgs[i]; sale.style.opacity = 1; ver(vecina); }
      fin = setTimeout(limpiar, quieto ? 0 : 400);
    };
    fotos.addEventListener('pointerup', soltar);
    fotos.addEventListener('pointercancel', soltar);
  }

  /* ---------- Carrusel de productos ---------- */
  document.querySelectorAll('[data-carrusel]').forEach((c) => {
    const riel = c.querySelector('[data-riel]');
    const [izq, der] = c.querySelectorAll('[data-ir]');
    const estado = () => {
      izq.disabled = riel.scrollLeft < 8;
      der.disabled = riel.scrollLeft + riel.clientWidth > riel.scrollWidth - 8;
    };
    [izq, der].forEach((b) => b.addEventListener('click', () => {
      const paso = riel.children[1].offsetLeft - riel.children[0].offsetLeft;
      riel.scrollBy({ left: paso * b.dataset.ir, behavior: quieto ? 'auto' : 'smooth' });
    }));
    riel.addEventListener('scroll', estado, { passive: true });
    addEventListener('resize', estado);
    estado();
  });

  /* ---------- Cinta: cambia de color cuando toca el menú ---------- */
  const cinta = document.querySelector('[data-cinta]');
  if (cinta) {
    const alto = () => parseFloat(getComputedStyle(cinta).top);
    const mirar = () => cinta.classList.toggle('is-pegada', cinta.getBoundingClientRect().top <= alto() + 1);
    addEventListener('scroll', mirar, { passive: true });
    addEventListener('resize', mirar);
    mirar();
  }

  /* ---------- Franja: la foto se mueve más lento que la página ---------- */
  if (window.gsap && window.ScrollTrigger && !quieto) {
    document.querySelectorAll('[data-banda]').forEach((img) => {
      gsap.fromTo(img, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }
})();
