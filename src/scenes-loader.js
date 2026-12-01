// Carrega as cenas 3D sob demanda: a esfera da abertura logo após a primeira pintura
// e as cenas dos próximos passos quando o painel se aproxima da tela.
// Sem WebGL, a arte 2D/SVG continua no lugar.
const BUNDLE = new URL('../assets/build/scenes.js', import.meta.url).href;
const MACBOOK = new URL('../assets/models/macbook.glb', import.meta.url).href;

let bundle = null;
const load = () => (bundle ??= import(BUNDLE));

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

function mount(host, fn) {
  load()
    .then((m) => { fn(m); host.classList.add('is-3d'); })
    .catch((error) => console.error('[portfólio] cena 3D indisponível:', error));
}

export function initScenes() {
  if (!hasWebGL()) return;
  const panels = document.querySelectorAll('[data-scene]');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      io.unobserve(entry.target);
      const host = entry.target;
      if (host.dataset.scene === 'scanner') mount(host, (m) => m.mountScanner(host, MACBOOK));
      if (host.dataset.scene === 'maos') mount(host, (m) => m.mountHand(host, MACBOOK));
    });
  }, { rootMargin: '800px 0px' });
  panels.forEach((p) => io.observe(p));
}
