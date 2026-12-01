// Controle do mouse por gestos: uma mão 3D com os 21 pontos de rastreamento (padrão MediaPipe)
// move o cursor na tela do MacBook com o indicador e clica ao juntar polegar e indicador.
// O polegar chega à ponta do indicador por cinemática inversa (CCD).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createStage, damp } from './stage.js';

const ACCENT = new THREE.Color('#6aa9ff');
const CYCLE = 5.6;
const FINGERS = [
  { x: -0.03, len: [0.045, 0.028, 0.022], r: 0.0092 },  // indicador
  { x: -0.01, len: [0.05, 0.031, 0.024], r: 0.0095 },   // médio
  { x: 0.011, len: [0.046, 0.029, 0.022], r: 0.009 },   // anelar
  { x: 0.03, len: [0.036, 0.022, 0.019], r: 0.0082 },   // mínimo
];
const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]];

function segment(length, radius, material) {
  const pivot = new THREE.Group();
  const geo = new THREE.CapsuleGeometry(radius, length - radius * 0.6, 6, 12);
  geo.translate(0, length / 2, 0);
  pivot.add(new THREE.Mesh(geo, material));
  const end = new THREE.Group();
  end.position.y = length;
  pivot.add(end);
  return { pivot, end };
}

function chain(lengths, radius, material) {
  const joints = [];
  let parent = null;
  let root = null;
  lengths.forEach((len, i) => {
    const s = segment(len, radius * (1 - i * 0.08), material);
    if (parent) parent.add(s.pivot); else root = s.pivot;
    joints.push(s.pivot);
    parent = s.end;
  });
  return { root, joints, tip: parent };
}

function buildHand() {
  const clay = new THREE.MeshStandardMaterial({ color: '#d7dce5', roughness: 0.6, metalness: 0.02 });
  const hand = new THREE.Group();
  const palm = new THREE.Mesh(new RoundedBoxGeometry(0.084, 0.092, 0.026, 4, 0.012), clay);
  palm.position.y = 0.05;
  const wristMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.05, 6, 12), clay);
  wristMesh.position.y = -0.02;
  hand.add(palm, wristMesh);

  const fingers = FINGERS.map((f) => {
    const c = chain(f.len, f.r, clay);
    c.root.position.set(f.x, 0.094, 0);
    hand.add(c.root);
    return c;
  });
  const thumbBase = new THREE.Group();
  thumbBase.position.set(-0.038, 0.022, 0.006);
  thumbBase.rotation.set(0.45, 0.35, 0.42);
  hand.add(thumbBase);
  const thumb = chain([0.04, 0.032, 0.026], 0.0105, clay);
  thumbBase.add(thumb.root);
  const wrist = new THREE.Group();
  hand.add(wrist);
  return { hand, fingers, thumb, thumbBase, wrist };
}

/** CCD: gira as juntas da cadeia para levar a ponta até o alvo (coordenadas do mundo). */
function solveCCD(joints, tip, target, iterations = 6) {
  const tipPos = new THREE.Vector3();
  const jointPos = new THREE.Vector3();
  const toTip = new THREE.Vector3();
  const toTarget = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const parentQ = new THREE.Quaternion();
  for (let it = 0; it < iterations; it++) {
    for (let j = joints.length - 1; j >= 0; j--) {
      const joint = joints[j];
      joint.updateWorldMatrix(true, true);
      tip.getWorldPosition(tipPos);
      joint.getWorldPosition(jointPos);
      toTip.subVectors(tipPos, jointPos).normalize();
      toTarget.subVectors(target, jointPos).normalize();
      q.setFromUnitVectors(toTip, toTarget);
      joint.parent.getWorldQuaternion(parentQ);
      const worldQ = joint.getWorldQuaternion(new THREE.Quaternion());
      joint.quaternion.copy(parentQ.clone().invert().multiply(q.multiply(worldQ)));
    }
  }
}

