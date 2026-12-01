// Kit visual comum das cenas: luz de estúdio (RoomEnvironment), chão com fade, sombra de contato
// suave, materiais de manequim de artista e o MacBook com a tela substituível.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const ACCENT = new THREE.Color('#6aa9ff');
export const ACCENT_DEEP = new THREE.Color('#1f5fd6');

/** Ambiente de estúdio para reflexos realistas, com intensidade moderada. */
export function applyStudio(renderer, scene, intensity = 0.55) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = intensity;
  pmrem.dispose();
}

function radialTexture(stops) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Sombra de contato falsa e barata: um disco com gradiente radial logo abaixo do objeto. */
export function contactShadow(radius, opacity = 0.55) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: radialTexture([[0, 'rgba(0,0,0,1)'], [0.45, 'rgba(0,0,0,.55)'], [1, 'rgba(0,0,0,0)']]), transparent: true, opacity, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = -1;
  return mesh;
}

/** Chão de estúdio escuro, levemente reflexivo, que some nas bordas. */
export function studioFloor(radius, color = '#070b14') {
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 96),
    new THREE.MeshStandardMaterial({
      color, roughness: 0.6, metalness: 0.1, envMapIntensity: 0.12, transparent: true, depthWrite: false,
      alphaMap: radialTexture([[0, '#fff'], [0.35, '#999'], [0.75, '#222'], [1, '#000']]),
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = -2;
  return mesh;
}

/** Brilho aditivo (sprite) para pontos de rastreamento e luzes. */
export function glowSprite(color = ACCENT, size = 0.02, opacity = 0.9) {
  const mat = new THREE.SpriteMaterial({
    map: radialTexture([[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]),
    color, transparent: true, opacity, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const s = new THREE.Sprite(mat);
  s.scale.setScalar(size);
  s.renderOrder = 5;
  return s;
}

/** Materiais de manequim de artista: segmentos brancos foscos, articulações em cinza. */
export function mannequinMaterials() {
  return {
    shell: new THREE.MeshPhysicalMaterial({ color: '#eef1f6', roughness: 0.42, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.5, sheen: 0.4, sheenRoughness: 0.6 }),
    joint: new THREE.MeshPhysicalMaterial({ color: '#8f99ab', roughness: 0.32, metalness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25 }),
  };
}

/** Cápsula entre dois pontos (em metros). */
export function limbGeometry(a, b, radius, radiusEnd = radius) {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const len = A.distanceTo(B);
  const geo = new THREE.CylinderGeometry(radiusEnd, radius, len, 24, 1, false);
  const top = new THREE.SphereGeometry(radiusEnd, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  top.translate(0, len / 2, 0);
  const bottom = new THREE.SphereGeometry(radius, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  bottom.translate(0, -len / 2, 0);
  const merged = [geo, top, bottom];
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  const m = new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1));
  merged.forEach((g) => g.applyMatrix4(m));
  return merged;
}

/**
 * Carrega o MacBook e troca a textura da tela.
 * @returns {Promise<{ group: THREE.Group, box: THREE.Box3 }>}
 */
export function loadLaptop(url, screenTexture, emissive = 0.6) {
  return new Promise((resolve, reject) => {
    new GLTFLoader().load(url, (gltf) => {
      gltf.scene.traverse((o) => {
        if (!o.isMesh) return;
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
          if (m.name.startsWith('Display')) {
            m.map = screenTexture;
            m.emissive = new THREE.Color('#ffffff');
            m.emissiveMap = screenTexture;
            m.emissiveIntensity = emissive;
            m.roughness = 0.12;
            m.needsUpdate = true;
          }
          if (m.name.startsWith('Silver')) { m.envMapIntensity = 1.2; }
        });
      });
      const group = new THREE.Group();
      group.add(gltf.scene);
      resolve({ group, box: new THREE.Box3().setFromObject(gltf.scene) });
    }, undefined, reject);
  });
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
