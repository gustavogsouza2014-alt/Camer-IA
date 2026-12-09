// Coreografia no esquema do globo: nada prende a página. A rolagem só dirige imagem
// (a câmera 3D, a íris, a moldura dos vídeos, o círculo branco), num laço só, com
// suavização exponencial pelo tempo. Texto entra por tempo, uma vez, "entrando em foco".
//
// O roteiro da câmera (rotY 0 = as três lentes de frente; π = as costas):
//   hero      → de frente, em 3/4, no alto; gira com a mão (com inércia)
//   descendo  → vira devagar e mostra as costas, indo para a esquerda
//   por dentro→ de costas, parada à esquerda, enquanto os painéis passam pela direita
//   saída     → a íris de lâminas fecha sobre a tela e reabre já sem a câmera
//   final     → volta pequena, de frente, presa ao espaço acima de "A próxima imagem é sua."
import Lenis from 'lenis';

const suave = x => x * x * (3 - 2 * x);
const faixa = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));
const mistura = (a, b, t) => a + (b - a) * t;

export function iniciarCoreografia({ estado, reduzido, celular, palco }) {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const raiz = document.documentElement;
  raiz.classList.add('com-js');

  // rolagem suave só na roda do mouse (o toque é o do aparelho)
  let lenis = null;
  if (!reduzido) lenis = new Lenis({ lerp: 0.1, anchors: { offset: -60 }, syncTouch: false });

  // ---------- o manifesto: cada palavra num span ----------
  const manifesto = $('[data-manifesto]');
  if (manifesto) {
    const partir = no => {
      [...no.childNodes].forEach(f => {
        if (f.nodeType === 3) {
          const frag = document.createDocumentFragment();
          f.textContent.split(/(\s+)/).forEach(p => {
            if (!p) return;
            if (/^\s+$/.test(p)) frag.append(p);
            else { const s = document.createElement('span'); s.className = 'palavra'; s.textContent = p; frag.append(s); }
          });
          f.replaceWith(frag);
        } else if (f.nodeType === 1) partir(f);
      });
    };
    partir(manifesto);
    $$('.manifesto .palavra').forEach((p, i) => p.style.setProperty('--i', i));
  }

  // ---------- o seletor de curso ----------
  const cursos = {
    imagens: { texto: 'A criar imagens com inteligência artificial, do zero.', link: '/imagens', rotulo: 'Ver o curso de Imagens' },
    videos: { texto: 'A criar vídeos com inteligência artificial, do zero.', link: '/videos', rotulo: 'Ver o curso de Vídeos' },
  };
  const seletor = $('[data-seletor]');
  seletor?.addEventListener('change', () => {
    const c = cursos[seletor.value];
    const texto = $('[data-curso-texto]'), l = $('[data-curso-link]');
    texto.textContent = c.texto; l.href = c.link; l.textContent = c.rotulo;
    if (!reduzido) { texto.classList.remove('is-refoca'); void texto.offsetWidth; texto.classList.add('is-refoca'); }
  });

  // ---------- destaques: troca de slide, vídeo só no ativo e na tela ----------
  const slides = $$('[data-slide]');
  const pontos = $$('.paginas button');
  let atual = 0, naTela = false, auto = null;
  const tocar = () => slides.forEach((s, i) => {
    const v = s.querySelector('video');
    if (i === atual && naTela && !reduzido) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause();
  });
  const ir = i => {
    atual = (i + slides.length) % slides.length;
    slides.forEach((s, j) => s.classList.toggle('is-ativo', j === atual));
    pontos.forEach((p, j) => p.setAttribute('aria-selected', String(j === atual)));
    tocar();
  };
  pontos.forEach((p, i) => p.addEventListener('click', () => { ir(i); clearInterval(auto); }));
  const moldura = $('[data-moldura]');
  if (moldura) new IntersectionObserver(([e]) => {
    naTela = e.isIntersecting; tocar();
    clearInterval(auto);
    if (naTela && !reduzido) auto = setInterval(() => ir(atual + 1), 7000);
  }, { threshold: 0.35 }).observe(moldura);

  // ---------- os números dos painéis contam quando entram em foco ----------
  const contar = el => {
    const fim = Number(el.dataset.conta);
    if (reduzido) { el.textContent = fim; return; }
    const t0 = performance.now(), dur = 900 + fim * 40;
    const passo = agora => {
      const p = Math.min(1, (agora - t0) / dur);
      el.textContent = Math.round(fim * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(passo);
    };
    el.textContent = 0;
    requestAnimationFrame(passo);
  };

  // ---------- "entrar em foco": desfoque e escala que assentam, uma vez ----------
  const focar = el => {
    if (el.classList.contains('em-foco')) return;
    el.classList.add('em-foco');
    el.querySelectorAll('[data-conta]').forEach(contar);
  };
  const focos = $$('[data-foco]');
  // irmãos que entram juntos ganham um atraso em cascata
  focos.forEach(el => {
    const irmaos = [...el.parentElement.children].filter(c => c.hasAttribute('data-foco'));
    el.style.setProperty('--i', irmaos.indexOf(el));
  });
  $$('[data-bloco]').forEach((b, i) => { b.setAttribute('data-foco', ''); b.style.setProperty('--i', i % 3); focos.push(b); });

  if (reduzido) {
    raiz.classList.add('reduzido');
    focos.forEach(el => { el.classList.add('em-foco'); el.querySelectorAll('[data-conta]').forEach(contar); });
    $$('.manifesto .palavra').forEach(p => p.classList.add('em-foco'));
  } else {
    const hero = $('[data-hero]');
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { focar(e.target); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -18% 0px' });
    focos.forEach(el => { if (!hero?.contains(el)) io.observe(el); });
    // o hero entra quando as fontes chegam
    const entrarHero = () => hero?.querySelectorAll('[data-foco]').forEach((el, i) => setTimeout(() => focar(el), 250 + i * 110));
    (document.fonts?.ready ?? Promise.resolve()).then(entrarHero);
  }

  // hover dos blocos: inclinam de leve para o mouse
  if (!reduzido && matchMedia('(hover: hover)').matches) {
    $$('[data-bloco]').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 8}deg`);
        b.style.setProperty('--rx', `${-((e.clientY - r.top) / r.height - 0.5) * 8}deg`);
      });
      b.addEventListener('pointerleave', () => { b.style.setProperty('--rx', '0deg'); b.style.setProperty('--ry', '0deg'); });
    });
  }

  // ---------- a íris: lâminas tangentes a um círculo que fecha e reabre ----------
  const iris = $('.iris');
  const grupo = iris?.querySelector('.iris__laminas');
  const LAMINAS = 9;
  const laminas = [];
  if (grupo) {
    const ns = 'http://www.w3.org/2000/svg';
    for (let i = 0; i < LAMINAS; i++) {
      const g = document.createElementNS(ns, 'g');
      const corpo = document.createElementNS(ns, 'path');
      // a lâmina: borda de dentro reta (fica tangente à abertura), o resto bem para fora da tela
      corpo.setAttribute('d', 'M-40 0 L260 0 L260 320 L-40 320 Z');
      corpo.setAttribute('class', 'iris__lamina');
      const fio = document.createElementNS(ns, 'path');
      fio.setAttribute('d', 'M-40 0 L260 0');
      fio.setAttribute('class', 'iris__fio');
      g.append(corpo, fio);
      grupo.append(g);
      laminas.push(g);
    }
  }
  const desenharIris = p => {
    if (!iris) return;
    iris.style.visibility = p > 0.001 ? 'visible' : 'hidden';
    if (p <= 0.001) return;
    const r = Math.pow(1 - p, 1.35) * 128;
    const torcao = p * 0.9;
    laminas.forEach((g, i) => {
      const a = (i / LAMINAS) * Math.PI * 2 + torcao;
      g.setAttribute('transform', `rotate(${(a * 180) / Math.PI}) translate(0 ${r.toFixed(2)})`);
    });
  };

  // ---------- medidas: onde cada seção começa (recalcula no resize e quando as fontes chegam) ----------
  const el = {
    hero: $('[data-hero]'), dentro: $('[data-dentro]'), manifesto: $('.manifesto'),
    destaques: $('.destaques'), planos: $('.planos'), branco: $('[data-branco]'),
    final: $('[data-final]'), espaco: $('.final__espaco'), progresso: $('.global__progresso'),
    heroTexto: $('.hero__texto'), dentroTitulo: $('.dentro__titulo'),
  };
  const videos = $$('.slide video');
  const L = { H: 1, heroFim: 1, dentroIni: 1, dentroFim: 1, gruda: 1, fecha: 1, abre: 1, max: 1, metade: 0.24 };
  const topo = n => n ? n.getBoundingClientRect().top + window.scrollY : 0;
  function medir() {
    const H = window.innerHeight;
    L.H = H;
    L.heroFim = el.hero ? topo(el.hero) + el.hero.offsetHeight : H;
    L.dentroIni = el.dentro ? topo(el.dentro) : H;
    L.dentroFim = el.dentro ? L.dentroIni + el.dentro.offsetHeight - H : H * 2; // o fim de "por dentro" encosta no pé da tela
    L.fecha = L.dentroFim - 0.1 * H;   // a íris começa a fechar
    L.abre = L.dentroFim + 0.75 * H;   // e termina de abrir
    L.max = document.documentElement.scrollHeight - H;
    // quando o título de "por dentro" gruda no alto (antes disso, a câmera fica no centro, longe dele)
    L.gruda = el.dentroTitulo ? topo(el.dentroTitulo) - 110 : L.dentroIni;
    // meia altura da câmera, em fração da tela, para escala 1 (o modelo tem 2,6 de altura; a tela, 2 × 2,68)
    const escalaTela = Math.min(1, (2.68 * window.innerWidth / H) / 2.2);
    L.metade = (2.6 / (4 * 2.68)) * escalaTela;
  }
  medir();
  window.addEventListener('resize', medir);
  document.fonts?.ready.then(medir);
  new ResizeObserver(medir).observe(document.body);

  // ---------- o roteiro da câmera pela rolagem ----------
  const POSES = celular ? {
    frente: { rotY: 0.55, rotX: 0.06, x: 0, telaY: 0.3, escala: 0.9 },
    costas: { rotY: Math.PI - 0.32, rotX: 0.1, x: 0, telaY: 0.3, escala: 0.82 },
    costasFim: { rotY: Math.PI + 0.18, rotX: 0.04, x: 0, telaY: 0.27, escala: 0.82 },
  } : {
    frente: { rotY: 0.55, rotX: 0.06, x: 0, telaY: 0.34, escala: 0.62 },
    costas: { rotY: Math.PI - 0.32, rotX: 0.12, x: -0.44, telaY: 0.6, escala: 0.9 },
    costasFim: { rotY: Math.PI + 0.18, rotX: 0.04, x: -0.44, telaY: 0.59, escala: 0.9 },
  };
  const CHAVES = ['rotY', 'rotX', 'x', 'telaY', 'escala'];
  const alvo = { ...POSES.frente, luz: 1 };

  function roteiro(y, t) {
    const H = L.H;
    // 1) do topo até "por dentro" encostar no alto: vira e mostra as costas
    const vira = suave(faixa(y, H * 0.12, L.dentroIni));
    // 2) enquanto "por dentro" passa: continua virando, bem devagar
    const passa = faixa(y, L.dentroIni, L.dentroFim);
    for (const k of CHAVES) {
      const a = mistura(POSES.frente[k], POSES.costas[k], vira);
      alvo[k] = mistura(a, POSES.costasFim[k], passa);
    }
    // para a esquerda (e para baixo) só depois que o título gruda no alto: assim os dois nunca se cruzam
    const lado = suave(faixa(y, L.gruda - 0.05 * H, L.gruda + 0.3 * H));
    alvo.x = mistura(POSES.frente.x, POSES.costas.x, lado);
    alvo.telaY = mistura(mistura(POSES.frente.telaY, 0.45, vira), alvo.telaY, lado);
    // o texto do hero empurra a câmera para cima: ela nunca fica atrás dele
    if (el.heroTexto) {
      const r = el.heroTexto.getBoundingClientRect();
      // enquanto o texto está na tela; quando ele sai pelo alto, a câmera desce de volta
      if (r.bottom > H * 0.12) alvo.telaY = Math.min(alvo.telaY, r.top / H - L.metade * alvo.escala - 0.025);
    }
    // 3) a íris: fecha até o meio do trecho, fica fechada um instante e reabre
    const meio = (L.fecha + L.abre) / 2;
    const irisP = y < meio ? suave(faixa(y, L.fecha, meio - 0.08 * H)) : 1 - suave(faixa(y, meio + 0.08 * H, L.abre));
    // a câmera recua um pouco enquanto as lâminas fecham sobre ela
    alvo.escala *= 1 - 0.12 * suave(faixa(y, L.fecha, meio));

    // 4) a chamada final: pequena, de frente, presa ao espaço acima do título, balançando de leve
    let ancorada = false;
    if (el.espaco) {
      const r = el.espaco.getBoundingClientRect();
      if (r.top < H && r.bottom > -H * 0.2 && y > meio) {
        ancorada = true;
        alvo.telaY = (r.top + r.height / 2) / H;
        alvo.x = 0; alvo.rotX = 0.16;
        alvo.rotY = 0.5 + (reduzido ? 0 : Math.sin(t * 0.45) * 0.4);
        alvo.escala = celular ? 0.62 : 0.58;
      }
    }
    // visível: do topo até a íris fechar, e de novo na chamada final
    const visivel = y < meio || ancorada;
    return { irisP, visivel, ancorada };
  }

  // ---------- girar com a mão no hero (inércia) ----------
  const giro = { v: 0, ativo: false, ultimoX: 0, ultimoT: 0 };
  const zonaArrasto = $('[data-arrasto]');
  if (zonaArrasto && !reduzido) {
    zonaArrasto.addEventListener('pointerdown', e => {
      if (e.target.closest('a, button, select, input')) return;
      giro.ativo = true; giro.ultimoX = e.clientX; giro.ultimoT = performance.now(); giro.v = 0;
      zonaArrasto.classList.add('is-arrastando');
      zonaArrasto.setPointerCapture?.(e.pointerId);
    });
    zonaArrasto.addEventListener('pointermove', e => {
      if (!giro.ativo) return;
      const agora = performance.now(), dx = e.clientX - giro.ultimoX, dt = Math.max(1, agora - giro.ultimoT);
      const passo = (dx / window.innerWidth) * Math.PI * 1.6;
      estado.arrasto += passo;
      giro.v = (passo / dt) * 1000; // radianos por segundo
      giro.ultimoX = e.clientX; giro.ultimoT = agora;
    });
    const soltar = () => { giro.ativo = false; zonaArrasto.classList.remove('is-arrastando'); };
    zonaArrasto.addEventListener('pointerup', soltar);
    zonaArrasto.addEventListener('pointercancel', soltar);
  }

  // ---------- o laço: um por quadro ----------
  let ultimo = 0, primeiro = true, estavaVisivel = true;
  const quadro = agora => {
    const t = agora / 1000;
    const dt = ultimo ? Math.min(0.05, t - ultimo) : 1 / 60;
    ultimo = t;
    lenis?.raf(agora);
    const y = window.scrollY, H = L.H;

    // barra de leitura
    if (el.progresso) el.progresso.style.transform = `scaleX(${Math.min(1, y / Math.max(1, L.max))})`;

    const { irisP, visivel, ancorada } = roteiro(y, t);
    desenharIris(reduzido ? 0 : irisP);

    // a câmera: chega ao alvo com suavização exponencial; salto grande (ou volta a aparecer) vai direto
    const k = 1 - Math.exp(-dt * (ancorada ? 9 : 3.2));
    const pula = primeiro || reduzido || (visivel && !estavaVisivel) || Math.abs(alvo.telaY - estado.telaY) > 1.2;
    for (const c of CHAVES) estado[c] = pula ? alvo[c] : estado[c] + (alvo[c] - estado[c]) * k;
    if (ancorada) estado.telaY = alvo.telaY; // presa ao texto: sem atraso na vertical
    estado.luz = 1;
    primeiro = false;

    // inércia do giro com a mão; fora do hero, ele volta sozinho para a pose do roteiro
    if (!giro.ativo) {
      estado.arrasto += giro.v * dt;
      giro.v *= Math.exp(-dt * 2.2);
      if (y > L.heroFim * 0.35) {
        // pelo caminho mais curto
        estado.arrasto = Math.atan2(Math.sin(estado.arrasto), Math.cos(estado.arrasto));
        estado.arrasto *= Math.exp(-dt * 2.5);
        giro.v *= Math.exp(-dt * 6);
      }
    }

    if (visivel !== estavaVisivel) { palco.style.visibility = visivel ? 'visible' : 'hidden'; estavaVisivel = visivel; }
    estado.visivel = visivel;

    // o manifesto entra em foco palavra a palavra, só com a íris aberta
    if (manifesto && !manifesto.classList.contains('em-foco') && !reduzido) {
      const r = manifesto.getBoundingClientRect();
      if (r.top < H * 0.72 && irisP < 0.05) {
        manifesto.classList.add('em-foco');
        manifesto.querySelectorAll('.palavra').forEach(p => p.classList.add('em-foco'));
      }
    }

    if (!reduzido) {
      // a moldura dos vídeos cresce e o canto fecha; o vídeo anda por dentro
      if (el.destaques && moldura) {
        const r = el.destaques.getBoundingClientRect();
        const p = suave(faixa(H - r.top, 0, H * 0.75));
        moldura.style.transform = `scale(${0.85 + 0.15 * p})`;
        moldura.style.borderRadius = `${48 - 20 * p}px`;
        const pv = faixa(H - r.top, 0, H + r.height);
        videos.forEach(v => { v.style.transform = `translateY(${(-5 + 10 * pv).toFixed(2)}%)`; });
      }
      // o respiro branco abre num círculo
      if (el.planos && el.branco) {
        const r = el.planos.getBoundingClientRect();
        const p = suave(faixa(H * 0.9 - r.top, 0, H * 0.8));
        el.branco.style.clipPath = p >= 0.999 ? 'none' : `circle(${(p * 75).toFixed(2)}% at 50% 50%)`;
      }
    }
  };

  return { quadro };
}