function drawScreen(ctx, w, h, cursor, click, t) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#e9f0ff'); g.addColorStop(1, '#c9dafc');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(0, 0, w, 28);
  ctx.fillStyle = '#0a0a0a'; ctx.font = '600 15px sans-serif'; ctx.fillText('Gestos', 18, 19);
  // janela
  const wx = w * 0.16; const wy = h * 0.17; const ww = w * 0.68; const wh = h * 0.66;
  ctx.fillStyle = '#ffffff'; roundRect(ctx, wx, wy, ww, wh, 18); ctx.fill();
  ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(wx + 24 + i * 20, wy + 22, 6, 0, Math.PI * 2); ctx.fill(); });
  ctx.fillStyle = '#0a0a0a'; ctx.font = '600 30px sans-serif'; ctx.fillText('Controle por gestos', wx + 32, wy + 84);
  ctx.fillStyle = '#4a5160'; ctx.font = '400 18px sans-serif'; ctx.fillText('Indicador move · pinça clica', wx + 32, wy + 116);
  // botões-alvo
  const targets = [0, 1, 2].map((i) => ({ x: wx + 32 + i * (ww - 64) / 3, y: wy + 150, w: (ww - 64) / 3 - 16, h: wh - 190 }));
  targets.forEach((r, i) => {
    const over = cursor.x > r.x && cursor.x < r.x + r.w && cursor.y > r.y && cursor.y < r.y + r.h;
    const pressed = over && click > 0;
    ctx.fillStyle = pressed ? '#1f5fd6' : over ? '#dbe7ff' : '#f3f5f9';
    roundRect(ctx, r.x, r.y, r.w, r.h, 14); ctx.fill();
    ctx.fillStyle = pressed ? '#ffffff' : '#1f5fd6';
    ctx.font = '600 22px sans-serif';
    ctx.fillText(['Abrir', 'Arrastar', 'Rolar'][i], r.x + 20, r.y + r.h - 22);
  });
  if (click > 0) {
    ctx.strokeStyle = `rgba(31,95,214,${click})`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cursor.x, cursor.y, 14 + (1 - click) * 40, 0, Math.PI * 2); ctx.stroke();
  }
  // cursor
  ctx.save(); ctx.translate(cursor.x, cursor.y); ctx.scale(1.6, 1.6);
  ctx.fillStyle = '#0a0a0a'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 22); ctx.lineTo(6, 16); ctx.lineTo(11, 27); ctx.lineTo(15, 25); ctx.lineTo(10, 14); ctx.lineTo(18, 14); ctx.closePath();
  ctx.fill(); ctx.stroke(); ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

