// A cena: um objeto 3D de metal e vidro por trecho da página (objetos.js: a lente, o rolo de filme,
// o símbolo da Camer IA), trocando um pelo outro com um giro. Em volta, uma poeira fina de partículas
// na névoa; embaixo, anéis de pontos que giram devagar, como uma plataforma. O mouse inclina tudo um pouco.
import {
  WebGLRenderer, Scene, PerspectiveCamera, BufferGeometry, BufferAttribute, Points, ShaderMaterial,
  NormalBlending, Group,
} from 'three';
import * as THREE from 'three';
import { criarFormas } from './formas.js';
import { criarObjetos } from './objetos.js';

// a pose de cada parada (data-forma): qual objeto, inclinação, giro, abertura da lente e tamanho
const POSES = [
  { obj: 'lente', rx: 0.2, ry: -0.62, ab: 0.35, esc: 1 },
  { obj: 'lente', rx: 0.1, ry: 0.55, ab: 0.62, esc: 1.06 },
  { obj: 'rolo', rx: 0.16, ry: -0.45, ab: 0, esc: 0.9 },
  { obj: 'marca', rx: 0.1, ry: 0.38, ab: 0, esc: 1 },
];
const limitar = x => Math.min(1, Math.max(0, x));
const liso = x => x * x * (3 - 2 * x);

const vert = /* glsl */ `
  attribute vec3 aF0;
  attribute vec3 aF1;
  attribute vec3 aF2;
  attribute vec3 aF3;
  attribute vec4 aR;
  uniform float uT;
  uniform float uDe;
  uniform float uPara;
  uniform float uMix;
  uniform float uTam;
  uniform float uRuido;
  varying float vBrilho;
  varying float vFundo;
  varying float vAlfa;

  vec3 forma(float k) {
    if (k < 0.5) return aF0;
    if (k < 1.5) return aF1;
    if (k < 2.5) return aF2;
    return aF3;
  }
  vec3 onda(vec3 p, float t) {
    return vec3(
      sin(p.y * 3.1 + t * 0.9) + sin(p.z * 5.3 - t * 1.3) * 0.5,
      sin(p.z * 2.7 + t * 1.1) + sin(p.x * 4.1 + t * 0.7) * 0.5,
      sin(p.x * 3.3 - t * 0.8) + sin(p.y * 5.7 + t * 1.2) * 0.5
    );
  }

  void main() {
    float atraso = aR.z;
    float t = smoothstep(atraso * 0.45, 0.55 + atraso * 0.45, uMix);
    vec3 a = forma(uDe);
    vec3 b = forma(uPara);
    vec3 p = mix(a, b, t);
    // no meio da troca as partículas giram soltas
    float solto = sin(3.14159 * t) * 0.55 + uRuido;
    p += onda(p * 1.3 + aR.x * 6.0, uT * 0.6 + aR.x * 10.0) * solto * (0.25 + aR.w * 0.45);
    // e nunca ficam paradas: um tremor fino
    p += vec3(sin(uT * 1.7 + aR.x * 40.0), cos(uT * 1.3 + aR.y * 40.0), sin(uT * 1.1 + aR.z * 40.0)) * 0.006;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float tam = mix(0.6, 1.5, aR.y);
    if (aR.w > 0.9) tam *= 1.9;
    gl_PointSize = uTam * tam / -mv.z;
    vBrilho = aR.w;
    vFundo = clamp((-mv.z - 3.2) / 2.6, 0.0, 1.0);
    vAlfa = 1.0;
  }
`;

const frag = /* glsl */ `
  uniform vec3 uNevoa;
  varying float vBrilho;
  varying float vFundo;
  varying float vAlfa;
  void main() {
    vec2 c = gl_PointCoord * 2.0 - 1.0;
    float r = dot(c, c);
    if (r > 1.0) discard;
    float a = smoothstep(1.0, 0.15, r);
    // grafite com reflexos brancos: a maioria escura, algumas acesas
    vec3 escuro = vec3(0.07, 0.08, 0.095);
    vec3 meio = vec3(0.30, 0.32, 0.36);
    vec3 claro = vec3(0.98, 0.985, 0.99);
    vec3 cor = mix(escuro, meio, smoothstep(0.35, 0.8, vBrilho));
    cor = mix(cor, claro, smoothstep(0.84, 0.9, vBrilho));
    // quanto mais longe, mais some na névoa
    cor = mix(cor, uNevoa, vFundo * 0.75);
    gl_FragColor = vec4(cor, a * mix(0.92, 0.3, vFundo) * vAlfa);
  }
`;

const vertAnel = /* glsl */ `
  attribute float aFase;
  uniform float uT;
  uniform float uTam;
  varying float vA;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uTam / -mv.z;
    vA = 0.35 + 0.65 * (0.5 + 0.5 * sin(aFase * 6.2832 * 3.0 - uT * 0.8));
  }
`;
const fragAnel = /* glsl */ `
  varying float vA;
  void main() {
    vec2 c = gl_PointCoord * 2.0 - 1.0;
    if (dot(c, c) > 1.0) discard;
    gl_FragColor = vec4(vec3(0.96, 0.965, 0.975), vA * 0.55);
  }
`;

