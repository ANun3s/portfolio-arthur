// Scanner 3D de pessoas: manequim articulado sobre uma plataforma, um iPhone circulando com o feixe
// da câmera e um anel de varredura; ao lado, o MacBook mostra na tela a prévia 3D (nuvem de pontos)
// renderizada ao vivo, que se completa conforme novos ângulos são capturados.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createStage } from './stage.js';
import { ACCENT, applyStudio, contactShadow, limbGeometry, loadLaptop, mannequinMaterials, roundRect, studioFloor } from './kit.js';

const POINTS = 7000;
const ORBIT_RADIUS = 1.0;
const ORBIT_SPEED = 0.5;
const FIGURE_X = -0.55;
const LAPTOP_SCALE = 2.4;

/** Manequim de artista (metros, pés em y = 0): segmentos e articulações separados. */
function mannequin() {
  const shell = [];
  const joints = [];
  const J = (c, r) => { const g = new THREE.SphereGeometry(r, 28, 18); g.translate(...c); joints.push(g); };
  // Cabeça em forma de ovo e pescoço
  const head = new THREE.SphereGeometry(0.105, 40, 28); head.scale(0.88, 1.18, 0.98); head.translate(0, 1.62, 0.005); shell.push(head);
  shell.push(...limbGeometry([0, 1.43, 0], [0, 1.52, 0.005], 0.04, 0.036));
  J([0, 1.43, 0], 0.045);
  // Tórax e pelve em volumes separados, com a cintura articulada
  const chest = new THREE.SphereGeometry(1, 40, 28); chest.scale(0.155, 0.19, 0.1); chest.translate(0, 1.255, 0); shell.push(chest);
  const pelvis = new THREE.SphereGeometry(1, 40, 28); pelvis.scale(0.135, 0.1, 0.09); pelvis.translate(0, 0.955, 0); shell.push(pelvis);
  J([0, 1.08, 0], 0.062);
  // Braços em pose relaxada
  [-1, 1].forEach((s) => {
    J([s * 0.2, 1.37, 0], 0.052);
    shell.push(...limbGeometry([s * 0.2, 1.35, 0], [s * 0.27, 1.09, 0.02], 0.045, 0.04));
    J([s * 0.275, 1.075, 0.02], 0.04);
    shell.push(...limbGeometry([s * 0.276, 1.06, 0.02], [s * 0.31, 0.83, 0.06], 0.037, 0.03));
    J([s * 0.312, 0.82, 0.062], 0.03);
    const handG = new THREE.SphereGeometry(1, 24, 16); handG.scale(0.03, 0.06, 0.018); handG.translate(s * 0.318, 0.76, 0.07); shell.push(handG);
    // Pernas
    J([s * 0.09, 0.88, 0], 0.06);
    shell.push(...limbGeometry([s * 0.09, 0.86, 0], [s * 0.1, 0.5, 0.01], 0.064, 0.05));
    J([s * 0.1, 0.48, 0.012], 0.05);
    shell.push(...limbGeometry([s * 0.1, 0.46, 0.012], [s * 0.1, 0.1, 0], 0.048, 0.038));
    J([s * 0.1, 0.085, 0], 0.036);
    const foot = new RoundedBoxGeometry(0.085, 0.06, 0.22, 4, 0.025); foot.translate(s * 0.1, 0.03, 0.05); shell.push(foot);
  });
  const nonIndexed = (list) => list.map((g) => (g.index ? g.toNonIndexed() : g));
  return { shell: mergeGeometries(nonIndexed(shell)), joints: mergeGeometries(nonIndexed(joints)) };
}

