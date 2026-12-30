// Kanti Path meshes: the gate road, the divided road with its red taxi and tempo
// lane, the welfare building on the gate corner, the army hospital, the microvan
// park, the shops and Mahankal temple, the planted divider and the island with its
// big tree. Layout is in kantiPath.ts; addKanti places everything in the sukraScene
// chain. Builders facing +Z put their front at z = 0 and spread along local x.
import { villageMesh, type V, type VillageMesh } from '../lounge/mesh';
import { houses } from './sukraShops';
import { board, shopfront, streetLamp, tree, windows, type Put } from './newRoadStreet';
import {
  gateRails,
  gateRoad,
  island,
  kanti,
  kantiCrossings,
  kantiLamps,
  kantiRails,
  lanes,
  redLane,
  templeSteps,
} from './kantiPath';

const ink = '#211b26',
  ivory = '#fff2d6',
  gold = '#e7b04a',
  paving = '#c8baa5',
  asphalt = '#4b4c51',
  stone = '#e9e3d8',
  shade = '#d8cfbf',
  green = '#3f7b5c';
const signs = [-1, 1];

// ---------------------------------------------------------------------------
// Small shared pieces.
function balustrade(m: VillageMesh, x0: number, x1: number, y: number, z: number, h = 0.95, colour = stone) {
  m.box((x0 + x1) / 2, y, z, x1 - x0, 0.12, 0.34, colour);
  m.box((x0 + x1) / 2, y + h - 0.12, z, x1 - x0 + 0.1, 0.14, 0.4, colour);
  for (let x = x0 + 0.18; x < x1 - 0.1; x += 0.3) {
    m.box(x, y + 0.12, z, 0.12, h - 0.24, 0.12, colour);
    m.box(x, y + 0.36, z, 0.18, 0.18, 0.18, shade);
  }
}
function column(m: VillageMesh, x: number, y0: number, y1: number, z: number, r = 0.32, colour = stone) {
  m.box(x, y0, z, r * 2.8, 0.32, r * 2.8, shade);
  m.branch([x, y0 + 0.32, z], [x, y1 - 0.36, z], r, r * 0.88, colour);
  m.box(x, y1 - 0.36, z, r * 2.5, 0.18, r * 2.5, shade);
  m.box(x, y1 - 0.18, z, r * 3, 0.18, r * 3, colour);
}
/** A pediment facing +Z with its cornice and roof slopes. */
function pediment(m: VillageMesh, x: number, y: number, z: number, w: number, h: number, depth: number, colour = stone) {
  m.box(x, y - 0.3, z - depth / 2, w + 0.5, 0.3, depth + 0.4, shade);
  m.tri([x - w / 2, y, z + 0.18], [x + w / 2, y, z + 0.18], [x, y + h, z + 0.18], colour);
  for (const s of signs)
    m.quad([x + (s * w) / 2 + s * 0.25, y, z + 0.3], [x, y + h + 0.2, z + 0.3], [x, y + h + 0.2, z - depth], [x + (s * w) / 2 + s * 0.25, y, z - depth], shade);
  m.crown(x, y + h * 0.4, z + 0.25, h * 0.2, '#cdbfa8');
}
/** Arched iron grille between two pillars, facing +Z. */
function archedGrille(m: VillageMesh, x0: number, x1: number, y: number, h: number, z: number, colour = '#262c2d') {
  const w = x1 - x0,
    mid = (x0 + x1) / 2;
  for (let x = x0 + 0.12; x < x1; x += 0.16) {
    const t = (x - mid) / (w / 2);
    m.box(x, y, z, 0.03, h * (0.78 + 0.22 * Math.sqrt(Math.max(0, 1 - t * t))), 0.03, colour);
  }
  m.box(mid, y + 0.2, z, w, 0.05, 0.05, colour);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI,
      b = ((i + 1) / 12) * Math.PI;
    m.branch([mid - (w / 2) * Math.cos(a), y + h * 0.78 + h * 0.22 * Math.sin(a), z], [mid - (w / 2) * Math.cos(b), y + h * 0.78 + h * 0.22 * Math.sin(b), z], 0.03, 0.03, colour);
  }
}
/** A palm with a ringed trunk and drooping fronds. */
function palm(m: VillageMesh, x: number, y: number, z: number, h: number, lean = 0.4) {
  const top: V = [x + lean, y + h, z];
  m.branch([x, y, z], top, 0.17, 0.13, '#7b6a52');
  for (let k = 1; k < 7; k++) m.box(x + (lean * k) / 7, y + (h * k) / 7, z, 0.36, 0.06, 0.36, '#6a5a45');
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const tip: V = [top[0] + 2.1 * Math.cos(a), top[1] - 0.9, top[2] + 2.1 * Math.sin(a)];
    const side: V = [-Math.sin(a) * 0.32, 0, Math.cos(a) * 0.32];
    const mid: V = [top[0] + 1.2 * Math.cos(a), top[1] + 0.35, top[2] + 1.2 * Math.sin(a)];
    const col = i % 2 ? '#4c8a3a' : '#3d7533';
    m.tri(top, [mid[0] + side[0], mid[1], mid[2] + side[2]], mid, col);
    m.tri(top, mid, [mid[0] - side[0], mid[1], mid[2] - side[2]], col);
    m.tri([mid[0] + side[0], mid[1], mid[2] + side[2]], tip, mid, col);
    m.tri(mid, tip, [mid[0] - side[0], mid[1], mid[2] - side[2]], col);
  }
}
/** A broad old shade tree with spreading limbs. */
function bigTree(m: VillageMesh, x: number, y: number, z: number, scale = 1) {
  const bark = '#5d4a3b',
    leaves = ['#2f5a2f', '#3e6c35', '#4f7d3c', '#2b4b2c'];
  m.branch([x, y, z], [x, y + 4.5 * scale, z], 0.75 * scale, 0.55 * scale, bark);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + 0.3,
      r = (3.2 + (i % 2)) * scale;
    const end: V = [x + r * Math.cos(a), y + (7.5 + (i % 3)) * scale, z + r * Math.sin(a)];
    m.branch([x, y + 4.2 * scale, z], end, 0.34 * scale, 0.14 * scale, bark);
    m.crown(end[0], end[1] + 1 * scale, end[2], (2.4 + (i % 3) * 0.4) * scale, leaves[i % 4]);
  }
  for (let i = 0; i < 8; i++) {
    const a = i * 0.79;
    m.crown(x + 2.4 * scale * Math.cos(a), y + (10 + (i % 3) * 0.6) * scale, z + 2.4 * scale * Math.sin(a), 2.6 * scale, leaves[(i + 1) % 4]);
  }
  m.crown(x, y + 11.8 * scale, z, 2.8 * scale, leaves[2]);
}
/** Strings of prayer flags between two points, sagging in the middle. */
function prayerFlags(m: VillageMesh, a: V, b: V, sag: number, count: number) {
  const colours = ['#2c5fb8', '#f4f1e6', '#c8282c', '#2f8f4e', '#e8c23a'];
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const x = a[0] + (b[0] - a[0]) * t,
      z = a[2] + (b[2] - a[2]) * t,
      y = a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t);
    const dx = (b[0] - a[0]) / count,
      dz = (b[2] - a[2]) / count;
    m.quad([x - dx * 0.4, y, z - dz * 0.4], [x + dx * 0.4, y, z + dz * 0.4], [x + dx * 0.4, y - 0.42, z + dz * 0.4], [x - dx * 0.4, y - 0.42, z - dz * 0.4], colours[i % 5]);
  }
  for (let i = 0; i < 8; i++) {
    const t0 = i / 8,
      t1 = (i + 1) / 8;
    const p = (t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t) + 0.02, a[2] + (b[2] - a[2]) * t];
    m.branch(p(t0), p(t1), 0.012, 0.012, '#3a3a3a');
  }
}

