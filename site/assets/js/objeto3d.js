// Páginas internas: o objeto 3D (imagem) gira e sobe um pouco com a rolagem. Com movimento reduzido, fica parado.
const imgs = [...document.querySelectorAll('[data-gira]')];
if (imgs.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const estado = imgs.map(el => ({ el, lado: Number(el.dataset.gira) || 1, p: null }));
  let ultimo = 0;
  const quadro = agora => {
    const dt = ultimo ? Math.min(0.05, (agora - ultimo) / 1000) : 1 / 60;
    ultimo = agora;
    const vh = innerHeight;
    for (const s of estado) {
      const r = s.el.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) continue;
      const alvo = Math.max(-1, Math.min(1, (vh / 2 - (r.top + r.height / 2)) / vh));
      s.p = s.p === null ? alvo : alvo + (s.p - alvo) * Math.exp(-9 * dt);
      s.el.style.transform = `translate3d(0, ${(s.p * -6).toFixed(2)}%, 0) rotate(${(s.p * 8 * s.lado).toFixed(2)}deg) scale(${(1.06 - Math.abs(s.p) * 0.08).toFixed(3)})`;
    }
    requestAnimationFrame(quadro);
  };
  requestAnimationFrame(quadro);
}
