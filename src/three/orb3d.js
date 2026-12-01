// Esfera de pixels em 3D: o mesmo desenho da arte 2D (grade de latitude/longitude,
// tons pontilhados e partículas em órbita), feita de cubos. Gira sozinha e,
// ao passar o mouse, os cubos sob o ponteiro saltam para fora e a esfera se inclina.
import * as THREE from 'three';
import { createStage, damp } from './stage.js';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const COLORS = ['#0b1f4a', '#1f5fd6', '#5b9bff', '#bcd6ff'].map((c) => new THREE.Color(c));
const GRID = 26;
const RADIUS = 1;
const PARTICLES = 160;

const gridLine = (a) => Math.max(0, 1 - Math.abs(Math.sin(a)) / 0.2);

function shellPoints() {
  const points = [];
  const step = (2 * RADIUS) / GRID;
  for (let ix = 0; ix <= GRID; ix++) for (let iy = 0; iy <= GRID; iy++) for (let iz = 0; iz <= GRID; iz++) {
    const p = new THREE.Vector3(-RADIUS + ix * step, -RADIUS + iy * step, -RADIUS + iz * step);
    const r = p.length();
    if (r <= RADIUS && r > RADIUS - step * 1.05) points.push({ p, ix, iy, iz });
  }
  return { points, step };
}

function colorFor(p, ix, iy, iz) {
  const n = p.clone().normalize();
  const lon = Math.atan2(n.x, n.z);
  const lat = Math.asin(n.y);
  const grid = Math.max(gridLine(lon * 5), gridLine(lat * 6));
  const light = Math.max(0, n.dot(new THREE.Vector3(-0.45, 0.55, 0.7).normalize()));
  const value = 0.12 + light * 0.62 + grid * 0.38 * (0.35 + light);
  const level = Math.min(3, Math.floor(value * 3 + BAYER[((iy + iz) % 4) * 4 + ((ix + iz) % 4)]));
  return COLORS[level];
}

/** @param {HTMLElement} host */
export function mountOrb(host) {
  const stage = createStage(host, { fov: 30, className: 'orb3d', onFrame: frame, framing: { position: [0, 0, 5.6], target: [0, 0, 0], aspect: 1.1 } });
  const { scene, camera } = stage;

  const { points, step } = shellPoints();
  const cube = new THREE.BoxGeometry(step * 0.82, step * 0.82, step * 0.82);
  const material = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.05 });
  const mesh = new THREE.InstancedMesh(cube, material, points.length);
  const base = points.map(({ p }) => p);
  const normals = points.map(({ p }) => p.clone().normalize());
  const offsets = new Float32Array(points.length);
  points.forEach(({ p, ix, iy, iz }, i) => mesh.setColorAt(i, colorFor(p, ix, iy, iz)));

  const orbit = new THREE.InstancedMesh(new THREE.BoxGeometry(step * 0.7, step * 0.7, step * 0.7), new THREE.MeshStandardMaterial({ roughness: 0.4 }), PARTICLES);
  const seeds = Array.from({ length: PARTICLES }, (_, i) => {
    const r = Math.sin(i * 91.7) * 43758.5453;
    const f = r - Math.floor(r);
    return { angle: f * Math.PI * 2, radius: 1.12 + ((i * 0.37) % 1) * 0.28, speed: 0.12 + ((i * 0.61) % 1) * 0.25, tilt: (((i * 0.13) % 1) - 0.5) * 0.5 };
  });
  seeds.forEach((s, i) => orbit.setColorAt(i, COLORS[1 + (i % 3)]));

  const group = new THREE.Group();
  group.add(mesh, orbit);
  scene.add(group);

  const dummy = new THREE.Object3D();
  const raycaster = new THREE.Raycaster();
  const sphere = new THREE.Sphere(new THREE.Vector3(), RADIUS);
  const pointer = new THREE.Vector2(10, 10);
  const hit = new THREE.Vector3();
  const local = new THREE.Vector3();
  const look = new THREE.Vector3();
  const inverse = new THREE.Matrix4();
  let hovering = false;
  let first = true;
  let spin = 0;
  const tilt = { x: 0, y: 0 };

  host.addEventListener('pointermove', (event) => {
    const rect = host.getBoundingClientRect();
    pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
  });
  host.addEventListener('pointerleave', () => pointer.set(10, 10));

  function frame(t, dt) {
    raycaster.setFromCamera(pointer, camera);
    hovering = raycaster.ray.intersectSphere(sphere, hit) !== null;
    if (hovering) local.copy(hit).applyMatrix4(inverse.copy(group.matrixWorld).invert());

    spin += dt * (hovering ? 0.12 : 0.32);
    tilt.x = damp(tilt.x, hovering ? -pointer.y * 0.35 : 0, 4, dt);
    tilt.y = damp(tilt.y, hovering ? pointer.x * 0.45 : 0, 4, dt);
    group.rotation.set(0.25 + tilt.x, spin + tilt.y, 0);
    group.updateMatrixWorld();

    let changed = false;
    for (let i = 0; i < base.length; i++) {
      const target = hovering ? Math.max(0, 1 - base[i].distanceTo(local) / 0.55) : 0;
      const next = damp(offsets[i], target * target, 9, dt);
      if (Math.abs(next - offsets[i]) < 1e-4 && !first) continue; // cubo parado: nada a atualizar
      offsets[i] = next;
      changed = true;
      const lift = offsets[i] * 0.42;
      dummy.position.copy(base[i]).addScaledVector(normals[i], lift);
      dummy.scale.setScalar(1 + offsets[i] * 0.6);
      dummy.lookAt(look.copy(dummy.position).add(normals[i]));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    if (changed) mesh.instanceMatrix.needsUpdate = true;
    first = false;

    seeds.forEach((s, i) => {
      const a = s.angle + t * s.speed;
      dummy.position.set(Math.cos(a) * s.radius, Math.sin(a * 0.7) * s.tilt, Math.sin(a) * s.radius);
      dummy.rotation.set(a, a * 0.5, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      orbit.setMatrixAt(i, dummy.matrix);
    });
    orbit.instanceMatrix.needsUpdate = true;
  }

  stage.start();
  return stage;
}
