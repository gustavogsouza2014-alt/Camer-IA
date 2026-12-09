// Alternador de abas (Imagens / Vídeos): clique, setas do teclado, e a marca branca que desliza.
export function iniciarAbas() {
  document.querySelectorAll('[data-abas]').forEach((raiz) => {
    const abas = [...raiz.querySelectorAll('[role="tab"]')];
    const escolher = (i, foco) => {
      abas.forEach((a, k) => {
        const sim = k === i;
        a.setAttribute('aria-selected', String(sim));
        a.tabIndex = sim ? 0 : -1;
        document.getElementById(a.getAttribute('aria-controls')).hidden = !sim;
      });
      raiz.dataset.ativa = String(i);
      if (foco) abas[i].focus();
      window.dispatchEvent(new Event('resize'));
    };
    abas.forEach((a, i) => {
      a.addEventListener('click', () => escolher(i));
      a.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          escolher((i + (e.key === 'ArrowRight' ? 1 : abas.length - 1)) % abas.length, true);
        }
      });
    });
  });
}
