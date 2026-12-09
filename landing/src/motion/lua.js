// A Lua ao vivo (Three.js), do mesmo jeito do planeta antigo: fotos reais da NASA
// (mosaico colorido da LROC e o relevo do LOLA, em domínio público), relevo por normal map,
// luz do Sol de lado com o terminador suave, gira com a mão (inércia) e com a rolagem.
// Recebe o THREE por parâmetro: serve à página inicial (three do npm) e às páginas internas (vendor).
//
// Uso: <div class="lua" data-lua="hero"></div>  →  montarLuas(THREE, { aCadaQuadro, reduzido, leve })

const RAD = Math.PI / 180;

const vert = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vObj;
  varying vec3 vNw;
  void main() {
    vUv = uv;
    vObj = position;
    vNw = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const frag = /* glsl */ `
  uniform sampler2D uCor;
  uniform sampler2D uRelevo;
  uniform vec3 uLuz;
  uniform mat3 uRot;
  uniform float uExposicao;
  varying vec2 vUv;
  varying vec3 vObj;
  varying vec3 vNw;

  void main() {
    vec3 n0 = normalize(vObj);
    vec3 base = texture2D(uCor, vUv).rgb;
    vec2 t = -(texture2D(uRelevo, vUv).rg * 2.0 - 1.0);

    vec3 leste = normalize(vec3(n0.z, 0.0, -n0.x) + vec3(1e-5, 0.0, 1e-5));
    vec3 norte = cross(n0, leste);
    vec3 nObj = normalize(leste * t.x + norte * t.y + n0 * sqrt(max(0.05, 1.0 - dot(t, t))));
    vec3 N = normalize(uRot * nObj);
    vec3 Ng = normalize(vNw);
    vec3 V = vec3(0.0, 0.0, 1.0);
    vec3 L = uLuz;

    float ndlG = dot(Ng, L);
    float luz = smoothstep(-0.08, 0.35, ndlG);           // terminador
    float relevo = dot(N, L) - ndlG;                     // a cratera vira para o Sol ou contra ele
    // o relevo aparece mais perto do terminador, como na Lua de verdade
    float rasante = 1.0 + 3.2 * (1.0 - smoothstep(0.0, 0.7, ndlG));
    float dif = max(0.0, luz * (1.0 + relevo * rasante));
    // a Lua não escurece na borda como uma bola de plástico (quase Lommel-Seeliger)
    float vista = max(dot(Ng, V), 0.0);
    float ls = 2.0 * max(ndlG, 0.0) / (max(ndlG, 0.0) + vista + 0.05);
    dif *= mix(1.0, ls, 0.55);

    vec3 cor = base * (0.012 + dif * 1.15);
    // luz da Terra: o lado escuro nunca é preto chapado
    cor += base * 0.018 * (1.0 - luz);

    gl_FragColor = vec4(cor * uExposicao, 1.0);
    #include <colorspace_fragment>
  }
`;

// poses de cada lugar do site: tamanho (fração do menor lado), lat/lon de frente, luz e giro com a rolagem
const POSES = {
  hero:   { r: 0.46, lat: 8,   lon: 10,   luz: [-0.9, 0.35, 0.55], rola: 60 },
  perto:  { r: 0.92, lat: -20, lon: -15,  luz: [-0.95, 0.2, 0.15], rola: 40, dy: 0.55 },
  lado:   { r: 0.44, lat: 0,   lon: 120,  luz: [0.85, 0.3, 0.45],  rola: 70 },
  fase:   { r: 0.42, lat: 4,   lon: 0,    luz: [-1, 0.1, -0.35],   rola: 50 },
  fecho:  { r: 0.40, lat: 20,  lon: -60,  luz: [-0.6, 0.5, 0.7],   rola: 50 },
};

function criarLua(THREE, canvas, { leve, base = '/' }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);

  const cena = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -4000, 4000);
  camera.position.set(0, 0, 2000);

  const tam = leve ? 2048 : 4096;
  const carregador = new THREE.TextureLoader();
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  let faltam = 2;
  let aoCarregar = null;
  const pronto = () => { if (--faltam === 0 && aoCarregar) aoCarregar(); };
  const texCor = carregador.load(`${base}textures/lua-cor-${tam}.webp`, pronto);
  texCor.colorSpace = THREE.SRGBColorSpace;
  texCor.anisotropy = aniso;
  const texRelevo = carregador.load(`${base}textures/lua-relevo-${tam}.webp`, pronto);
  texRelevo.anisotropy = aniso;

  const rot = new THREE.Matrix3();
  const uniforms = {
    uCor: { value: texCor },
    uRelevo: { value: texRelevo },
    uLuz: { value: new THREE.Vector3(-0.9, 0.35, 0.55).normalize() },
    uRot: { value: rot },
    uExposicao: { value: 1.0 },
  };
  const geo = new THREE.SphereGeometry(1, leve ? 128 : 192, leve ? 96 : 144);
  const lua = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader: frag }));
  cena.add(lua);

  let W = 1;
  let H = 1;
  function medir(w, h) {
    W = w; H = h;
    renderer.setSize(w, h, false);
    camera.left = -w / 2; camera.right = w / 2; camera.top = h / 2; camera.bottom = -h / 2;
    camera.updateProjectionMatrix();
  }
  function aplicar({ cx, cy, r, lat, lon, luz }) {
    lua.position.set(cx - W / 2, H / 2 - cy, 0);
    lua.scale.setScalar(r);
    lua.rotation.set(lat * RAD, -Math.PI / 2 - lon * RAD, 0);
    lua.updateMatrixWorld(true);
    rot.setFromMatrix4(lua.matrixWorld);
    const s = 1 / r;
    for (let k = 0; k < 9; k++) rot.elements[k] *= s;
    if (luz) uniforms.uLuz.value.set(luz[0], luz[1], luz[2]).normalize();
  }
  return {
    medir, aplicar,
    desenhar: () => renderer.render(cena, camera),
    set onPronto(fn) { aoCarregar = fn; if (faltam === 0) fn(); },
  };
}