function iphone() {
  const phone = new THREE.Group();
  const titanium = new THREE.MeshPhysicalMaterial({ color: '#c9c3b9', metalness: 0.92, roughness: 0.28, clearcoat: 0.4 });
  const glassBack = new THREE.MeshPhysicalMaterial({ color: '#d8d4cc', metalness: 0.1, roughness: 0.55 });
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.0716, 0.149, 0.0083, 6, 0.0105), titanium);
  const back = new THREE.Mesh(new RoundedBoxGeometry(0.068, 0.145, 0.001, 4, 0.0095), glassBack);
  back.position.z = -0.0038;
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 360; screenCanvas.height = 760;
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.143), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
  screen.position.z = 0.00422;
  // Módulo de câmera triplo, flash e LiDAR
  const plateau = new THREE.Mesh(new RoundedBoxGeometry(0.036, 0.036, 0.0022, 4, 0.008), glassBack);
  plateau.position.set(-0.0152, 0.0535, -0.0048);
  const lensGlass = new THREE.MeshPhysicalMaterial({ color: '#05070d', metalness: 0.6, roughness: 0.08, clearcoat: 1 });
  const ring = new THREE.MeshPhysicalMaterial({ color: '#b9b2a6', metalness: 0.95, roughness: 0.2 });
  [[-0.0232, 0.0615], [-0.0232, 0.0455], [-0.0078, 0.0535]].forEach(([x, y]) => {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.0068, 0.0068, 0.0028, 32), ring);
    r.rotation.x = Math.PI / 2; r.position.set(x, y, -0.0062);
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.003, 32), lensGlass);
    l.rotation.x = Math.PI / 2; l.position.set(x, y, -0.0066);
    phone.add(r, l);
  });
  const flash = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.002, 20), new THREE.MeshBasicMaterial({ color: '#fff4dc' }));
  flash.rotation.x = Math.PI / 2; flash.position.set(-0.0078, 0.0655, -0.0062);
  const lidar = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.002, 20), lensGlass);
  lidar.rotation.x = Math.PI / 2; lidar.position.set(-0.0078, 0.0415, -0.0062);
  phone.add(body, back, screen, plateau, flash, lidar);
  phone.scale.setScalar(3.2);
  return { phone, screenCanvas, screenTex };
}

