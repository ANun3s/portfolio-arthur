// Controle do mouse por gestos: mão de manequim com os 21 pontos de rastreamento (padrão MediaPipe)
// diante do MacBook. O feixe da webcam acompanha a mão; na tela, o app mostra o esqueleto na prévia
// da câmera, o cursor segue o indicador e a pinça (polegar + indicador, por cinemática inversa) clica.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createStage, damp } from './stage.js';
import { ACCENT, applyStudio, contactShadow, glowSprite, loadLaptop, mannequinMaterials, roundRect, studioFloor } from './kit.js';

const CYCLE = 7.2;
const FINGERS = [
  { x: -0.029, z: 0.001, len: [0.044, 0.027, 0.021], r: 0.0088, splay: 0.06 },  // indicador
  { x: -0.0095, z: 0, len: [0.049, 0.031, 0.023], r: 0.0092, splay: 0.0 },      // médio
  { x: 0.0105, z: 0, len: [0.045, 0.028, 0.021], r: 0.0087, splay: -0.05 },     // anelar
  { x: 0.0285, z: -0.001, len: [0.035, 0.022, 0.018], r: 0.0078, splay: -0.12 }, // mínimo
];
const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]];
const TIPS = new Set([4, 8, 12, 16, 20]);
// Roteiro do cursor (coordenadas normalizadas da área de conteúdo da janela) e das pinças.
const KEYS = [
  { t: 0.0, x: 0.2, y: 0.75 }, { t: 1.4, x: 0.22, y: 0.55 }, { t: 2.6, x: 0.22, y: 0.55 },
  { t: 3.8, x: 0.52, y: 0.55 }, { t: 5.0, x: 0.52, y: 0.55 }, { t: 6.4, x: 0.2, y: 0.75 }, { t: CYCLE, x: 0.2, y: 0.75 },
];
const PINCHES = [[1.6, 2.35], [4.05, 4.8]];

const ease = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

function cursorAt(t) {
  for (let i = 0; i < KEYS.length - 1; i++) {
    const a = KEYS[i]; const b = KEYS[i + 1];
    if (t >= a.t && t <= b.t) { const k = ease((t - a.t) / (b.t - a.t || 1)); return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; }
  }
  return { x: KEYS[0].x, y: KEYS[0].y };
}

function pinchAt(t) {
  return Math.max(...PINCHES.map(([a, b]) => ease((t - a) / 0.28) * (1 - ease((t - (b - 0.28)) / 0.28))));
}

function segment(length, radius, mats, jointScale = 1.18) {
  const pivot = new THREE.Group();
  const joint = new THREE.Mesh(new THREE.SphereGeometry(radius * jointScale, 24, 16), mats.joint);
  const geo = new THREE.CapsuleGeometry(radius, Math.max(0.001, length - radius * 2.1), 8, 20);
  geo.translate(0, length / 2, 0);
  pivot.add(joint, new THREE.Mesh(geo, mats.shell));
  const end = new THREE.Group();
  end.position.y = length;
  pivot.add(end);
  return { pivot, end };
}

function chain(lengths, radius, mats) {
  const joints = [];
  let parent = null; let root = null;
  lengths.forEach((len, i) => {
    const s = segment(len, radius * (1 - i * 0.07), mats);
    if (parent) parent.add(s.pivot); else root = s.pivot;
    joints.push(s.pivot);
    parent = s.end;
  });
  return { root, joints, tip: parent };
}

function buildHand(mats) {
  const hand = new THREE.Group();
  // Palma: bloco arredondado + almofada do polegar (tenar) + leve volume no dorso.
  const palm = new RoundedBoxGeometry(0.078, 0.084, 0.026, 6, 0.0125);
  palm.translate(0, 0.052, 0);
  const thenar = new THREE.SphereGeometry(1, 32, 20);
  thenar.scale(0.022, 0.03, 0.014);
  thenar.translate(-0.026, 0.03, 0.006);
  const heel = new THREE.SphereGeometry(1, 32, 20);
  heel.scale(0.036, 0.018, 0.013);
  heel.translate(0.004, 0.014, 0);
  hand.add(new THREE.Mesh(mergeGeometries([palm, thenar, heel].map((g) => (g.index ? g.toNonIndexed() : g))), mats.shell));
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.024, 0.07, 32), mats.shell);
  wrist.position.y = -0.03;
  const wristJoint = new THREE.Mesh(new THREE.SphereGeometry(0.026, 32, 20), mats.joint);
  wristJoint.scale.set(1, 0.7, 0.7);
  wristJoint.position.y = 0.004;
  hand.add(wrist, wristJoint);

  const fingers = FINGERS.map((f) => {
    const c = chain(f.len, f.r, mats);
    c.root.position.set(f.x, 0.094, f.z);
    c.root.userData.splay = f.splay;
    hand.add(c.root);
    return c;
  });
  const thumbBase = new THREE.Group();
  thumbBase.position.set(-0.034, 0.024, 0.008);
  hand.add(thumbBase);
  const thumb = chain([0.036, 0.03, 0.024], 0.0104, mats);
  thumbBase.add(thumb.root);
  return { hand, fingers, thumb, thumbBase };
}

