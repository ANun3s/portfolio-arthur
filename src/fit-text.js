// Ajusta o tamanho do nome para ocupar toda a largura disponível.
// No celular as palavras ficam empilhadas e a maior palavra define o tamanho.

const STACK_BREAKPOINT = 860; // abaixo disso as palavras ficam empilhadas
const MEASURE_SIZE = 100;

/** @param {HTMLElement} node */
function fit(node) {
  const available = node.clientWidth;
  if (!available) return;
  const stacked = window.innerWidth <= STACK_BREAKPOINT;
  node.style.fontSize = `${MEASURE_SIZE}px`;
  node.classList.add('is-measuring');
  const words = [...node.querySelectorAll('.word')];
  const measured = stacked && words.length
    ? Math.max(...words.map((w) => w.getBoundingClientRect().width))
    : node.getBoundingClientRect().width;
  node.classList.remove('is-measuring');
  if (!measured) { node.style.fontSize = ''; return; }
  const size = (available / measured) * MEASURE_SIZE * 0.995;
  node.style.fontSize = `${size.toFixed(2)}px`;
}

/** @param {string} selector */
export function initFitText(selector) {
  const nodes = [...document.querySelectorAll(selector)];
  if (!nodes.length) return;
  const run = () => nodes.forEach(fit);
  run();
  document.fonts?.ready.then(run).catch(() => {});
  document.fonts?.addEventListener?.('loadingdone', run); // a fonte web pode chegar depois do primeiro ajuste
  window.addEventListener('load', run, { once: true });
  let frame = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(run);
  });
}
