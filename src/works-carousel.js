// Texto da seção de projetos: título gigante, contador e detalhes do projeto ativo.
// O carrossel em perspectiva (ilha React) avisa a troca pelo evento WORKS_EVENT.
import { el, externalLink, prefersReducedMotion } from './dom.js';
import { WORKS_EVENT } from './works-slides.js';

function infoFor(slide, index, total) {
  const links = el('div', { className: 'works__meta' }, [el('span', { className: 'works__stack', text: slide.stack.join(' · ') })]);
  if (slide.codigoPrivado) links.append(el('span', { className: 'badge-private', text: 'Código privado' }));
  else if (slide.repositorio) links.append(externalLink(slide.repositorio, 'Repositório ↗', 'btn btn--solid btn--sm'));
  if (slide.site) links.append(externalLink(slide.site, 'Ver site ↗', 'btn btn--ghost btn--sm'));
  const left = el('div', {}, [
    el('p', { className: 'label works__category', text: slide.categoria }),
    el('p', { className: 'works__summary', text: slide.resumo }),
    links,
    slide.aviso ? el('p', { className: 'works__notice', text: slide.aviso }) : null,
  ]);
  const numbers = el('dl', { className: 'works__numbers' }, slide.numeros.map((n) => el('div', {}, [
    el('dt', { text: n.legenda }), el('dd', { text: n.valor }),
  ])));
  return [left, numbers, el('p', { className: 'visually-hidden', attrs: { 'aria-live': 'polite' }, text: `${slide.nome}, ${index + 1} de ${total}` })];
}

/** @param {Array<Record<string, any>>} slides */
export function initWorksInfo(slides) {
  const title = document.querySelector('[data-works-title]');
  const info = document.querySelector('[data-works-info]');
  const current = document.querySelector('[data-works-current]');
  const total = document.querySelector('[data-works-total]');
  if (!title || !info || !slides.length) return;
  if (total) total.textContent = String(slides.length);
  const reduced = prefersReducedMotion();
  let shown = -1;

  const swapTitle = (text) => {
    const next = el('span', { className: 'swap', text });
    const prev = title.querySelector('.swap');
    if (!prev || reduced) { title.replaceChildren(next); return; }
    prev.classList.add('is-out');
    next.classList.add('is-out');
    setTimeout(() => {
      title.replaceChildren(next);
      requestAnimationFrame(() => requestAnimationFrame(() => next.classList.remove('is-out')));
    }, 220);
  };

  const show = (index) => {
    if (index === shown) return;
    const first = shown < 0;
    shown = index;
    const slide = slides[index];
    swapTitle(slide.nome);
    if (current) current.textContent = String(index + 1);
    const apply = () => { info.replaceChildren(...infoFor(slide, index, slides.length)); info.classList.remove('is-swapping'); };
    if (first || reduced) apply();
    else { info.classList.add('is-swapping'); setTimeout(apply, 260); }
  };

  document.addEventListener(WORKS_EVENT, (event) => show(event.detail.index));
  show(0);
}
