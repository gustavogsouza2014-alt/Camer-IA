// Menu do celular: o botão abre e fecha a lista; um toque num link fecha.
export function iniciarNav() {
  const botao = document.querySelector('.global__menu');
  const menu = document.getElementById('menu-celular');
  if (!botao || !menu) return;
  const abrir = v => {
    menu.hidden = !v;
    botao.setAttribute('aria-expanded', String(v));
    botao.setAttribute('aria-label', v ? 'Fechar menu' : 'Abrir menu');
  };
  botao.addEventListener('click', () => abrir(menu.hidden));
  menu.addEventListener('click', e => { if (e.target.closest('a')) abrir(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { abrir(false); botao.focus(); } });
}
