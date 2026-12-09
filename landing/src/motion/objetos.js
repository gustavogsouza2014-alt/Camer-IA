// Os objetos 3D (imagens renderizadas) andam com a rolagem, num laço só (rolagem.js):
//  - [data-gira="1" | "-1"]: gira um pouco, sobe e cresce conforme passa pela tela (o sinal decide o lado do giro);
//  - [data-palco]: a seção "Como é" fica presa; a câmera do meio gira e cresce, e as notas de vidro
//    acendem entre data-de e data-ate (0 a 1 do caminho da seção).
// Com movimento reduzido nada se mexe: as notas ficam todas à vista.
import { amortecer, limitar, faixa, suave } from './rolagem.js';

export function iniciarObjetos({ aCadaQuadro, reduzido }) {
  const palco = document.querySelector('[data-palco]');
  if (reduzido) {
    palco?.classList.add('is-parado');
    return;
  }

  const giram = [...document.querySelectorAll('[data-gira]')].map(el => ({
    el, lado: Number(el.dataset.gira) || 1, p: null, visivel: false,
  }));
  const io = new IntersectionObserver(es => {
    for (const e of es) { const g = giram.find(x => x.el === e.target); if (g) g.visivel = e.isIntersecting; }
  }, { rootMargin: '20% 0px' });
  giram.forEach(g => io.observe(g.el));

  const objeto = palco?.querySelector('[data-palco-objeto]');
  const notas = palco ? [...palco.querySelectorAll('[data-de]')] : [];
  let pPalco = null;

  aCadaQuadro(dt => {
    const vh = window.innerHeight;
    for (const g of giram) {
      if (!g.visivel) continue;
      const r = g.el.getBoundingClientRect();
      // -1 quando o centro está embaixo da tela, 0 no meio, 1 em cima
      const alvo = limitar(((vh / 2) - (r.top + r.height / 2)) / vh, -1, 1);
      g.p = g.p === null ? alvo : amortecer(g.p, alvo, 9, dt);
      const p = g.p;
      g.el.style.transform =
        `translate3d(0, ${(p * -6).toFixed(2)}%, 0) rotate(${(p * 7 * g.lado).toFixed(2)}deg) scale(${(1.06 - Math.abs(p) * 0.08).toFixed(3)})`;
    }

    if (palco) {
      const r = palco.getBoundingClientRect();
      const curso = r.height - vh;
      if (r.bottom < -vh || r.top > vh * 2) return;
      const alvo = limitar(-r.top / Math.max(1, curso));
      pPalco = pPalco === null ? alvo : amortecer(pPalco, alvo, 10, dt);
      const p = pPalco;
      const entra = suave(faixa(p, 0, 0.3));
      const gira = -18 + p * 30;
      const escala = 0.72 + entra * 0.28 + faixa(p, 0.7, 1) * 0.06;
      objeto.style.transform =
        `translate3d(0, ${((1 - entra) * 12).toFixed(2)}vh, 0) rotate(${gira.toFixed(2)}deg) scale(${escala.toFixed(3)})`;
      for (const n of notas) {
        const de = Number(n.dataset.de), ate = Number(n.dataset.ate);
        n.classList.toggle('is-visivel', p >= de && p <= ate);
      }
    }
  });
}
