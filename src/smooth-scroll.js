// Rolagem suave com atraso (Lenis) e blur leve proporcional à velocidade da rolagem.
// Desligado com movimento reduzido: a rolagem volta a ser a nativa e nada desfoca.
import Lenis from './vendor/lenis.mjs';
import { prefersReducedMotion } from './dom.js';

const BLUR_TARGETS = '.hero__name, .hero__art, .intro__text, .fan, .works__title, .works__stage, .services__body, .process__title, .panel__art, .faq__title, .cta__title, .footer__name';
const MAX_BLUR = 3.5;
const BLUR_PER_VELOCITY = 0.07;

function initScrollBlur(lenis) {
  const visible = new Set();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) visible.add(e.target);
      else { visible.delete(e.target); e.target.style.filter = ''; }
    });
  });
  document.querySelectorAll(BLUR_TARGETS).forEach((n) => io.observe(n));
  let current = 0;
  lenis.on('scroll', ({ velocity }) => {
    const next = Math.min(MAX_BLUR, Math.abs(velocity) * BLUR_PER_VELOCITY);
    if (Math.abs(next - current) < 0.15 && next > 0.05) return;
    current = next < 0.15 ? 0 : next;
    const value = current ? `blur(${current.toFixed(2)}px)` : '';
    visible.forEach((n) => { n.style.filter = value; });
  });
}

/** @returns {Lenis | null} */
export function initSmoothScroll() {
  if (prefersReducedMotion()) return null;
  const lenis = new Lenis({ lerp: 0.075, wheelMultiplier: 0.95, smoothWheel: true, anchors: { offset: 0 } });
  const raf = (time) => { lenis.raf(time); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
  initScrollBlur(lenis);
  return lenis;
}
