/* ==========================================================================
   Brasa · logo (sprite SVG compartido por las tres páginas)
   Se inserta al principio del <body> con un <script> normal (no defer), así los
   <use href="#logo"> pintan también abriendo el HTML directo (file://).
   Los ingredientes y acompañamientos son renders 3D en img/*.webp; los scripts
   que los modelan (Blender) están en arte/.
   ========================================================================== */
document.body.insertAdjacentHTML('afterbegin', `
<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
  <symbol id="logo" viewBox="0 0 100 100">
    <circle cx="50" cy="50" r="47" fill="currentColor"/>
    <path d="M50 18 C58 32 72 40 70 60 C69 74 60 82 50 82 C40 82 31 74 30 62 C29 52 36 46 40 38 C42 46 46 50 50 50 C48 40 46 28 50 18Z" style="fill:var(--logo-llama, #ffb81c)"/>
    <path d="M50 56 C54 62 58 66 57 72 C56 77 53 79 50 79 C47 79 44 77 43 72 C43 67 47 63 50 56Z" style="fill:var(--logo-centro, #fff4e2)"/>
  </symbol>
</svg>`);
