/* ==========================================================================
   Brasa · animaciones propias (las de base vienen de cafeteria-ejemplo/shared/cafe.js)
     .bz-papel       papel de envoltorio a cuadros entre páginas
     [data-cinta]    cinta que acompaña apenas la velocidad del scroll
     [data-explota]  hero: la hamburguesa se despliega en capas cuando el mouse se acerca; en pantallas
                     angostas se abre al tocarla: el texto le deja lugar y ocupa todo el alto
     [data-salsa]    hero: un hilo fino de ketchup sigue al puntero, por detrás de la hamburguesa
     [data-casa]     la casa: una espátula aplasta las bolitas de a una y les cae el cheddar
     [data-armador]  escena sticky: caen los ingredientes y se marcan en la comanda
     [data-barra]    acompañamientos: llegan deslizándose por la barra; el cartel del fondo nombra al elegido
     [data-parrilla] locales: fichas de ingredientes con física (arrastrar y tirar)
     [data-dias]     locales: marca el horario de hoy
   Con prefers-reduced-motion o sin GSAP todo queda quieto y completo.
   ========================================================================== */
(() => {
  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  if (reduce) root.classList.remove('bz-llegando');

  // Corre fn(dt) en cada frame solo mientras el elemento está en pantalla.
  const enPantalla = (el, fn) => {
    let raf = 0, last = 0;
    const loop = (t) => { const dt = Math.min(.05, (t - (last || t)) / 1000); last = t; fn(dt, t); raf = requestAnimationFrame(loop); };
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting && !raf) { last = 0; raf = requestAnimationFrame(loop); }
      else if (!en.isIntersecting && raf) { cancelAnimationFrame(raf); raf = 0; }
    }).observe(el);
  };

  /* ---------- Papel de envoltorio entre páginas ---------- */
  const papel = $('.bz-papel');
  const PAGINAS = { 'index.html': 'Inicio', 'carta.html': 'La carta', 'locales.html': 'Locales' };
  const rotular = (archivo) => { if (papel) papel.querySelector('span').textContent = PAGINAS[archivo || 'index.html'] || 'Brasa'; };
  if (papel && !reduce) {
    rotular(location.pathname.split('/').pop());
    if (root.classList.contains('bz-llegando')) {
      sessionStorage.removeItem('bz-papel');
      requestAnimationFrame(() => requestAnimationFrame(() => { papel.classList.add('is-saliendo'); root.classList.remove('bz-llegando'); }));
      papel.addEventListener('transitionend', () => papel.classList.remove('is-saliendo'), { once: true });
    }
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname || !/\.html$|\/$/.test(url.pathname) || !url.pathname.includes('/brasa/')) return;
      e.preventDefault();
      rotular(url.pathname.split('/').pop());
      papel.classList.add('is-entrando');
      sessionStorage.setItem('bz-papel', '1');
      setTimeout(() => { location.href = url.href; }, 620);
    });
    addEventListener('pageshow', (e) => { if (e.persisted) papel.classList.remove('is-entrando'); });
  }

  /* ---------- Cinta: paso tranquilo, el scroll apenas la empuja ---------- */
  const cinta = $('[data-cinta]');
  if (cinta && !reduce) {
    const riel = $('.bz-cinta__riel', cinta);
    cinta.classList.add('is-js');
    let x = 0, vel = 0, ultimoY = scrollY;
    enPantalla(cinta, (dt) => {
      const dy = scrollY - ultimoY; ultimoY = scrollY;
      vel += (clamp(dy / Math.max(dt, .001) / 1000, -6, 6) - vel) * .12;   // suavizado
      // Período = distancia real entre la primera pieza y su copia (incluye el gap).
      const hijos = riel.children, mitad = hijos[hijos.length / 2].offsetLeft - hijos[0].offsetLeft;
      x -= (36 + Math.abs(vel) * 90) * dt * (vel < -0.05 ? -1 : 1);
      if (x <= -mitad) x += mitad; if (x > 0) x -= mitad;
      riel.style.transform = `translateX(${x.toFixed(1)}px) skewX(${(-vel * .8).toFixed(2)}deg)`;
    });
  }

  /* ---------- Hero: hamburguesa que se despliega ---------- */
  const hero = $('[data-explota]');
  if (hero) {
    const caja = $('.bz-hero__burger', hero);
    const svg = $('.bz-pila', caja);
    const capas = $$('.bz-capa', svg);
    const lista = $('.bz-callouts', caja);
    const VB = svg.viewBox.baseVal;
    // Etiquetas: una por capa con data-etiqueta, alternando lados.
    const etiquetas = capas.map((g, i) => {
      if (!g.dataset.etiqueta) return null;
      const li = document.createElement('li');
      li.className = i % 2 ? 'is-der' : 'is-izq';
      li.innerHTML = `<span>${g.dataset.etiqueta}</span>`;
      lista.appendChild(li);
      return li;
    });
    const sombras = $$('.bz-sombra', svg);   // la sombra de la capa de arriba se va al abrirse
    const c = (capas.length - 1) / 2;
    const cajas = etiquetas.map((li, i) => li && capas[i].getBBox());
    // Pantalla angosta: el dedo no se "acerca", así que se abre al tocarla. En su lugar no entra abierta, entonces
    // el texto se corre y la hamburguesa va al centro y se despliega a todo el alto, con etiquetas a los dos lados.
    // Otro toque, o seguir bajando, la cierra.
    const angosta = matchMedia('(max-width: 900px)');
    const texto = $('.bz-hero__texto', hero), cerrar = $('.bz-hero__cerrar', hero);
    const NAV = 68, AIRE = 27, PIE = 52;
    let abre = 0, meta = 0, px = 0, py = 0, tx = 0, ty = 0, tocada = false, usada = false, anchoAntes = 0;
    let chica = false, W = 0, H = 0, escAbierta = 1, aireAbierta = AIRE, sube = 0, tocadaEn = 0, asoma = 0;
    const tocar = (abrir) => {
      tocada = abrir; meta = abrir ? 1 : 0;
      caja.setAttribute('aria-expanded', abrir);
      hero.classList.toggle('is-tocada', abrir && chica);
      texto.inert = abrir && chica;
      if (!abrir || !chica) return;
      usada = true;
      // Tramo del hero que va a ocupar: la pantalla que se está viendo, sin pasarse del final.
      const alto = Math.min(innerHeight, hero.offsetHeight), ini = clamp(scrollY, 0, hero.offsetHeight - alto);
      const u = W / VB.width, pila = 394, libre = alto - NAV - PIE;   // pila: alto del dibujo cerrado, en unidades
      escAbierta = clamp(hero.clientWidth * .54 / W, .5, 1);          // deja lugar a las etiquetas
      aireAbierta = clamp((libre / (u * escAbierta) - pila) / (capas.length - 1), 12, 74);
      escAbierta = Math.min(escAbierta, libre / ((pila + aireAbierta * (capas.length - 1)) * u));
      sube = ini + NAV + libre / 2 - (caja.offsetTop + H / 2);
      const lado = hero.clientWidth / 2 - 186 * u * escAbierta - 8;
      etiquetas.forEach((li) => { if (li) li.style.maxWidth = `${lado.toFixed(0)}px`; });
      cerrar.style.top = `${(ini + alto - 34).toFixed(0)}px`;
      tocadaEn = ini;
      if (scrollY > ini + 1) scrollTo({ top: ini, behavior: 'smooth' });
    };
    const medir = () => {
      anchoAntes = innerWidth;
      chica = angosta.matches;
      W = caja.clientWidth; H = svg.clientHeight || W * VB.height / VB.width;
      etiquetas.forEach((li) => { if (li) li.style.cssText = ''; });
      escAbierta = 1; aireAbierta = AIRE; sube = 0; abre = 0;
      const boton = (chica || !mouse) && !reduce;
      if (boton) { caja.setAttribute('role', 'button'); caja.tabIndex = 0; caja.setAttribute('aria-label', 'Ver los ingredientes de la hamburguesa'); }
      else ['role', 'tabindex', 'aria-label'].forEach((a) => caja.removeAttribute(a));
      tocar(false);
      if (!boton) caja.removeAttribute('aria-expanded');
    };
    if (document.fonts) document.fonts.ready.then(() => { if (!tocada) anchoAntes = 0; });   // re-medir con la fuente cargada
    const pintar = (dt, t = 0) => {
      // La barra del navegador del celular cambia el alto al scrollear: solo se re-mide si cambia el ancho.
      const remide = anchoAntes !== innerWidth;
      if (remide) medir();
      if (chica && tocada && Math.abs(scrollY - tocadaEn) > innerHeight * .3) tocar(false);
      // Mientras nadie la tocó, cada tanto las capas se separan apenas: avisa que se abre.
      const fase = (t % 4200) / 750;
      const asomaAntes = asoma; asoma = chica && !usada && t > 1500 && fase < 1 ? Math.sin(fase * Math.PI) * 5 : 0;
      // Quieta y ya dibujada: no hay nada que hacer en este frame.
      if (!remide && asoma === asomaAntes && Math.abs(meta - abre) + Math.abs(tx - px) + Math.abs(ty - py) < .002) return;
      abre += (meta - abre) * (chica ? .13 : .09); px += (tx - px) * .08; py += (ty - py) * .08;
      const esc = 1 - (1 - escAbierta) * abre;
      caja.style.transform = chica ? `translateY(${(sube * abre).toFixed(1)}px)` : '';
      svg.style.transform = `scale(${esc.toFixed(3)}) rotateY(${(px * 5).toFixed(2)}deg) rotateX(${(-py * 4).toFixed(2)}deg)`;
      capas.forEach((g, i) => {
        const k = i - c;
        const y = -k * (aireAbierta * abre + asoma);
        const x = px * k * 3 * abre;
        const rot = px * k * .35 * abre;
        g.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${rot.toFixed(2)}deg)`;
        const li = etiquetas[i];
        if (!li) return;
        const centro = (cajas[i].y + cajas[i].height / 2 + y - VB.y) / VB.height;
        const borde = li.classList.contains('is-der') ? 'left' : 'right';
        if (chica) {
          li.style.top = `${(H / 2 + (centro * H - H / 2) * esc).toFixed(1)}px`;
          li.style[borde] = `${(W / 2 + 186 * W / VB.width * esc).toFixed(1)}px`;
        } else {
          li.style.top = `${(centro * 100).toFixed(2)}%`;
          li.style[borde] = `${86 + (i % 3) * 3}%`;
        }
        li.style.translate = '0 -50%';
        li.classList.toggle('is-on', abre > (chica ? .8 : .55));
      });
      sombras.forEach((s) => { s.style.opacity = (1 - abre).toFixed(3); });
      hero.classList.toggle('is-abierta', abre > .3);
    };
    pintar();
    if (!reduce) {
      enPantalla(hero, pintar);
      if (mouse) {
        hero.addEventListener('pointermove', (e) => {
          if (chica) return;
          const r = caja.getBoundingClientRect();
          const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          tx = clamp((e.clientX - cx) / (r.width / 2), -1.2, 1.2);
          ty = clamp((e.clientY - cy) / (r.height / 2), -1.2, 1.2);
          // Más cerca = más abierta. Dentro de la caja, abierta del todo.
          const d = Math.hypot(tx, ty);
          meta = clamp(1.6 - d, 0, 1);
        });
        hero.addEventListener('pointerleave', () => { if (!chica) { meta = 0; tx = ty = 0; } });
      }
      // Abierta, cualquier toque en el hero la cierra (las capas se salen de la caja).
      hero.addEventListener('click', (e) => {
        if (!chica && mouse) return;
        if (tocada) tocar(false); else if (caja.contains(e.target)) tocar(true);
      });
      caja.addEventListener('keydown', (e) => {
        if (caja.getAttribute('role') === 'button' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tocar(!tocada); }
      });
    }
  }

  /* ---------- Hero: hilo de ketchup ---------- */
  // Un trazo fino y translúcido que pasa por detrás de la hamburguesa y se borra enseguida.
  const lienzo = $('[data-salsa]');
  if (lienzo && mouse && !reduce) {
    const ctx = lienzo.getContext('2d');
    const sec = lienzo.parentElement;
    const VIDA = 650, ANCHO = 3.2;
    let dpr = 1, puntos = [], raf = 0;
    const medir = () => {
      dpr = Math.min(2, devicePixelRatio || 1);
      lienzo.width = sec.clientWidth * dpr; lienzo.height = sec.clientHeight * dpr;
    };
    medir(); addEventListener('resize', medir);
    const dibujar = () => {
      const ahora = performance.now();
      puntos = puntos.filter((p) => ahora - p.t < VIDA);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, lienzo.width, lienzo.height);
      ctx.lineCap = 'round'; ctx.strokeStyle = '#e0301e'; ctx.globalAlpha = .38;
      // Curva por los puntos medios: sin quiebres aunque el mouse vaya rápido.
      for (let i = 2; i < puntos.length; i++) {
        const [a, b, c] = [puntos[i - 2], puntos[i - 1], puntos[i]];
        ctx.lineWidth = ANCHO * (1 - (ahora - b.t) / VIDA);
        ctx.beginPath(); ctx.moveTo((a.x + b.x) / 2, (a.y + b.y) / 2);
        ctx.quadraticCurveTo(b.x, b.y, (b.x + c.x) / 2, (b.y + c.y) / 2); ctx.stroke();
      }
      raf = puntos.length ? requestAnimationFrame(dibujar) : 0;
    };
    sec.addEventListener('pointermove', (e) => {
      const r = lienzo.getBoundingClientRect();
      puntos.push({ x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() });
      if (!raf) raf = requestAnimationFrame(dibujar);
    });
    sec.addEventListener('pointerleave', () => { puntos = []; });
  }

  /* ---------- La casa: el smash ---------- */
  // Una sola espátula, de izquierda a derecha: baja en seco, la bolita se abre y se sella, sube y sigue.
  const casa = $('[data-casa]');
  if (casa && window.gsap && window.ScrollTrigger && !reduce) {
    gsap.registerPlugin(ScrollTrigger);
    const espatula = $('.bz-casa__espatula', casa), hoja = $('image', espatula);
    const puestos = $$('li', casa).filter((li) => li.offsetWidth);
    const de = (li, n) => $(`.bz-casa__${n}`, li);
    const ALTO = -194, CARNE = -36, ARRIBA = -260;   // altura de la hoja: apoyada en la bolita, en el medallón, en el aire
    const enX = (i) => () => puestos[i].offsetLeft;
    puestos.forEach((li) => {
      gsap.set(de(li, 'bolita'), { opacity: 1, svgOrigin: '200 0' });
      gsap.set(de(li, 'carne'), { opacity: 0, svgOrigin: '200 0' });
      gsap.set(de(li, 'queso'), { opacity: 0, svgOrigin: '200 -40' });
    });
    gsap.set(espatula, { autoAlpha: 0 });
    const tl = gsap.timeline({ scrollTrigger: { trigger: $('.bz-casa__plancha', casa), start: 'bottom 96%', once: true } });
    tl.set(espatula, { autoAlpha: 1, x: enX(0) }).fromTo(hoja, { y: -900 }, { y: ARRIBA, duration: .45, ease: 'power2.out' });
    puestos.forEach((li, i) => {
      const bolita = de(li, 'bolita'), carne = de(li, 'carne'), queso = de(li, 'queso');
      if (i) tl.to(espatula, { x: enX(i), duration: .34, ease: 'power2.inOut' }, '>-.12');
      tl.to(hoja, { y: ALTO, duration: .13, ease: 'power2.in' })
        .addLabel(`golpe${i}`)
        .to(hoja, { y: CARNE, duration: .11, ease: 'none' })
        .to(bolita, { scaleY: .3, scaleX: 1.68, duration: .11, ease: 'none' }, '<')
        // Se sella: de roja a dorada mientras la hoja la aprieta
        .fromTo(carne, { opacity: 0, scaleX: .94 }, { opacity: 1, scaleX: 1, duration: .28, ease: 'power1.out' }, '>')
        .to(bolita, { opacity: 0, duration: .16 }, '>-.1')
        .to(hoja, { y: ARRIBA, duration: .3, ease: 'power2.inOut' }, '<')
        .fromTo(queso, { opacity: 0, y: -260 }, { opacity: 1, y: 0, duration: .34, ease: 'power2.in' }, `golpe${i}+=.78`)
        .fromTo(queso, { scaleY: .55 }, { scaleY: 1, duration: 1.1, ease: 'sine.out' }, `golpe${i}+=1.12`);
      // El cheddar cae cuando la espátula ya está en la siguiente: la línea sigue desde que la hoja subió.
      tl.addLabel(`sigue${i}`, `golpe${i}+=.62`);
      if (i < puestos.length - 1) tl.add(() => {}, `sigue${i}`);
    });
    tl.to(espatula, { x: () => casa.clientWidth, duration: .6, ease: 'power2.in' }, `sigue${puestos.length - 1}`).set(espatula, { autoAlpha: 0 });
  }

  /* ---------- El armador ---------- */
  // El scroll decide cuántas capas van puestas; cada una cae en tiempo real, con aceleración de
  // gravedad, y frena en seco al apoyar. Nada rebota ni se estira.
  const armador = $('[data-armador]');
  const iniciarArmador = () => {
    if (!armador) return;
    if (!window.gsap || !window.ScrollTrigger || reduce) { root.classList.remove('bz-js'); return; }
    gsap.registerPlugin(ScrollTrigger);
    // En el celular la barra del navegador aparece y desaparece al scrollear: que eso no re-mida la escena (saltos).
    ScrollTrigger.config({ ignoreMobileResize: true });
    const capas = $$('.bz-cae', armador);
    const lineas = $$('[data-linea]', armador);
    const cuenta = $('[data-cuenta]', armador);
    const ALTURA = 820;     // desde dónde caen, en unidades del dibujo
    const ENTRE = .12;      // segundos entre una capa y la siguiente si se scrollea rápido
    let quiero = 0, puestas = 0, espera = false;

    gsap.set(capas, { y: -ALTURA, autoAlpha: 0, transformOrigin: '50% 100%' });

    const sombra = (i, op) => { const s = capas[i] && $('.bz-sombra', capas[i]); if (s) gsap.to(s, { opacity: op, duration: .16, overwrite: 'auto' }); };
    gsap.set($$('.bz-sombra', armador), { opacity: 0 });

    const marcar = (n) => {
      lineas.forEach((li, i) => { li.classList.toggle('is-on', i < n); li.classList.toggle('is-nueva', i === n - 1 && n < lineas.length); });
      cuenta.textContent = Math.min(n, lineas.length);
      armador.classList.toggle('is-lista', n >= capas.length);
    };
    const soltar = (i) => {
      const g = capas[i], pesada = g.hasAttribute('data-peso'), palillo = g.hasAttribute('data-clava');
      const giro = palillo ? 0 : (i % 2 ? 1 : -1) * (pesada ? 1.2 : 2.4);
      gsap.killTweensOf(g);
      gsap.timeline()
        .set(g, { autoAlpha: 1 })
        .fromTo(g, { y: -ALTURA, rotation: giro }, { y: -3, rotation: giro * .35, duration: pesada ? .5 : .56, ease: 'power2.in' })
        .add(() => { if (puestas > i) { marcar(i + 1); sombra(i - 1, 1); } })
        // Asienta: el borde que quedó en el aire termina de apoyar.
        .to(g, { y: 0, rotation: 0, duration: pesada ? .14 : .22, ease: 'power2.out' });
      if (g.hasAttribute('data-derrite')) {   // el cheddar se afloja despacio sobre la carne caliente
        gsap.fromTo(g.children, { scaleY: .9, transformOrigin: '50% 0%' }, { scaleY: 1, duration: 1.4, delay: .56, ease: 'sine.out' });
      }
    };
    const levantar = (i) => {
      gsap.killTweensOf(capas[i]);
      gsap.to(capas[i], { y: -140, autoAlpha: 0, duration: .24, ease: 'power1.in' });
      sombra(i - 1, 0); marcar(i);
    };
    const avanzar = () => {
      if (espera || puestas === quiero) return;
      const baja = puestas < quiero;
      if (baja) soltar(puestas++); else levantar(--puestas);
      espera = true;
      gsap.delayedCall(baja ? ENTRE : .05, () => { espera = false; avanzar(); });
    };
    const actualizar = (st) => { quiero = Math.min(capas.length, Math.ceil(st.progress * (capas.length + 1.5))); avanzar(); };
    marcar(0);
    // Empieza un poco antes de quedar fija: cuando la escena llena la pantalla el pan ya está apoyado.
    ScrollTrigger.create({ trigger: armador, start: 'top 45%', end: 'bottom bottom', onUpdate: actualizar, onRefresh: actualizar });
    // Las medidas cambian cuando cargan las fuentes (Anton) y se parten los párrafos: se vuelve a medir.
    setTimeout(() => ScrollTrigger.refresh(), 120);
    if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
  };
  if (document.readyState === 'complete') iniciarArmador(); else addEventListener('load', iniciarArmador);

  /* ---------- La barra de acompañamientos ---------- */
  const barra = $('[data-barra]');
  if (barra) {
    const riel = $('.bz-barra__riel', barra), platos = $$('.bz-plato', riel), carteles = $$('.bz-barra__cartel span', barra);
    const elegir = (i) => {
      platos.forEach((p, j) => p.classList.toggle('is-elegido', j === i));
      carteles.forEach((c, j) => { c.classList.toggle('is-on', j === i); c.classList.toggle('is-antes', j < i); });
    };
    elegir(0);
    platos.forEach((p, i) => {
      if (mouse) p.addEventListener('pointerenter', () => elegir(i));
      p.addEventListener('focusin', () => elegir(i));
    });
    // Celular: la barra se recorre con el dedo y manda el plato que queda al centro.
    let pide = 0;
    riel.addEventListener('scroll', () => {
      if (pide) return;
      pide = requestAnimationFrame(() => {
        pide = 0;
        const c = riel.scrollLeft + riel.clientWidth / 2;
        const d = platos.map((p) => Math.abs(p.offsetLeft + p.offsetWidth / 2 - c));
        elegir(d.indexOf(Math.min(...d)));
      });
    }, { passive: true });
    // Escritorio: llegan empujados por la barra, uno atrás del otro, y frenan en su lugar.
    if (window.gsap && window.ScrollTrigger && !reduce && matchMedia('(min-width: 861px)').matches) {
      gsap.registerPlugin(ScrollTrigger);
      gsap.from($$('img', riel), { x: () => innerWidth, duration: 1.15, ease: 'power3.out', stagger: .13, clearProps: 'transform',
        scrollTrigger: { trigger: riel, start: 'top 72%', once: true } });
    }
  }

  /* ---------- Locales: horario de hoy ---------- */
  const hoy = String(new Date().getDay());
  $$('.bz-local__horas li').forEach((li) => li.classList.toggle('is-hoy', li.dataset.dias.split(',').includes(hoy)));

  /* ---------- Parrilla: fichas con física ---------- */
  const parrilla = $('[data-parrilla]');
  if (parrilla && !reduce) {
    const fichas = $$('.bz-ficha', parrilla);
    parrilla.classList.add('is-viva');
    let W = 0, H = 0, escala = 1;
    const medir = () => { W = parrilla.clientWidth; H = parrilla.clientHeight; escala = clamp(W / 1100, .62, 1); };
    medir(); addEventListener('resize', medir);
    const cuerpos = fichas.map((el, i) => {
      const r = (Number(el.dataset.r) || 56) * escala;
      el.style.width = el.style.height = `${r * 2}px`;
      return { el, r, x: W * (.15 + .7 * ((i * .37) % 1)), y: -r - i * 90, vx: (Math.random() - .5) * 200, vy: 0, a: 0, va: 0, agarrada: false };
    });
    let soltadas = false;
    const G = 2200, REBOTE = .42, ROCE = .985;
    // Puntero: arrastrar una ficha, o empujarlas al pasar rápido (como una espátula).
    let ptr = null;
    parrilla.addEventListener('pointerdown', (e) => {
      const el = e.target.closest('.bz-ficha'); if (!el) return;
      const b = cuerpos.find((c) => c.el === el); const r = parrilla.getBoundingClientRect();
      ptr = { b, id: e.pointerId, ox: e.clientX - r.left - b.x, oy: e.clientY - r.top - b.y, hist: [] };
      b.agarrada = true; el.classList.add('is-agarrada'); el.setPointerCapture(e.pointerId);
    });
    addEventListener('pointermove', (e) => {
      const r = parrilla.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      if (ptr && e.pointerId === ptr.id) {
        ptr.b.x = x - ptr.ox; ptr.b.y = y - ptr.oy;
        ptr.hist.push({ x: ptr.b.x, y: ptr.b.y, t: performance.now() });
        if (ptr.hist.length > 5) ptr.hist.shift();
      } else if (mouse && x > 0 && y > 0 && x < W && y < H) {
        const v = { x: e.movementX || 0, y: e.movementY || 0 };
        cuerpos.forEach((b) => {
          const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy);
          if (d < b.r + 26 && d > 0 && Math.hypot(v.x, v.y) > 2) { b.vx += v.x * 38; b.vy += v.y * 38 - 120; }
        });
      }
    });
    const soltar = (e) => {
      if (!ptr || e.pointerId !== ptr.id) return;
      const h = ptr.hist, b = ptr.b;
      if (h.length > 1) { const a = h[0], z = h[h.length - 1], dt = Math.max(16, z.t - a.t) / 1000; b.vx = (z.x - a.x) / dt; b.vy = (z.y - a.y) / dt; }
      b.agarrada = false; b.el.classList.remove('is-agarrada'); ptr = null;
    };
    addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
    new IntersectionObserver(([en]) => { if (en.isIntersecting) soltadas = true; }, { threshold: .3 }).observe(parrilla);

    enPantalla(parrilla, (dt) => {
      if (!soltadas) return;
      const PASOS = 4, h = dt / PASOS;
      for (let s = 0; s < PASOS; s++) {
        cuerpos.forEach((b) => {
          if (b.agarrada) { b.vx = b.vy = 0; return; }
          b.vy += G * h; b.x += b.vx * h; b.y += b.vy * h;
          if (b.y + b.r > H) { b.y = H - b.r; b.vy *= -REBOTE; b.vx *= ROCE; if (Math.abs(b.vy) < 40) b.vy = 0; }
          if (b.x - b.r < 0) { b.x = b.r; b.vx *= -REBOTE; }
          if (b.x + b.r > W) { b.x = W - b.r; b.vx *= -REBOTE; }
          if (b.y - b.r < -400) { b.y = -400 + b.r; b.vy = Math.abs(b.vy) * .3; }
        });
        // Choques entre fichas (círculos): separación + impulso.
        for (let i = 0; i < cuerpos.length; i++) for (let j = i + 1; j < cuerpos.length; j++) {
          const a = cuerpos[i], b = cuerpos[j];
          const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = a.r + b.r;
          if (d >= min || d === 0) continue;
          const nx = dx / d, ny = dy / d, sol = min - d;
          const ma = a.agarrada ? 0 : 1, mb = b.agarrada ? 0 : 1, m = ma + mb || 1;
          a.x -= nx * sol * ma / m; a.y -= ny * sol * ma / m;
          b.x += nx * sol * mb / m; b.y += ny * sol * mb / m;
          const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (rv < 0) {
            const imp = -(1 + REBOTE) * rv / m;
            a.vx -= imp * nx * ma; a.vy -= imp * ny * ma;
            b.vx += imp * nx * mb; b.vy += imp * ny * mb;
          }
        }
      }
      cuerpos.forEach((b) => {
        // Se inclinan según la velocidad y vuelven a quedar derechas (las ilustraciones son de costado).
        const meta = clamp(b.vx / 28, -32, 32);
        b.va += ((meta - b.a) * 90 - b.va * 9) * dt;   // resorte amortiguado
        b.a += b.va * dt;
        b.el.style.transform = `translate(${(b.x - b.r).toFixed(1)}px, ${(b.y - b.r).toFixed(1)}px) rotate(${b.a.toFixed(1)}deg)`;
      });
    });
  }
})();
