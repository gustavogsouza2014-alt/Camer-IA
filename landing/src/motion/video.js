// Vídeos de fundo (data-video): só carregam e tocam quando chegam perto da tela, e param quando saem.
// Com movimento reduzido, ficam parados no primeiro quadro (o poster).
import { reduzido } from './rolagem.js';

export function iniciarVideos() {
  const videos = document.querySelectorAll('video[data-video]');
  if (!videos.length || reduzido || !('IntersectionObserver' in window)) return;
  const obs = new IntersectionObserver(entradas => {
    for (const e of entradas) {
      const v = e.target;
      if (e.isIntersecting) {
        if (v.preload !== 'auto') { v.preload = 'auto'; v.load(); }
        const p = v.play();
        if (p && p.catch) p.catch(() => {});
      } else if (!v.paused) v.pause();
    }
  }, { rootMargin: '300px 0px' });
  videos.forEach(v => obs.observe(v));
}
