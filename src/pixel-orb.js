// Esfera em pixels com pontilhado ordenado (Bayer 4×4), desenhada em canvas.
// Gira devagar, segue a luz do ponteiro e pausa fora da tela, em abas ocultas
// e quando o sistema pede movimento reduzido (desenha um único quadro).
import { prefersReducedMotion } from './dom.js';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const COLORS = ['#0b1f4a', '#1f5fd6', '#5b9bff', '#bcd6ff'];
const RADIUS = 0.74;
const PARTICLES = 150;

function seeded(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

function createParticles() {
  const rand = seeded(7);
  return Array.from({ length: PARTICLES }, () => ({
    angle: rand() * Math.PI * 2,
    radius: 0.82 + rand() * 0.16,
    speed: 0.08 + rand() * 0.18,
    level: 1 + Math.floor(rand() * 3),
  }));
}

const gridLine = (a) => Math.max(0, 1 - Math.abs(Math.sin(a)) / 0.2);

function shade(nx, ny, nz, t, light) {
  const lon = Math.atan2(nx, nz) + t * 0.35;
  const lat = Math.asin(Math.max(-1, Math.min(1, ny)));
  const grid = Math.max(gridLine(lon * 5), gridLine(lat * 6));
  const lambert = Math.max(0, nx * light.x + ny * light.y + nz * light.z);
  return 0.12 + lambert * 0.62 + grid * 0.38 * (0.35 + lambert);
}

function draw(ctx, cells, cell, t, light, particles) {
  const size = cells * cell;
  ctx.clearRect(0, 0, size, size);
  const buckets = COLORS.map(() => []);
  for (let gy = 0; gy < cells; gy++) {
    const y = (gy + 0.5) / cells * 2 - 1;
    for (let gx = 0; gx < cells; gx++) {
      const x = (gx + 0.5) / cells * 2 - 1;
      const r2 = x * x + y * y;
      if (r2 >= RADIUS * RADIUS) continue;
      const nx = x / RADIUS;
      const ny = y / RADIUS;
      const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      const value = shade(nx, ny, nz, t, light);
      const level = Math.min(3, Math.floor(value * 3 + BAYER[(gy % 4) * 4 + (gx % 4)]));
      buckets[level].push(gx, gy);
    }
  }
  for (const p of particles) {
    const a = p.angle + t * p.speed;
    const gx = Math.floor(((Math.cos(a) * p.radius) + 1) / 2 * cells);
    const gy = Math.floor(((Math.sin(a) * p.radius * 0.92) + 1) / 2 * cells);
    buckets[p.level].push(gx, gy);
  }
  const gap = Math.max(1, Math.round(cell * 0.18));
  buckets.forEach((list, i) => {
    ctx.fillStyle = COLORS[i];
    ctx.beginPath();
    for (let k = 0; k < list.length; k += 2) ctx.rect(list[k] * cell, list[k + 1] * cell, cell - gap, cell - gap);
    ctx.fill();
  });
}

/** @param {HTMLCanvasElement | null} canvas */
export function initPixelOrb(canvas) {
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return;
  const reduced = prefersReducedMotion();
  const particles = createParticles();
  const light = { x: -0.45, y: -0.55, z: 0.7 };
  const target = { ...light };
  let cells = 0;
  let cell = 0;
  let visible = true;
  let frame = 0;
  let time = 0;
  let last = 0;

  const resize = () => {
    const css = canvas.getBoundingClientRect().width || 400;
    cells = css < 420 ? 64 : 88;
    cell = Math.max(3, Math.round((css * Math.min(window.devicePixelRatio || 1, 2)) / cells));
    canvas.width = cells * cell;
    canvas.height = cells * cell;
    draw(ctx, cells, cell, time, light, particles);
  };

  const loop = (now) => {
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    time += dt;
    light.x += (target.x - light.x) * 0.06;
    light.y += (target.y - light.y) * 0.06;
    const len = Math.hypot(light.x, light.y, light.z);
    draw(ctx, cells, cell, time, { x: light.x / len, y: light.y / len, z: light.z / len }, particles);
    frame = visible && !document.hidden ? requestAnimationFrame(loop) : 0;
  };

  const start = () => { if (!reduced && !frame && visible && !document.hidden) { last = 0; frame = requestAnimationFrame(loop); } };

  resize();
  window.addEventListener('resize', resize);
  if (reduced) return;

  window.addEventListener('pointermove', (event) => {
    target.x = (event.clientX / window.innerWidth - 0.5) * 1.6;
    target.y = (event.clientY / window.innerHeight - 0.5) * 1.6;
  }, { passive: true });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; start(); }).observe(canvas);
  document.addEventListener('visibilitychange', start);
  start();
}
