// Ilustrações em SVG dos projetos futuros (sem imagens externas).
import { svg } from './dom.js';

// 21 pontos da mão no padrão de marcos do MediaPipe Hands (coordenadas da ilustração).
const HAND = [
  [150, 280], [115, 255], [92, 225], [80, 195], [78, 168],
  [125, 180], [118, 135], [114, 105], [111, 75],
  [150, 175], [152, 125], [153, 92], [154, 62],
  [174, 182], [182, 138], [187, 110], [190, 85],
  [195, 195], [208, 165], [216, 145], [222, 125],
];
const BONES = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 13], [13, 17],
  [9, 10], [10, 11], [11, 12], [13, 14], [14, 15], [15, 16], [0, 17], [17, 18], [18, 19], [19, 20],
];

function handArt() {
  const root = svg('svg', { viewBox: '0 0 720 360', role: 'presentation' });
  const hand = svg('g', { transform: 'translate(40 10)' });
  for (const [a, b] of BONES) {
    const [x1, y1] = HAND[a];
    const [x2, y2] = HAND[b];
    hand.append(svg('line', { x1, y1, x2, y2, class: 'art-line' }));
  }
  HAND.forEach(([cx, cy], i) => hand.append(svg('circle', { cx, cy, r: i === 8 || i === 4 ? 6 : 4, class: i === 8 || i === 4 ? 'art-dot art-dot--accent' : 'art-dot' })));
  hand.append(svg('circle', { cx: 78, cy: 168, r: 10, class: 'art-pulse' }));
  root.append(hand);

  // Tela com o cursor que acompanha o indicador.
  root.append(svg('rect', { x: 360, y: 50, width: 320, height: 210, rx: 10, class: 'art-dim' }));
  root.append(svg('line', { x1: 470, y1: 260, x2: 470, y2: 300, class: 'art-dim' }));
  root.append(svg('line', { x1: 570, y1: 260, x2: 570, y2: 300, class: 'art-dim' }));
  root.append(svg('line', { x1: 440, y1: 300, x2: 600, y2: 300, class: 'art-dim' }));
  root.append(svg('path', { d: 'M151 85 C 260 40, 330 60, 470 120', class: 'art-orbit' }));
  const cursor = svg('g', { class: 'art-cursor-move' });
  cursor.append(svg('path', { d: 'M0 0 L0 22 L6 16 L11 27 L15 25 L10 14 L18 14 Z', class: 'art-cursor' }));
  const cursorWrap = svg('g', { transform: 'translate(470 110)' });
  cursorWrap.append(cursor);
  root.append(cursorWrap);
  return root;
}

function seeded(seed) {
  let s = seed;
  return () => ((s = (s * 48271) % 2147483647) / 2147483647);
}

function insideFigure(x, y) {
  const head = ((x - 360) / 24) ** 2 + ((y - 92) / 26) ** 2 <= 1;
  const torso = ((x - 360) / 42) ** 2 + ((y - 170) / 58) ** 2 <= 1;
  const legs = y > 205 && y < 318 && (Math.abs(x - 346) < 11 || Math.abs(x - 374) < 11);
  const arms = y > 128 && y < 236 && (Math.abs(x - (308 - (y - 128) * 0.08)) < 8 || Math.abs(x - (412 + (y - 128) * 0.08)) < 8);
  return head || torso || legs || arms;
}

function scannerArt() {
  const root = svg('svg', { viewBox: '0 0 720 360', role: 'presentation' });
  root.append(svg('ellipse', { cx: 360, cy: 300, rx: 250, ry: 46, class: 'art-orbit' }));
  const cloud = svg('g', { class: 'art-cloud' });
  const rand = seeded(11);
  let placed = 0;
  for (let tries = 0; placed < 320 && tries < 6000; tries++) {
    const x = 290 + rand() * 140;
    const y = 60 + rand() * 260;
    if (!insideFigure(x, y)) continue;
    const dot = svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: (1.2 + rand() * 1.4).toFixed(2) });
    const phase = Math.acos(Math.max(-1, Math.min(1, (x - 360) / 70))) / (Math.PI * 2);
    dot.style.setProperty('--d', `${(-phase * 8).toFixed(2)}s`);
    cloud.append(dot);
    placed++;
  }
  root.append(cloud);
  const phone = svg('g', { class: 'art-phone-move' });
  phone.append(svg('rect', { x: -11, y: -19, width: 22, height: 38, rx: 4, class: 'art-phone' }));
  phone.append(svg('circle', { cx: 0, cy: -11, r: 3, class: 'art-dot--accent' }));
  root.append(phone);
  return root;
}

const NODES = [[120, 180], [260, 90], [260, 270], [400, 180], [540, 90], [540, 270], [640, 180]];
const LINKS = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5], [4, 6], [5, 6], [1, 4], [2, 5]];

function networkArt() {
  const root = svg('svg', { viewBox: '0 0 760 360', role: 'presentation' });
  for (const [a, b] of LINKS) {
    const [x1, y1] = NODES[a];
    const [x2, y2] = NODES[b];
    root.append(svg('line', { x1, y1, x2, y2, class: 'art-link' }));
  }
  NODES.forEach(([x, y], i) => {
    root.append(svg('rect', { x: x - 22, y: y - 16, width: 44, height: 32, rx: 6, class: 'art-node' }));
    root.append(svg('circle', { cx: x - 10, cy: y + 6, r: 2.5, class: i % 2 ? 'art-dot--accent' : 'art-dot' }));
  });
  return root;
}

const ARTS = { maos: handArt, scanner: scannerArt, rede: networkArt };

/** @param {string} kind */
export function createFutureArt(kind) {
  return (ARTS[kind] ?? scannerArt)();
}
