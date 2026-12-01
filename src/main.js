// Ponto de entrada: preenche o conteúdo e liga as interações.
import { perfil, destaques, outros, futuros } from './data/conteudo.js';
import { renderContent } from './render.js';
import { splitTitles } from './split-text.js';
import { initFitText } from './fit-text.js';
import { initReveal } from './reveal.js';
import { initHeader } from './header.js';
import { initPixelOrb } from './pixel-orb.js';
import { initPreview } from './preview.js';
import { initWorksCounter } from './works-counter.js';

function applyProfileLinks() {
  document.querySelectorAll('[data-github]').forEach((a) => a.setAttribute('href', perfil.github));
  document.querySelectorAll('[data-email]').forEach((a) => {
    if (perfil.email) a.setAttribute('href', `mailto:${perfil.email}`);
    else a.remove();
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

safely('conteúdo', () => { applyProfileLinks(); renderContent({ destaques, outros, futuros }); });
safely('títulos', () => { splitTitles(); initFitText('.hero__name, .footer__name'); });
safely('cabeçalho', initHeader);
safely('revelação', initReveal);
safely('esfera', () => initPixelOrb(document.querySelector('[data-pixel-orb]')));
safely('prévia', initPreview);
safely('contador', initWorksCounter);