// ---------------------------------------------------------------------------
// Vehicles waiting in the red lane. Each faces +Z.
/** The white electric tempo with a green band: one front wheel, a passenger box behind. */
export function tempo() {
  const m = villageMesh(true);
  const white = '#f3f2ec',
    band = '#2f8a4c';
  // Passenger box and cab.
  m.box(0, 0.42, -0.55, 1.42, 1.48, 2.3, white);
  m.box(0, 0.42, 0.95, 1.18, 1.32, 0.75, white);
  m.quad([-0.58, 1.74, 1.33], [0.58, 1.74, 1.33], [0.6, 0.95, 1.55], [-0.6, 0.95, 1.55], '#2f3b44');
  m.box(0, 0.42, 1.42, 1.1, 0.55, 0.25, white);
  m.box(0, 1.92, -0.2, 1.5, 0.08, 3.1, '#e2e1da');
  // Green band, windows and the open back.
  for (const s of signs) {
    m.box(s * 0.715, 0.72, -0.55, 0.02, 0.16, 2.3, band);
    m.box(s * 0.6, 0.72, 0.95, 0.02, 0.14, 0.75, band);
    for (let k = 0; k < 3; k++) m.box(s * 0.716, 1.18, -1.35 + k * 0.62, 0.02, 0.48, 0.5, '#33424b');
    m.box(s * 0.6, 1.08, 0.95, 0.02, 0.55, 0.55, '#33424b');
    m.box(s * 0.62, 0.32, -1.15, 0.14, 0.42, 0.42, '#1d1d20');
    m.box(s * 0.75, 0.9, 1.25, 0.08, 0.06, 0.16, '#222222');
  }
  m.box(0, 0.32, 1.3, 0.14, 0.42, 0.42, '#1d1d20');
  m.box(0, 0.55, -1.71, 1.2, 1.25, 0.03, '#2b2b2f');
  m.box(0, 0.62, 1.56, 0.48, 0.2, 0.03, band);
  m.box(0, 0.8, 1.56, 0.9, 0.08, 0.03, '#f6e7a6');
  return m.vertices();
}
/** A white microvan with a coloured stripe. */
export function microvan(stripe = '#2b5fb0') {
  return () => {
    const m = villageMesh(true);
    const white = '#f1f0ea';
    m.box(0, 0.38, -0.2, 1.72, 1.6, 4.1, white);
    m.quad([-0.82, 1.98, 1.85], [0.82, 1.98, 1.85], [0.86, 1.28, 2.38], [-0.86, 1.28, 2.38], '#2f3b44');
    m.box(0, 0.38, 2.12, 1.72, 0.92, 0.55, white);
    m.box(0, 1.98, -0.2, 1.62, 0.06, 4.0, '#e3e2dc');
    for (const s of signs) {
      m.box(s * 0.865, 1.25, -0.4, 0.02, 0.58, 3.2, '#2f3b44');
      m.box(s * 0.866, 0.88, -0.2, 0.02, 0.14, 4.0, stripe);
      m.box(s * 0.866, 0.7, -0.2, 0.02, 0.05, 4.0, stripe);
      for (const z of [1.45, -1.55]) m.box(s * 0.78, 0.0, z, 0.22, 0.62, 0.62, '#1d1d20');
    }
    m.box(0, 0.7, 2.4, 1.5, 0.12, 0.04, '#d8d8d2');
    for (const s of signs) m.box(s * 0.62, 0.9, 2.41, 0.28, 0.14, 0.03, '#fff4bf');
    m.box(0, 0.55, -2.26, 1.4, 0.95, 0.03, '#2f3b44');
    return m.vertices();
  };
}
/** A small white taxi with a yellow roof rack. */
export function taxiCab() {
  const m = villageMesh(true);
  m.box(0, 0.3, 0, 1.55, 0.62, 3.6, '#f2f1ec');
  m.box(0, 0.92, -0.25, 1.4, 0.58, 2.0, '#f2f1ec');
  m.box(0, 0.98, -0.25, 1.42, 0.42, 1.9, '#34414a');
  m.box(0, 1.5, -0.25, 1.3, 0.1, 1.8, '#e8c23a');
  for (const s of signs) {
    for (const z of [1.15, -1.2]) m.box(s * 0.7, 0, z, 0.2, 0.55, 0.55, '#1d1d20');
    m.box(s * 0.782, 0.45, 0, 0.02, 0.09, 3.4, '#c8282c');
  }
  m.box(0, 1.6, -0.25, 0.6, 0.14, 0.24, '#f6e7a6');
  return m.vertices();
}

