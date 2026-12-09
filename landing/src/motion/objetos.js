// Os objetos 3D da Camer IA, feitos só com código (nenhum modelo baixado):
//   lente  — uma objetiva de câmera em alumínio escuro, com vidro tratado e um diafragma de 9 lâminas que abre e fecha
//   rolo   — um rolo de filme cromado que gira, com a fita saindo e passando os quadros
//   marca  — o símbolo da Camer IA em metal polido, com o play em preto
// Tudo é iluminado por um "estúdio" (faixas de luz refletidas no metal), como foto de produto.
// O THREE vem de fora para o mesmo arquivo servir à página inicial (Vite) e às páginas internas (vendor).

const LOGO_C = 'M300 130H500Q590 130 590 220V272H500V250Q500 220 470 220H288Q258 220 258 250V420Q258 450 288 450H470Q500 450 500 420V390H590V445Q590 535 500 535H260Q170 535 170 445V215H240V160H300Z';
const LOGO_PLAY = 'M342 268L452 338L342 406Z';
const LOGO_QUADRADOS = [[68, 82, 40], [162, 44, 40], [116, 130, 60], [204, 92, 62]];

function estudio(THREE, renderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(
    new THREE.SphereGeometry(20, 32, 16),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 0.315, 0.34), side: THREE.BackSide }),
  ));
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.03, 0.033, 0.038) }));
  chao.rotation.x = -Math.PI / 2;
  chao.position.y = -5;
  s.add(chao);
  const luz = (w, h, pos, v) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v), side: THREE.DoubleSide }));
    m.position.set(pos[0], pos[1], pos[2]);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  luz(16, 2.6, [0, 12, 3], 7);      // faixa de cima
  luz(2.6, 11, [-12, 2, 5], 5);     // softbox da esquerda
  luz(1.6, 9, [11, 1, -5], 3.2);    // recorte atrás, à direita
  luz(8, 1.4, [2, -1.5, 14], 1.4);  // rebatedor baixo, na frente
  const env = pm.fromScene(s, 0.03).texture;
  pm.dispose();
  return env;
}

function materiais(THREE) {
  return {
    cromo: new THREE.MeshStandardMaterial({ color: 0xeceef2, metalness: 1, roughness: 0.14 }),
    cromoFosco: new THREE.MeshStandardMaterial({ color: 0xc9ccd2, metalness: 1, roughness: 0.32 }),
    anodizado: new THREE.MeshStandardMaterial({ color: 0x15171b, metalness: 0.78, roughness: 0.36, side: THREE.DoubleSide }),
    borracha: new THREE.MeshStandardMaterial({ color: 0x0d0e10, metalness: 0.15, roughness: 0.7, side: THREE.DoubleSide }),
    lamina: new THREE.MeshStandardMaterial({ color: 0x3a3e45, metalness: 0.85, roughness: 0.3, side: THREE.DoubleSide }),
    vidro: new THREE.MeshPhysicalMaterial({
      color: 0x0b0d12, metalness: 0, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.03,
      iridescence: 0.75, iridescenceIOR: 1.32, iridescenceThicknessRange: [220, 480],
      transparent: true, opacity: 0.34, depthWrite: false, envMapIntensity: 1.8,
    }),
    fundo: new THREE.MeshBasicMaterial({ color: 0x020203 }),
    gravacao: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf4f5f7, emissiveIntensity: 0.55, roughness: 0.5 }),
    filme: new THREE.MeshStandardMaterial({ color: 0x15171a, metalness: 0.35, roughness: 0.22 }),
    preto: new THREE.MeshStandardMaterial({ color: 0x08090a, metalness: 0.5, roughness: 0.2 }),
  };
}

/* ---------- lente ---------- */
function torno(THREE, pontos, mat, segs = 128) {
  const g = new THREE.LatheGeometry(pontos.map(([r, z]) => new THREE.Vector2(r, z)), segs);
  g.rotateX(Math.PI / 2); // o eixo da lente passa a ser o Z (de frente para a câmera)
  return new THREE.Mesh(g, mat);
}
function anel(THREE, raio, tubo, z, mat) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(raio, tubo, 12, 160), mat);
  m.position.z = z;
  return m;
}
function calota(THREE, raioEsfera, raioBorda, zBorda, mat) {
  const ang = Math.asin(Math.min(0.999, raioBorda / raioEsfera));
  const g = new THREE.SphereGeometry(raioEsfera, 96, 24, 0, Math.PI * 2, 0, ang);
  g.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(g, mat);
  m.position.z = zBorda - raioEsfera * Math.cos(ang);
  return m;
}

