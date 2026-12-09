// Camer IA · a câmera em exposição: um modelo 3D realista e pronto (Poly Haven, licença CC0),
// "Vintage Video Camera", com as texturas originais de cor, relevo e metal.
// Quem diz onde ela fica e para onde vira é a coreografia (motion/coreo.js), pelo `estado`.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { estado } from './scene-estado.js';

const VERMELHO = new THREE.Color('#FF422A');

export function criarPalco(canvas, { celular, reduzido }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 10);

  // estúdio: o ambiente dá os reflexos no metal; contraluz branca, um toque vermelho de lado e uma chave suave
  const pmrem = new THREE.PMREMGenerator(renderer);
  cena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const contra = new THREE.DirectionalLight(0xffffff, 5); contra.position.set(2, 4, -6); cena.add(contra);
  const contra2 = new THREE.DirectionalLight(0xffffff, 2.5); contra2.position.set(-4, 1, -5); cena.add(contra2);
  const lado = new THREE.PointLight(VERMELHO, 30, 16, 1.6); lado.position.set(-4.5, 0.5, 2.5); cena.add(lado);
  const chave = new THREE.DirectionalLight(0xfff4ea, 1.6); chave.position.set(3, 3, 7); cena.add(chave);
  const luzes = [[contra, 5], [contra2, 2.5], [lado, 30], [chave, 1.6]];
  const AMBIENTE = 0.55;

  const raiz = new THREE.Group(); cena.add(raiz);
  const pivo = new THREE.Group(); raiz.add(pivo);

  // poeira no facho de luz
  const n = celular ? 400 : 1200;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 16; pos[i * 3 + 1] = (Math.random() - 0.5) * 10; pos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 2; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const poMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.016, transparent: true, opacity: 0, depthWrite: false });
  const poeira = new THREE.Points(pg, poMat); cena.add(poeira);

  // o modelo: no celular, as texturas de 1k; no computador, as de 2k
  const carregado = new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}modelo/camera-${celular ? '1k' : '2k'}.gltf`).then(gltf => {
    const m = gltf.scene;
    const caixa = new THREE.Box3().setFromObject(m);
    const tam = caixa.getSize(new THREE.Vector3()), centro = caixa.getCenter(new THREE.Vector3());
    m.position.sub(centro);
    pivo.scale.setScalar(2.6 / Math.max(tam.x, tam.y, tam.z)); // a maior medida vira 2,6 unidades
    m.traverse(o => { if (o.isMesh) { o.material.envMapIntensity = 1; } });
    pivo.add(m);
  });

  let W = 1, H = 1, escalaTela = 1;
  function medir() {
    W = window.innerWidth; H = window.innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    const meiaLargura = 10 * Math.tan(THREE.MathUtils.degToRad(15)) * camera.aspect;
    escalaTela = Math.min(1, meiaLargura / 2.2);
  }
  medir();
  window.addEventListener('resize', medir);

  // inclinação para o mouse (até ±8°)
  const mouse = { x: 0, y: 0, ax: 0, ay: 0 };
  if (!reduzido) window.addEventListener('pointermove', e => { mouse.x = (e.clientX / W) * 2 - 1; mouse.y = (e.clientY / H) * 2 - 1; }, { passive: true });

  const meiaAltura = 10 * Math.tan(THREE.MathUtils.degToRad(15));
  let giro = 0;

  function quadro(dt, t) {
    if (!estado.visivel || document.hidden) return;
    const k = 1 - Math.exp(-dt * 4);
    mouse.ax += (mouse.x * 0.14 - mouse.ax) * k; mouse.ay += (mouse.y * 0.14 - mouse.ay) * k;
    giro = estado.giro ? giro + estado.giro * dt : 0;

    raiz.rotation.set(estado.rotX + mouse.ay, estado.rotY + estado.arrasto + mouse.ax + giro, 0);
    raiz.scale.setScalar(estado.escala * escalaTela);
    let ty = estado.telaY;
    if (estado.ancora) { const r = estado.ancora.getBoundingClientRect(); ty = (r.top + r.height / 2) / H; }
    raiz.position.set(estado.x * meiaAltura * camera.aspect, (1 - 2 * ty) * meiaAltura, 0);
    if (!reduzido) raiz.position.y += Math.sin(t * 0.8) * 0.03; // respira de leve

    const l = estado.luz;
    for (const [luzI, forca] of luzes) luzI.intensity = forca * l;
    cena.environmentIntensity = AMBIENTE * l;
    poMat.opacity = 0.3 * l;
    if (!reduzido) { poeira.rotation.y = t * 0.01; poeira.position.y = Math.sin(t * 0.07) * 0.3; }
    renderer.render(cena, camera);
  }

  return { quadro, medir, carregado };
}
