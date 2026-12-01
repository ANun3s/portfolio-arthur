// Lista "O que eu faço": o item ativo fica em destaque e troca a imagem ao lado.
export function initServices() {
  const list = document.querySelector('[data-servicos]');
  const frame = document.querySelector('.services__frame');
  if (!list || !frame) return;
  const activate = (i) => {
    list.querySelectorAll('.service').forEach((item, k) => {
      item.classList.toggle('is-active', k === i);
      item.querySelector('.service__btn')?.setAttribute('aria-expanded', String(k === i));
    });
    frame.querySelectorAll('[data-service]').forEach((v) => v.classList.toggle('is-current', Number(v.dataset.service) === i));
  };
  const fromEvent = (event) => {
    const btn = event.target.closest('[data-service]');
    if (btn && list.contains(btn)) activate(Number(btn.dataset.service));
  };
  list.addEventListener('click', fromEvent);
  list.addEventListener('focusin', fromEvent);
  if (window.matchMedia('(hover: hover)').matches) list.addEventListener('pointerover', fromEvent);
}
