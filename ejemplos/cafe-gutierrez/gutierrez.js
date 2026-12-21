/**
 * Café Gutiérrez · dibujos que se trazan solos.
 * Cada <svg data-draw> tiene trazos .ln con pathLength="1": el CSS los deja con dashoffset 1 (sin dibujar)
 * y al entrar en pantalla se agrega .is-drawn (dashoffset 0). Los rellenos .fill-in aparecen después.
 * Sin IntersectionObserver o con movimiento reducido: se quita html.gz-js y todo queda dibujado.
 */
(() => {
  const root = document.documentElement;
  const svgs = document.querySelectorAll("[data-draw]");
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    root.classList.remove("gz-js");
    return;
  }
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("is-drawn");
    io.unobserve(e.target);
  }), { rootMargin: "0px 0px -15% 0px" });
  svgs.forEach((svg) => io.observe(svg));
})();

/* La casa en fotos: cada foto entra con un leve desfase al aparecer. */
(() => {
  const figs = document.querySelectorAll("[data-fotos] figure");
  if (!figs.length) return;
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    figs.forEach((f) => f.classList.add("is-in"));
    return;
  }
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.style.transitionDelay = `${(+e.target.dataset.i % 3) * 0.12}s`;
    e.target.classList.add("is-in");
    io.unobserve(e.target);
  }), { rootMargin: "0px 0px -10% 0px" });
  figs.forEach((f, i) => { f.dataset.i = i; io.observe(f); });
})();

/* Pared de ladrillo "de verdad" (fondo del hero y de las cabeceras .gz-brick).
   Se genera en un <canvas> con los tonos de la pared del salón: ladrillo común fino, naranja-rojizo,
   cada pieza distinta (tono, manchas, poros, quemado, cantos rotos), juntas hundidas con restos de cal,
   grano fino encima y la luz de la lámpara (.gz-lamp i) cayendo sobre la pared con su caída real.
   Semilla fija: la misma pared en cada visita. Sin canvas, queda el ladrillo en CSS (--ladrillos). */
