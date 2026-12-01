// Scanner 3D de pessoas: um boneco de teste em uma plataforma, um iPhone girando em volta
// dele com o feixe da câmera, e ao lado a prévia 3D (nuvem de pontos) que se completa
// conforme novos ângulos são capturados. A cada duas voltas a captura recomeça.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createStage } from './stage.js';

const POINTS = 5200;
const ORBIT_RADIUS = 1.05;
const ORBIT_SPEED = 0.55;
const PREVIEW_X = 1.35;
const ACCENT = new THREE.Color('#6aa9ff');

function limb(from, to, radius) {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const length = a.distanceTo(b);
  const geo = new THREE.CapsuleGeometry(radius, Math.max(0.001, length), 6, 14);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  geo.applyMatrix4(new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1)));
  return geo;
}

function sphere(center, radius, sy = 1) {
  const geo = new THREE.SphereGeometry(radius, 24, 18);
  geo.scale(1, sy, 1);
  geo.translate(...center);
  return geo;
}

/** Boneco de teste (manequim articulado), em metros, pés em y = 0. */
function mannequinGeometries() {
  const body = [
    sphere([0, 1.62, 0], 0.11, 1.18),                 // cabeça
    limb([0, 1.42, 0], [0, 1.5, 0], 0.045),           // pescoço
    limb([0, 1.08, 0], [0, 1.32, 0], 0.15),           // tronco
    sphere([0, 0.98, 0], 0.15, 0.75),                 // quadril
    limb([-0.2, 1.36, 0], [-0.27, 1.08, 0.02], 0.045), // braço esq.
    limb([-0.27, 1.06, 0.02], [-0.31, 0.82, 0.07], 0.04),
    limb([0.2, 1.36, 0], [0.27, 1.08, 0.02], 0.045),
    limb([0.27, 1.06, 0.02], [0.31, 0.82, 0.07], 0.04),
    limb([-0.09, 0.9, 0], [-0.1, 0.5, 0.01], 0.062),  // pernas
    limb([-0.1, 0.48, 0.01], [-0.1, 0.1, 0], 0.052),
    limb([0.09, 0.9, 0], [0.1, 0.5, 0.01], 0.062),
    limb([0.1, 0.48, 0.01], [0.1, 0.1, 0], 0.052),
  ];
  const joints = [
    [-0.2, 1.37, 0], [0.2, 1.37, 0], [-0.27, 1.07, 0.02], [0.27, 1.07, 0.02],
    [-0.1, 0.49, 0.01], [0.1, 0.49, 0.01], [-0.31, 0.8, 0.07], [0.31, 0.8, 0.07],
  ].map((c) => sphere(c, 0.05));
  const feet = [[-0.1, 0.04, 0.05], [0.1, 0.04, 0.05]].map((c) => {
    const g = new THREE.BoxGeometry(0.1, 0.07, 0.24);
    g.translate(...c);
    return g;
  });
  return { body: mergeGeometries([...body, ...feet]), joints: mergeGeometries(joints) };
}

function phoneModel() {
  const phone = new THREE.Group();
  const body = new THREE.Mesh(
    new RoundedBoxGeometry(0.075, 0.155, 0.009, 4, 0.011),
    new THREE.MeshStandardMaterial({ color: '#c7ccd6', metalness: 0.75, roughness: 0.28 }),
  );
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 160; screenCanvas.height = 320;
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.146), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
  screen.position.z = 0.0047;
  const bump = new THREE.Mesh(new RoundedBoxGeometry(0.034, 0.034, 0.004, 2, 0.006), new THREE.MeshStandardMaterial({ color: '#d9dde5', metalness: 0.7, roughness: 0.3 }));
  bump.position.set(-0.014, 0.052, -0.0062);
  const lensMat = new THREE.MeshStandardMaterial({ color: '#0b0d12', metalness: 0.9, roughness: 0.1 });
  [[-0.022, 0.06], [-0.006, 0.06], [-0.014, 0.044]].forEach(([x, y]) => {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.004, 20), lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(x, y, -0.0085);
    phone.add(lens);
  });
  phone.add(body, screen, bump);
  phone.scale.setScalar(3.4);
  return { phone, screenCanvas, screenTex };
}

