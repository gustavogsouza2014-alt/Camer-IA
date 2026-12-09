// Carrossel de cartões: o trilho rola de lado (toque nativo) e as setas andam um cartão.
export function iniciarCarrossel() {
  document.querySelectorAll('[data-carrossel]').forEach((raiz) => {
    const trilho = raiz.querySelector('.carrossel__trilho');
    const volta = raiz.querySelector('[data-volta]');
    const vai = raiz.querySelector('[data-vai]');
    const passo = () => (trilho.querySelector('li')?.getBoundingClientRect().width || 300) + 20;
    const marcar = () => {
      volta.disabled = trilho.scrollLeft < 4;
      vai.disabled = trilho.scrollLeft > trilho.scrollWidth - trilho.clientWidth - 4;
    };
    const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
    volta.addEventListener('click', () => trilho.scrollBy({ left: -passo(), behavior: reduzido ? 'auto' : 'smooth' }));
    vai.addEventListener('click', () => trilho.scrollBy({ left: passo(), behavior: reduzido ? 'auto' : 'smooth' }));
    trilho.addEventListener('scroll', marcar, { passive: true });
    window.addEventListener('resize', marcar);
    marcar();
  });
}
