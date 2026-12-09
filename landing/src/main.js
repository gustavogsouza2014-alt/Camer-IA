// Ordem: nav, cookies, a coreografia e a câmera 3D (Three.js, carregada depois do texto).
// Um requestAnimationFrame só para tudo: a rolagem suave, o roteiro da câmera e o desenho.
import { estado } from './scene-estado.js';
import { iniciarCookies } from './motion/cookies.js';
import { iniciarNav } from './motion/nav.js';
import { iniciarCoreografia } from './motion/coreo.js';

const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const celular = matchMedia('(max-width: 760px)').matches || matchMedia('(pointer: coarse)').matches;
const palco = document.querySelector('.palco');
const poster = document.querySelector('.palco__poster');

iniciarNav();
iniciarCookies();
const coreo = iniciarCoreografia({ estado, reduzido, celular, palco });

let desenhar = null, ultimo = 0;
const laco = agora => {
  const t = agora / 1000, dt = ultimo ? Math.min(0.05, t - ultimo) : 1 / 60;
  ultimo = t;
  coreo.quadro(agora);
  desenhar?.(dt, t);
  requestAnimationFrame(laco);
};
requestAnimationFrame(laco);

// o Three.js vem depois: o texto do hero não espera a câmera
import('./scene.js').then(({ criarPalco }) => {
  const { quadro, carregado } = criarPalco(palco, { celular, reduzido, estado });
  carregado.then(() => {
    desenhar = quadro;
    requestAnimationFrame(() => { palco.classList.add('is-pronto'); poster?.classList.add('is-saiu'); });
  });
}).catch(() => { /* sem WebGL: fica o pôster */ });

requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('assentou')));
