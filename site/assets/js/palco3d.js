/* Camer IA: o objeto 3D do topo das páginas internas (lente, rolo de filme ou o símbolo em metal).
   Ele gira devagar, acompanha o mouse e a rolagem, e só desenha enquanto está na tela.
   Sem WebGL, o espaço fica vazio e a página segue normal; com movimento reduzido, fica parado. */
import * as THREE from '../vendor/three.module.min.js';
import { criarObjetos, criarPlataforma } from './objetos.js?v=1846efe0';

const POSES = {
  lente: { rx: 0.2, ry: -0.62, esc: 1.0 },
  rolo: { rx: 0.16, ry: -0.42, esc: 0.92 },
  marca: { rx: 0.1, ry: 0.38, esc: 1.05 },
};

export function montar(host) {
  const qual = host.dataset.objeto in POSES ? host.dataset.objeto : 'marca';
  const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const celular = matchMedia('(max-width: 760px)').matches;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { return; }
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, celular ? 1.75 : 2));
  host.appendChild(canvas);

  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.35, 5);
  camera.lookAt(0, 0, 0);
  const objetos = criarObjetos(THREE, renderer, cena);
  const obj = objetos[qual];
  const pose = POSES[qual];
  const palco = new THREE.Group();
  palco.add(obj.grupo);
  const chao = criarPlataforma(THREE);
  chao.position.y = -1.15;
  palco.add(chao);
  cena.add(palco);

  function medir() {
    const r = host.getBoundingClientRect();
    const w = Math.max(1, r.width), h = Math.max(1, r.height);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // o objeto cabe inteiro na menor medida do palco
    camera.position.z = w / h < 1 ? 5 / Math.max(0.62, w / h) : 5;
    camera.updateProjectionMatrix();
  }
  medir();
  new ResizeObserver(medir).observe(host);

  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    mouse.x = (e.clientX / innerWidth) * 2 - 1;
    mouse.y = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });

  let visivel = true;
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; }).observe(host);

  const t0 = performance.now();
  let ant = t0;
  function quadro(agora) {
    const t = reduzido ? 0 : (agora - t0) / 1000;
    const dt = Math.min(0.05, (agora - ant) / 1000);
    ant = agora;
    const entrada = reduzido ? 1 : Math.min(1, t / 1.8);
    const e = 1 - Math.pow(1 - entrada, 3);
    mouse.sx += (mouse.x - mouse.sx) * (1 - Math.exp(-dt * 3));
    mouse.sy += (mouse.y - mouse.sy) * (1 - Math.exp(-dt * 3));
    const rol = Math.min(1, scrollY / Math.max(1, innerHeight));
    obj.grupo.rotation.set(
      pose.rx + mouse.sy * 0.16 + Math.sin(t * 0.27) * 0.05 + rol * 0.25,
      pose.ry + mouse.sx * 0.4 + Math.sin(t * 0.33) * 0.14 + (1 - e) * 1.4 + rol * 0.6,
      0,
    );
    obj.grupo.scale.setScalar(pose.esc * (0.6 + 0.4 * e));
    obj.grupo.position.y = Math.sin(t * 0.8) * 0.03;
    obj.abrir(0.15 + 0.55 * e + Math.sin(t * 0.5) * 0.12 + rol * 0.3);
    obj.quadro(t);
    chao.rotation.y = t * 0.05;
    renderer.render(cena, camera);
  }
  function laco(agora) {
    if (visivel || reduzido) quadro(agora);
    if (!reduzido) requestAnimationFrame(laco);
  }
  requestAnimationFrame(laco);
  host.classList.add('is-pronto');
}

const host = document.querySelector('[data-objeto]');
if (host) montar(host);