/** CCD: gira as juntas para levar a ponta até o alvo (coordenadas do mundo). */
function solveCCD(joints, tip, target, iterations = 8) {
  const tipPos = new THREE.Vector3(); const jointPos = new THREE.Vector3();
  const toTip = new THREE.Vector3(); const toTarget = new THREE.Vector3();
  const q = new THREE.Quaternion(); const parentQ = new THREE.Quaternion(); const worldQ = new THREE.Quaternion();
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
      joint.getWorldQuaternion(worldQ);
      joint.quaternion.copy(parentQ.invert().multiply(q.multiply(worldQ)));
    }
  }
}

// ---------- Tela do MacBook ----------
const SW = 1280; const SH = 800;
const WIN = { x: 150, y: 96, w: 980, h: 560 };
const CAM = { x: WIN.x + 24, y: WIN.y + 64, w: 360, h: 270 };
const AREA = { x: WIN.x + 412, y: WIN.y + 64, w: WIN.w - 436, h: WIN.h - 88 };
const TARGETS = ['Abrir', 'Arrastar', 'Rolar'];

function targetRects() {
  const gap = 18; const w = (AREA.w - gap * 2) / 3; const h = 170;
  return TARGETS.map((label, i) => ({ label, x: AREA.x + i * (w + gap), y: AREA.y + 150, w, h }));
}

