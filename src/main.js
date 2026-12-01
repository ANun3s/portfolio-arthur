// Ponto de entrada: preenche o conteúdo e liga as interações.
import * as conteudo from './data/conteudo.js';
import { renderContent } from './render.js';
import { splitTitles } from './split-text.js';
import { initFitText } from './fit-text.js';
import { initReveal } from './reveal.js';
import { initHeader } from './header.js';
import { initPixelOrb } from './pixel-orb.js';
import { initWorksInfo } from './works-carousel.js';
import { buildSlides } from './works-slides.js';
import { initServices } from './services.js';
import { initClock } from './clock.js';
import { initFluid } from './fluid.js';
import { initSmoothScroll } from './smooth-scroll.js';
import { initScenes } from './scenes-loader.js';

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
safely('projetos', () => initWorksInfo(buildSlides(destaques, outros)));
safely('títulos', () => { splitTitles(); initFitText('.hero__name, .process__title'); });
safely('cabeçalho', initHeader);
safely('revelação', initReveal);
safely('esferas', () => document.querySelectorAll('[data-pixel-orb]').forEach(initPixelOrb));
safely('serviços', initServices);
safely('relógio', () => initClock(perfil.fuso));
safely('rolagem', initSmoothScroll);
safely('líquido', () => initFluid(document.querySelector('[data-fluid]'), document.querySelector('.hero')));
safely('cenas 3D', initScenes);
