// Prévia flutuante dos "Outros projetos" que acompanha o ponteiro (somente desktop com mouse).
import { prefersReducedMotion } from './dom.js';

export function initPreview() {
  const preview = document.querySelector('[data-preview]');
  const img = document.querySelector('[data-preview-img]');
  const list = document.querySelector('[data-outros]');
  if (!preview || !img || !list || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  const ease = prefersReducedMotion() ? 1 : 0.18;
  const pos = { x: 0, y: 0 };
  const goal = { x: 0, y: 0 };
  let frame = 0;

  const tick = () => {
    pos.x += (goal.x - pos.x) * ease;
    pos.y += (goal.y - pos.y) * ease;
    preview.style.setProperty('--x', `${pos.x.toFixed(1)}px`);
    preview.style.setProperty('--y', `${pos.y.toFixed(1)}px`);
    frame = Math.abs(goal.x - pos.x) + Math.abs(goal.y - pos.y) > 0.5 ? requestAnimationFrame(tick) : 0;
  };

  list.addEventListener('pointermove', (event) => {
    goal.x = event.clientX + 24;
    goal.y = event.clientY - preview.offsetHeight / 2;
    if (!frame) frame = requestAnimationFrame(tick);
  });
  list.addEventListener('pointerover', (event) => {
    const link = event.target.closest('[data-preview-src]');
    if (!link) { preview.classList.remove('is-visible'); return; }
    const src = link.getAttribute('data-preview-src');
    if (img.getAttribute('src') !== src) img.setAttribute('src', src);
    if (!preview.classList.contains('is-visible')) { pos.x = goal.x = event.clientX + 24; pos.y = goal.y = event.clientY - 100; }
    preview.classList.add('is-visible');
  });
  list.addEventListener('pointerleave', () => preview.classList.remove('is-visible'));
}