// ---------------------------------------------------------------------------
// Paving: the gate road and Kanti Path with kerbs, markings, the red lane and crossings.
export function kantiPaving() {
  const m = villageMesh(true);
  const { drawWest: w0, drawEast: w1 } = kanti;
  const len = w1 - w0,
    mid = (w0 + w1) / 2;
  const [gl, gr] = gateRoad.kerbs;
  // Gate road.
  m.box(110, -0.2, (gateRoad.from + kanti.kerbN) / 2, gr - gl, 0.2, gateRoad.from - kanti.kerbN, asphalt);
  for (const [a, b] of [
    [gateRoad.left, gl],
    [gr, gateRoad.right],
  ]) {
    m.box((a + b) / 2, -0.2, (gateRoad.from + kanti.kerbN) / 2, b - a, 0.34, gateRoad.from - kanti.kerbN, paving);
    for (let z = gateRoad.from - 1.2; z > kanti.kerbN; z -= 1.2) m.box((a + b) / 2, 0.14, z, b - a, 0.004, 0.035, '#a89a86');
  }
  for (const x of [gl, gr])
    for (let z = gateRoad.from; z > kanti.kerbN + 0.5; z -= 1)
      m.box(x + (x < 110 ? 0.11 : -0.11), -0.05, z - 0.5, 0.22, 0.2, 1, Math.round(z) % 2 ? '#2f2f33' : '#e9e6df');
  for (let z = gateRoad.from - 4; z > kanti.kerbN + 4; z -= 6) m.box(110, 0, z, 0.16, 0.012, 3, '#f1efe6');
  // Kanti Path carriageways, the red lane and both pavements.
  m.box(mid, -0.2, (kanti.kerbN + kanti.redN) / 2, len, 0.2, kanti.kerbN - kanti.redN, asphalt);
  m.box(mid, -0.18, (kanti.redN + kanti.kerbS) / 2, len, 0.2, kanti.redN - kanti.kerbS, '#b8685b');
  for (let x = w0 + 2; x < w1; x += 3.4) m.box(x, 0.02, (kanti.redN + kanti.kerbS) / 2, 0.06, 0.004, kanti.redN - kanti.kerbS - 0.3, '#a45a4f');
  const pavements: [number, number, number, number][] = [
    [w0, gateRoad.left, kanti.north, kanti.kerbN],
    [gateRoad.right, w1, kanti.north, kanti.kerbN],
    [gateRoad.left, gl, kanti.north, kanti.kerbN],
    [gr, gateRoad.right, kanti.north, kanti.kerbN],
    [w0, w1, kanti.kerbS, kanti.south],
  ];
  for (const [a, b, n, s2] of pavements) {
    m.box((a + b) / 2, -0.2, (n + s2) / 2, b - a, 0.34, n - s2, paving);
    for (let x = a + 1.2; x < b; x += 1.2) m.box(x, 0.14, (n + s2) / 2, 0.035, 0.004, n - s2, '#ad9f8b');
  }
  // Black and white kerbs.
  for (const [z, d] of [
    [kanti.kerbN, -1],
    [kanti.kerbS, 1],
  ] as const)
    for (let x = w0; x < w1; x++) {
      if (z === kanti.kerbN && x > gl - 1 && x < gr) continue;
      m.box(x + 0.5, -0.05, z + d * 0.11, 1, 0.2, 0.22, x % 2 ? '#2f2f33' : '#e9e6df');
    }
  // Lane lines: dashed between lanes, solid by the divider and along the red lane.
  for (const z of [-374.2, -383.8]) for (let x = w0 + 2; x < w1; x += 6) m.box(x, 0, z, 3, 0.012, 0.14, '#f1efe6');
  for (const z of [kanti.medianN - 0.35, kanti.medianS + 0.35, kanti.redN + 0.08]) m.box(mid, 0, z, len, 0.012, 0.13, '#f1efe6');
  m.box(mid, 0, kanti.kerbN - 0.4, len, 0.012, 0.12, '#e2bd3a');
  for (const c of kantiCrossings) {
    for (let z = kanti.kerbN - 0.7; z > kanti.redN; z -= 1.1) m.box(c, 0, z, 4.4, 0.014, 0.55, '#f1efe6');
    for (const s of signs) m.box(c + s * 3.2, 0, (kanti.kerbN + kanti.redN) / 2, 0.3, 0.012, kanti.kerbN - kanti.redN - 0.6, '#f1efe6');
  }
  // Ground beyond the south side, out to the end of the city ground.
  m.box(mid, -0.3, -421, len, 0.3, 51, '#7b8c52');
  return m.vertices();
}

/** The divider: a low brick planter with flowers and shrubs, palms, and the wider island with its big tree. */
export function kantiDivider() {
  const m = villageMesh(true);
  const brick = '#9b4f3d',
    soil = '#5b4435',
    flowers = ['#d8263a', '#f2c33b', '#ef8fb8', '#ffffff', '#e86a2a'];
  const runs: [number, number, number, number][] = [];
  let x = kanti.drawWest;
  const stops = [...kantiCrossings.map((c) => [c - 2.4, c + 2.4]), [island.from, island.to]].sort((a, b) => a[0] - b[0]);
  for (const [a, b] of stops) {
    if (a > x) runs.push([x, a, kanti.medianN, kanti.medianS]);
    if (b - a > 6) runs.push([a, b, island.north, island.south]);
    x = b;
  }
  runs.push([x, kanti.drawEast, kanti.medianN, kanti.medianS]);
  for (const [a, b, n, s] of runs) {
    const w = b - a,
      c = (a + b) / 2,
      d = n - s;
    m.box(c, -0.05, (n + s) / 2, w, 0.5, d, brick);
    m.box(c, 0.45, (n + s) / 2, w - 0.1, 0.06, d - 0.1, '#b06048');
    m.box(c, 0.46, (n + s) / 2, w - 0.4, 0.05, d - 0.4, soil);
    for (let k = a + 0.6; k < b - 0.4; k += 0.9) {
      const r = Math.sin(k * 3.7);
      m.crown(k, 0.62, (n + s) / 2 + 0.25 * r, 0.32 + 0.08 * r, r > 0.2 ? '#3f7a38' : '#55893f');
      if (Math.abs(r) > 0.4) m.crown(k + 0.3, 0.78, (n + s) / 2 - 0.25 * r, 0.14, flowers[Math.floor(Math.abs(k * 7)) % 5]);
    }
    for (let k = a + 7; k < b - 4; k += 15) palm(m, k, 0.5, (n + s) / 2, 4.5 + 1.2 * Math.sin(k), 0.3 * Math.sin(k * 1.3));
  }
  bigTree(m, -46, 0.5, (island.north + island.south) / 2, 1.15);
  for (const px of [-66, -28]) palm(m, px, 0.5, (island.north + island.south) / 2, 6.5, 0.6);
  return m.vertices();
}