(() => {
  const walls = document.querySelectorAll(".gz-brick");
  if (!walls.length) return;
  const test = document.createElement("canvas");
  if (!test.getContext || !test.getContext("2d")) return;

  const rng = (seed) => () => {               // mulberry32
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const draw = (cv, host) => {
    const W = host.clientWidth, H = host.clientHeight;
    if (!W || !H) return;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const c = cv.getContext("2d");
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const r = rng(917);
    const R = (a, b) => a + r() * (b - a);

    // Tamaño de pieza: ladrillo común (largo ≈ 3.6 × alto); un poco más chico en móvil.
    const bh = W < 640 ? 15 : 19, joint = W < 640 ? 3 : 4, bw = bh * 3.6;

    // 1 · Juntas: mortero gris arena, con manchas de cal más clara.
    c.fillStyle = "#8f8578"; c.fillRect(0, 0, W, H);
    for (let i = 0; i < (W * H) / 900; i++) {
      c.fillStyle = r() < .5 ? `rgba(215,205,190,${R(.08, .3)})` : `rgba(60,50,42,${R(.05, .2)})`;
      c.beginPath(); c.ellipse(R(0, W), R(0, H), R(2, 14), R(1, 5), R(0, 3), 0, 7); c.fill();
    }

    // 2 · Ladrillos, hilada por hilada (traba a medio ladrillo, con el desorden de una pared vieja).
    const pal = [[16, 58, 36], [20, 55, 40], [12, 52, 32], [22, 60, 44], [14, 48, 27], [18, 40, 34], [10, 45, 30]];
    const poly = (pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
    for (let y = -R(0, bh), row = 0; y < H + bh; y += bh + joint + R(-.6, .6), row++) {
      let x = -bw + (row % 2 ? bw / 2 : 0) + R(-6, 6);
      while (x < W + bw) {
        const w = r() < .06 ? bw * R(.42, .55) : bw * R(.9, 1.08), h = bh + R(-1.2, 1.2);
        const j = () => R(-1.3, 1.3);
        const pts = [[x + j(), y + j()], [x + w * .5, y + j() * .6], [x + w + j(), y + j()], [x + w + j(), y + h + j()], [x + w * .5, y + h + j() * .6], [x + j(), y + h + j()]];
        // sombra que la pieza proyecta sobre la junta (luz de arriba)
        c.save(); c.translate(.6, 1.8); poly(pts); c.fillStyle = "rgba(20,12,8,.55)"; c.fill(); c.restore();
        const [hh, ss, ll] = pal[(r() * pal.length) | 0];
        const L = ll + R(-6, 6);
        poly(pts); c.fillStyle = `hsl(${hh + R(-3, 3)} ${ss + R(-6, 6)}% ${L}%)`; c.fill();
        c.save(); poly(pts); c.clip();
        // manchas de cocción
        for (let k = 0, n = 2 + (r() * 4) | 0; k < n; k++) {
          const g = c.createRadialGradient(0, 0, 0, 0, 0, 1), dark = r() < .6;
          g.addColorStop(0, dark ? `rgba(70,25,10,${R(.15, .45)})` : `rgba(235,150,90,${R(.1, .3)})`); g.addColorStop(1, "rgba(0,0,0,0)");
          c.save(); c.translate(R(x, x + w), R(y, y + h)); c.scale(R(6, w * .45), R(3, h * .7)); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore();
        }
        // punta quemada
        if (r() < .22) { const g = c.createLinearGradient(x, 0, x + w, 0), a = R(.3, .6); const s = r() < .5;
          g.addColorStop(s ? 0 : 1, `rgba(35,18,12,${a})`); g.addColorStop(s ? .45 : .55, "rgba(35,18,12,0)"); c.fillStyle = g; c.fillRect(x, y - 2, w, h + 4); }
        // restos de cal pegados al ladrillo (como en el salón)
        if (r() < .3) for (let k = 0, n = 2 + (r() * 6) | 0; k < n; k++) {
          c.fillStyle = `rgba(222,214,200,${R(.2, .6)})`; const ex = R(x, x + w), ey = r() < .5 ? y + R(0, 3) : y + h - R(0, 3);
          c.beginPath(); c.ellipse(ex, ey, R(1.5, 7), R(.8, 2.5), R(-.3, .3), 0, 7); c.fill();
        }
        // poros
        for (let k = 0, n = (w * h) / 40; k < n; k++) { c.fillStyle = r() < .7 ? `rgba(40,15,5,${R(.2, .6)})` : `rgba(255,210,160,${R(.1, .3)})`; c.fillRect(R(x, x + w), R(y, y + h), R(.6, 1.6), R(.6, 1.4)); }
        // relieve: canto superior iluminado, inferior en sombra
        c.lineWidth = 1.2; c.strokeStyle = "rgba(255,215,170,.22)"; c.beginPath(); c.moveTo(pts[0][0], pts[0][1] + .8); c.lineTo(pts[1][0], pts[1][1] + .8); c.lineTo(pts[2][0], pts[2][1] + .8); c.stroke();
        c.lineWidth = 2; c.strokeStyle = "rgba(25,10,5,.35)"; c.beginPath(); c.moveTo(pts[5][0], pts[5][1] - 1); c.lineTo(pts[4][0], pts[4][1] - 1); c.lineTo(pts[3][0], pts[3][1] - 1); c.stroke();
        c.restore();
        // canto roto
        if (r() < .1) { const cx = r() < .5 ? x : x + w, cy = r() < .5 ? y : y + h; c.fillStyle = "#857a6d";
          c.beginPath(); c.ellipse(cx, cy, R(3, 8), R(2, 5), R(0, 3), 0, 7); c.fill(); c.strokeStyle = "rgba(30,15,8,.4)"; c.lineWidth = 1; c.stroke(); }
        x += w + joint + R(-.8, .8);
      }
    }

    // 3 · Grano fino en toda la pared.
    const img = c.getImageData(0, 0, cv.width, cv.height), d = img.data;
    let s = 1234567;
    for (let i = 0; i < d.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; const n = ((s >> 16) & 31) - 16;
      d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    c.putImageData(img, 0, 0);

    // 4 · Luz: la pared en penumbra y la lámpara iluminándola desde arriba.
    const lamp = host.querySelector(".gz-lamp i"), hb = host.getBoundingClientRect();
    let lx = W / 2, ly = H * .2;
    if (lamp) { const b = lamp.getBoundingClientRect(); lx = b.left + b.width / 2 - hb.left; ly = b.top + b.height / 2 - hb.top; }
    const reach = Math.max(W * .55, H * .75);
    c.globalCompositeOperation = "multiply";
    c.save(); c.translate(lx, ly); c.scale(1, 1.35);
    let g = c.createRadialGradient(0, 0, 0, 0, 0, reach);
    g.addColorStop(0, "#f2e6d8"); g.addColorStop(.18, "#bfa58c"); g.addColorStop(.45, "#5f4d42"); g.addColorStop(1, "#2a221e");
    c.fillStyle = g; c.fillRect(-W * 2, -H * 2, W * 4, H * 4); c.restore();
    // abajo, más oscuro (donde vive el texto y los granos)
    g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#fff"); g.addColorStop(.6, "#cfc6c0"); g.addColorStop(1, "#4a4440");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // calor de la lamparita
    c.globalCompositeOperation = "screen";
    c.save(); c.translate(lx, ly); c.scale(1, 1.2);
    g = c.createRadialGradient(0, 0, 0, 0, 0, reach * .45);
    g.addColorStop(0, "rgba(255,190,120,.42)"); g.addColorStop(.35, "rgba(255,160,90,.14)"); g.addColorStop(1, "rgba(255,150,80,0)");
    c.fillStyle = g; c.fillRect(-W, -H, W * 2, H * 2); c.restore();
    c.globalCompositeOperation = "source-over";
    cv.classList.add("is-ready");
  };

  walls.forEach((host) => {
    const cv = document.createElement("canvas");
    cv.className = "gz-wall"; cv.setAttribute("aria-hidden", "true");
    host.prepend(cv);
    let lastW = 0, lastH = 0, t;
    const run = () => {
      const w = host.clientWidth, h = host.clientHeight;
      // en móvil la barra del navegador cambia el alto: solo se redibuja si cambia el ancho o crece mucho el alto
      if (w === lastW && h <= lastH + 80 && h >= lastH - 200) return;
      lastW = w; lastH = h; draw(cv, host);
    };
    const later = () => { clearTimeout(t); t = setTimeout(run, 180); };
    // esperar a la fuente/maquetado para ubicar bien la lámpara
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(run));
    if ("ResizeObserver" in window) new ResizeObserver(later).observe(host); else addEventListener("resize", later);
  });
})();