function criarLente(THREE, M) {
  const g = new THREE.Group();
  // corpo: encaixe atrás, anel de foco, frente larga com a boca
  g.add(torno(THREE, [
    [0.44, -1.0], [0.55, -1.0], [0.55, -0.95], [0.61, -0.95], [0.61, -0.76], [0.69, -0.74], [0.69, -0.14],
    [0.715, -0.12], [0.715, 0.03], [0.742, 0.05], [0.742, 0.3], [0.728, 0.345], [0.62, 0.362], [0.585, 0.345],
    [0.566, 0.3], [0.566, -0.3], [0.4, -0.31],
  ], M.anodizado));
  // anel de foco emborrachado, com estrias
  const estrias = [];
  for (let z = -0.7; z < -0.2; z += 0.04) estrias.push([0.69, z], [0.712, z + 0.007], [0.712, z + 0.03], [0.69, z + 0.037]);
  g.add(torno(THREE, estrias, M.borracha, 160));
  // aros cromados e o fio branco
  g.add(anel(THREE, 0.6, 0.011, 0.356, M.cromo));
  g.add(anel(THREE, 0.69, 0.012, -0.75, M.cromo));
  g.add(anel(THREE, 0.744, 0.0042, 0.07, M.gravacao));
  // escala gravada (traços em volta do corpo)
  const traco = new THREE.BoxGeometry(0.006, 0.006, 1);
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const longo = i % 6 === 0;
    const m = new THREE.Mesh(traco, M.gravacao);
    m.scale.z = longo ? 0.07 : 0.035;
    m.position.set(Math.cos(a) * 0.743, Math.sin(a) * 0.743, 0.2 + (longo ? 0 : 0.017));
    m.rotation.z = a;
    g.add(m);
  }
  // o fundo escuro e o elemento de trás
  const fundo = new THREE.Mesh(new THREE.CircleGeometry(0.566, 96), M.fundo);
  fundo.position.z = -0.3;
  g.add(fundo);
  const vidroTras = M.vidro.clone();
  vidroTras.opacity = 0.45;
  g.add(calota(THREE, 0.9, 0.42, -0.22, vidroTras));
  // diafragma
  const N = 9;
  const laminas = [];
  for (let i = 0; i < N; i++) {
    const m = new THREE.Mesh(new THREE.BufferGeometry(), M.lamina);
    m.position.z = -0.02 + i * 0.0035;
    laminas.push(m);
    g.add(m);
  }
  // o vidro da frente, por último
  const frente = calota(THREE, 1.3, 0.566, 0.3, M.vidro);
  frente.renderOrder = 2;
  g.add(frente);

  let ultima = -1;
  function abrir(ab) {
    ab = Math.min(1, Math.max(0, ab));
    if (Math.abs(ab - ultima) < 0.004) return;
    ultima = ab;
    const Rm = 0.566;
    const d = 0.05 + ab * 0.46;
    const tmax = Math.sqrt(Math.max(0.0001, Rm * Rm - d * d));
    const b = Math.min(tmax, d * Math.tan(Math.PI / N) * 1.3 + 0.025);
    for (let i = 0; i < N; i++) {
      const th = (i / N) * Math.PI * 2 + ab * 0.7;
      const nx = Math.cos(th), ny = Math.sin(th), tx = -ny, ty = nx;
      const pts = [];
      for (let k = 0; k <= 10; k++) {
        const t = -tmax + ((b + tmax) * k) / 10;
        pts.push(new THREE.Vector2(d * nx + t * tx, d * ny + t * ty));
      }
      const A = pts[0], B = pts[pts.length - 1];
      const a0 = Math.atan2(B.y, B.x);
      let a1 = Math.atan2(A.y, A.x);
      while (a1 > a0) a1 -= Math.PI * 2;
      while (a0 - a1 > Math.PI * 2) a1 += Math.PI * 2;
      for (let k = 0; k <= 18; k++) {
        const a = a0 + ((a1 - a0) * k) / 18;
        pts.push(new THREE.Vector2(Math.cos(a) * Rm, Math.sin(a) * Rm));
      }
      laminas[i].geometry.dispose();
      laminas[i].geometry = new THREE.ShapeGeometry(new THREE.Shape(pts));
    }
  }
  abrir(0.3);
  g.position.z = 0.32; // o centro visual fica no meio do corpo
  const caixa = new THREE.Group();
  caixa.add(g);
  return { grupo: caixa, abrir, quadro() {} };
}