function drawScreen(ctx, state) {
  const { cursor, click, pinch, skeleton, t } = state;
  // Papel de parede
  const g = ctx.createLinearGradient(0, 0, SW, SH);
  g.addColorStop(0, '#0b1f4a'); g.addColorStop(0.55, '#1f5fd6'); g.addColorStop(1, '#9cc2ff');
  ctx.fillStyle = g; ctx.fillRect(0, 0, SW, SH);
  const glow = ctx.createRadialGradient(SW * 0.75, SH * 0.2, 0, SW * 0.75, SH * 0.2, SW * 0.6);
  glow.addColorStop(0, 'rgba(255,255,255,.28)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, SW, SH);
  // Barra de menus
  ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(0, 0, SW, 34);
  ctx.fillStyle = '#ffffff'; ctx.font = '600 17px Geist, sans-serif'; ctx.fillText('Gestos', 24, 23);
  ctx.font = '400 17px Geist, sans-serif'; ['Arquivo', 'Editar', 'Ver', 'Janela'].forEach((m, i) => ctx.fillText(m, 104 + i * 86, 23));
  ctx.textAlign = 'right'; ctx.fillText('100%  ▮  qua. 10:24', SW - 24, 23); ctx.textAlign = 'left';
  // Janela
  ctx.save();
  ctx.shadowColor = 'rgba(5,10,30,.45)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 18;
  ctx.fillStyle = '#ffffff'; roundRect(ctx, WIN.x, WIN.y, WIN.w, WIN.h, 22); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#f3f5f9'; roundRect(ctx, WIN.x, WIN.y, WIN.w, 46, 22); ctx.fill(); ctx.fillRect(WIN.x, WIN.y + 24, WIN.w, 22);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(WIN.x + 26 + i * 22, WIN.y + 23, 7, 0, Math.PI * 2); ctx.fill(); });
  ctx.fillStyle = '#0a0a0a'; ctx.font = '600 18px Geist, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Controle por gestos', WIN.x + WIN.w / 2, WIN.y + 29); ctx.textAlign = 'left';
  // Prévia da câmera com o esqueleto da mão
  ctx.fillStyle = '#0a0f1c'; roundRect(ctx, CAM.x, CAM.y, CAM.w, CAM.h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(106,169,255,.18)'; ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(CAM.x + (CAM.w / 6) * i, CAM.y); ctx.lineTo(CAM.x + (CAM.w / 6) * i, CAM.y + CAM.h); ctx.stroke(); }
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(CAM.x, CAM.y + (CAM.h / 4) * i); ctx.lineTo(CAM.x + CAM.w, CAM.y + (CAM.h / 4) * i); ctx.stroke(); }
  if (skeleton) {
    ctx.strokeStyle = 'rgba(106,169,255,.95)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    BONES.forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(skeleton[a][0], skeleton[a][1]); ctx.lineTo(skeleton[b][0], skeleton[b][1]); ctx.stroke(); });
    skeleton.forEach(([x, y], i) => {
      ctx.fillStyle = TIPS.has(i) ? '#ffffff' : '#6aa9ff';
      ctx.beginPath(); ctx.arc(x, y, TIPS.has(i) ? 6 : 4.5, 0, Math.PI * 2); ctx.fill();
    });
  }
  ctx.fillStyle = 'rgba(10,15,28,.7)'; roundRect(ctx, CAM.x + 12, CAM.y + 12, 132, 28, 14); ctx.fill();
  ctx.fillStyle = '#28c840'; ctx.beginPath(); ctx.arc(CAM.x + 28, CAM.y + 26, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f4f6fb'; ctx.font = '500 14px Geist Mono, monospace'; ctx.fillText('21 pontos', CAM.x + 40, CAM.y + 31);
  // Estado do gesto
  const state0 = pinch > 0.85 ? 'Pinça: clique' : 'Indicador: mover';
  ctx.fillStyle = pinch > 0.85 ? '#1f5fd6' : '#e8ecf3'; roundRect(ctx, CAM.x, CAM.y + CAM.h + 18, CAM.w, 44, 12); ctx.fill();
  ctx.fillStyle = pinch > 0.85 ? '#ffffff' : '#0a0a0a'; ctx.font = '600 17px Geist, sans-serif'; ctx.fillText(state0, CAM.x + 18, CAM.y + CAM.h + 46);
  ctx.fillStyle = '#4a5160'; ctx.font = '400 15px Geist, sans-serif';
  ctx.fillText('Python · MediaPipe · webcam', CAM.x, CAM.y + CAM.h + 96);
  // Área de conteúdo
  ctx.fillStyle = '#0a0a0a'; ctx.font = '600 34px Geist, sans-serif'; ctx.fillText('Escolha uma ação', AREA.x, AREA.y + 44);
  ctx.fillStyle = '#4a5160'; ctx.font = '400 18px Geist, sans-serif'; ctx.fillText('Aponte com o indicador e junte o polegar para clicar.', AREA.x, AREA.y + 80);
  targetRects().forEach((r) => {
    const over = cursor.x > r.x && cursor.x < r.x + r.w && cursor.y > r.y && cursor.y < r.y + r.h;
    const pressed = over && click > 0.05;
    ctx.save();
    if (over) { ctx.shadowColor = 'rgba(31,95,214,.35)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8; }
    ctx.fillStyle = pressed ? '#1f5fd6' : over ? '#dbe7ff' : '#f3f5f9';
    roundRect(ctx, r.x, r.y + (pressed ? 3 : 0), r.w, r.h, 18); ctx.fill();
    ctx.restore();
    ctx.fillStyle = pressed ? '#ffffff' : '#1f5fd6'; ctx.font = '600 24px Geist, sans-serif';
    ctx.fillText(r.label, r.x + 22, r.y + r.h - 24 + (pressed ? 3 : 0));
    ctx.strokeStyle = pressed ? '#ffffff' : '#1f5fd6'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(r.x + 40, r.y + 44 + (pressed ? 3 : 0), 16, 0, Math.PI * 2); ctx.stroke();
  });
  if (click > 0.02) {
    ctx.strokeStyle = `rgba(31,95,214,${click})`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cursor.x, cursor.y, 16 + (1 - click) * 46, 0, Math.PI * 2); ctx.stroke();
  }
  // Dock
  ctx.fillStyle = 'rgba(255,255,255,.28)'; roundRect(ctx, SW / 2 - 190, SH - 78, 380, 62, 20); ctx.fill();
  ['#ffffff', '#6aa9ff', '#1f5fd6', '#bcd6ff', '#0b1f4a'].forEach((c, i) => { ctx.fillStyle = c; roundRect(ctx, SW / 2 - 168 + i * 70, SH - 68, 46, 46, 12); ctx.fill(); });
  // Cursor
  ctx.save(); ctx.translate(cursor.x, cursor.y); ctx.scale(1.7 - click * 0.15, 1.7 - click * 0.15);
  ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
  ctx.fillStyle = '#0a0a0a'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 22); ctx.lineTo(6, 16); ctx.lineTo(11, 27); ctx.lineTo(15, 25); ctx.lineTo(10, 14); ctx.lineTo(18, 14); ctx.closePath();
  ctx.fill(); ctx.stroke(); ctx.restore();
  void t;
}

