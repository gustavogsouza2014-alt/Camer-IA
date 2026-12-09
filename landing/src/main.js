// Ordem: nav, cookies, a coreografia (GSAP) e o palco 3D (Three.js, carregado depois do texto).
import gsap from 'gsap';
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
iniciarCoreografia({ estado, reduzido, celular, palco });

// o Three.js vem depois: o texto do hero não espera o 3D
import('./scene.js').then(({ criarPalco }) => {
  const { quadro } = criarPalco(palco, { celular, reduzido, estado });
  let ultimo = 0;
  gsap.ticker.add((t) => { const dt = ultimo ? Math.min(0.05, t - ultimo) : 1 / 60; ultimo = t; quadro(dt, t); });
  requestAnimationFrame(() => { palco.classList.add('is-pronto'); poster?.classList.add('is-saiu'); });
}).catch(() => { /* sem WebGL: fica o pôster */ });

requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('assentou')));