// ---------------------------------------------------------------------------
/** The welfare building on the gate corner and its compound fence, facing +Z (turned toward the gate road). */
export function welfareBuilding() {
  const m = villageMesh(true);
  const cream = '#ece2cf';
  // Main block over local x -22..2.
  m.box(-10, 0, -9, 24, 19.5, 18, cream);
  shopfront(m, -18.5, 6, 'CASH POINT', '#f4f2ee', '#c8282c', 1);
  shopfront(m, -12.5, 6, 'PHARMACY', green, ivory, 0);
  shopfront(m, -6.5, 6, 'BOOK HOUSE', '#24479a', ivory, 2);
  // Entrance under a canopy with the green name board.
  m.box(-0.8, 0, -0.6, 4, 3.2, 1.2, '#3a4a4f');
  m.box(-0.8, 3.2, 0.9, 5, 0.18, 2.2, '#d8cfbf');
  for (const s of signs) m.branch([-0.8 + s * 2.2, 0, 1.8], [-0.8 + s * 2.2, 3.2, 1.8], 0.1, 0.1, stone);
  board(m, 'SAINIK KALYANKARI BHAWAN', -10, 4.3, 0.55, 22, '#2b6b4a', ivory, 1.2);
  for (let j = 0; j < 4; j++) {
    const y = 6.2 + j * 3.2;
    windows(m, -10, y, 0.03, 7, 1, 2.2, 1.9, 3.3, 0, '#9a8e7a', j % 2 ? '#3e5866' : '#35505c');
    m.box(-10, y - 0.4, 0.2, 24, 0.14, 0.42, '#f8f2e6');
  }
  m.box(-10, 19.5, -9, 24.4, 0.4, 18.4, '#d9cdb8');
  for (let x = -21.6; x < 1.8; x += 0.5) m.box(x, 19.9, 0, 0.05, 0.9, 0.05, ink);
  // Compound fence: white pillars with lamps, green iron, a roofed gate post, trees inside.
  for (let x = 2.2; x <= 22; x += 3.3) {
    m.box(x, 0, 0, 0.6, 2.2, 0.6, stone);
    m.box(x, 2.2, 0, 0.75, 0.15, 0.75, shade);
    m.crown(x, 2.55, 0, 0.2, '#fff4bf');
  }
  for (let x = 2.2; x < 22; x += 0.2) m.box(x, 0.6, 0, 0.03, 1.4, 0.03, '#2f5a47');
  m.box(12, 0, 0, 20, 0.6, 0.4, stone);
  m.box(12, 1.95, 0, 20, 0.05, 0.05, '#2f5a47');
  m.box(3.2, 0, 0.1, 1, 3.2, 1, stone);
  m.tri([2.4, 3.2, 0.9], [4, 3.2, 0.9], [3.2, 3.9, 0.1], '#a24a36');
  m.tri([4, 3.2, -0.7], [2.4, 3.2, -0.7], [3.2, 3.9, 0.1], '#a24a36');
  m.quad([2.4, 3.2, 0.9], [3.2, 3.9, 0.1], [3.2, 3.9, 0.1], [2.4, 3.2, -0.7], '#8f3d2c');
  m.quad([4, 3.2, -0.7], [3.2, 3.9, 0.1], [3.2, 3.9, 0.1], [4, 3.2, 0.9], '#8f3d2c');
  board(m, 'HOSPITAL', 6.5, 2.5, 0.6, 2.6, '#2b6b4a', ivory, 0.5);
  for (const [x, z] of [
    [6, -6],
    [13, -4],
    [19, -8],
  ])
    tree(m, x, 0, z, 12, 4.2, x % 2);
  return m.vertices();
}

/** The army hospital: a front wall with arched grilles and a gate, the white colonnaded
 * block with its porticos and balconies, and the salmon and glass tower behind. Faces +Z. */
export function armyHospital() {
  const m = villageMesh(true);
  const white = '#f1ede4',
    salmon = '#e7a27a',
    glass = '#5c9ab4',
    mullion = '#3c6d84',
    cream = '#efe3cf';
  // Front wall from the gate road corner (local x -74) to the hospital's far end (49), gate at x -5.
  for (let x = -73.6; x <= 49; x += 4.2) {
    if (Math.abs(x + 5) < 3.4) continue;
    m.box(x, 0, 0, 0.75, 2.7, 0.75, white);
    m.box(x, 2.7, 0, 0.95, 0.18, 0.95, shade);
    m.crown(x, 3.05, 0, 0.2, '#f6f0e0');
    const n = x + 4.2;
    if (n <= 49.5 && !(n > -8.4 && x < -1.6)) {
      m.box(x + 2.1, 0, 0, 3.45, 1.25, 0.45, white);
      m.box(x + 2.1, 1.25, 0, 3.6, 0.1, 0.55, shade);
      archedGrille(m, x + 0.4, x + 3.8, 1.35, 1.2, 0);
    }
  }
  // Gate: lamp pillars, an arched iron double gate and a guard booth.
  for (const s of signs) {
    const x = -5 + s * 3.1;
    m.box(x, 0, 0, 1, 3.3, 1, white);
    m.box(x, 3.3, 0, 1.2, 0.2, 1.2, shade);
    m.branch([x, 3.5, 0], [x, 4.1, 0], 0.06, 0.06, '#262c2d');
    m.box(x, 4.1, 0, 0.42, 0.55, 0.42, '#262c2d');
    m.box(x, 4.15, 0, 0.32, 0.45, 0.32, '#fff4bf');
  }
  archedGrille(m, -7.6, -5.05, 0, 2.9, 0.05);
  archedGrille(m, -4.95, -2.4, 0, 2.9, 0.05);
  m.box(-11, 0, -3, 2, 2.4, 2, white);
  m.box(-11, 2.4, -3, 2.5, 0.15, 2.5, '#2b6b4a');
  m.box(-11, 1, -1.98, 1.2, 0.8, 0.05, '#35505c');
  // Forecourt and trees.
  m.box(-12.5, -0.02, -7, 123, 0.04, 14, '#bdb3a2');
  for (const x of [-56, -66]) bigTree(m, x, 0, -6, 0.9);
  bigTree(m, 36, 0, -6, 1.05);
  for (const [x, z] of [
    [-30, -5],
    [14, -5],
    [-44, -7],
  ])
    tree(m, x, 0, z, 9, 2.6, x > 0 ? 1 : 0);
  m.branch([5, 0, -4], [5, 6, -4], 0.18, 0.1, '#5a4434');
  for (let k = 0; k < 5; k++) m.crown(5, 1.6 + k * 1.1, -4, 1.5 - k * 0.25, '#2b5a34');

  // The colonnaded block: wings at both ends and a central portico, front at z -14.
  const front = -14,
    floors = [0, 4.2, 8.1],
    top = 12;
  m.box(0, 0, front - 8, 72, top, 16, white);
  m.box(0, top, front - 8, 72.6, 0.45, 16.6, shade);
  for (let x = -35.5; x < 35.6; x += 0.32) m.box(x, top + 0.45, front + 0.05, 0.1, 0.7, 0.1, white);
  m.box(0, top + 1.15, front + 0.05, 72, 0.14, 0.3, white);
  // Recessed bays: arched ground windows, balconies and green-framed windows above.
  for (let x = -28; x <= 28; x += 4) {
    if (Math.abs(x) < 7 || Math.abs(x) > 26) continue;
    m.box(x, 0.4, front + 0.03, 1.6, 2.4, 0.08, '#4b5b5e');
    for (let i = 0; i < 6; i++) m.crown(x - 0.8 + i * 0.32, 2.8 + 0.25 * Math.sin((i / 5) * Math.PI), front + 0.06, 0.12, white);
    for (const y of [floors[1], floors[2]]) {
      m.box(x, y + 0.5, front + 0.03, 1.5, 2.3, 0.08, green);
      m.box(x, y + 0.62, front + 0.07, 1.2, 2.05, 0.06, '#36515a');
      m.box(x, y + 0.62 + 1.03, front + 0.1, 1.2, 0.05, 0.04, green);
      m.box(x, y + 2.95, front + 0.1, 1.9, 0.18, 0.3, shade);
    }
  }
  for (const y of [floors[1], floors[2]]) {
    m.box(0, y - 0.2, front + 0.7, 72, 0.2, 1.4, shade);
    for (const s of signs) balustrade(m, s * 7, s * 26, y, front + 1.3);
    m.box(0, y - 0.55, front + 0.1, 72.2, 0.25, 0.3, white);
  }
  // Central portico: arches below, four columns over two storeys, a pediment with the crest.
  m.box(0, 0, front + 1.8, 13, 4, 3.6, white);
  for (let i = -1; i <= 1; i++) {
    m.box(i * 3.6, 0.3, front + 3.62, 2.4, 2.6, 0.06, '#3a4548');
    for (let k = 0; k < 7; k++) m.crown(i * 3.6 - 1.2 + k * 0.4, 2.9 + 0.35 * Math.sin((k / 6) * Math.PI), front + 3.62, 0.15, white);
  }
  balustrade(m, -6.4, 6.4, 4, front + 3.3);
  for (const x of [-5.2, -1.75, 1.75, 5.2]) column(m, x, 4, top, front + 3, 0.36, white);
  m.box(0, top, front + 1.8, 13.4, 0.6, 3.8, white);
  pediment(m, 0, top + 0.6, front + 3.6, 13.4, 2.6, 3.8, white);
  board(m, 'ARMY HOSPITAL', 0, top + 0.95, front + 3.82, 7, white, '#4b5b5e', 0.55);
  // End wings, projecting with their own columns and pediments.
  for (const s of signs) {
    const x = s * 31.5;
    m.box(x, 0, front + 1, 9, top + 0.5, 2, white);
    for (const y of [0.5, floors[1] + 0.5, floors[2] + 0.5]) {
      m.box(x, y, front + 2.03, 1.6, 2.4, 0.08, green);
      m.box(x, y + 0.12, front + 2.08, 1.3, 2.1, 0.06, '#36515a');
    }
    for (const cx of [-3.4, 3.4]) column(m, x + cx, 0.2, top, front + 2.5, 0.3, white);
    pediment(m, x, top + 0.5, front + 2.8, 9.4, 2.1, 3, white);
    balustrade(m, x - 2.6, x + 2.6, floors[1], front + 2.9);
  }

  // The tower: salmon piers, glass bays and cream end towers with pediments.
  const back = front - 9,
    t0 = top + 0.45,
    t1 = 36;
  m.box(0, t0, back - 9, 56, t1 - t0, 18, salmon);
  for (let i = 0; i < 4; i++) {
    const x = -19.5 + i * 13;
    m.box(x, t0 + 1.5, back + 0.05, 9.6, t1 - t0 - 3.5, 0.1, glass);
    for (let k = 0; k <= 5; k++) m.box(x - 4.8 + k * 1.92, t0 + 1.5, back + 0.12, 0.08, t1 - t0 - 3.5, 0.06, mullion);
    for (let y = t0 + 3.2; y < t1 - 2; y += 3.1) {
      m.box(x, y, back + 0.12, 9.6, 0.1, 0.06, mullion);
      for (let k = 0; k < 4; k++) if ((i + k + Math.round(y)) % 3 === 0) m.box(x - 3.6 + k * 2.4, y + 0.9, back + 0.14, 0.7, 0.7, 0.03, '#2c4553');
    }
  }
  m.box(0, t1, back - 9, 56.6, 0.6, 18.6, cream);
  pediment(m, 0, t1 + 0.6, back + 0.3, 12, 2, 2, cream);
  for (const s of signs) {
    const x = s * 32;
    m.box(x, t0, back - 7, 10, t1 + 2.5 - t0, 14, cream);
    m.box(x, t0 + 1.5, back + 0.03, 3.4, t1 - t0 - 3, 0.1, glass);
    for (let y = t0 + 3.2; y < t1; y += 3.1) m.box(x, y, back + 0.1, 3.4, 0.1, 0.06, mullion);
    for (const cx of [-3.6, 3.6]) {
      m.box(x + cx, t0, back + 0.2, 0.9, t1 + 2.5 - t0, 0.4, '#f6ecd9');
      for (let y = t0 + 3; y < t1; y += 3.1) m.box(x + cx, y + 0.8, back + 0.42, 0.6, 1.2, 0.03, '#3e5866');
    }
    pediment(m, x, t1 + 2.5, back + 0.5, 10.4, 2.2, 2.2, cream);
  }
  return m.vertices();
}