/* ---------- rolo de filme ---------- */
function texturaFilme(THREE) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#131518';
  x.fillRect(0, 0, 128, 512);
  // quadros (cinza claro, cada um com um "céu" e um "chão" diferentes)
  for (let i = 0; i < 4; i++) {
    const y = i * 128 + 10;
    const gr = x.createLinearGradient(0, y, 0, y + 108);
    gr.addColorStop(0, ['#cfd3da', '#b8bdc6', '#dde0e5', '#aeb3bc'][i]);
    gr.addColorStop(1, ['#6f747d', '#868b94', '#5f646c', '#7a7f88'][i]);
    x.fillStyle = gr;
    x.fillRect(26, y, 76, 108);
    x.fillStyle = 'rgba(20,22,25,.55)';
    x.beginPath();
    x.moveTo(26, y + 108); x.lineTo(26 + 20 + i * 8, y + 60 - i * 6); x.lineTo(70, y + 82); x.lineTo(102, y + 50 + i * 5); x.lineTo(102, y + 108);
    x.fill();
  }
  // furos dos dois lados (transparentes)
  for (let y = 6; y < 512; y += 32) {
    x.clearRect(7, y, 12, 18);
    x.clearRect(109, y, 12, 18);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function fita(THREE, curva, largura, passos) {
  const pos = [], uv = [], idx = [];
  const Z = new THREE.Vector3(0, 0, 1);
  const p = new THREE.Vector3(), tg = new THREE.Vector3(), w = new THREE.Vector3();
  let comp = 0, ant = null;
  for (let i = 0; i <= passos; i++) {
    const u = i / passos;
    curva.getPointAt(u, p);
    curva.getTangentAt(u, tg);
    w.copy(Z).addScaledVector(tg, -Z.dot(tg)).normalize().multiplyScalar(largura / 2);
    if (ant) comp += p.distanceTo(ant);
    ant = p.clone();
    pos.push(p.x - w.x, p.y - w.y, p.z - w.z, p.x + w.x, p.y + w.y, p.z + w.z);
    const v = comp / largura / 1.45;
    uv.push(0, v, 1, v);
    if (i < passos) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function criarRolo(THREE, M) {
  const g = new THREE.Group();
  const giro = new THREE.Group();
  g.add(giro);
  const disco = new THREE.Shape();
  disco.absarc(0, 0, 1, 0, Math.PI * 2, false);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + Math.PI / 2;
    const h = new THREE.Path();
    h.absarc(Math.cos(a) * 0.57, Math.sin(a) * 0.57, 0.235, 0, Math.PI * 2, true);
    disco.holes.push(h);
  }
  const furo = new THREE.Path();
  furo.absarc(0, 0, 0.07, 0, Math.PI * 2, true);
  disco.holes.push(furo);
  const geo = new THREE.ExtrudeGeometry(disco, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 72 });
  geo.translate(0, 0, -0.015);
  const frente = new THREE.Mesh(geo, M.cromo);
  frente.position.z = 0.165;
  const tras = new THREE.Mesh(geo, M.cromo);
  tras.position.z = -0.165;
  giro.add(frente, tras);
  const enrolado = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.3, 128), M.filme);
  enrolado.rotation.x = Math.PI / 2;
  giro.add(enrolado);
  const eixo = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.42, 48), M.cromoFosco);
  eixo.rotation.x = Math.PI / 2;
  giro.add(eixo);
  // a fita: sai de baixo do rolo, dá uma volta na frente e cai
  const curva = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.2, -0.76, 0), new THREE.Vector3(0.45, -0.8, 0.04), new THREE.Vector3(1.05, -0.62, 0.22),
    new THREE.Vector3(1.38, -0.15, 0.45), new THREE.Vector3(1.28, 0.32, 0.7), new THREE.Vector3(0.92, 0.42, 0.95),
    new THREE.Vector3(0.62, 0.12, 1.15), new THREE.Vector3(0.66, -0.45, 1.3), new THREE.Vector3(0.95, -1.05, 1.4),
  ], false, 'catmullrom', 0.5);
  const tex = texturaFilme(THREE);
  const matFita = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.25, roughness: 0.3, side: THREE.DoubleSide, alphaTest: 0.5, transparent: false });
  const fitaM = new THREE.Mesh(fita(THREE, curva, 0.26, 220), matFita);
  g.add(fitaM);
  g.position.x = -0.32;
  const caixa = new THREE.Group();
  caixa.add(g);
  return {
    grupo: caixa,
    abrir() {},
    quadro(t) {
      giro.rotation.z = -t * 0.55;
      tex.offset.y = -t * 0.32;
    },
  };
}

