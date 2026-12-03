/* Camer IA: the two course covers as real-time 3D cards.
   They lean toward the cursor, turn with a drag on touch screens and shift a little with the scroll.
   Three.js is loaded only when the section gets close, the loop stops when it leaves the screen,
   and the still image stays in place when WebGL is missing or motion is reduced. */
import * as THREE from '../vendor/three.module.min.js';

const COURSES = [
  { img: '/assets/video/imagens.jpg', n: 'Curso 01', t1: 'Criação de', t2: 'Imagens com IA' },
  { img: '/assets/video/videos.jpg', n: 'Curso 02', t1: 'Criação de', t2: 'Vídeos com IA' },
];
const W = 2.4, H = 3.2, R = 0.16, D = 0.06;

export function mountCovers(host) {
  const canvas = document.createElement('canvas');
  canvas.className = 'covers3d-canvas';
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power', preserveDrawingBuffer: location.hash === '#still' });
  } catch (e) { return; }
  host.appendChild(canvas);
  const mobile = matchMedia('(max-width: 700px)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);

  /* Lights: cool key from the upper left, a pink rim from behind (the site's one accent) */
  scene.add(new THREE.HemisphereLight(0xf1eef6, 0x14121a, 0.8));
  const key = new THREE.DirectionalLight(0xffffff, 2.0); key.position.set(-3, 4, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff9cc6, 2.6); rim.position.set(3, 2, -5); scene.add(rim);

  const edgeGeo = new THREE.ExtrudeGeometry(rounded(W, H, R), { depth: D, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 4, curveSegments: 16 });
  edgeGeo.translate(0, 0, -D / 2);
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0x1e1b24, metalness: 0.6, roughness: 0.35 });
  const faceGeo = new THREE.ShapeGeometry(rounded(W - 0.02, H - 0.02, R - 0.01), 12);
  const pos = faceGeo.attributes.position, uv = faceGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / (W - 0.02) + 0.5, pos.getY(i) / (H - 0.02) + 0.5);

  const cards = COURSES.map((c, i) => {
    const sc = document.createElement('canvas'); sc.width = 720; sc.height = 960;
    const g = sc.getContext('2d');
    const tex = new THREE.CanvasTexture(sc); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const draw = (img) => {
      g.fillStyle = '#15131a'; g.fillRect(0, 0, 720, 960);
      if (img) {
        /* cover-crop the 16:9 frame into the top of the card */
        const tw = 720, th = 620, s = Math.max(tw / img.naturalWidth, th / img.naturalHeight);
        const sw = tw / s, sh = th / s;
        g.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, tw, th);
        const fade = g.createLinearGradient(0, 440, 0, 620); fade.addColorStop(0, 'rgba(21,19,26,0)'); fade.addColorStop(1, '#15131a');
        g.fillStyle = fade; g.fillRect(0, 440, 720, 180);
      }
      g.fillStyle = '#ff9cc6'; g.font = '500 26px "JetBrains Mono", ui-monospace, monospace'; g.fillText('› ' + c.n.toLowerCase(), 48, 690);
      g.fillStyle = '#eeecf2'; g.font = '500 62px "Inter Tight", system-ui, sans-serif';
      g.fillText(c.t1, 48, 774); g.fillText(c.t2, 48, 842);
      g.fillStyle = 'rgba(238,236,242,.6)'; g.font = '400 28px "Inter Tight", system-ui, sans-serif'; g.fillText('12 aulas em texto · R$ 29,90', 48, 904);
      tex.needsUpdate = true;
    };
    draw(null);
    const img = new Image();
    img.onload = () => draw(img);
    img.src = c.img;
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => draw(img.complete && img.naturalWidth ? img : null));
    const face = new THREE.Mesh(faceGeo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.5 }));
    face.position.z = D / 2 + 0.022;
    const card = new THREE.Group();
    card.add(new THREE.Mesh(edgeGeo, edgeMat), face);
    card.userData.base = i === 0 ? { x: -1.3, y: 0.12, z: 0, ry: 0.22, rz: 0.04 } : { x: 1.3, y: -0.12, z: -0.35, ry: -0.22, rz: -0.04 };
    scene.add(card);
    return card;
  });

  /* Soft contact shadow */
  const sh = document.createElement('canvas'); sh.width = sh.height = 128;
  const sx = sh.getContext('2d'); const gr = sx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = gr; sx.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sh), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -H / 2 - 0.4;
  scene.add(shadow);

  /* Input */
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const section = host.closest('section') || host;
  const aim = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  let drag = null, spin = 0;
  section.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = host.getBoundingClientRect();
    aim.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
    aim.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
  });
  section.addEventListener('pointerleave', () => { aim.x = 0; aim.y = 0; });
  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, s: spin }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (drag) spin = drag.s + (e.clientX - drag.x) * 0.01; });
  const end = () => { drag = null; };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);

  const size = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = Math.max(8.8, 11.6 / camera.aspect);
    camera.updateProjectionMatrix();
  };
  size();
  addEventListener('resize', size);

  let first = true;
  const frame = (t) => {
    const r = host.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, 1 - (r.top + r.height) / (innerHeight + r.height)));
    if (!drag) spin *= 0.94;
    cur.x += (aim.x - cur.x) * 0.08;
    cur.y += (aim.y - cur.y) * 0.08;
    cards.forEach((c, i) => {
      const b = c.userData.base;
      c.position.set(b.x, b.y + (reduce ? 0 : Math.sin(t / 1700 + i * 1.6) * 0.035), b.z);
      c.rotation.y = b.ry + cur.x * 0.35 + (p - 0.5) * 0.5 + spin;
      c.rotation.x = -cur.y * 0.18;
      c.rotation.z = b.rz;
    });
    renderer.render(scene, camera);
    if (first) { first = false; host.classList.add('ready'); }
  };

  let running = false;
  const io = new IntersectionObserver(([en]) => {
    if (en.isIntersecting && !running) { running = true; renderer.setAnimationLoop(frame); }
    else if (!en.isIntersecting && running) { running = false; renderer.setAnimationLoop(null); }
  }, { rootMargin: '80px' });
  io.observe(host);
}

function rounded(w, h, r) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}
