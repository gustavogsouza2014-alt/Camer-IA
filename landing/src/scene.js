// Camer IA · o objeto em exposição: um módulo de câmera em alumínio preto anodizado,
// com a lente de anéis concêntricos e o "núcleo" que brilha em #FF422A.
// Três camadas (corpo, núcleo, anéis) que se afastam no eixo Z e voltam (estado.explode).
// Quem mexe no objeto é a coreografia (motion/coreo.js), pelo objeto `estado`.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { estado } from './scene-estado.js';

const VERMELHO = new THREE.Color('#FF422A');


export function criarPalco(canvas, { celular, reduzido }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !celular, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;

  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  // estúdio escuro: o ambiente só desenha reflexos discretos no metal
  const pmrem = new THREE.PMREMGenerator(renderer);
  cena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  cena.environmentIntensity = 0.35;

  // luzes: contraluz branca forte, um toque vermelho de lado, uma chave fraca de frente
  const contra = new THREE.DirectionalLight(0xffffff, 7); contra.position.set(1.5, 3, -6); cena.add(contra);
  const contra2 = new THREE.DirectionalLight(0xffffff, 3); contra2.position.set(-3, -1, -5); cena.add(contra2);
  const lado = new THREE.PointLight(VERMELHO, 18, 14, 1.6); lado.position.set(-4.2, 0.6, 2.2); cena.add(lado);
  const chave = new THREE.DirectionalLight(0xffffff, 0.6); chave.position.set(2, 3, 6); cena.add(chave);
  const luzes = [[contra, 7], [contra2, 3], [lado, 18], [chave, 0.6]];

  // materiais
  const aluminio = new THREE.MeshPhysicalMaterial({ color: 0x0c0c0e, metalness: 0.9, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.18 });
  const metal = new THREE.MeshPhysicalMaterial({ color: 0x1a1a1d, metalness: 1, roughness: 0.18, clearcoat: 1 });
  const metalClaro = new THREE.MeshPhysicalMaterial({ color: 0x8a8a90, metalness: 1, roughness: 0.22 });
  const vidro = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.04, transmission: 1, ior: 1.5, thickness: 0.6, transparent: true, specularIntensity: 1, envMapIntensity: 1.4 });
  const chip = new THREE.MeshPhysicalMaterial({ color: 0x0a0a0a, metalness: 0.6, roughness: 0.4, clearcoat: 0.6 });
  const nucleoMat = new THREE.MeshStandardMaterial({ color: 0x220806, emissive: VERMELHO, emissiveIntensity: 1.6 });
  const trilhaMat = new THREE.MeshStandardMaterial({ color: 0x110403, emissive: VERMELHO, emissiveIntensity: 0.9 });

  const objeto = new THREE.Group();
  const raiz = new THREE.Group(); raiz.add(objeto); cena.add(raiz);
  const segs = celular ? 40 : 72;
  const deitar = g => g.rotateX(Math.PI / 2);

  // camada 1: o corpo (placa arredondada + moldura do tambor)
  const corpo = new THREE.Group();
  corpo.add(new THREE.Mesh(new RoundedBoxGeometry(2.4, 2.4, 0.62, 5, 0.26), aluminio));
  const furo = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.07, 16, segs), metalClaro);
  furo.position.z = 0.32; corpo.add(furo);
  const flash = new THREE.Mesh(deitar(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 24)), metalClaro); flash.position.set(0.86, 0.86, 0.32); corpo.add(flash);

  // camada 2: o núcleo neural (chip com o centro aceso e trilhas)
  const nucleo = new THREE.Group();
  nucleo.add(new THREE.Mesh(new RoundedBoxGeometry(1.36, 1.36, 0.1, 3, 0.05), chip));
  const centro = new THREE.Mesh(deitar(new THREE.CylinderGeometry(0.3, 0.3, 0.06, segs)), nucleoMat); centro.position.z = 0.07; nucleo.add(centro);
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.012, 8, segs), trilhaMat); aro.position.z = 0.06; nucleo.add(aro);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, c = i % 3 === 0 ? 0.2 : 0.11;
    const t = new THREE.Mesh(new THREE.BoxGeometry(c, 0.014, 0.01), trilhaMat);
    t.position.set(Math.cos(a) * (0.47 + c / 2), Math.sin(a) * (0.47 + c / 2), 0.06); t.rotation.z = a; nucleo.add(t);
  }

  // camada 3: a lente (tambor, anéis concêntricos e o vidro)
  const lente = new THREE.Group();
  const tambor = new THREE.Mesh(deitar(new THREE.CylinderGeometry(1.04, 1.08, 0.46, segs, 1, true)), metal); lente.add(tambor);
  [[0.98, 0.05, metal, 0.23], [0.82, 0.04, metalClaro, 0.2], [0.66, 0.035, metal, 0.16], [0.5, 0.025, metalClaro, 0.12]].forEach(([r, t, m, z]) => {
    const anel = new THREE.Mesh(new THREE.TorusGeometry(r, t, 16, segs), m); anel.position.z = z; lente.add(anel);
  });
  const disco = new THREE.Mesh(deitar(new THREE.CylinderGeometry(0.96, 0.96, 0.2, segs)), vidro); disco.position.z = 0.1; lente.add(disco);

  objeto.add(corpo, nucleo, lente);
  const base = { corpo: 0, nucleo: 0.37, lente: 0.55 };

  // poeira no facho de luz
  const n = celular ? 500 : 1500;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 14; pos[i * 3 + 1] = (Math.random() - 0.5) * 9; pos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const poMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.014, transparent: true, opacity: 0.3, depthWrite: false, sizeAttenuation: true });
  const poeira = new THREE.Points(pg, poMat); cena.add(poeira);

  // brilho só no que acende (o núcleo): limiar alto. No celular, sem brilho.
  let composer = null;
  if (!celular) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(cena, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.6, 0.4, 0.88));
    composer.addPass(new OutputPass());
  }

  // tamanho
  let W = 1, H = 1, escalaTela = 1;
  function medir() {
    W = window.innerWidth; H = window.innerHeight;
    renderer.setSize(W, H, false);
    composer?.setSize(W, H);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    // na tela estreita o objeto encolhe para caber na largura
    const larguraVisivel = 2 * 9 * Math.tan(THREE.MathUtils.degToRad(17.5)) * camera.aspect;
    escalaTela = Math.min(1, larguraVisivel / 3.6);
  }
  medir();
  window.addEventListener('resize', medir);

  // inclinação para o mouse (até ±8°), suave
  const mouse = { x: 0, y: 0, ax: 0, ay: 0 };
  if (!reduzido) window.addEventListener('pointermove', e => { mouse.x = (e.clientX / W) * 2 - 1; mouse.y = (e.clientY / H) * 2 - 1; }, { passive: true });

  const meiaAltura = (dist) => dist * Math.tan(THREE.MathUtils.degToRad(17.5));
  let giroAcumulado = 0;

  function quadro(dt, t) {
    if (!estado.visivel || document.hidden) return;
    const k = 1 - Math.exp(-dt * 4);
    mouse.ax += (mouse.x * 0.14 - mouse.ax) * k; mouse.ay += (mouse.y * 0.14 - mouse.ay) * k;
    giroAcumulado = estado.giro ? giroAcumulado + estado.giro * dt : 0;

    raiz.rotation.set(estado.rotX + mouse.ay, estado.rotY + mouse.ax + giroAcumulado, 0);
    raiz.scale.setScalar(estado.escala * escalaTela);
    raiz.position.z = estado.z;
    // posição vertical pela tela (ou pelo elemento âncora)
    let ty = estado.telaY;
    if (estado.ancora) { const r = estado.ancora.getBoundingClientRect(); ty = (r.top + r.height / 2) / H; }
    const h = meiaAltura(9 - estado.z);
    raiz.position.y = (1 - 2 * ty) * h;
    raiz.position.x = estado.x * escalaTela;

    const e = estado.explode;
    corpo.position.z = base.corpo - e * 1.25;
    nucleo.position.z = base.nucleo + e * 0.25;
    lente.position.z = base.lente + e * 1.55;

    const l = estado.luz;
    for (const [luzI, forca] of luzes) luzI.intensity = forca * l;
    nucleoMat.emissiveIntensity = 1.6 * l * (0.85 + 0.15 * Math.sin(t * 1.6));
    trilhaMat.emissiveIntensity = 0.9 * l;
    cena.environmentIntensity = 0.35 * l;
    poMat.opacity = 0.3 * l;
    if (!reduzido) { poeira.rotation.y = t * 0.01; poeira.position.y = Math.sin(t * 0.07) * 0.3; }

    if (composer) composer.render(); else renderer.render(cena, camera);
  }

  return { quadro, medir };
}