const amortecer = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
const limitar = (v, a, b) => Math.min(b, Math.max(a, v));

/** Monta uma Lua em cada [data-lua]. aCadaQuadro(fn) liga ao laço da página; sem ele, usa o próprio. */
export function montarLuas(THREE, { aCadaQuadro, reduzido = false, leve = false, base = '/' } = {}) {
  const els = [...document.querySelectorAll('[data-lua]')];
  if (!els.length) return;
  const palcos = els.map((el) => {
    const pose = POSES[el.dataset.lua] || POSES.hero;
    const canvas = document.createElement('canvas');
    canvas.className = 'lua__tela';
    canvas.setAttribute('aria-hidden', 'true');
    el.appendChild(canvas);
    const lua = criarLua(THREE, canvas, { leve, base });
    const p = {
      el, pose, lua, visivel: false, pronto: false, sujo: true,
      giro: { lat: 0, lon: 0 }, vel: { lat: 0, lon: 0 }, entrada: reduzido ? 1 : 0,
      w: 1, h: 1, rolaAtual: 0,
    };
    lua.onPronto = () => { p.pronto = true; p.sujo = true; el.classList.add('is-pronta'); };
    const medir = () => {
      const b = el.getBoundingClientRect();
      p.w = Math.max(1, b.width); p.h = Math.max(1, b.height);
      lua.medir(p.w, p.h);
      p.sujo = true;
    };
    medir();
    new ResizeObserver(medir).observe(el);
    new IntersectionObserver(([e]) => { p.visivel = e.isIntersecting; p.sujo = true; }, { rootMargin: '120px' }).observe(el);
    if (!reduzido) arrastar(p);
    return p;
  });

  function quadro(dtBruto) {
    const dt = Math.min(0.05, Math.max(0, dtBruto || 0));
    const vh = window.innerHeight;
    for (const p of palcos) {
      if (!p.visivel || !p.pronto) continue;
      const { pose } = p;
      const b = p.el.getBoundingClientRect();
      // -1 quando entra por baixo, 0 no meio da tela, 1 quando sai por cima
      const rola = reduzido ? 0 : limitar((vh / 2 - (b.top + b.height / 2)) / ((vh + b.height) / 2), -1, 1);
      if (!p.arrastando) {
        p.giro.lon += p.vel.lon * dt;
        p.giro.lat = limitar(p.giro.lat + p.vel.lat * dt, -35, 35);
        p.vel.lon = amortecer(p.vel.lon, 0, 2.6, dt);
        p.vel.lat = amortecer(p.vel.lat, 0, 2.6, dt);
        p.giro.lat = amortecer(p.giro.lat, 0, 1.2, dt);
      }
      p.entrada = amortecer(p.entrada, 1, 2.2, dt);
      const ent = 1 - p.entrada;
      const r = Math.min(p.w, p.h) * pose.r;
      const novo = {
        cx: p.w / 2,
        cy: p.h / 2 + (pose.dy || 0) * Math.min(p.w, p.h),
        r: r * (1 - ent * 0.06),
        lat: pose.lat + p.giro.lat,
        lon: pose.lon + p.giro.lon + rola * pose.rola + ent * 70,
        luz: pose.luz,
      };
      const chave = `${novo.cx|0},${novo.cy|0},${novo.r.toFixed(1)},${novo.lat.toFixed(2)},${novo.lon.toFixed(2)}`;
      if (chave !== p.chave || p.sujo) {
        p.chave = chave; p.sujo = false;
        p.lua.aplicar(novo);
        p.lua.desenhar();
      }
    }
  }
  if (aCadaQuadro) aCadaQuadro((dt) => quadro(dt));
  else {
    let ultimo = performance.now();
    const laco = (t) => { quadro((t - ultimo) / 1000); ultimo = t; requestAnimationFrame(laco); };
    requestAnimationFrame(laco);
  }
}

