/* Delicious · Cocina: en la compu, el plato señalado (mouse, clic o teclado) trae su foto. */
(() => {
  document.querySelectorAll('[data-platos]').forEach((lista) => {
    const platos = [...lista.children];
    const elegir = (li) => platos.forEach((p) => {
      p.classList.toggle('is-on', p === li);
      p.querySelector('button').setAttribute('aria-pressed', p === li);
    });
    platos.forEach((li) => {
      const boton = li.querySelector('button');
      ['pointerenter', 'focus', 'click'].forEach((ev) => boton.addEventListener(ev, () => elegir(li)));
    });
    elegir(platos[0]);
  });
})();