// ---------------------------------------------------------------------------
/** The park on the right of the gate road and along Kanti Path toward the right: fence and trees. */
export function parkCorner() {
  const m = villageMesh(true);
  const x0 = gateRoad.right + 0.3,
    z0 = kanti.north + 0.3;
  const fence = (a: V, b: V) => {
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]),
      n = Math.ceil(len / 3);
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        x = a[0] + (b[0] - a[0]) * t,
        z = a[2] + (b[2] - a[2]) * t;
      m.box(x, 0.14, z, 0.42, 1.5, 0.42, '#9a5a44');
      m.box(x, 1.64, z, 0.5, 0.1, 0.5, '#c9b9a0');
    }
    for (let i = 0; i < len / 0.22; i++) {
      const t = i / (len / 0.22),
        x = a[0] + (b[0] - a[0]) * t,
        z = a[2] + (b[2] - a[2]) * t;
      m.box(x, 0.55, z, 0.03, 1.05, 0.03, '#2c4a3c');
    }
    m.box((a[0] + b[0]) / 2, 0.14, (a[2] + b[2]) / 2, Math.abs(b[0] - a[0]) + 0.32, 0.42, Math.abs(b[2] - a[2]) + 0.32, '#9a5a44');
  };
  fence([x0, 0, gateRoad.from - 1], [x0, 0, z0]);
  fence([x0, 0, z0], [kanti.drawEast, 0, z0]);
  m.box((x0 + kanti.drawEast) / 2, -0.05, (gateRoad.from + z0) / 2 + 2, kanti.drawEast - x0, 0.08, gateRoad.from - z0 + 50, '#7f9b4c');
  for (let i = 0; i < 26; i++) {
    const x = x0 + 5 + (i % 9) * 14 + 3 * Math.sin(i * 2.3),
      z = z0 + 5 + Math.floor(i / 9) * 13 + 2 * Math.cos(i * 1.7);
    if (i % 5 === 2) bigTree(m, x, 0, z, 0.8);
    else tree(m, x, 0, z, 10 + 3 * Math.sin(i), 3.8, i);
  }
  return m.vertices();
}

