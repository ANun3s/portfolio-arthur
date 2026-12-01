// Base comum das cenas 3D: renderizador transparente, câmera, luzes neutras,
// redimensionamento, pausa fora da tela/aba oculta e um único quadro com movimento reduzido.
import * as THREE from 'three';

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * @param {HTMLElement} host elemento que recebe o canvas
 * @param {{ fov?: number, className?: string, onFrame: (t: number, dt: number) => void,
 *   framing?: { position: number[], target: number[], aspect: number } }} options
 *   framing: enquadramento pensado para a proporção `aspect`; em telas mais estreitas a câmera recua.
 */
export function createStage(host, { fov = 35, className = 'scene3d', onFrame, framing }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.domElement.className = className;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.01, 100);
  // Luz de três pontos: principal suave, preenchimento frio e contraluz azul para recortar a silhueta.
  const key = new THREE.DirectionalLight(0xffffff, 2.0);
  key.position.set(3, 5, 4);
  const fill = new THREE.HemisphereLight(0xdfe8ff, 0x1a2236, 0.55);
  const rim = new THREE.DirectionalLight(0x8fb8ff, 2.2);
  rim.position.set(-3.5, 2.5, -3);
  scene.add(key, fill, rim);

  const base = new THREE.Vector3();
  const resize = () => {
    const w = host.clientWidth || 1;
    const h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (framing) {
      const k = Math.max(1, framing.aspect / camera.aspect);
      const [tx, ty, tz] = framing.target;
      const [px, py, pz] = framing.position;
      base.set(tx + (px - tx) * k, ty + (py - ty) * k, tz + (pz - tz) * k);
      camera.position.copy(base);
      camera.lookAt(tx, ty, tz);
    }
  };
  resize();
  new ResizeObserver(resize).observe(host);

  let last = performance.now();
  let elapsed = 0;
  let visible = false;
  let frame = 0;
  const still = reducedMotion();

  const draw = () => {
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    elapsed += still ? 0 : dt;
    onFrame(elapsed, still ? 0 : dt);
    renderer.render(scene, camera);
  };
  const loop = () => {
    draw();
    frame = visible && !document.hidden && !still ? requestAnimationFrame(loop) : 0;
  };
  const start = () => {
    if (still) { draw(); return; }
    if (!frame && visible && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(loop); }
  };
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; start(); }, { rootMargin: '120px' }).observe(host);
  document.addEventListener('visibilitychange', start);

  return { THREE, renderer, scene, camera, start, draw, base, lights: { key, fill, rim } };
}

/** Suaviza um valor em direção ao alvo, independente da taxa de quadros. */
export const damp = (current, target, lambda, dt) => current + (target - current) * (1 - Math.exp(-lambda * dt));
