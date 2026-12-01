// Ponto de entrada: preenche o conteúdo e liga as interações.
import * as conteudo from './data/conteudo.js';
import { renderContent } from './render.js';
import { splitTitles } from './split-text.js';
import { initFitText } from './fit-text.js';
import { initReveal } from './reveal.js';
import { initHeader } from './header.js';
import { initPixelOrb } from './pixel-orb.js';
import { buildSlides, initWorksCarousel } from './works-carousel.js';
import { initServices } from './services.js';
import { initClock } from './clock.js';

const { perfil, destaques, outros } = conteudo;

function applyProfileLinks() {
  document.querySelectorAll('[data-github]').forEach((a) => a.setAttribute('href', perfil.github));
  document.querySelectorAll('[data-email]').forEach((a) => {
    if (!perfil.email) { a.closest('p')?.remove(); return; }
    a.setAttribute('href', `mailto:${perfil.email}`);
    if (a.hasAttribute('data-email-text')) a.textContent = perfil.email;
  });
  const year = String(new Date().getFullYear());
  document.querySelectorAll('[data-year]').forEach((n) => { n.textContent = year; });
}

function safely(name, fn) {
  try {
    fn();
  } catch (error) {
    // Uma falha isolada não deve esconder o conteúdo: mostra tudo e registra o motivo.
    document.documentElement.classList.remove('js');
    console.error(`[portfólio] falha em ${name}:`, error);
  }
}

safely('conteúdo', () => { applyProfileLinks(); renderContent(conteudo); });
safely('carrossel', () => initWorksCarousel(buildSlides(destaques, outros)));
safely('títulos', () => { splitTitles(); initFitText('.hero__name, .process__title'); });
safely('cabeçalho', initHeader);
safely('revelação', initReveal);
safely('esferas', () => document.querySelectorAll('[data-pixel-orb]').forEach(initPixelOrb));
safely('serviços', initServices);
safely('relógio', () => initClock(perfil.fuso));
