// O HUD: o menu do celular, as letras que se decifram ao aparecer e as leituras da tela
// (a seção atual, o quanto da página já passou e o ponto que anda na régua).
import { lenis, reduzido } from './rolagem.js';

const SINAIS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=/<>';

/** troca as letras por sinais e vai acertando da esquerda para a direita */
export function decifrar(el, dur = 760) {
  if (reduzido || el._decifrando) return;
  const nos = [];
  const andar = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (andar.nextNode()) nos.push(andar.currentNode);
  const originais = nos.map(n => n.textContent);
  const total = originais.reduce((s, t) => s + t.length, 0);
  if (!total) return;
  el._decifrando = true;
  if (!el.hasAttribute('aria-label') && !el.closest('[aria-hidden="true"]')) el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
  const inicio = performance.now();
  function quadro(agora) {
    const p = Math.min(1, (agora - inicio) / dur);
    let feitos = Math.floor(p * total * 1.15);
    nos.forEach((n, k) => {
      const o = originais[k];
      let s = '';
      for (let i = 0; i < o.length; i++) {
        const ch = o[i];
        if (feitos > 0 || ch === ' ' || ch === '\n') s += ch;
        else s += SINAIS[(Math.random() * SINAIS.length) | 0];
        feitos--;
      }
      n.textContent = s;
    });
    if (p < 1) requestAnimationFrame(quadro);
    else {
      nos.forEach((n, k) => { n.textContent = originais[k]; });
      el._decifrando = false;
    }
  }
  requestAnimationFrame(quadro);
}

export function iniciarDecifra() {
  const alvos = document.querySelectorAll('[data-decifra], [data-decifra-titulo]');
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(entradas => {
    for (const e of entradas) {
      if (!e.isIntersecting) continue;
      decifrar(e.target, e.target.hasAttribute('data-decifra-titulo') ? 1100 : 700);
      io.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  alvos.forEach(el => io.observe(el));
  // os links do HUD se decifram de novo no hover
  document.querySelectorAll('.hud__link').forEach(a => a.addEventListener('pointerenter', () => decifrar(a, 420)));
}

export function iniciarMenu() {
  const botao = document.querySelector('.hud__menu');
  const menu = document.getElementById('menu');
  if (!botao || !menu) return;
  function abrir() {
    menu.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('is-aberto')));
    botao.setAttribute('aria-expanded', 'true');
    botao.textContent = 'Fechar';
    document.documentElement.classList.add('menu-aberto');
    lenis?.stop();
  }
  function fechar(foco = true) {
    menu.classList.remove('is-aberto');
    botao.setAttribute('aria-expanded', 'false');
    botao.textContent = 'Menu';
    document.documentElement.classList.remove('menu-aberto');
    lenis?.start();
    setTimeout(() => { if (!menu.classList.contains('is-aberto')) menu.hidden = true; }, 420);
    if (foco) botao.focus({ preventScroll: true });
  }
  botao.addEventListener('click', () => (menu.classList.contains('is-aberto') ? fechar() : abrir()));
  menu.addEventListener('click', e => { if (e.target.closest('a')) fechar(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('is-aberto')) fechar(); });
}

/** as leituras do pé do HUD; chamada a cada quadro com a seção atual e o progresso (0 a 1) */
export function criarLeituras() {
  const hud = document.querySelector('[data-hud]');
  const secao = document.querySelector('[data-hud-secao]');
  const pct = document.querySelector('[data-hud-pct]');
  const regua = document.querySelector('[data-hud-regua]');
  let ultimaSecao = '';
  let ultimoPct = -1;
  return function atualizar(nome, indice, progresso, longe) {
    const rotulo = `${String(indice).padStart(2, '0')} · ${nome}`;
    if (secao && rotulo !== ultimaSecao) {
      ultimaSecao = rotulo;
      secao.textContent = rotulo;
      decifrar(secao, 380);
    }
    const p = Math.round(progresso * 100);
    if (pct && p !== ultimoPct) {
      ultimoPct = p;
      pct.textContent = String(p).padStart(3, '0');
    }
    if (regua) regua.style.transform = `translateX(${(progresso * 100).toFixed(2)}%)`;
    hud?.classList.toggle('is-longe', longe);
  };
}
