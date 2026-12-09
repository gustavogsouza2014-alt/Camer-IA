// Coreografia da rolagem (GSAP + ScrollTrigger + Lenis). Só transform e opacity no HTML;
// o objeto 3D muda pelo `estado` de scene.js.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

export function iniciarCoreografia({ estado, reduzido, celular, palco }) {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];

  // rolagem suave (desligada com movimento reduzido)
  let lenis = null;
  if (!reduzido) {
    lenis = new Lenis({ lerp: 0.09, anchors: { offset: -60 } });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // barra de leitura no alto da nav
  gsap.to('.global__progresso', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });

  // o manifesto: cada palavra num span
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
  }

  // o seletor de curso (vale com ou sem movimento)
  const cursos = {
    imagens: { texto: 'A criar imagens com inteligência artificial, do zero.', link: '/imagens', rotulo: 'Ver o curso de Imagens' },
    videos: { texto: 'A criar vídeos com inteligência artificial, do zero.', link: '/videos', rotulo: 'Ver o curso de Vídeos' },
  };
  const seletor = $('[data-seletor]');
  seletor?.addEventListener('change', () => {
    const c = cursos[seletor.value];
    $('[data-curso-texto]').textContent = c.texto;
    const l = $('[data-curso-link]'); l.href = c.link; l.textContent = c.rotulo;
  });

  // destaques: troca de slide, vídeo só no ativo e na tela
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
  new IntersectionObserver(([e]) => {
    naTela = e.isIntersecting; tocar();
    clearInterval(auto);
    if (naTela && !reduzido) auto = setInterval(() => ir(atual + 1), 7000);
  }, { threshold: 0.35 }).observe($('[data-moldura]'));

  function visibilidade() {
  // o palco só desenha onde o objeto aparece: hero, "por dentro" e a chamada final
  const mostrar = v => { estado.visivel = v; palco.style.visibility = v ? 'visible' : 'hidden'; };
  let noTopo = true, noFinal = false, guardado = null;
  const atualizar = () => mostrar(noTopo || noFinal);
  ScrollTrigger.create({ trigger: '.dentro', start: 'top top', endTrigger: '.dentro', end: () => reduzido ? 'bottom top' : '+=300%', onLeave: () => { noTopo = false; atualizar(); }, onEnterBack: () => { noTopo = true; atualizar(); } });

  const final = $('[data-final]');
  const espaco = $('.final__espaco');
  ScrollTrigger.create({
    trigger: final, start: 'top bottom', end: 'bottom top',
    onToggle: s => {
      noFinal = s.isActive;
      if (noFinal) { guardado = { ...estado }; estado.ancora = espaco; estado.explode = 0; estado.escala = 0.5; estado.z = 0; estado.x = 0; estado.rotX = 0.18; estado.giro = reduzido ? 0 : 0.35; estado.luz = 1; }
      else if (guardado) { const { visivel, ...resto } = guardado; Object.assign(estado, resto); guardado = null; }
      atualizar();
    },
  });
  }

  if (reduzido) {
    // tudo no estado final, sem pin, sem scrub
    estado.luz = 1;
    document.documentElement.classList.add('reduzido');
    visibilidade();
    return;
  }

  // ---- 1. entrada do hero: a luz acende, o nome sobe, o título linha a linha ----
  const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
  intro.to(estado, { luz: 1, duration: 1.6, ease: 'power2.inOut' }, 0)
    .from('.hero__nome', { y: 24, opacity: 0, duration: 1.1 }, 0.5)
    .from('.hero__titulo .linha > span', { yPercent: 110, duration: 1.2, stagger: 0.08 }, 0.7)
    .from('.hero__sub, .hero__compra', { y: 18, opacity: 0, duration: 1, stagger: 0.08 }, 1);

  // ---- 2. hero preso (200vh): o objeto dá a volta, a lente enche a tela e ele recua, de lado, para a próxima seção ----
  // fromTo em tudo: os valores não dependem da ordem em que as animações rodam
  const lado = { x: celular ? 0 : -0.7, rotY: Math.PI * 2 - 0.7, rotX: 0.28, escala: celular ? 0.8 : 0.92 };
  gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=200%', pin: true, scrub: 1 } })
    .fromTo(estado, { rotY: -0.42, rotX: 0.12, telaY: 0.33, escala: 0.78, x: 0 }, { rotY: Math.PI * 2, rotX: 0, telaY: 0.5, escala: 1, ease: 'power1.inOut', duration: 0.55 }, 0)
    .fromTo(estado, { z: 0 }, { z: 7.2, ease: 'power2.in', duration: 0.45, immediateRender: false }, 0.1)
    .fromTo('.hero__texto', { opacity: 1, filter: 'blur(0px)', y: 0 }, { opacity: 0, filter: 'blur(14px)', y: -40, ease: 'power1.in', duration: 0.3 }, 0)
    .fromTo(estado, { z: 7.2 }, { z: 0, ease: 'power2.out', duration: 0.4, immediateRender: false }, 0.6)
    .fromTo(estado, { x: 0, rotY: Math.PI * 2, rotX: 0, escala: 1 }, { ...lado, ease: 'power2.out', duration: 0.4, immediateRender: false }, 0.6);

  // ---- 3. "por dentro" (300vh): o objeto se abre em 3 camadas, um painel de vidro para cada uma ----
  const contar = el => {
    const fim = Number(el.dataset.conta), o = { v: 0 };
    return gsap.to(o, { v: fim, duration: 0.1, ease: 'power1.out', onUpdate: () => { el.textContent = Math.round(o.v); } });
  };
  const paineis = $$('[data-painel]');
  const td = gsap.timeline({ scrollTrigger: { trigger: '.dentro', start: 'top top', end: '+=300%', pin: true, scrub: 1 } });
  if (celular) td.fromTo(estado, { telaY: 0.5 }, { telaY: 0.42, duration: 0.1 }, 0);
  td.fromTo(estado, { explode: 0 }, { explode: 1, ease: 'power2.inOut', duration: 0.4 }, 0.05);
  paineis.forEach((p, i) => {
    const em = 0.15 + i * 0.17;
    td.to(p, { opacity: 1, y: 0, duration: 0.12, ease: 'power3.out' }, em);
    td.add(contar(p.querySelector('[data-conta]')), em);
    if (celular && i < paineis.length - 1) td.to(p, { opacity: 0, y: -16, duration: 0.08 }, em + 0.18);
  });
  td.fromTo(estado, { explode: 1 }, { explode: 0, ease: 'power2.inOut', duration: 0.18, immediateRender: false }, 0.76)
    .to('.dentro__paineis', { opacity: 0, duration: 0.1 }, 0.88)
    .fromTo(estado, { luz: 1 }, { luz: 0, duration: 0.1, immediateRender: false }, 0.9);

  // ---- 4. manifesto: as palavras acendem ----
  const palavras = $$('.manifesto .palavra');
  const tm = gsap.timeline({ scrollTrigger: { trigger: '.manifesto', start: 'top 70%', end: 'bottom 75%', scrub: 1 } });
  palavras.forEach((p, i) => tm.to(p, { color: p.closest('em') ? '#FF422A' : '#F5F5F7', duration: 1, ease: 'none' }, i * 0.5));

  // ---- 5. moldura de cinema: cresce e o canto fecha; o vídeo anda por dentro ----
  gsap.to('[data-moldura]', { scale: 1, borderRadius: 28, ease: 'none', scrollTrigger: { trigger: '.destaques', start: 'top bottom', end: 'top 25%', scrub: 1 } });
  gsap.fromTo('.slide video', { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: '.destaques', start: 'top bottom', end: 'bottom top', scrub: true } });

  // ---- 6. blocos dos recursos: sobem em sequência; inclinam com o mouse ----
  gsap.from('.recursos .titulo-secao', { y: 40, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.recursos', start: 'top 75%' } });
  gsap.from('[data-bloco]', { y: 60, opacity: 0, duration: 1.1, ease: 'power3.out', stagger: 0.08, scrollTrigger: { trigger: '.recursos__grade', start: 'top 80%' } });
  if (matchMedia('(hover: hover)').matches) {
    $$('[data-bloco]').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(b, { rotateY: x * 8, rotateX: -y * 8, duration: 0.6, ease: 'power3.out' });
      });
      b.addEventListener('pointerleave', () => gsap.to(b, { rotateX: 0, rotateY: 0, duration: 0.8, ease: 'expo.out' }));
    });
  }

  // ---- 7. painel de comparação ----
  gsap.from('[data-painel-comparar]', { y: 80, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.comparar', start: 'top 80%' } });

  // ---- 8. o respiro branco abre num círculo ----
  gsap.to('[data-branco]', { clipPath: 'circle(75% at 50% 50%)', ease: 'none', scrollTrigger: { trigger: '.planos', start: 'top 85%', end: 'top 5%', scrub: 1 } });

  // ---- 9. chamada final ----
  gsap.from('.final [data-sobe]', { y: 40, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: '.final__titulo', start: 'top 85%' } });

  visibilidade();

  // as fontes mudam medidas: recalcula depois que chegam
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}
