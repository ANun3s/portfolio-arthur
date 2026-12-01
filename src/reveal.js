// Revela elementos ao entrar na tela, com pequeno escalonamento entre irmãos.
import { prefersReducedMotion } from './dom.js';

const SELECTOR = '[data-reveal], [data-split], .work__frame, .other__thumb';
const STAGGER_MS = 90;

function assignStagger(nodes) {
  const groups = new Map();
  for (const node of nodes) {
    const parent = node.parentElement;
    const index = groups.get(parent) ?? 0;
    if (!node.style.getPropertyValue('--delay')) node.style.setProperty('--delay', `${index * STAGGER_MS}ms`);
    groups.set(parent, index + 1);
  }
}

export function initReveal() {
  const nodes = [...document.querySelectorAll(SELECTOR)];
  if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
    nodes.forEach((n) => n.classList.add('is-in'));
    return;
  }
  assignStagger(nodes);
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-in');
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  nodes.forEach((n) => observer.observe(n));
}
