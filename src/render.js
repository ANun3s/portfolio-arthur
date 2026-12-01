// Monta as seções de projetos a partir de src/data/conteudo.js.
import { el, externalLink } from './dom.js';
import { createFutureArt } from './future-art.js';

const pad = (n) => String(n).padStart(2, '0');

function image(data, className, eager = false) {
  if (!data?.src) return null;
  const img = el('img', {
    attrs: { src: data.src, alt: data.alt ?? '', loading: eager ? 'eager' : 'lazy', decoding: 'async' },
  });
  return el('figure', { className: `work__frame ${className}` }, [img]);
}

function renderMedia(projeto, isFeature) {
  const { principal, secundaria, celular } = projeto.imagens ?? {};
  const frames = isFeature
    ? [image(principal, 'work__frame--main work__frame--browser'), image(secundaria, 'work__frame--side'), image(celular, 'work__frame--phone')]
    : [image(principal, 'work__frame--browser')];
  return el('div', { className: 'work__media' }, frames);
}

function renderLinks(projeto) {
  const links = el('div', { className: 'work__links' });
  if (projeto.codigoPrivado) {
    links.append(el('span', { className: 'badge-private mono', text: 'Código privado' }));
  } else if (projeto.repositorio) {
    links.append(externalLink(projeto.repositorio, 'Repositório ↗', 'btn btn--solid'));
  }
  if (projeto.site) links.append(externalLink(projeto.site, 'Ver site ↗', 'btn btn--ghost'));
  return links;
}

function renderDestaque(projeto, index) {
  const isFeature = index === 0;
  const titleId = `work-${projeto.id}`;
  const title = el('h3', { className: 'work__title', attrs: { id: titleId, 'data-split': '' } });
  title.textContent = projeto.nome;

  const info = el('div', { className: 'work__info' }, [
    el('div', { attrs: { 'data-reveal': '' } }, [
      el('p', { className: 'mono work__category', text: `${pad(index + 1)} · ${projeto.categoria}` }),
      el('p', { className: 'mono work__status', text: projeto.status }),
    ]),
    el('div', { attrs: { 'data-reveal': '' } }, [
      el('p', { className: 'work__summary', text: projeto.resumo }),
      el('ul', { className: 'work__details' }, projeto.detalhes.map((d) => el('li', { text: d }))),
      projeto.aviso ? el('p', { className: 'work__notice', text: projeto.aviso }) : null,
    ]),
    el('div', { className: 'work__side', attrs: { 'data-reveal': '' } }, [
      el('ul', { className: 'work__stack', attrs: { 'aria-label': 'Tecnologias' } }, projeto.stack.map((s) => el('li', { text: s }))),
      renderLinks(projeto),
    ]),
  ]);

  return el('article', {
    className: `work${isFeature ? ' work--feature' : ''}`,
    attrs: { 'aria-labelledby': titleId, 'data-work': String(index + 1) },
  }, [title, renderMedia(projeto, isFeature), info]);
}

function renderOutro(projeto) {
  const href = projeto.site || projeto.repositorio;
  const link = el('a', {
    className: 'other__link',
    attrs: { href, target: '_blank', rel: 'noopener', ...(projeto.imagem ? { 'data-preview-src': projeto.imagem } : {}) },
  }, [
    el('span', { className: 'other__name', text: projeto.nome }),
    projeto.imagem
      ? el('span', { className: 'other__thumb' }, [el('img', { attrs: { src: projeto.imagem, alt: '', loading: 'lazy', decoding: 'async' } })])
      : null,
    el('span', { className: 'other__desc', text: projeto.descricao }),
    el('span', { className: 'other__meta' }, [
      el('span', { className: 'other__arrow', text: '↗', attrs: { 'aria-hidden': 'true' } }),
      el('span', { className: 'mono', text: projeto.stack.join(' · ') }),
    ]),
  ]);
  return el('li', { className: 'other', attrs: { 'data-reveal': '' } }, [link]);
}

function renderFuturo(projeto, index, total) {
  const art = el('div', { className: 'panel__art', attrs: { 'aria-hidden': 'true' } }, [createFutureArt(projeto.visual)]);
  return el('article', { className: 'panel', attrs: { 'aria-label': projeto.nome } }, [
    el('div', { className: 'panel__top' }, [
      el('p', { className: 'panel__section', text: 'Próximos passos' }),
      el('p', { className: 'panel__count mono', text: `${index + 1} — ${total}` }),
    ]),
    art,
    el('div', { className: 'panel__bottom' }, [
      el('div', {}, [
        el('p', { className: 'panel__label mono', text: `[ ${projeto.rotulo} ]` }),
        el('h3', { className: 'panel__name', text: projeto.nome }),
      ]),
      el('div', {}, [
        el('p', { className: 'panel__text', text: projeto.texto }),
        el('ul', { className: 'panel__items' }, projeto.itens.map((i) => el('li', { text: i }))),
      ]),
    ]),
  ]);
}

/**
 * Preenche as seções dinâmicas.
 * @param {{ destaques: object[], outros: object[], futuros: object[] }} conteudo
 */
export function renderContent({ destaques, outros, futuros }) {
  const destaquesRoot = document.querySelector('[data-destaques]');
  const outrosRoot = document.querySelector('[data-outros]');
  const futurosRoot = document.querySelector('[data-futuros]');

  destaquesRoot?.replaceChildren(...destaques.map(renderDestaque));
  outrosRoot?.replaceChildren(...outros.map(renderOutro));
  futurosRoot?.replaceChildren(...futuros.map((f, i) => renderFuturo(f, i, futuros.length)));

  const total = document.querySelector('[data-work-total]');
  if (total) total.textContent = String(destaques.length);
  if (outros.length === 0) document.getElementById('outros')?.remove();
}