/** @param {HTMLElement} host */
export function mountHand(host, modelUrl) {
  const stage = createStage(host, { fov: 30, onFrame: frame, framing: { position: [0, 0.25, 1.0], target: [0, 0.1, 0], aspect: 1.25 } });
  const { scene, camera } = stage;

  const { hand, fingers, thumb, thumbBase, wrist } = buildHand();
  const handRoot = new THREE.Group();
  handRoot.add(hand);
  hand.scale.setScalar(1.0);
  hand.rotation.set(-0.12, 0.5, 0.08);
  scene.add(handRoot);

  // Pontos e ligações do rastreamento, desenhados por cima da mão.
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0042, 12, 10), new THREE.MeshBasicMaterial({ color: ACCENT, depthTest: false }), 21);
  dots.renderOrder = 2;
  const linesGeo = new THREE.BufferGeometry();
  linesGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BONES.length * 6), 3));
  const lines = new THREE.LineSegments(linesGeo, new THREE.LineBasicMaterial({ color: ACCENT, depthTest: false, transparent: true, opacity: 0.9 }));
  lines.renderOrder = 1;
  const pulse = new THREE.Mesh(new THREE.RingGeometry(0.008, 0.011, 32), new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, depthTest: false, side: THREE.DoubleSide }));
  pulse.renderOrder = 3;
  scene.add(dots, lines, pulse);

  // Tela do MacBook: textura desenhada em canvas.
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 1024; screenCanvas.height = 640;
  const ctx = screenCanvas.getContext('2d');
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.flipY = false;
  screenTex.anisotropy = 4;
  const laptop = new THREE.Group();
  laptop.position.set(0.15, 0, -0.06);
  laptop.rotation.y = -0.42;
  scene.add(laptop);
  new GLTFLoader().load(modelUrl, (gltf) => {
    gltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => {
        if (m.name.startsWith('Display')) {
          m.map = screenTex; m.emissive = new THREE.Color('#ffffff'); m.emissiveMap = screenTex; m.emissiveIntensity = 0.55; m.needsUpdate = true;
        }
      });
    });
    laptop.add(gltf.scene);
    host.classList.add('is-ready');
  });

  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.42, 48), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.25 }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0.08, -0.001, -0.02);
  scene.add(shadow);

  const landmarks = Array.from({ length: 21 }, () => new THREE.Vector3());
  const dummy = new THREE.Object3D();
  const indexTip = new THREE.Vector3();
  const thumbRest = new THREE.Vector3();
  const target = new THREE.Vector3();
  const cursor = { x: 512, y: 320 };
  let click = 0;

  const ease = (x) => 0.5 - Math.cos(Math.PI * Math.min(1, Math.max(0, x))) / 2;

  function pose(t) {
    const c = t % CYCLE;
    // trajetória do indicador: passeia, para sobre "Abrir"/"Arrastar", pinça, segue
    const path = c / CYCLE;
    const mx = Math.sin(path * Math.PI * 2) * 0.05;
    const my = Math.cos(path * Math.PI * 4) * 0.018;
    handRoot.position.set(-0.19 + mx, 0.07 + my, 0.06);
    const pinch = ease((c - 2.2) / 0.35) * (1 - ease((c - 2.9) / 0.35)) + ease((c - 4.4) / 0.3) * (1 - ease((c - 4.95) / 0.3));
    fingers.forEach((f, i) => {
      const curl = i === 0 ? 0.08 + pinch * 0.45 : 0.95 + i * 0.12;
      f.joints.forEach((j, k) => j.rotation.set(curl * (k === 0 ? 0.9 : 1.15), 0, i === 0 ? 0.04 : -0.03 * i));
    });
    thumbBase.rotation.set(0.45, 0.35, 0.42);
    thumb.joints.forEach((j, k) => j.rotation.set(0.18 * k, 0, -0.12));
    hand.updateWorldMatrix(true, true);
    thumb.tip.getWorldPosition(thumbRest);
    fingers[0].tip.getWorldPosition(indexTip);
    if (pinch > 0.01) {
      target.lerpVectors(thumbRest, indexTip, pinch);
      solveCCD(thumb.joints, thumb.tip, target);
    }
    return { pinch, mx, my };
  }

  function collectLandmarks() {
    hand.getWorldPosition(landmarks[0]);
    landmarks[0].y -= 0.0;
    const thumbJoints = [thumb.joints[0], thumb.joints[1], thumb.joints[2]];
    thumbJoints.forEach((j, k) => j.getWorldPosition(landmarks[1 + k]));
    thumb.tip.getWorldPosition(landmarks[4]);
    fingers.forEach((f, i) => {
      f.joints.forEach((j, k) => j.getWorldPosition(landmarks[5 + i * 4 + k]));
      f.tip.getWorldPosition(landmarks[8 + i * 4]);
    });
  }

  function frame(t, dt) {
    const { pinch, mx, my } = pose(t);
    collectLandmarks();
    landmarks.forEach((p, i) => { dummy.position.copy(p); dummy.updateMatrix(); dots.setMatrixAt(i, dummy.matrix); });
    dots.instanceMatrix.needsUpdate = true;
    const arr = linesGeo.attributes.position.array;
    BONES.forEach(([a, b], i) => { arr.set([landmarks[a].x, landmarks[a].y, landmarks[a].z, landmarks[b].x, landmarks[b].y, landmarks[b].z], i * 6); });
    linesGeo.attributes.position.needsUpdate = true;

    const clicking = pinch > 0.85;
    click = clicking ? 1 : damp(click, 0, 6, dt);
    pulse.position.copy(landmarks[8]).lerp(landmarks[4], 0.5);
    pulse.lookAt(camera.position);
    pulse.scale.setScalar(1 + (1 - click) * 2.5);
    pulse.material.opacity = click * 0.9;

    cursor.x = damp(cursor.x, 512 + (mx / 0.05) * 300, 10, dt || 1);
    cursor.y = damp(cursor.y, 380 - (my / 0.018) * 60, 10, dt || 1);
    drawScreen(ctx, 1024, 640, cursor, click, t);
    screenTex.needsUpdate = true;
  }

  stage.start();
  return stage;
}
