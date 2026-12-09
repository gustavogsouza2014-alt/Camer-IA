// A nav ganha fundo quando a página rola; no celular, o botão Menu abre a lista.
export function iniciarNav() {
  const nav = document.querySelector('[data-nav]');
  if (!nav) return;
  const marcar = () => nav.classList.toggle('is-rolou', window.scrollY > 8);
  marcar();
  window.addEventListener('scroll', marcar, { passive: true });

  const botao = nav.querySelector('.nav__menu');
  const menu = document.getElementById('menu');
  if (!botao || !menu) return;
  const html = document.documentElement;
  const abrir = sim => {
    botao.setAttribute('aria-expanded', String(sim));
    botao.setAttribute('aria-label', sim ? 'Fechar o menu' : 'Abrir o menu');
    menu.hidden = !sim;
    html.classList.toggle('menu-aberto', sim);
  };
  botao.addEventListener('click', () => abrir(menu.hidden));
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => abrir(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { abrir(false); botao.focus(); } });
}