/* ---------- marca ---------- */
function forma(THREE, d) {
  const s = new THREE.Shape();
  const tk = d.match(/[MHVQLZ]|-?\d+(?:\.\d+)?/g);
  let i = 0, x = 0, y = 0;
  const n = () => Number(tk[i++]);
  while (i < tk.length) {
    const c = tk[i++];
    if (c === 'M') { x = n(); y = n(); s.moveTo(x, -y); }
    else if (c === 'H') { x = n(); s.lineTo(x, -y); }
    else if (c === 'V') { y = n(); s.lineTo(x, -y); }
    else if (c === 'L') { x = n(); y = n(); s.lineTo(x, -y); }
    else if (c === 'Q') { const cx = n(), cy = n(); x = n(); y = n(); s.quadraticCurveTo(cx, -cy, x, -y); }
  }
  return s;
}

function criarMarca(THREE, M) {
  const opc = { depth: 46, bevelEnabled: true, bevelThickness: 8, bevelSize: 6, bevelSegments: 5, curveSegments: 28 };
  const quadrados = LOGO_QUADRADOS.map(([x, y, l]) => {
    const s = new THREE.Shape();
    s.moveTo(x, -y); s.lineTo(x + l, -y); s.lineTo(x + l, -y - l); s.lineTo(x, -y - l); s.lineTo(x, -y);
    return s;
  });
  const geoC = new THREE.ExtrudeGeometry([forma(THREE, LOGO_C), ...quadrados], opc);
  const geoP = new THREE.ExtrudeGeometry(forma(THREE, LOGO_PLAY), { ...opc, depth: 30 });
  geoC.computeBoundingBox();
  const c = new THREE.Vector3();
  geoC.boundingBox.getCenter(c);
  [geoC, geoP].forEach(gg => { gg.translate(-c.x, -c.y, -c.z); gg.scale(1 / 300, 1 / 300, 1 / 300); });
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geoC, M.cromo), new THREE.Mesh(geoP, M.preto));
  const caixa = new THREE.Group();
  caixa.add(g);
  return { grupo: caixa, abrir() {}, quadro() {} };
}

/** Prepara o renderer (tons de filme, reflexos do estúdio) e devolve os três objetos. */
export function criarObjetos(THREE, renderer, cena) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  cena.environment = estudio(THREE, renderer);
  const luz = new THREE.DirectionalLight(0xffffff, 1.1);
  luz.position.set(-3, 4, 5);
  cena.add(luz);
  const M = materiais(THREE);
  return { lente: criarLente(THREE, M), rolo: criarRolo(THREE, M), marca: criarMarca(THREE, M) };
}

/** Anéis finos de luz no chão, como uma plataforma de exposição. */
export function criarPlataforma(THREE) {
  const g = new THREE.Group();
  [1.1, 1.45, 1.85, 2.3].forEach((r, k) => {
    const pts = [];
    for (let i = 0; i <= 200; i++) { const a = (i / 200) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); }
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 - k * 0.09 }));
    g.add(l);
  });
  return g;
}
