// Cabeçalho: fundo ao rolar, esconde ao descer e volta ao subir; destaca a seção atual.
// Também controla o menu em tela cheia das telas compactas.

const HIDE_AFTER = 480;

function initScrollState(header, isMenuOpen) {
  let lastY = window.scrollY;
  let ticking = false;
  const update = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 24);
    const goingDown = y > lastY + 4;
    const goingUp = y < lastY - 4;
    if (goingDown && y > HIDE_AFTER && !isMenuOpen() && !header.contains(document.activeElement)) header.classList.add('is-hidden');
    if (goingUp || y < HIDE_AFTER) header.classList.remove('is-hidden');
    lastY = y;
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  header.addEventListener('focusin', () => header.classList.remove('is-hidden'));
  update();
}

function initActiveSection() {
  const links = [...document.querySelectorAll('.nav__list a')];
  const sections = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if (!('IntersectionObserver' in window) || !sections.length) return;
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const id = `#${entry.target.id}`;
      links.forEach((a) => (a.getAttribute('href') === id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => observer.observe(s));
}

function initMenu() {
  const toggle = document.querySelector('[data-menu-toggle]');
  const menu = document.querySelector('[data-menu]');
  const label = document.querySelector('[data-menu-label]');
  if (!toggle || !menu || !label) return () => false;
  let open = false;

  const setOpen = (next, { returnFocus = true } = {}) => {
    open = next;
    toggle.setAttribute('aria-expanded', String(next));
    label.textContent = next ? 'Fechar' : 'Menu';
    document.body.classList.toggle('is-locked', next);
    document.querySelectorAll('main, footer').forEach((n) => { n.inert = next; });
    if (next) {
      menu.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('is-open')));
      menu.querySelector('a')?.focus({ preventScroll: true });
    } else {
      menu.classList.remove('is-open');
      const hide = () => { if (!open) menu.hidden = true; };
      menu.addEventListener('transitionend', hide, { once: true });
      setTimeout(hide, 700);
      if (returnFocus) toggle.focus({ preventScroll: true });
    }
  };

  toggle.addEventListener('click', () => setOpen(!open));
  menu.addEventListener('click', (event) => {
    if (event.target.closest('a')) setOpen(false, { returnFocus: false });
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && open) setOpen(false);
  });
  window.matchMedia('(min-width: 861px)').addEventListener('change', (e) => { if (e.matches && open) setOpen(false, { returnFocus: false }); });
  return () => open;
}

export function initHeader() {
  const header = document.querySelector('[data-header]');
  if (!header) return;
  const isMenuOpen = initMenu();
  initScrollState(header, isMenuOpen);
  initActiveSection();
}