/** The microvan park across from the gate road: a fenced yard of microvans under trees. Faces +Z. */
export function microvanPark() {
  const m = villageMesh(true);
  const w = 110;
  m.box(0, -0.05, -22, w, 0.06, 44, '#6f7072');
  for (let x = -w / 2; x <= w / 2; x += 2.6) {
    if (Math.abs(x + 25) < 4 || Math.abs(x - 30) < 4) continue;
    m.box(x, 0.14, 0, 0.36, 1.4, 0.36, '#e6e0d4');
    m.box(x + 1.3, 0.14, 0, 2.3, 0.4, 0.3, '#e6e0d4');
    for (let k = 0; k < 10; k++) m.box(x + 0.35 + k * 0.2, 0.54, 0, 0.03, 0.95, 0.03, '#2c4a3c');
  }
  for (const gx of [-25, 30]) {
    for (const s of signs) m.box(gx + s * 3.9, 0.14, 0, 0.6, 2.6, 0.6, '#e6e0d4');
    board(m, 'MICRO PARK', gx, 2.6, 0.1, 6, '#2b6b4a', ivory, 0.6);
  }
  // Ticket booth and a tea stall.
  m.box(-38, 0, -4, 2.4, 2.4, 2.4, '#2b6b4a');
  m.box(-38, 2.4, -4, 3, 0.15, 3, '#e8c23a');
  m.box(-38, 1, -2.79, 1.4, 0.8, 0.04, '#35505c');
  m.box(-14, 0, -3, 3, 2.2, 2, '#c8282c');
  m.box(-14, 2.2, -2, 3.6, 0.1, 3, '#2f6aa3');
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < 9; i++) {
      const x = -48 + i * 11.5 + (r % 2) * 3,
        z = -9 - r * 11;
      m.box(x, 0.38, z, 1.72, 1.6, 4.1, '#f1f0ea');
      m.box(x, 1.3, z + 1.6, 1.6, 0.6, 1.1, '#2f3b44');
      for (const s of signs) m.box(x + s * 0.865, 0.88, z, 0.02, 0.14, 4, ['#2b5fb0', '#2f8a4c', '#c8282c'][(i + r) % 3]);
      m.box(x, 1.98, z, 1.62, 0.06, 4, '#e3e2dc');
    }
  for (let i = 0; i < 12; i++) {
    const x = -50 + i * 9.4,
      z = -4 - (i % 3) * 12.5;
    if (i % 4 === 1) bigTree(m, x, 0, z - 30, 0.9);
    else tree(m, x, 0, z - 30, 11, 4.4, i);
  }
  return m.vertices();
}

// ---------------------------------------------------------------------------
/** Shops between the microvan park and the temple: white buildings with green windows,
 * prayer flags and puja stalls. Faces +Z, local x -27..27. */
export function templeRow() {
  const m = villageMesh(true);
  const white = '#efebe3';
  const names = ['PUJA SAMAGRI', 'FLOWER SHOP', 'TEA HOUSE', 'MAHANKAL STORE', 'PHOTO STUDIO', 'SWEETS', 'RUDRAKSHA', 'BELLS'];
  m.box(0, 0, -6, 54, 9.6, 12, white);
  names.forEach((name, i) => shopfront(m, -27 + 3.375 + i * 6.75, 6.75, name, i % 3 === 0 ? '#c8282c' : i % 3 === 1 ? green : '#a2591f', ivory, i));
  for (let i = 0; i < 16; i++) {
    const x = -25.5 + i * 3.4;
    for (const y of [4, 6.9]) {
      m.box(x, y, 0.03, 1.5, 1.9, 0.1, '#e1c55a');
      m.box(x, y + 0.12, 0.08, 1.2, 1.66, 0.08, '#2f7a52');
      m.box(x, y + 0.95, 0.13, 1.2, 0.05, 0.04, '#e1c55a');
    }
  }
  m.box(0, 3.5, 0.2, 54, 0.16, 0.4, '#d8d2c6');
  m.box(0, 9.6, -6, 54.4, 0.35, 12.4, '#d8d2c6');
  for (let x = -26.8; x < 27; x += 1.6) m.box(x, 9.95, 0.05, 0.9, 0.7, 0.18, x % 3 > 1 ? white : '#e6e1d7');
  m.box(0, 10.65, 0.05, 54, 0.15, 0.28, '#d8d2c6');
  prayerFlags(m, [-27, 10.4, 0.2], [0, 9, 1.2], 0.6, 26);
  prayerFlags(m, [0, 9, 1.2], [27, 10.4, 0.2], 0.6, 26);
  return m.vertices();
}

/** Mahankal temple: the white compound wall with a carved window and iron fence, the red
 * gate up its steps with golden lions, a little brick shrine, the three-roofed pagoda with
 * its gilded finial and banner, prayer flags and the overhanging tree. Faces +Z, local x
 * -30..30, centred on world x -44. */