export function criarCena(canvas, { leve = false } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  const dpr = Math.min(window.devicePixelRatio || 1, leve ? 1.5 : 2);
  renderer.setPixelRatio(dpr);

  const cena = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 50);
  camera.position.set(0, 0.32, 4.2);
  camera.lookAt(0, 0, 0);

  const N = leve ? 5000 : 12000;
  const formas = criarFormas(N);
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(formas[3], 3));
  formas.forEach((f, i) => geo.setAttribute(`aF${i}`, new BufferAttribute(f, 3)));
  const rnd = new Float32Array(N * 4);
  for (let i = 0; i < rnd.length; i++) rnd[i] = Math.random();
  geo.setAttribute('aR', new BufferAttribute(rnd, 4));

  const u = {
    uT: { value: 0 },
    uDe: { value: 3 },
    uPara: { value: 0 },
    uMix: { value: 0 },
    uTam: { value: (leve ? 4.6 : 4.2) * dpr },
    uRuido: { value: 0.0 },
    uNevoa: { value: [0.63, 0.65, 0.69] },
  };
  const pontos = new Points(geo, new ShaderMaterial({
    uniforms: u, vertexShader: vert, fragmentShader: frag,
    transparent: true, depthWrite: false, blending: NormalBlending,
  }));
  pontos.frustumCulled = false;

  // os anéis do chão
  const anelPos = [];
  const anelFase = [];
  [1.15, 1.55, 2.0, 2.5].forEach((raio, k) => {
    const n = leve ? 320 + k * 90 : 700 + k * 200;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      anelPos.push(Math.cos(a) * raio, 0, Math.sin(a) * raio);
      anelFase.push(i / n + k * 0.25);
    }
  });
  const geoAnel = new BufferGeometry();
  geoAnel.setAttribute('position', new BufferAttribute(new Float32Array(anelPos), 3));
  geoAnel.setAttribute('aFase', new BufferAttribute(new Float32Array(anelFase), 1));
  const uAnel = { uT: u.uT, uTam: { value: 4.2 * dpr } };
  const aneis = new Points(geoAnel, new ShaderMaterial({
    uniforms: uAnel, vertexShader: vertAnel, fragmentShader: fragAnel, transparent: true, depthWrite: false,
  }));
  aneis.position.y = -1.05;
  aneis.frustumCulled = false;

  pontos.scale.setScalar(1.7);
  const objetos = criarObjetos(THREE, renderer, cena);
  const grupo = new Group();
  grupo.add(pontos, aneis);
  Object.values(objetos).forEach(o => grupo.add(o.grupo));
  cena.add(grupo);

  let W = 1;
  let H = 1;
  function medir(w, h) {
    W = w;
    H = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  /** estado: de, para, mix (a troca de pose), entrada (0 a 1), x e y (deslocamento), escala, giro (mouse) e o tempo */
  function desenhar(e) {
    u.uT.value = e.t;
    u.uDe.value = 3;
    u.uPara.value = 3;
    u.uMix.value = 0;
    u.uRuido.value = 0.12;
    const A = POSES[e.de] || POSES[0];
    const B = POSES[e.para] || POSES[0];
    const m = e.mix;
    const ent = liso(e.entrada ?? 1);
    for (const nome of Object.keys(objetos)) {
      const o = objetos[nome];
      let w = 0, p = A, dir = 0;
      if (A.obj === nome && B.obj === nome) {
        w = 1;
        p = { rx: A.rx + (B.rx - A.rx) * m, ry: A.ry + (B.ry - A.ry) * m, ab: A.ab + (B.ab - A.ab) * m, esc: A.esc + (B.esc - A.esc) * m };
      } else if (A.obj === nome) { w = 1 - limitar(m * 2); p = A; dir = 1; }
      else if (B.obj === nome) { w = limitar(m * 2 - 1); p = B; dir = -1; }
      const es = liso(w) * ent;
      o.grupo.visible = es > 0.01;
      if (!o.grupo.visible) continue;
      o.grupo.scale.setScalar(p.esc * (0.35 + 0.65 * es));
      o.grupo.rotation.set(
        p.rx + e.inclina * 0.16 + Math.sin(e.t * 0.27) * 0.05,
        p.ry + e.gira * 0.45 + Math.sin(e.t * 0.33) * 0.14 + (1 - liso(w)) * 1.8 * dir + (1 - ent) * 1.6,
        0,
      );
      o.grupo.position.y = Math.sin(e.t * 0.8) * 0.03;
      o.abrir((p.ab + Math.sin(e.t * 0.5) * 0.08) * ent);
      o.quadro(e.t);
    }
    grupo.position.set(e.x, e.y, 0);
    grupo.scale.setScalar(e.escala);
    pontos.rotation.set(e.inclina * 0.1, e.t * 0.03 + e.gira * 0.2, 0);
    aneis.rotation.y = e.t * 0.05;
    aneis.visible = e.aneis > 0.01;
    renderer.render(cena, camera);
  }

  /** meia largura visível no plano da figura (unidades do mundo) */
  const meiaLargura = () => Math.tan((35 * Math.PI) / 360) * camera.position.z * (W / H);

  return { medir, desenhar, meiaLargura, renderer };
}
