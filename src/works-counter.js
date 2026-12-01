// Atualiza o contador "1 — 3" conforme o projeto em destaque visível.
export function initWorksCounter() {
  const current = document.querySelector('[data-work-current]');
  const works = document.querySelectorAll('[data-work]');
  if (!current || !works.length || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) if (entry.isIntersecting) current.textContent = entry.target.dataset.work;
  }, { rootMargin: '-40% 0px -55% 0px' });
  works.forEach((w) => observer.observe(w));
}