export function mahankal() {
  const m = villageMesh(true);
  const wall = '#e7e0d4',
    wood = '#4a2a1e',
    red = '#a8342b',
    copper = '#8b5a3c',
    trim = '#d8a338';
  const gx = templeSteps.x + 44; // gate centre in local x
  // Neighbouring white houses at both ends, with balustraded roof terraces.
  for (const [x0, x1] of [
    [-30, -18],
    [20, 30],
  ]) {
    const cx = (x0 + x1) / 2,
      w = x1 - x0;
    m.box(cx, 0, -6, w, 6.8, 12, '#ece6dc');
    for (let k = 0; k < Math.floor(w / 3.6); k++) {
      const x = x0 + 1.8 + k * 3.6;
      m.box(x, 0, 0.05, 1.4, 2.4, 0.1, '#5a3426');
      m.box(x, 3.6, 0.05, 1.5, 1.8, 0.1, '#3f2a22');
      for (let q = 0; q < 4; q++) m.box(x - 0.5 + q * 0.33, 3.7, 0.12, 0.04, 1.6, 0.04, '#6b4a3e');
    }
    balustrade(m, x0, x1, 6.8, 0.1, 1, '#ece6dc');
  }
  // Compound wall with its carved Newari window and an iron fence along the top.
  m.box(-6.5, 0, -0.4, 23, 3.1, 0.8, wall);
  m.box(-6.5, 3.1, -0.4, 23.2, 0.18, 0.9, shade);
  m.box(gx + 6, 0, -0.4, 9, 3.1, 0.8, wall);
  m.box(gx + 6, 3.1, -0.4, 9.2, 0.18, 0.9, shade);
  // Carved window: a stepped wooden frame with a panelled shutter.
  const wx = -13.5;
  m.box(wx, 1.0, 0.05, 2.6, 2.4, 0.14, wood);
  m.box(wx, 0.8, 0.12, 3.4, 0.25, 0.18, wood);
  m.box(wx, 3.35, 0.12, 3.4, 0.3, 0.18, wood);
  for (const s of signs) m.box(wx + s * 1.55, 0.8, 0.12, 0.25, 2.85, 0.18, wood);
  for (let k = 0; k < 4; k++) m.box(wx, 1.25 + k * 0.5, 0.2, 1.9, 0.05, 0.03, '#6b4a3e');
  m.box(wx, 1.15, 0.2, 0.05, 2.1, 0.03, '#6b4a3e');
  for (let k = 0; k < 9; k++) m.box(wx - 1.6 + k * 0.4, 3.65, 0.2, 0.12, 0.14 + (k % 2) * 0.12, 0.1, '#6b4a3e');
  // Wall niches with stone deities.
  for (const x of [-20, -3]) {
    m.box(x, 0.2, 0.03, 0.9, 1.3, 0.04, '#cfc6b8');
    m.box(x, 0.3, 0.06, 0.7, 1.05, 0.04, '#57514c');
    m.crown(x, 0.75, 0.12, 0.22, '#7a746c');
  }
  // Iron fence on top of the wall.
  for (let x = -12; x < gx - 2.3; x += 0.18) {
    m.box(x, 3.28, -0.4, 0.035, 1.4, 0.035, '#2d3b33');
    if (Math.round(x / 0.18) % 4 === 0) m.crown(x, 4.72, -0.4, 0.06, '#2d3b33');
  }
  for (const y of [3.45, 4.4]) m.box((gx - 14.3) / 2, y, -0.4, gx + 9.7, 0.05, 0.05, '#2d3b33');
  for (let x = -12; x < gx - 2.3; x += 1.2) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      m.box(x + 0.6 + 0.32 * Math.cos(a), 3.92 + 0.32 * Math.sin(a), -0.4, 0.06, 0.06, 0.04, '#2d3b33');
    }
  }
  // The little brick shrine at the foot of the wall.
  const sx = -6;
  m.box(sx, 0, 0.6, 1.3, 1.1, 1.1, '#9b4632');
  m.box(sx, 0.25, 1.16, 0.6, 0.65, 0.04, '#3a2a24');
  m.crown(sx, 0.55, 1.2, 0.15, '#e08a2e');
  m.tri([sx - 0.8, 1.1, 1.25], [sx + 0.8, 1.1, 1.25], [sx, 1.75, 0.6], '#b0503a');
  m.tri([sx + 0.8, 1.1, -0.05], [sx - 0.8, 1.1, -0.05], [sx, 1.75, 0.6], '#b0503a');
  m.quad([sx - 0.8, 1.1, 1.25], [sx, 1.75, 0.6], [sx, 1.75, 0.6], [sx - 0.8, 1.1, -0.05], '#8f3d2c');
  m.quad([sx + 0.8, 1.1, -0.05], [sx, 1.75, 0.6], [sx, 1.75, 0.6], [sx + 0.8, 1.1, 1.25], '#8f3d2c');
  // Steps from the pavement up to the gate, with red railings.
  for (let i = 0; i < 5; i++) m.box(gx, -0.2 + i * 0.15, 0.95 - i * 0.32, templeSteps.width, 0.34, 0.34, '#9c958c');
  m.box(gx, 0.55, -0.6, templeSteps.width, 0.15, 1.2, '#9c958c');
  for (const s of signs) {
    const x = gx + s * (templeSteps.width / 2 + 0.05);
    m.branch([x, 0.2, 1.3], [x, 1.3, 1.3], 0.04, 0.04, '#c0392b');
    m.branch([x, 1.3, 1.3], [x, 1.9, -0.4], 0.04, 0.04, '#c0392b');
    m.branch([x, 0.2, 1.3], [x, 0.75, -0.4], 0.04, 0.04, '#c0392b');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      m.branch([x, 1.1 + 0.3 * Math.sin(a), 0.45 + 0.3 * Math.cos(a)], [x, 1.1 + 0.3 * Math.sin(a + 2.1), 0.45 + 0.3 * Math.cos(a + 2.1)], 0.02, 0.02, '#c0392b');
    }
  }
  // Gateway: white pillars, an arch, red doors and two golden lions.
  for (const s of signs) {
    m.box(gx + s * 2.2, 0, -0.4, 1, 3.9, 1, wall);
    m.box(gx + s * 2.2, 3.9, -0.4, 1.2, 0.2, 1.2, shade);
    const lx = gx + s * 2.2;
    m.box(lx, 4.1, -0.4, 0.7, 0.3, 0.9, trim);
    m.crown(lx, 4.7, -0.3, 0.32, gold);
    m.crown(lx, 5.15, 0.0, 0.24, gold);
    m.crown(lx + s * 0.05, 5.2, 0.2, 0.08, '#c8282c');
    m.branch([lx, 4.45, -0.4], [lx, 4.9, -0.7], 0.12, 0.05, gold);
  }
  m.box(gx, 3.2, -0.4, 3.6, 1.1, 1, wall);
  for (let i = 0; i < 10; i++) {
    const a = (i / 9) * Math.PI;
    m.box(gx - 1.6 * Math.cos(a), 2.4 + 0.9 * Math.sin(a), 0.12, 0.3, 0.3, 0.06, wall);
  }
  m.box(gx, 0.7, -0.3, 3.2, 2.5, 0.1, '#2a1d1c');
  for (const s of signs) {
    m.box(gx + s * 0.78, 0.7, -0.22, 1.45, 2.3, 0.08, red);
    for (let k = 0; k < 3; k++) m.box(gx + s * 0.78, 1 + k * 0.7, -0.16, 1.1, 0.5, 0.04, '#8a2a22');
  }
  m.crown(gx, 3.6, 0.15, 0.3, '#3d8c86');

  // Temple platform and the pagoda.
  const px = 0,
    pz = -11,
    base = 1.8;
  m.box(px, 0, pz, 15, base, 13, '#d8d1c4');
  for (let i = 0; i < 3; i++) m.box(px, base + i * 0.25, pz, 11 - i * 0.6, 0.25, 11 - i * 0.6, ['#c9c1b2', '#bdb4a4', '#b1a896'][i]);
  const roofs = [
    { y: base + 4.3, half: 5.6, wallHalf: 3.6, h: 1.6 },
    { y: base + 7.4, half: 4.2, wallHalf: 2.6, h: 1.3 },
    { y: base + 10.1, half: 2.9, wallHalf: 1.7, h: 1.1 },
  ];
  let floor = base + 0.75;
  for (const [i, r] of roofs.entries()) {
    // Storey walls: red with gilded panels and carved windows on every side.
    const wh = r.wallHalf;
    m.box(px, floor, pz, wh * 2, r.y - floor, wh * 2, i ? red : '#7a2a22');
    for (const [dx, dz, ax] of [
      [0, 1, true],
      [0, -1, true],
      [1, 0, false],
      [-1, 0, false],
    ] as const)
      for (let k = -1; k <= 1; k++) {
        const along = k * wh * 0.6;
        const x = px + (ax ? along : dx * (wh + 0.03)),
          z = pz + (ax ? dz * (wh + 0.03) : along);
        m.box(x, floor + 0.4, z, ax ? wh * 0.4 : 0.06, (r.y - floor) * 0.6, ax ? 0.06 : wh * 0.4, i === 0 && k === 0 ? '#3a2219' : trim);
        if (i === 0 && k === 0) m.box(x, floor + 0.5, z + (ax ? dz * 0.04 : 0), ax ? wh * 0.32 : 0.04, (r.y - floor) * 0.5, ax ? 0.04 : wh * 0.32, red);
      }
    // Struts under the eaves.
    for (const s of signs)
      for (let k = -1; k <= 1; k++) {
        const t = k * wh * 0.8;
        m.branch([px + t, r.y - 1.4, pz + s * wh], [px + t, r.y - 0.1, pz + s * (r.half - 0.6)], 0.09, 0.07, '#5a3020');
        m.branch([px + s * wh, r.y - 1.4, pz + t], [px + s * (r.half - 0.6), r.y - 0.1, pz + t], 0.09, 0.07, '#5a3020');
      }
    // Copper roof with gold edging and a fringe of little bells.
    const c: V[] = [
      [px - r.half, r.y, pz - r.half],
      [px + r.half, r.y, pz - r.half],
      [px + r.half, r.y, pz + r.half],
      [px - r.half, r.y, pz + r.half],
    ];
    const apex = (k: number): V => {
      const q = r.half * 0.32;
      return [px + (k === 1 || k === 2 ? q : -q), r.y + r.h, pz + (k >= 2 ? q : -q)];
    };
    for (let k = 0; k < 4; k++) {
      m.quad(c[k], c[(k + 1) % 4], apex((k + 1) % 4), apex(k), copper);
      m.branch([c[k][0], c[k][1] + 0.05, c[k][2]], [c[(k + 1) % 4][0], c[(k + 1) % 4][1] + 0.05, c[(k + 1) % 4][2]], 0.07, 0.07, trim);
      m.branch(c[k], apex(k), 0.06, 0.05, trim);
      m.branch([c[k][0], c[k][1], c[k][2]], [c[k][0] * 1 + (c[k][0] - px) * 0.12, c[k][1] + 0.55, c[k][2] + (c[k][2] - pz) * 0.12], 0.05, 0.02, trim);
    }
    m.quad(apex(0), apex(1), apex(2), apex(3), copper);
    for (let k = 0; k < 4; k++) {
      const a = c[k],
        b = c[(k + 1) % 4];
      for (let q = 1; q < 9; q++) {
        const t = q / 9;
        m.box(a[0] + (b[0] - a[0]) * t, r.y - 0.26, a[2] + (b[2] - a[2]) * t, 0.12, 0.22, 0.12, trim);
      }
    }
    floor = r.y + (i < 2 ? 0.25 : 0);
  }
  // Gilded finial and the long banner down to the gate.
  const top = roofs[2].y + roofs[2].h;
  for (const [y, r] of [
    [top + 0.25, 0.42],
    [top + 0.7, 0.34],
    [top + 1.05, 0.26],
    [top + 1.35, 0.2],
  ])
    m.crown(px, y, pz, r, gold);
  m.branch([px, top + 1.4, pz], [px, top + 2.4, pz], 0.08, 0.01, gold);
  for (let i = 0; i < 14; i++) {
    const t0 = i / 14,
      t1 = (i + 1) / 14;
    const at = (t: number): V => [px + (gx - px) * t, top + 0.6 + (4.2 - top - 0.6) * t - 1.2 * t * (1 - t), pz + (0.2 - pz) * t];
    const a = at(t0),
      b = at(t1);
    m.quad([a[0] - 0.16, a[1], a[2]], [a[0] + 0.16, a[1], a[2]], [b[0] + 0.16, b[1], b[2]], [b[0] - 0.16, b[1], b[2]], i % 2 ? '#f2c33b' : '#e8b030');
  }
  // Prayer flags from the finial to the neighbouring roofs.
  prayerFlags(m, [px, top + 0.5, pz], [-24, 7.8, 0], 1.2, 30);
  prayerFlags(m, [px, top + 0.5, pz], [25, 7.8, 0], 1.2, 30);
  prayerFlags(m, [-18, 4, 0.5], [gx + 2.2, 4.8, 0.1], 0.5, 22);
  // The tree leaning over the compound.
  bigTree(m, 13, 0, -5, 1.1);
  return m.vertices();
}