function drawPhoneScreen(canvas, progress, t) {
  const ctx = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  ctx.fillStyle = '#0a0f1c';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(106,169,255,.9)';
  ctx.lineWidth = 3;
  const s = 36;
  [[16, 60], [w - 16, 60], [16, h - 70], [w - 16, h - 70]].forEach(([x, y], i) => {
    ctx.beginPath();
    ctx.moveTo(x + (i % 2 ? -s : s), y); ctx.lineTo(x, y); ctx.lineTo(x, y + (i < 2 ? s : -s)); ctx.stroke();
  });
  ctx.fillStyle = 'rgba(106,169,255,.85)';
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    ctx.globalAlpha = 0.3 + 0.7 * ((Math.sin(a * 3 + t * 4) + 1) / 2);
    ctx.fillRect(w / 2 + Math.cos(a) * 34 - 2, h / 2 - 10 + Math.sin(a) * 70 - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#1b2438'; ctx.fillRect(20, h - 40, w - 40, 8);
  ctx.fillStyle = '#6aa9ff'; ctx.fillRect(20, h - 40, (w - 40) * progress, 8);
  ctx.fillStyle = '#f4f6fb'; ctx.font = '600 16px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`${Math.round(progress * 100)}%`, w / 2, h - 52);
}

/** @param {HTMLElement} host */
export function mountScanner(host) {
  const stage = createStage(host, { fov: 32, onFrame: frame, framing: { position: [0.5, 1.55, 4.9], target: [0.5, 0.85, 0], aspect: 1.4 } });
  const { scene, camera } = stage;

  const { body, joints } = mannequinGeometries();
  const clay = new THREE.MeshStandardMaterial({ color: '#c9ced8', roughness: 0.55, metalness: 0.05 });
  const jointMat = new THREE.MeshStandardMaterial({ color: '#7b8394', roughness: 0.4, metalness: 0.2 });
  const figure = new THREE.Group();
  figure.add(new THREE.Mesh(body, clay), new THREE.Mesh(joints, jointMat));
  figure.position.x = -0.35;
  scene.add(figure);

  const platform = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.05, 64), new THREE.MeshStandardMaterial({ color: '#141d31', roughness: 0.6, metalness: 0.3 }));
  platform.position.set(-0.35, -0.025, 0);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(ORBIT_RADIUS, 0.004, 8, 160), new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.45 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(-0.35, 1.18, 0);
  scene.add(platform, ring);

  const { phone, screenCanvas, screenTex } = phoneModel();
  scene.add(phone);

  // Feixe da câmera: pirâmide de linhas do celular até o boneco.
  const beamGeo = new THREE.BufferGeometry();
  beamGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(8 * 3), 3));
  const beam = new THREE.LineSegments(beamGeo, new THREE.LineBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.55 }));
  scene.add(beam);

  // Nuvem de pontos da prévia, amostrada da superfície do boneco.
  const sampler = new MeshSurfaceSampler(new THREE.Mesh(mergeGeometries([body, joints]))).build();
  const positions = new Float32Array(POINTS * 3);
  const angles = new Float32Array(POINTS);
  const captured = new Float32Array(POINTS);
  const tmp = new THREE.Vector3();
  for (let i = 0; i < POINTS; i++) {
    sampler.sample(tmp);
    positions.set([tmp.x, tmp.y, tmp.z], i * 3);
    angles[i] = Math.atan2(tmp.x, tmp.z);
  }
  const cloudGeo = new THREE.BufferGeometry();
  cloudGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  cloudGeo.setAttribute('aCaptured', new THREE.BufferAttribute(captured, 1));
  const cloudMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uColor: { value: ACCENT }, uSize: { value: 5 * Math.min(window.devicePixelRatio || 1, 2) } },
    vertexShader: `attribute float aCaptured; varying float vC; uniform float uSize;
      void main(){ vC=aCaptured; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=uSize*(0.35+aCaptured*0.65)*(3.0/-mv.z); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying float vC; uniform vec3 uColor;
      void main(){ vec2 d=gl_PointCoord-.5; if(dot(d,d)>.25) discard; vec3 c=mix(uColor,vec3(1.),smoothstep(.85,1.,vC)*.4); gl_FragColor=vec4(c,vC*.95); }`,
  });
  const cloud = new THREE.Points(cloudGeo, cloudMat);
  const preview = new THREE.Group();
  preview.add(cloud);
  preview.position.set(PREVIEW_X, 0.02, 0);
  const previewBase = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.012, 64), new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.12 }));
  previewBase.position.set(PREVIEW_X, 0, 0);
  const previewRing = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.003, 6, 120), new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.6 }));
  previewRing.rotation.x = Math.PI / 2;
  previewRing.position.set(PREVIEW_X, 0.01, 0);
  scene.add(preview, previewBase, previewRing);

  const center = new THREE.Vector3(-0.35, 1.0, 0);
  const corners = [[-0.24, 0.62], [0.24, 0.62], [0.24, -0.62], [-0.24, -0.62]];
  const cycle = (Math.PI * 4) / ORBIT_SPEED; // duas voltas
  let lastProgress = 0;

  function frame(t) {
    const local = t % cycle;
    const angle = local * ORBIT_SPEED;
    const fading = local > cycle - 1.2;

    const px = center.x + Math.sin(angle) * ORBIT_RADIUS;
    const pz = Math.cos(angle) * ORBIT_RADIUS;
    const py = 1.18 + Math.sin(angle * 2) * 0.05;
    phone.position.set(px, py, pz);
    phone.lookAt(center.x, py - 0.1, 0);
    phone.rotateY(Math.PI); // a câmera traseira aponta para o boneco, a tela para fora

    const beamPos = beamGeo.attributes.position.array;
    corners.forEach(([dx, dy], i) => {
      const side = new THREE.Vector3(Math.cos(angle), 0, -Math.sin(angle)).multiplyScalar(dx);
      beamPos.set([px, py, pz, center.x + side.x, py - 0.18 + dy, side.z], i * 6);
    });
    beamGeo.attributes.position.needsUpdate = true;
    beam.material.opacity = fading ? 0 : 0.5;

    // Pontos capturados: a câmera vê os pontos cujo ângulo está voltado para ela.
    let count = 0;
    for (let i = 0; i < POINTS; i++) {
      if (local < 0.05) captured[i] = 0;
      let diff = Math.abs(((angles[i] - angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (diff < 0.5 && captured[i] < 1) captured[i] = Math.min(1, captured[i] + 0.08);
      if (fading) captured[i] *= 0.9;
      if (captured[i] > 0.5) count++;
    }
    cloudGeo.attributes.aCaptured.needsUpdate = true;
    preview.rotation.y = t * 0.35;
    figure.rotation.y = Math.sin(t * 0.4) * 0.06;

    const progress = fading ? lastProgress : count / POINTS;
    lastProgress = progress;
    drawPhoneScreen(screenCanvas, progress, t);
    screenTex.needsUpdate = true;
  }

  stage.start();
  return stage;
}