/** @param {HTMLElement} host */
export function mountHand(host, modelUrl) {
  const stage = createStage(host, { fov: 28, onFrame: frame, framing: { position: [0.02, 0.22, 0.98], target: [0.02, 0.1, 0], aspect: 1.25 } });
  const { scene, camera, renderer } = stage;
  applyStudio(renderer, scene, 0.6);

  const mats = mannequinMaterials();
  const { hand, fingers, thumb, thumbBase } = buildHand(mats);
  const handRoot = new THREE.Group();
  handRoot.add(hand);
  hand.scale.setScalar(1.15);
  hand.rotation.set(-0.08, 0.62, 0.06);
  scene.add(handRoot);

  // Pontos de rastreamento: núcleo branco + halo azul; pontas do polegar e do indicador maiores.
  const coreMat = new THREE.MeshBasicMaterial({ color: '#ffffff', depthTest: false, transparent: true });
  const dots = Array.from({ length: 21 }, (_, i) => {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(i === 4 || i === 8 ? 0.0034 : 0.0024, 12, 10), coreMat);
    core.renderOrder = 6;
    g.add(core, glowSprite(ACCENT, i === 4 || i === 8 ? 0.02 : 0.011, 0.75));
    scene.add(g);
    return g;
  });
  const linesGeo = new THREE.BufferGeometry();
  linesGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BONES.length * 6), 3));
  const lines = new THREE.LineSegments(linesGeo, new THREE.LineBasicMaterial({ color: ACCENT, depthTest: false, transparent: true, opacity: 0.85 }));
  lines.renderOrder = 4;
  scene.add(lines);
  const pinchRing = new THREE.Mesh(new THREE.RingGeometry(0.009, 0.0115, 48), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthTest: false, side: THREE.DoubleSide }));
  pinchRing.renderOrder = 7;
  scene.add(pinchRing);

  // Moldura de rastreamento (cantos) e feixe da webcam.
  const hudGeo = new THREE.BufferGeometry();
  hudGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(16 * 3), 3));
  const hud = new THREE.LineSegments(hudGeo, new THREE.LineBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.9, depthTest: false }));
  hud.renderOrder = 4;
  const beamGeo = new THREE.BufferGeometry();
  beamGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(8 * 3), 3));
  const beam = new THREE.LineSegments(beamGeo, new THREE.LineBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.28, depthWrite: false }));
  scene.add(hud, beam);

  // Mesa e MacBook
  const floor = studioFloor(1.1, '#070b14');
  scene.add(floor);
  const laptopShadow = contactShadow(0.26, 0.6);
  laptopShadow.position.set(0.16, 0.001, -0.05);
  laptopShadow.scale.set(1.25, 0.8, 1);
  scene.add(laptopShadow);
  const handShadow = contactShadow(0.07, 0.35);
  scene.add(handShadow);

  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = SW; screenCanvas.height = SH;
  const ctx = screenCanvas.getContext('2d');
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.flipY = false;
  screenTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const laptop = new THREE.Group();
  laptop.position.set(0.16, 0, -0.06);
  laptop.rotation.y = -0.38;
  scene.add(laptop);
  const webcam = new THREE.Vector3(0.16, 0.2, -0.05);
  loadLaptop(modelUrl, screenTex, 0.65).then(({ group, box }) => {
    laptop.add(group);
    laptop.updateWorldMatrix(true, true);
    const top = new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y - 0.008, box.max.z);
    webcam.copy(laptop.localToWorld(new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y - 0.009, (box.min.z + box.max.z) / 2 - 0.02)));
    void top;
    host.classList.add('is-ready');
  }).catch((e) => console.error('[portfólio] MacBook indisponível:', e));

  const landmarks = Array.from({ length: 21 }, () => new THREE.Vector3());
  const thumbRest = new THREE.Vector3(); const indexTip = new THREE.Vector3(); const target = new THREE.Vector3();
  const proj = new THREE.Vector3(); const box = new THREE.Box3();
  const cursor = { x: 600, y: 500 };
  let click = 0;

  function pose(c) {
    const cur = cursorAt(c);
    const pinch = pinchAt(c);
    // A mão se move como quem controla o cursor (menor amplitude que o cursor na tela).
    handRoot.position.set(-0.2 + (cur.x - 0.36) * 0.11, 0.052 + (0.62 - cur.y) * 0.05, 0.08);
    handRoot.rotation.set(0, 0, Math.sin(c * 0.9) * 0.03);
    fingers.forEach((f, i) => {
      const curl = i === 0 ? 0.06 + pinch * 0.5 : 1.05 + i * 0.1;
      f.joints.forEach((j, k) => j.rotation.set(curl * (k === 0 ? 0.85 : 1.1), 0, k === 0 ? f.root.userData.splay : 0));
    });
    thumbBase.rotation.set(0.5, 0.42, 0.38);
    thumb.joints.forEach((j, k) => j.rotation.set(0.12 + 0.16 * k, 0, -0.1));
    hand.updateWorldMatrix(true, true);
    thumb.tip.getWorldPosition(thumbRest);
    fingers[0].tip.getWorldPosition(indexTip);
    if (pinch > 0.01) { target.lerpVectors(thumbRest, indexTip, pinch * 0.96); solveCCD(thumb.joints, thumb.tip, target); }
    return { cur, pinch };
  }

  function collect() {
    hand.getWorldPosition(landmarks[0]);
    thumb.joints.forEach((j, k) => j.getWorldPosition(landmarks[1 + k]));
    thumb.tip.getWorldPosition(landmarks[4]);
    fingers.forEach((f, i) => {
      f.joints.forEach((j, k) => j.getWorldPosition(landmarks[5 + i * 4 + k]));
      f.tip.getWorldPosition(landmarks[8 + i * 4]);
    });
  }

  function frame(t, dt) {
    const c = t % CYCLE;
    const { cur, pinch } = pose(c);
    collect();
    landmarks.forEach((p, i) => dots[i].position.copy(p));
    const arr = linesGeo.attributes.position.array;
    BONES.forEach(([a, b], i) => arr.set([landmarks[a].x, landmarks[a].y, landmarks[a].z, landmarks[b].x, landmarks[b].y, landmarks[b].z], i * 6));
    linesGeo.attributes.position.needsUpdate = true;

    // Moldura: retângulo de cantos em volta da mão, de frente para a câmera.
    box.setFromPoints(landmarks).expandByScalar(0.012);
    const cx = (box.min.x + box.max.x) / 2; const cy = (box.min.y + box.max.y) / 2; const cz = box.max.z;
    const hw = (box.max.x - box.min.x) / 2; const hh = (box.max.y - box.min.y) / 2; const k = Math.min(hw, hh) * 0.35;
    const h = hudGeo.attributes.position.array; let n = 0;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
      const x = cx + sx * hw; const y = cy + sy * hh;
      h.set([x, y, cz, x - sx * k, y, cz, x, y, cz, x, y - sy * k, cz], n); n += 12;
    });
    hudGeo.attributes.position.needsUpdate = true;
    const b = beamGeo.attributes.position.array;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy], i) => b.set([webcam.x, webcam.y, webcam.z, cx + sx * hw, cy + sy * hh, cz], i * 6));
    beamGeo.attributes.position.needsUpdate = true;
    handShadow.position.set(cx, 0.001, landmarks[0].z);

    const clicking = pinch > 0.85;
    click = clicking ? 1 : damp(click, 0, 5, dt || 0.016);
    pinchRing.position.copy(landmarks[8]).lerp(landmarks[4], 0.5);
    pinchRing.lookAt(camera.position);
    pinchRing.scale.setScalar(1 + (1 - click) * 2.2);
    pinchRing.material.opacity = click * 0.95;

    // Cursor na tela + esqueleto 2D na prévia da câmera (projeção da mão vista pela câmera da cena).
    const tx = AREA.x + cur.x * AREA.w; const ty = AREA.y + cur.y * AREA.h;
    cursor.x = damp(cursor.x, tx, 12, dt || 1); cursor.y = damp(cursor.y, ty, 12, dt || 1);
    const skeleton = landmarks.map((p) => {
      proj.copy(p).sub(new THREE.Vector3(cx, cy, cz));
      return [CAM.x + CAM.w * (0.5 - proj.x * 3.2), CAM.y + CAM.h * (0.52 - proj.y * 3.2)];
    });
    drawScreen(ctx, { cursor, click, pinch, skeleton, t });
    screenTex.needsUpdate = true;

    // Câmera respira devagar em volta da cena.
    camera.position.set(stage.base.x + Math.sin(t * 0.25) * 0.05, stage.base.y + Math.sin(t * 0.18) * 0.01, stage.base.z);
    camera.lookAt(0.02, 0.1, 0);
  }

  stage.start();
  return stage;
}