// ---------------------------------------------------------------------------
/** Place the gate road and Kanti Path in the sukraScene chain. */
export function addKanti(put: Put, kit: { railing: () => Float32Array; cableSpan: () => Float32Array }) {
  const absolute = (build: () => Float32Array, cx: number, cz: number, radius: number, range: number) =>
    put(build, 0, 0, radius, 0, 0, range, cx, cz);
  absolute(kantiPaving, 40, -385, 210, 120);
  absolute(kantiDivider, 40, -379, 210, 110);
  absolute(parkCorner, 180, -350, 75, 120);
  put(welfareBuilding, gateRoad.left, -344, 26, Math.PI / 2, 0, 150);
  put(armyHospital, 25, kanti.north, 76, Math.PI, 0, 200);
  put(microvanPark, 95, kanti.south, 58, 0, 0, 140);
  put(templeRow, 13, kanti.south, 28, 0, 0, 140);
  put(mahankal, -44, kanti.south, 32, 0, 0, 170);
  // Far ends: shop rows that carry on toward Jamal, and toward the right past the park.
  put(() => houses(['TRAVELS', 'GOLD HOUSE', 'CAFE', 'BOOKS', 'PHARMACY', 'MOBILE', 'TAILORS', 'SWEETS'], 6, 6), -98, kanti.north, 30, Math.PI, 0, 120);
  put(() => houses(['HARDWARE', 'PUJA STORE', 'MOMO HOUSE', 'TEA', 'TOYS', 'CLINIC', 'BAKERY', 'TRAVELS'], 6, 10), -98, kanti.south, 30, 0, 0, 120);
  put(() => houses(['GARAGE', 'SPARE PARTS', 'TYRES', 'TEA', 'LODGE', 'MOBILE', 'BANK', 'CAFE'], 6, 12), 200, kanti.south, 30, 0, 0, 120);
  put(() => houses(['OPTICAL', 'SAREE HOUSE', 'TEA', 'BOOKS', 'GOLD SHOP', 'CLINIC', 'TOYS', 'PHOTO'], 6, 5), -49, kanti.north, 30, Math.PI, 0, 120);

  // Vehicles waiting in the red lane.
  for (const v of redLane)
    put(v.kind === 'tempo' ? tempo : v.kind === 'taxi' ? taxiCab : microvanStripes[Math.round(v.x) % 2], v.x, lanes.red, 3, Math.PI / 2, 0, 75);
  // Railings, lamps and cables.
  for (const [a, b, z] of kantiRails)
    for (let x = a + 5; x + 5 <= b + 0.1; x += 10)
      if (!kantiCrossings.some((c) => Math.abs(x - c) < 7.5)) put(kit.railing, x, z + (z === kanti.kerbN ? -0.35 : 0.35), 5.4, 0, -0.02, 64);
  for (const r of gateRoad.rails)
    for (const [a, b] of gateRails) for (let z = b - 5; z - 5 >= a - 0.1; z -= 10) put(kit.railing, r, z, 5.4, Math.PI / 2, -0.02, 64);
  for (const l of kantiLamps) put(streetLamp, l.x, l.z, 4, l.side > 0 ? Math.PI : 0, 0.14, 95);
  for (let x = -64; x < 140; x += 20) put(kit.cableSpan, x, kanti.kerbS - 1.3, 21, 0, 0.14, 82);
  for (let z = -326; z > -362; z -= 20) put(kit.cableSpan, gateRoad.left + 1.1, z, 21, Math.PI / 2, 0.14, 82);
}
const microvanStripes = [microvan('#2b5fb0'), microvan('#2f8a4c')];
