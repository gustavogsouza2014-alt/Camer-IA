// Camer IA: aviso de cookies. O PostHog só mede depois de "Aceitar" (a mesma regra e a mesma chave do site antigo,
// para quem já escolheu não ver o aviso de novo). "Rever cookies", no rodapé, abre o aviso outra vez.
const CHAVE = 'camer-cookies';
const ler = () => { try { return localStorage.getItem(CHAVE); } catch (e) { return null; } };
const salvar = v => { try { if (v) localStorage.setItem(CHAVE, v); else localStorage.removeItem(CHAVE); } catch (e) { /* sem armazenamento */ } };
const aplicar = v => {
  const ph = window.posthog;
  if (!ph) return;
  if (v === 'aceito' && ph.opt_in_capturing) ph.opt_in_capturing();
  if (v === 'recusado' && ph.opt_out_capturing) ph.opt_out_capturing();
};

export function iniciarCookies() {
  const barra = document.querySelector('.cookie');
  if (!barra) return;
  const mostrar = () => {
    barra.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => barra.classList.add('is-aberto')));
  };
  const esconder = () => {
    barra.classList.remove('is-aberto');
    setTimeout(() => { barra.hidden = true; }, 600);
  };
  const escolha = ler();
  if (escolha) aplicar(escolha); else setTimeout(mostrar, 1400);
  barra.querySelectorAll('[data-cookies]').forEach(b => b.addEventListener('click', () => {
    const v = b.dataset.cookies; salvar(v); aplicar(v); esconder();
  }));
  document.querySelectorAll('[data-cookies-rever]').forEach(b => b.addEventListener('click', () => {
    salvar(null); mostrar();
    barra.querySelector('button')?.focus();
  }));
}
