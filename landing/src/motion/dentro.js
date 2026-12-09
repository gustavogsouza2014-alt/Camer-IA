// "Por dentro": a seção é alta e a câmera fica presa no meio da tela (position: sticky).
// A rolagem dirige só a imagem (sobe, fica transparente, sai pelo alto); as notas entram e saem por faixa.
import { aCadaQuadro, amortecer, limitar, reduzido } from './rolagem.js';

const faixa = (p, a, b) => limitar((p - a) / (b - a));
const suave = (t) => t * t * (3 - 2 * t);

export function iniciarDentro() {
  const sec = document.querySelector('[data-dentro]');
  if (!sec) return;
  const palco = sec.querySelector('.dentro__palco');
  const raio = sec.querySelector('.dentro__foto--raio');
  const notas = [...sec.querySelectorAll('.dentro__nota')];
  if (reduzido) {
    sec.classList.add('is-parado');
    return;
  }
  let atual = -1;
  aCadaQuadro((dt) => {
    const r = sec.getBoundingClientRect();
    const vh = window.innerHeight;
    if (r.bottom < -vh || r.top > vh * 2) return;
    const alvo = limitar(-r.top / Math.max(1, r.height - vh));
    atual = atual < 0 || Math.abs(alvo - atual) > 0.25 ? alvo : amortecer(atual, alvo, 12, dt);
    const p = atual;
    // entra de baixo e cresce um pouco; sai pelo alto no fim
    const entra = suave(faixa(p, 0, 0.12));
    const sai = suave(faixa(p, 0.88, 1));
    const y = (1 - entra) * 18 - sai * 70;
    const esc = 0.9 + entra * 0.1 + suave(faixa(p, 0.62, 0.86)) * 0.08;
    palco.style.transform = `translate3d(0, ${y}vh, 0) scale(${esc})`;
    palco.style.opacity = String(1 - sai);
    // fica transparente entre 30% e 48%
    raio.style.opacity = String(suave(faixa(p, 0.3, 0.48)));
    notas.forEach((n) => {
      const de = Number(n.dataset.de);
      const ate = Number(n.dataset.ate);
      n.classList.toggle('is-visivel', p >= de && p <= ate);
    });
  });
}
