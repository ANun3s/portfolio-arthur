// Carrossel curvo dos projetos: arrastar, deslizar, setas do teclado e botões.
// Enter abre o link do projeto central. Título, contador e detalhes acompanham o slide ativo.
import { el, externalLink, prefersReducedMotion } from './dom.js';

const DRAG_THRESHOLD = 50;

/** Converte destaques e outros projetos em slides com o mesmo formato. */
export function buildSlides(destaques, outros) {
  const principais = destaques.map((p) => ({
    nome: p.nome, categoria: p.categoria, resumo: p.resumo, stack: p.stack, numeros: p.numeros ?? [],
    imagem: p.imagens?.principal, codigoPrivado: p.codigoPrivado, repositorio: p.repositorio, site: p.site, aviso: p.aviso,
  }));
  const extras = outros.map((p) => ({
    nome: p.nome, categoria: 'Outro projeto', resumo: p.descricao, stack: p.stack, numeros: [],
    imagem: p.imagem ? { src: p.imagem, alt: `Página inicial do projeto ${p.nome}` } : null,
    codigoPrivado: false, repositorio: p.repositorio, site: p.site, aviso: '',
  }));
  return [...principais, ...extras];
}

function slideCard(slide) {
  const inner = slide.imagem
    ? el('img', { attrs: { src: slide.imagem.src, alt: slide.imagem.alt ?? '', loading: 'lazy', decoding: 'async', draggable: 'false' } })
    : el('span', { className: 'slide__empty' }, [el('span', { text: slide.nome })]);
  return el('div', { className: 'slide__card' }, [inner]);
}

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
  return [left, numbers, el('p', { className: 'visually-hidden', text: `${slide.nome}, ${index + 1} de ${total}` })];
}

/**
 * @param {ReturnType<typeof buildSlides>} slides
 */
export function initWorksCarousel(slides) {
  const stage = document.querySelector('[data-works-stage]');
  const track = document.querySelector('[data-works-track]');
  const title = document.querySelector('[data-works-title]');
  const info = document.querySelector('[data-works-info]');
  const current = document.querySelector('[data-works-current]');
  const total = document.querySelector('[data-works-total]');
  if (!stage || !track || !title || !info || !slides.length) return;

  const reduced = prefersReducedMotion();
  const nodes = slides.map((slide, i) => {
    const node = el('div', { className: 'slide', attrs: { 'data-index': String(i), 'aria-hidden': 'true' } }, [slideCard(slide)]);
    track.append(node);
    return node;
  });
  if (total) total.textContent = String(slides.length);

  let index = 0;
  let dragOffset = 0;

  const layout = () => {
    nodes.forEach((node, i) => {
      let o = i - index + dragOffset;
      const n = slides.length;
      if (o > n / 2) o -= n;
      if (o < -n / 2) o += n;
      node.style.setProperty('--o', o.toFixed(3));
      node.style.setProperty('--a', Math.abs(o).toFixed(3));
      node.style.zIndex = String(100 - Math.round(Math.abs(o) * 10));
      node.style.visibility = Math.abs(o) > 2.5 ? 'hidden' : 'visible';
    });
  };

  const swapTitle = (text) => {
    const next = el('span', { className: 'swap', text });
    const prev = title.querySelector('.swap');
    if (!prev || reduced) { title.replaceChildren(next); return; }
    prev.classList.add('is-out');
    next.classList.add('is-out');
    setTimeout(() => {
      title.replaceChildren(next);
      requestAnimationFrame(() => requestAnimationFrame(() => next.classList.remove('is-out')));
    }, 260);
  };

  const render = (first = false) => {
    const slide = slides[index];
    swapTitle(slide.nome);
    if (current) current.textContent = String(index + 1);
    const apply = () => { info.replaceChildren(...infoFor(slide, index, slides.length)); info.classList.remove('is-swapping'); };
    if (first || reduced) apply();
    else { info.classList.add('is-swapping'); setTimeout(apply, 300); }
    layout();
  };

  const go = (next) => {
    index = (next + slides.length) % slides.length;
    render();
  };

  document.querySelector('[data-works-prev]')?.addEventListener('click', () => go(index - 1));
  document.querySelector('[data-works-next]')?.addEventListener('click', () => go(index + 1));
  stage.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') { event.preventDefault(); go(index + 1); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); go(index - 1); }
    if (event.key === 'Enter' && event.target === stage) {
      const url = slides[index].site || slides[index].repositorio;
      if (url) window.open(url, '_blank', 'noopener');
    }
  });

  // Arrastar com mouse, toque ou caneta.
  let startX = 0;
  let pointerId = null;
  let moved = false;
  stage.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || event.target.closest('button')) return;
    pointerId = event.pointerId;
    startX = event.clientX;
    moved = false;
  });
  stage.addEventListener('pointermove', (event) => {
    if (event.pointerId !== pointerId) return;
    const dx = event.clientX - startX;
    if (!moved && Math.abs(dx) > 6) { moved = true; stage.setPointerCapture(pointerId); stage.classList.add('is-dragging'); }
    if (!moved) return;
    dragOffset = dx / Math.max(240, nodes[0].offsetWidth * 1.04);
    layout();
  });
  const end = (event) => {
    if (event.pointerId !== pointerId) return;
    const dx = event.clientX - startX;
    pointerId = null;
    stage.classList.remove('is-dragging');
    dragOffset = 0;
    if (moved && Math.abs(dx) > DRAG_THRESHOLD) go(index + (dx < 0 ? 1 : -1));
    else layout();
  };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);

  // Clique em um slide lateral leva até ele.
  track.addEventListener('click', (event) => {
    if (moved) return;
    const node = event.target.closest('.slide');
    if (node) go(Number(node.dataset.index));
  });

  render(true);
}
