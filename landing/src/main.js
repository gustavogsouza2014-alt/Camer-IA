// Ordem de inicialização. O CSS não entra por aqui: ele vem por <link> no index.html (src/styles/site.css).
//   1. formulário, relógio, cookies, textos que entram e se decifram, menu
//   2. a cena (Three.js, num pedaço próprio) entra depois da página
//   3. a cada quadro: qual figura as partículas formam, onde ficam e as leituras do HUD
import { tela, aCadaQuadro, reduzido } from './motion/rolagem.js';
import { revelar } from './motion/revelar.js';
import { iniciarMigracao } from './motion/migracao.js';
import { iniciarRelogio } from './motion/relogio.js';
import { iniciarCookies } from './motion/cookies.js';
import { iniciarDecifra, iniciarMenu, criarLeituras } from './motion/hud.js';

const html = document.documentElement;
if (reduzido) html.classList.add('reduzido');

iniciarMigracao();
iniciarRelogio();
iniciarCookies();
iniciarMenu();
requestAnimationFrame(() => requestAnimationFrame(() => html.classList.add('assentou')));
document.fonts.ready.then(() => {
  html.classList.add('is-carregado');
  iniciarDecifra();
  revelar();
});

// as paradas: cada elemento com data-forma diz que figura aparece quando ele está no meio da tela
// e de que lado (o painel de um lado, a figura do outro)
const paradas = [...document.querySelectorAll('[data-forma]')];
let medidas = [];
function medir() {
  medidas = paradas.map(el => {
    const r = el.getBoundingClientRect();
    const topo = r.top + window.scrollY;
    const lado = Number(el.dataset.lado || 0);
    const alto = el.dataset.y === undefined ? null : Number(el.dataset.y);
    const esc = Number(el.dataset.esc || 1);
    return { centro: topo + r.height / 2, forma: Number(el.dataset.forma), nome: el.dataset.nome || '', lado, alto, esc };
  });
}
medir();
window.addEventListener('load', medir);
new ResizeObserver(medir).observe(document.body);

function onde(y) {
  // y: o meio da tela, em px do documento. Devolve as duas paradas vizinhas e o quanto já passou de uma para a outra.
  const m = medidas;
  if (!m.length) return null;
  if (y <= m[0].centro) return { a: m[0], b: m[0], t: 0, i: 0 };
  for (let i = 1; i < m.length; i++) {
    if (y <= m[i].centro) {
      const t = (y - m[i - 1].centro) / (m[i].centro - m[i - 1].centro);
      return { a: m[i - 1], b: m[i], t, i: t < 0.5 ? i - 1 : i };
    }
  }
  const u = m[m.length - 1];
  return { a: u, b: u, t: 0, i: m.length - 1 };
}

const atualizarHud = criarLeituras();
const suave = x => x * x * (3 - 2 * x);
const canvas = document.querySelector('.cena');
let cena = null;
const estado = { x: 0, y: 0, escala: 1, gira: 0, inclina: 0 };
const mouse = { x: 0, y: 0 };
window.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  mouse.x = (e.clientX / tela.w) * 2 - 1;
  mouse.y = (e.clientY / tela.h) * 2 - 1;
}, { passive: true });

let inicio = -1;
aCadaQuadro((dt, t) => {
  const meio = tela.y + tela.h / 2;
  const o = onde(meio);
  if (!o) return;
  const docH = document.documentElement.scrollHeight - tela.h;
  const progresso = docH > 0 ? Math.min(1, Math.max(0, tela.y / docH)) : 0;
  const atual = o.t < 0.5 ? o.a : o.b;
  atualizarHud(atual.nome, o.i, progresso, tela.y > tela.h * 0.6);
  if (!cena) return;

  // a troca de figura acontece no miolo do caminho entre duas paradas
  const mixRolagem = suave(Math.min(1, Math.max(0, (o.t - 0.18) / 0.64)));
  const de = o.a.forma;
  const para = o.b.forma;
  const mix = mixRolagem;
  // a entrada: o objeto chega girando, por tempo
  if (inicio < 0) inicio = t;
  const entrada = reduzido ? 1 : Math.min(1, (t - inicio) / 2.2);

  const celular = tela.celular;
  const meiaL = cena.meiaLargura();
  const lado = o.a.lado + (o.b.lado - o.a.lado) * suave(o.t);
  const alvoX = celular ? 0 : lado * meiaL * 0.5;
  const altoA = o.a.alto ?? 0.1;
  const altoB = o.b.alto ?? 0.1;
  const alvoY = celular ? 0.42 : altoA + (altoB - altoA) * suave(o.t);
  const fator = celular ? 1 : o.a.esc + (o.b.esc - o.a.esc) * suave(o.t);
  const alvoEscala = (celular ? Math.min(0.62, meiaL * 0.92) : Math.min(0.9, meiaL * 0.44)) * fator;
  const k = reduzido ? 1 : 1 - Math.exp(-dt * 4);
  estado.x += (alvoX - estado.x) * k;
  estado.y += (alvoY - estado.y) * k;
  estado.escala += (alvoEscala - estado.escala) * k;
  estado.gira += (mouse.x - estado.gira) * (1 - Math.exp(-dt * 2.5));
  estado.inclina += (mouse.y - estado.inclina) * (1 - Math.exp(-dt * 2.5));
  cena.desenhar({
    t: reduzido ? 0 : t, de, para, mix, entrada, x: estado.x, y: estado.y, escala: estado.escala,
    gira: estado.gira, inclina: estado.inclina, aneis: 1,
  });
});

if (canvas) {
  import('./motion/cena.js').then(({ criarCena }) => {
    try {
      cena = criarCena(canvas, { leve: tela.celular || (navigator.hardwareConcurrency || 8) <= 4 });
      cena.medir(tela.w, tela.h);
      canvas.classList.add('is-pronto');
    } catch {
      cena = null;
    }
  });
}

let timer = 0;
window.addEventListener('resize', () => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    tela.w = document.documentElement.clientWidth || window.innerWidth;
    tela.h = window.innerHeight;
    tela.celular = tela.w <= 760;
    cena?.medir(tela.w, tela.h);
    medir();
  }, 120);
});