// girar com a mão: arrasta e solta com inércia; no toque só gira de lado (o vertical rola a página)
function arrastar(p) {
  const { el } = p;
  let x0 = 0, y0 = 0, t0 = 0, toque = false;
  const raio = () => Math.min(p.w, p.h) * p.pose.r;
  const noDisco = (e) => {
    const b = el.getBoundingClientRect();
    const cy = b.height / 2 + (p.pose.dy || 0) * Math.min(p.w, p.h);
    return Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - cy) < raio();
  };
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !noDisco(e)) return;
    if (e.pointerType === 'mouse') e.preventDefault();
    p.arrastando = true; toque = e.pointerType !== 'mouse';
    x0 = e.clientX; y0 = e.clientY; t0 = e.timeStamp;
    p.vel.lat = p.vel.lon = 0;
    el.setPointerCapture(e.pointerId);
    el.classList.add('is-girando');
  });
  el.addEventListener('pointermove', (e) => {
    if (!p.arrastando) {
      if (e.pointerType === 'mouse') el.classList.toggle('is-giravel', noDisco(e));
      return;
    }
    const dt = Math.max(1, e.timeStamp - t0) / 1000;
    const dLon = -((e.clientX - x0) / raio()) * (180 / Math.PI);
    const dLat = toque ? 0 : ((e.clientY - y0) / raio()) * (180 / Math.PI);
    p.giro.lon += dLon;
    p.giro.lat = limitar(p.giro.lat + dLat, -35, 35);
    p.vel.lon = dLon / dt; p.vel.lat = dLat / dt;
    x0 = e.clientX; y0 = e.clientY; t0 = e.timeStamp;
  });
  const soltar = (e) => {
    if (!p.arrastando) return;
    p.arrastando = false;
    el.classList.remove('is-girando');
    if (e.timeStamp - t0 > 80) p.vel.lat = p.vel.lon = 0;
    p.vel.lon = limitar(p.vel.lon, -720, 720);
    p.vel.lat = limitar(p.vel.lat, -360, 360);
  };
  el.addEventListener('pointerup', soltar);
  el.addEventListener('pointercancel', soltar);
  el.addEventListener('pointerleave', () => el.classList.remove('is-giravel'));
}
