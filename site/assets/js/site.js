/* Camer IA — motion layer (Lenis + GSAP ScrollTrigger + CSS 3D) */
(() => {
  /* Always use HTTPS (except when testing on this computer) */
  if (location.protocol === 'http:' && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    location.replace('https://' + location.host + location.pathname + location.search + location.hash);
    return;
  }

  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---------- Fail-safe: never leave content hidden ---------- */
  const showAll = () => $$('[data-reveal], .enter, .hero h1 .line>span').forEach(el => el.classList.add('in'));
  if (reduce || !hasGSAP) { showAll(); }
  setTimeout(() => { $$('.enter, .hero h1 .line>span').forEach(el => el.classList.add('in')); }, 2600);

  /* ---------- Old links (/#termos etc.) now live on their own pages ---------- */
  const legacy = ['privacidade', 'termos', 'cookies', 'reembolso'];
  const oldHash = location.hash.slice(1);
  if (legacy.includes(oldHash) && (location.pathname === '/' || location.pathname.endsWith('index.html'))) location.replace('/' + oldHash + '/');

  /* ---------- Cookie consent: PostHog only measures after "Aceitar" ---------- */
  const KEY = 'camer-cookies';
  const readChoice = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const saveChoice = v => {
    try {
      if (v) localStorage.setItem(KEY, v);
      else localStorage.removeItem(KEY);
    } catch (e) {}
  };
  const applyChoice = v => {
    const ph = window.posthog; if (!ph) return;
    if (v === 'aceito' && ph.opt_in_capturing) ph.opt_in_capturing();
    if (v === 'recusado' && ph.opt_out_capturing) ph.opt_out_capturing();
  };
  const cookieBar = $('.cookie');
  const showBar = () => {
    if (!cookieBar) return;
    cookieBar.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => { cookieBar.classList.add('on'); root.classList.add('cookie-on'); }));
  };
  const hideBar = () => {
    if (!cookieBar) return;
    cookieBar.classList.remove('on'); root.classList.remove('cookie-on');
    setTimeout(() => { cookieBar.hidden = true; }, 700);
  };
  const choice = readChoice();
  if (choice) applyChoice(choice); else setTimeout(showBar, 1400);
  $$('[data-cookies]').forEach(b => b.addEventListener('click', () => { const v = b.dataset.cookies; saveChoice(v); applyChoice(v); hideBar(); }));
  $$('[data-cookies-rever]').forEach(b => b.addEventListener('click', () => {
    saveChoice(null); showBar();
    const first = cookieBar && $('button', cookieBar); if (first) first.focus();
  }));

  /* ---------- Background videos: fade-in, seamless loop, pause off-screen ---------- */
  function fadeLoop(video) {
    let raf = 0, timer = 0, out = false;
    const fadeTo = (target, ms = 600) => {
      cancelAnimationFrame(raf);
      const from = parseFloat(video.style.opacity) || 0, t0 = performance.now();
      const tick = now => { const p = Math.min((now - t0) / ms, 1); video.style.opacity = String(from + (target - from) * p); if (p < 1) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    };
    const start = () => { out = false; const pr = video.play(); if (pr) pr.catch(() => {}); fadeTo(1); };
    if (reduce) { video.removeAttribute('autoplay'); video.pause(); video.style.opacity = '0'; return; }
    video.loop = false; video.muted = true; video.playsInline = true;
    video.addEventListener('loadeddata', start, { once: true });
    video.addEventListener('timeupdate', () => {
      const left = video.duration - video.currentTime;
      if (!out && left > 0 && left <= 0.6) { out = true; fadeTo(0, 550); }
    });
    video.addEventListener('ended', () => {
      cancelAnimationFrame(raf); video.style.opacity = '0';
      clearTimeout(timer); timer = setTimeout(() => { video.currentTime = 0; start(); }, 120);
    });
    if (video.readyState >= 2) start();
  }
  /* Videos further down the page only download when the visitor gets close to them */
  const wake = v => {
    if (!v.hasAttribute('data-lazy')) return;
    v.removeAttribute('data-lazy');
    $$('source[data-src]', v).forEach(s => { s.src = s.dataset.src; s.removeAttribute('data-src'); });
    v.preload = 'auto'; v.load();
  };
  const lazyVids = $$('video[data-lazy]');
  if (!reduce) {
    if ('IntersectionObserver' in window) {
      const lio = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) { wake(e.target); lio.unobserve(e.target); } }), { rootMargin: '800px 0px' });
      lazyVids.forEach(v => lio.observe(v));
    } else lazyVids.forEach(wake);
  }
  const vids = $$('video[data-loop]');
  vids.forEach(fadeLoop);

  /* ---------- Floating WhatsApp steps aside when it would sit on top of a button or link ---------- */
  const wa = $('.wa');
  if (wa && document.elementsFromPoint) {
    let queued = false;
    const check = () => {
      queued = false;
      const r = wa.getBoundingClientRect();
      const pts = [[r.left + r.width / 2, r.top + r.height / 2], [r.left + 6, r.top + 6], [r.right - 6, r.top + 6], [r.left + 6, r.bottom - 6], [r.right - 6, r.bottom - 6]];
      const covers = pts.some(([x, y]) => document.elementsFromPoint(x, y).some(el => el !== wa && !wa.contains(el) && !el.closest('.cookie') && el.closest('a, button, summary, input, select, textarea')));
      wa.classList.toggle('away', covers);
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(check); } };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    setTimeout(check, 600);
  }
  if ('IntersectionObserver' in window && !reduce) {
    const vio = new IntersectionObserver(entries => entries.forEach(e => {
      const v = e.target;
      if (e.isIntersecting) { if (v.readyState >= 2 && v.paused && parseFloat(v.style.opacity) > 0) v.play().catch(() => {}); }
      else if (!v.paused) v.pause();
    }), { rootMargin: '200px 0px' });
    vids.forEach(v => vio.observe(v));
  }

  /* ---------- Scroll-scrub opening: the video follows the scroll ---------- */
  const scrub = $('.scrub');
  if (scrub) {
    const v = $('.scrub-video', scrub);
    const chapters = $$('.chapter', scrub);
    const bar = $('.scrub-progress b', scrub);
    // [start, end] windows of scroll progress where each chapter is visible
    const windows = [[-1, 0.2], [0.27, 0.47], [0.54, 0.74], [0.82, 2]];
    const FADE = 0.06;
    let dur = 0, target = 0, shown = 0, raf = 0, top = 0, height = 1;
    const measure = () => { const r = scrub.getBoundingClientRect(); top = r.top + scrollY; height = Math.max(1, scrub.offsetHeight - innerHeight); };
    const keepPaused = () => { if (!v.paused) v.pause(); };
    v.muted = true; v.playsInline = true; v.pause();
    v.addEventListener('play', keepPaused);
    // Download the whole optimized file first so every seek is local and instant
    const pick = matchMedia('(max-width: 700px)').matches ? v.dataset.srcMobile : v.dataset.src;
    if (pick && window.fetch && window.URL) {
      fetch(pick).then(r => r.blob()).then(b => { v.src = URL.createObjectURL(b); }).catch(() => { v.src = pick; });
    } else if (pick) v.src = pick;
    v.addEventListener('loadedmetadata', () => { dur = v.duration || 0; tick(); });
    v.addEventListener('loadeddata', () => { scrub.classList.add('ready'); keepPaused(); });
    const loop = () => {
      raf = 0;
      shown += (target - shown) * 0.5;               // light damping (page scroll is already smoothed)
      if (Math.abs(target - shown) < 0.004) shown = target;
      if (dur && !v.seeking && Math.abs(v.currentTime - shown) > 0.012) v.currentTime = shown;
      if (shown !== target) raf = requestAnimationFrame(loop);
    };
    const tick = () => {
      const p = clamp((scrollY - top) / height, 0, 1);
      if (bar) bar.style.transform = `scaleX(${p.toFixed(4)})`;
      target = dur ? p * (dur - 0.05) : 0;
      if (!raf) raf = requestAnimationFrame(loop);
      chapters.forEach((ch, i) => {
        const [a, b] = windows[i] || [2, 2];
        const inA = clamp((p - a) / FADE, 0, 1), outB = clamp((b - p) / FADE, 0, 1);
        const o = Math.min(inA, outB);
        ch.style.opacity = o.toFixed(3);
        ch.style.visibility = o < 0.01 ? 'hidden' : 'visible';
        if (!reduce) ch.style.transform = `translateY(${((1 - inA) * 40 - (1 - outB) * 40).toFixed(1)}px)`;
      });
    };
    function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
    measure(); tick();
    addEventListener('scroll', tick, { passive: true });
    addEventListener('resize', () => { measure(); tick(); });
    addEventListener('load', () => { measure(); tick(); });
  }

  /* ---------- Mobile menu ---------- */
  const burger = $('.burger');
  const setMenu = open => {
    root.classList.toggle('menu-open', open);
    burger && burger.setAttribute('aria-expanded', String(open));
    const sheet = $('.sheet'); if (sheet) sheet.setAttribute('aria-hidden', String(!open));
    if (window.__lenis) open ? window.__lenis.stop() : window.__lenis.start();
  };
  burger && burger.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
  $$('.sheet a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  addEventListener('resize', () => { if (innerWidth > 900) setMenu(false); });

  /* ---------- FAQ: smooth open/close ---------- */
  $$('.faq details').forEach(d => {
    const sum = $('summary', d), ans = $('.ans', d);
    sum.addEventListener('click', e => {
      if (reduce || !ans.animate) return;
      e.preventDefault();
      if (d.open) {
        const h = ans.offsetHeight;
        ans.animate([{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 380, easing: 'cubic-bezier(.4,0,.2,1)' }).onfinish = () => { d.open = false; };
      } else {
        d.open = true; const h = ans.offsetHeight;
        ans.animate([{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.16,1,.3,1)' });
      }
    });
  });

  /* ---------- Pointer tilt (desktop only) ---------- */
  if (fine && !reduce) {
    $$('[data-tilt]').forEach(el => {
      const max = parseFloat(el.dataset.tilt) || 7;
      let raf = 0, tx = 0, ty = 0, cx = 0, cy = 0, active = false;
      const loop = () => {
        cx += (tx - cx) * 0.12; cy += (ty - cy) * 0.12;
        el.style.transform = `rotateX(${cy.toFixed(3)}deg) rotateY(${cx.toFixed(3)}deg)`;
        if (active || Math.abs(tx - cx) > 0.01 || Math.abs(ty - cy) > 0.01) raf = requestAnimationFrame(loop); else raf = 0;
      };
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        tx = (px - 0.5) * 2 * max; ty = -(py - 0.5) * 2 * max;
        el.style.setProperty('--gx', (px * 100).toFixed(1) + '%'); el.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
        active = true; if (!raf) raf = requestAnimationFrame(loop);
      });
      el.addEventListener('pointerleave', () => { tx = 0; ty = 0; active = false; if (!raf) raf = requestAnimationFrame(loop); });
    });
  }

  if (reduce || !hasGSAP) {
    // Static ring layout so the CTA still reads
    layoutRing(false);
    return;
  }

  /* ---------- Smooth scroll ---------- */
  gsap.registerPlugin(ScrollTrigger);
  let lenis = null;
  if (typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const id = a.getAttribute('href'); if (id.length < 2) return;
      const t = $(id); if (!t) return; e.preventDefault(); lenis.scrollTo(t, { offset: -20 });
    }));
  }

  /* ---------- Entrance choreography ---------- */
  const seq = [...$$('.nav.enter'), ...$$('[data-enter]')].sort((a, b) => (+a.dataset.enter || 0) - (+b.dataset.enter || 0));
  const lines = $$('.hero h1 .line>span');
  requestAnimationFrame(() => requestAnimationFrame(() => {
    seq.forEach((el, i) => setTimeout(() => el.classList.add('in'), 120 + i * 130));
    lines.forEach((el, i) => setTimeout(() => el.classList.add('in'), 320 + i * 120));
  }));

  /* ---------- Reveal on scroll ---------- */
  const rio = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { const d = +e.target.dataset.delay || 0; setTimeout(() => e.target.classList.add('in'), d); rio.unobserve(e.target); }
  }), { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
  $$('[data-reveal]').forEach(el => rio.observe(el));

  /* ---------- Progress bar + nav hide on scroll down ---------- */
  const bar = $('.progress'), nav = $('.nav');
  let lastY = scrollY;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: self => {
      if (bar) bar.style.transform = `scaleX(${self.progress.toFixed(4)})`;
      const y = self.scroll();
      if (nav && !root.classList.contains('menu-open')) nav.classList.toggle('is-hidden', y > innerHeight * 0.8 && y > lastY + 2);
      if (y < lastY - 2 && nav) nav.classList.remove('is-hidden');
      lastY = y;
    }
  });

  const mm = gsap.matchMedia();

  /* ---------- HERO: the screen tilts back into 3D as you scroll ---------- */
  const hero = $('.hero');
  if (hero) {
    const stage = $('.hero-stage', hero), content = $('.hero-content', hero), meta = $('.hero-meta', hero);
    const tl = gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.6 } });
    tl.to(stage, { rotateX: 16, scale: 0.84, y: () => innerHeight * 0.12, '--edge': '14%', '--fade': '55%', ease: 'none' }, 0)
      .to(content, { y: () => -innerHeight * 0.18, opacity: 0, ease: 'none' }, 0)
      .to(meta, { opacity: 0, y: -40, ease: 'none' }, 0)
      .to($('.hero-stage .vid', hero), { scale: 1.12, ease: 'none' }, 0);
  }

  /* ---------- Inner page hero: parallax + depth ---------- */
  $$('.phero').forEach(ph => {
    const media = $$('.vid, .vid-poster', ph), inner = $('.wrap', ph);
    gsap.to(media, { yPercent: 18, scale: 1.08, ease: 'none', scrollTrigger: { trigger: ph, start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to(inner, { y: -80, opacity: 0, ease: 'none', scrollTrigger: { trigger: ph, start: 'top top', end: 'bottom top', scrub: true } });
  });

  /* ---------- Manifesto: words light up as you read ---------- */
  $$('.manifesto [data-words]').forEach(p => {
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(tok => {
            if (!tok) return;
            if (/^\s+$/.test(tok)) frag.appendChild(document.createTextNode(tok));
            else { const s = document.createElement('span'); s.className = 'w'; s.textContent = tok; frag.appendChild(s); }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(p);
    const words = $$('.w', p);
    ScrollTrigger.create({
      trigger: p, start: 'top 82%', end: 'bottom 42%', scrub: true,
      onUpdate: self => {
        const n = words.length * self.progress;
        words.forEach((w, i) => { w.style.opacity = (0.14 + 0.86 * Math.max(0, Math.min(1, n - i))).toFixed(3); });
      }
    });
  });

  /* ---------- Scroll-driven 3D entries ---------- */
  mm.add('(min-width: 901px)', () => {
    $$('[data-scroll3d]').forEach(el => {
      const side = el.dataset.scroll3d;
      const ry = side === 'left' ? 22 : side === 'right' ? -22 : 0;
      gsap.fromTo(el, { rotateY: ry, rotateX: 14, z: -260, opacity: 0.2 },
        { rotateY: 0, rotateX: 0, z: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 98%', end: 'top 38%', scrub: 0.8 } });
    });
  });
  mm.add('(max-width: 900px)', () => {
    $$('[data-scroll3d]').forEach(el => {
      gsap.fromTo(el, { rotateX: 18, z: -120, opacity: 0.3 },
        { rotateX: 0, z: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 100%', end: 'top 55%', scrub: 0.6 } });
    });
  });
  $$('[data-rise3d]').forEach((el, i) => {
    gsap.fromTo(el, { rotateX: 32, y: 80, z: -140, opacity: 0 },
      { rotateX: 0, y: 0, z: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 100%', end: 'top 62%', scrub: 0.7 } });
  });

  /* ---------- Depth tunnel: fly through glass panels in Z ---------- */
  const tunnel = $('.tunnel');
  if (tunnel) {
    const panels = $$('.tpanel', tunnel), bars = $$('.tunnel-progress b', tunnel);
    const GAP = 1500;
    const xs = [-1, 1, -1, 1];
    const place = p => {
      const camZ = p * (panels.length - 1) * GAP + 300;
      const vw = innerWidth, spread = vw < 700 ? 0 : Math.min(vw * 0.17, 260);
      panels.forEach((el, i) => {
        const z = -i * GAP + camZ - 300;           // 0 = in focus, negative = far away
        const x = xs[i % 4] * spread * Math.min(1, Math.max(0, -z / GAP + 0.25));
        const op = z < -2600 ? 0 : z < -1400 ? (z + 2600) / 1200 : z < 260 ? 1 : Math.max(0, 1 - (z - 260) / 420);
        const blur = z < -200 ? Math.min(8, (-z - 200) / 260) : z > 120 ? Math.min(10, (z - 120) / 40) : 0;
        el.style.transform = `translate3d(calc(-50% + ${x.toFixed(1)}px), -50%, ${z.toFixed(1)}px) rotateY(${(xs[i % 4] * -Math.min(14, Math.max(0, -z / 140))).toFixed(2)}deg)`;
        el.style.opacity = op.toFixed(3);
        el.style.filter = blur > 0.2 ? `blur(${blur.toFixed(2)}px)` : 'none';
        el.style.visibility = op < 0.01 ? 'hidden' : 'visible';
      });
      const seg = 1 / (panels.length - 1 || 1);
      bars.forEach((b, i) => { b.style.transform = `scaleX(${Math.max(0, Math.min(1, (p - (i - 1) * seg) / seg)).toFixed(3)})`; });
    };
    place(0);
    ScrollTrigger.create({ trigger: tunnel, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: s => place(s.progress) });
    addEventListener('resize', () => place(ScrollTrigger.getAll().find(t => t.trigger === tunnel)?.progress || 0));
  }

  /* ---------- Stacking steps ---------- */
  const steps = $$('.step');
  steps.forEach((st, i) => {
    const next = steps[i + 1]; if (!next) return;
    gsap.to(st, {
      scale: 0.93 + i * 0.015, filter: 'brightness(.6)', rotateX: -5, ease: 'none',
      scrollTrigger: { trigger: next, start: 'top 65%', end: () => 'top ' + (96 + (i + 1) * 18) + 'px', scrub: true }
    });
  });

  /* ---------- 3D text ring ---------- */
  layoutRing(true);

  /* Recalculate after media/fonts settle */
  addEventListener('load', () => ScrollTrigger.refresh());
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());

  function layoutRing(animate) {
    const ring = $('.ring'); if (!ring) return;
    const items = $$('span', ring), n = items.length;
    const size = () => Math.max(260, Math.min(innerWidth * 0.46, 620));
    const set = () => {
      const R = size();
      items.forEach((s, i) => {
        const a = (360 / n) * i;
        s.style.transform = `translate(-50%,-50%) rotateY(${a}deg) translateZ(${R}px)`;
      });
    };
    set(); addEventListener('resize', set);
    if (!animate || !window.gsap) { ring.style.transform = 'rotateX(-14deg)'; return; }
    const state = { spin: 0, scroll: 0 };
    gsap.ticker.add((t, dt) => { state.spin += dt * 0.006; ring.style.transform = `rotateX(-14deg) rotateZ(-4deg) rotateY(${(state.spin + state.scroll).toFixed(2)}deg)`; });
    ScrollTrigger.create({ trigger: '.ringcta', start: 'top bottom', end: 'bottom top', scrub: true, onUpdate: s => { state.scroll = s.progress * -160; } });
  }
})();