function drawPhone(canvas, progress, t) {
  const ctx = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  ctx.fillStyle = '#05070d'; ctx.fillRect(0, 0, w, h);
  const g = ctx.createRadialGradient(w / 2, h * 0.45, 10, w / 2, h * 0.45, h * 0.6);
  g.addColorStop(0, '#13254a'); g.addColorStop(1, '#05070d');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#000'; roundRect(ctx, w / 2 - 62, 22, 124, 34, 17); ctx.fill(); // Dynamic Island
  ctx.fillStyle = '#f4f6fb'; ctx.font = '600 22px Geist, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Escaneando', w / 2, 104);
  ctx.fillStyle = '#a9b3c7'; ctx.font = '400 16px Geist, sans-serif'; ctx.fillText('Caminhe devagar ao redor', w / 2, 130);
  // Silhueta pontilhada
  ctx.fillStyle = '#6aa9ff';
  for (let i = 0; i < 220; i++) {
    const a = i * 2.399; const r = Math.sqrt(i / 220);
    const y = h * 0.47 + (r * Math.sin(a)) * 170;
    const x = w / 2 + (r * Math.cos(a)) * (y < h * 0.3 ? 30 : 58);
    ctx.globalAlpha = 0.25 + 0.75 * ((Math.sin(a + t * 3) + 1) / 2) * progress;
    ctx.fillRect(x - 2, y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
  // Anel de progresso
  const cy = h - 150;
  ctx.lineWidth = 10; ctx.strokeStyle = '#1b2438'; ctx.beginPath(); ctx.arc(w / 2, cy, 54, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#6aa9ff'; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(w / 2, cy, 54, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress); ctx.stroke();
  ctx.fillStyle = '#f4f6fb'; ctx.font = '600 28px Geist, sans-serif'; ctx.fillText(`${Math.round(progress * 100)}%`, w / 2, cy + 10);
  ctx.textAlign = 'left';
}

/** @param {HTMLElement} host */
export function mountScanner(host, modelUrl) {
  const stage = createStage(host, { fov: 30, onFrame: frame, framing: { position: [0.15, 1.45, 5.2], target: [0.15, 0.82, 0], aspect: 1.45 } });
  const { scene, camera, renderer } = stage;
  applyStudio(renderer, scene, 0.55);

  scene.add(studioFloor(3.2, '#070b14'));

  // Plataforma giratória com anel de luz e marcações
  const turntable = new THREE.Group();
  turntable.position.x = FIGURE_X;
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.6, 0.06, 96), new THREE.MeshPhysicalMaterial({ color: '#111a2c', metalness: 0.5, roughness: 0.28, clearcoat: 0.8 }));
  disc.position.y = 0.03;
  const lightRing = new THREE.Mesh(new THREE.TorusGeometry(0.585, 0.006, 12, 160), new THREE.MeshBasicMaterial({ color: ACCENT }));
  lightRing.rotation.x = Math.PI / 2; lightRing.position.y = 0.062;
  const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.004, 0.002, 0.03), new THREE.MeshBasicMaterial({ color: '#4a5d82' }), 72);
  const d = new THREE.Object3D();
  for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; d.position.set(Math.sin(a) * 0.5, 0.061, Math.cos(a) * 0.5); d.rotation.y = a; d.scale.z = i % 6 === 0 ? 1.8 : 1; d.updateMatrix(); ticks.setMatrixAt(i, d.matrix); }
  turntable.add(disc, lightRing, ticks);
  const shadow = contactShadow(0.75, 0.7); shadow.position.y = 0.002;
  turntable.add(shadow);
  scene.add(turntable);

  // Manequim
  const mats = mannequinMaterials();
  const { shell, joints } = mannequin();
  const figure = new THREE.Group();
  figure.add(new THREE.Mesh(shell, mats.shell), new THREE.Mesh(joints, mats.joint));
  figure.position.set(FIGURE_X, 0.06, 0);
  scene.add(figure);

  // Pontos capturados sobre o corpo (sobreposição de realidade aumentada)
  const sampler = new MeshSurfaceSampler(new THREE.Mesh(mergeGeometries([shell, joints]))).build();
  const positions = new Float32Array(POINTS * 3);
  const angles = new Float32Array(POINTS);
  const heights = new Float32Array(POINTS);
  const captured = new Float32Array(POINTS);
  const tmp = new THREE.Vector3();
  for (let i = 0; i < POINTS; i++) {
    sampler.sample(tmp);
    positions.set([tmp.x, tmp.y, tmp.z], i * 3);
    angles[i] = Math.atan2(tmp.x, tmp.z);
    heights[i] = tmp.y;
  }
  const cloudGeo = new THREE.BufferGeometry();
  cloudGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  cloudGeo.setAttribute('aCaptured', new THREE.BufferAttribute(captured, 1));
  const pointMaterial = (size, alpha) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: ACCENT }, uSize: { value: size * Math.min(window.devicePixelRatio || 1, 2) }, uAlpha: { value: alpha } },
    vertexShader: `attribute float aCaptured; varying float vC; varying float vH; uniform float uSize;
      void main(){ vC=aCaptured; vH=position.y; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=uSize*(.4+aCaptured*.6)*(3./-mv.z); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying float vC; varying float vH; uniform vec3 uColor; uniform float uAlpha;
      void main(){ vec2 d=gl_PointCoord-.5; float r=dot(d,d); if(r>.25) discard; vec3 c=mix(uColor*.8,vec3(.85,.92,1.),smoothstep(.2,1.7,vH)*.5); gl_FragColor=vec4(c,vC*uAlpha*(1.-r*3.)); }`,
  });
  const overlay = new THREE.Points(cloudGeo, pointMaterial(3.2, 0.55));
  overlay.position.copy(figure.position);
  scene.add(overlay);

  // Anel de varredura (LiDAR) que sobe e desce pelo corpo
  const sweep = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.0035, 8, 128), new THREE.MeshBasicMaterial({ color: '#bcd6ff', transparent: true, opacity: 0.85 }));
  sweep.rotation.x = Math.PI / 2;
  const sweepDisc = new THREE.Mesh(new THREE.CircleGeometry(0.34, 96), new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  sweepDisc.rotation.x = -Math.PI / 2;
  scene.add(sweep, sweepDisc);

  // iPhone e feixe da câmera (cone translúcido + arestas)
  const { phone, screenCanvas, screenTex } = iphone();
  scene.add(phone);
  const coneGeo = new THREE.ConeGeometry(0.42, 1, 48, 1, true);
  coneGeo.translate(0, -0.5, 0);
  coneGeo.rotateX(-Math.PI / 2);
  const cone = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(cone);
  const orbitPath = new THREE.Mesh(new THREE.TorusGeometry(ORBIT_RADIUS, 0.002, 6, 200), new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.35 }));
  orbitPath.rotation.x = Math.PI / 2; orbitPath.position.set(FIGURE_X, 1.2, 0);
  scene.add(orbitPath);

  // Prévia no MacBook: a nuvem de pontos renderizada numa textura e aplicada à tela.
  const previewTarget = new THREE.WebGLRenderTarget(1024, 640, { samples: 4 });
  previewTarget.texture.colorSpace = THREE.SRGBColorSpace;
  previewTarget.texture.repeat.set(1, -1);
  previewTarget.texture.offset.set(0, 1);
  previewTarget.texture.wrapT = THREE.RepeatWrapping;
  const previewScene = new THREE.Scene();
  previewScene.background = new THREE.Color('#070b16');
  const previewCam = new THREE.PerspectiveCamera(32, 1024 / 640, 0.1, 20);
  previewCam.position.set(0, 1.05, 3.6);
  previewCam.lookAt(0, 0.88, 0);
  const previewCloud = new THREE.Points(cloudGeo, pointMaterial(5.5, 1));
  const previewPivot = new THREE.Group();
  previewPivot.add(previewCloud);
  const grid = new THREE.PolarGridHelper(0.9, 12, 6, 64, '#1f5fd6', '#18253f');
  previewPivot.add(grid);
  previewScene.add(previewPivot);

  const laptop = new THREE.Group();
  laptop.position.set(0.9, 0, 0.35);
  laptop.rotation.y = -0.55;
  laptop.scale.setScalar(LAPTOP_SCALE);
  scene.add(laptop);
  const laptopShadow = contactShadow(0.32 * LAPTOP_SCALE, 0.6);
  laptopShadow.position.set(0.9, 0.002, 0.3);
  laptopShadow.scale.set(1.2, 0.8, 1);
  scene.add(laptopShadow);
  loadLaptop(modelUrl, previewTarget.texture, 0.9).then(({ group }) => { laptop.add(group); host.classList.add('is-ready'); })
    .catch((e) => console.error('[portfólio] MacBook indisponível:', e));

  const center = new THREE.Vector3(FIGURE_X, 1.0, 0);
  const cycle = (Math.PI * 4) / ORBIT_SPEED; // duas voltas por captura
  let lastProgress = 0;

  function frame(t) {
    const local = t % cycle;
    const angle = local * ORBIT_SPEED;
    const fading = local > cycle - 1.4;

    const px = center.x + Math.sin(angle) * ORBIT_RADIUS;
    const pz = Math.cos(angle) * ORBIT_RADIUS;
    const py = 1.2 + Math.sin(angle * 2) * 0.04;
    phone.position.set(px, py, pz);
    phone.lookAt(center.x, py - 0.15, 0);
    phone.rotateY(Math.PI); // câmera traseira para o manequim, tela para fora
    cone.position.copy(phone.position);
    cone.lookAt(center.x, 0.95, 0);
    cone.scale.set(1, 1.15, phone.position.distanceTo(center) * 0.98);
    cone.material.opacity = fading ? 0 : 0.07;

    const sweepY = 0.12 + (Math.sin(t * 1.3) * 0.5 + 0.5) * 1.62;
    sweep.position.set(FIGURE_X, sweepY, 0); sweepDisc.position.set(FIGURE_X, sweepY, 0);
    const width = sweepY > 1.45 ? 0.17 : sweepY > 0.95 ? 0.36 : 0.26;
    sweep.scale.setScalar(width / 0.34); sweepDisc.scale.setScalar(width / 0.34);

    let count = 0;
    for (let i = 0; i < POINTS; i++) {
      if (local < 0.05) captured[i] = 0;
      const diff = Math.abs(((angles[i] - angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      const nearSweep = Math.abs(heights[i] - sweepY) < 0.1;
      if ((diff < 0.55 || (nearSweep && diff < 1.2)) && captured[i] < 1) captured[i] = Math.min(1, captured[i] + (nearSweep ? 0.14 : 0.06));
      if (fading) captured[i] *= 0.9;
      if (captured[i] > 0.5) count++;
    }
    cloudGeo.attributes.aCaptured.needsUpdate = true;

    const progress = fading ? lastProgress : count / POINTS;
    lastProgress = progress;
    drawPhone(screenCanvas, progress, t);
    screenTex.needsUpdate = true;

    previewPivot.rotation.y = t * 0.4;
    renderer.setRenderTarget(previewTarget);
    renderer.render(previewScene, previewCam);
    renderer.setRenderTarget(null);

    figure.rotation.y = Math.sin(t * 0.3) * 0.04;
    overlay.rotation.y = figure.rotation.y;
    camera.position.set(stage.base.x + Math.sin(t * 0.2) * 0.12, stage.base.y, stage.base.z);
    camera.lookAt(0.15, 0.82, 0);
  }

  stage.start();
  return stage;
}
