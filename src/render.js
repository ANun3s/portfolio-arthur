// Monta as seções a partir de src/data/conteudo.js. Todo texto entra por textContent.
import { el } from './dom.js';
import { createFutureArt } from './future-art.js';

function rollingNumber(value, suffix = '') {
  const wrap = el('span', { attrs: { 'data-roll': '', 'aria-label': `${value}${suffix}` } });
  String(value).split('').forEach((digit, i) => {
    if (!/\d/.test(digit)) { wrap.append(el('span', { text: digit, attrs: { 'aria-hidden': 'true' } })); return; }
    const col = el('span', { className: 'roll__col', attrs: { 'aria-hidden': 'true', 'data-digit': digit } });
    for (let n = 0; n <= 9; n++) col.append(el('span', { text: String(n) }));
    col.style.setProperty('--delay', `${i * 120}ms`);
    col.style.setProperty('--digit', digit);
    wrap.append(el('span', { className: 'roll', attrs: { 'aria-hidden': 'true' } }, [col]));
  });
  if (suffix) wrap.append(el('span', { text: suffix, attrs: { 'aria-hidden': 'true' } }));
  return wrap;
}

function renderNumeros(root, numeros) {
  root?.replaceChildren(...numeros.map((n) => el('div', {}, [
    el('dt', { text: n.legenda }),
    el('dd', {}, [rollingNumber(n.valor, n.sufixo)]),
  ])));
}

function renderServicos(list, media, servicos) {
  if (!list || !media) return;
  const frame = el('div', { className: 'services__frame' });
  servicos.forEach((s, i) => {
    const visual = s.imagem
      ? el('img', { attrs: { src: s.imagem, alt: '', loading: 'lazy', decoding: 'async' } })
      : createFutureArt(s.visual);
    visual.classList.add(...(i === 0 ? ['is-current'] : []));
    visual.dataset.service = String(i);
    frame.append(visual);
  });
  media.replaceChildren(frame);
  list.replaceChildren(...servicos.map((s, i) => el('li', { className: `service${i === 0 ? ' is-active' : ''}`, attrs: { 'data-reveal': '' } }, [
    el('button', { className: 'service__btn', attrs: { type: 'button', 'aria-expanded': String(i === 0), 'data-service': String(i) } }, [
      el('span', { className: 'service__name', text: s.nome }),
      el('ul', { className: 'service__items' }, s.itens.map((item) => el('li', { text: item }))),
    ]),
  ])));
}

function renderFuturo(projeto, index, total) {
  return el('article', { className: 'panel', attrs: { 'aria-label': projeto.nome } }, [
    el('div', { className: 'panel__top' }, [
      el('p', { className: 'panel__section', text: 'Próximos passos' }),
      el('p', { className: 'panel__count', text: `${index + 1} — ${total}` }),
    ]),
    el('div', { className: 'panel__art', attrs: { 'aria-hidden': 'true', 'data-scene': projeto.visual } }, [createFutureArt(projeto.visual)]),
    el('div', { className: 'panel__bottom' }, [
      el('div', {}, [
        el('p', { className: 'panel__label', text: `[ ${projeto.rotulo} ]` }),
        el('h3', { className: 'panel__name', text: projeto.nome }),
      ]),
      el('div', {}, [
        el('p', { className: 'panel__text', text: projeto.texto }),
        el('ul', { className: 'panel__items' }, projeto.itens.map((i) => el('li', { text: i }))),
      ]),
    ]),
  ]);
}

function renderPerguntas(root, perguntas) {
  root?.replaceChildren(...perguntas.map((p, i) => {
    const item = el('details', { className: 'faq__item' }, [
      el('summary', { text: p.pergunta }),
      el('p', { className: 'faq__answer', text: p.resposta }),
    ]);
    if (i === 0) item.open = true;
    return item;
  }));
}

/**
 * Preenche as seções dinâmicas (exceto o carrossel, em works-carousel.js).
 * @param {Record<string, any>} c conteúdo exportado por conteudo.js
 */
export function renderContent(c) {
  const $ = (sel) => document.querySelector(sel);
  $('[data-tecnologias]')?.replaceChildren(...c.tecnologias.map((t) => el('li', { text: t })));
  renderNumeros($('[data-numeros]'), c.numeros);
  renderServicos($('[data-servicos]'), $('[data-servicos-media]'), c.servicos);
  $('[data-futuros]')?.replaceChildren(...c.futuros.map((f, i) => renderFuturo(f, i, c.futuros.length)));
  renderPerguntas($('[data-perguntas]'), c.perguntas);
  $('[data-passos]')?.replaceChildren(...c.passos.map((p) => el('li', { text: p })));
}
