// Kanti Path meshes: the gate road, the divided road with its red taxi and tempo
// lane, the welfare building on the gate corner, the army hospital, the microvan
// park, the shops and Mahankal temple, the planted divider and the island with its
// big tree. Layout is in kantiPath.ts; addKanti places everything in the sukraScene
// chain. Builders facing +Z put their front at z = 0 and spread along local x.
import { villageMesh, type V, type VillageMesh } from '../lounge/mesh';
import { houses } from './sukraShops';
import { board, shopfront, streetLamp, tree, windows, type Put } from './newRoadStreet';
import { addKantiBend } from './kantiBend';
import { archedGrille, balustrade, bigTree, column, palm, pediment, prayerFlags, shade, stone } from './kantiKit';
import { gateRails, gateRoad, island, kanti, kantiCrossings, kantiLamps, kantiRails, redLane, redLaneZ } from './kantiPath';
import { addMahankal } from './mahankal';

const ink = '#211b26',
  ivory = '#fff2d6',
  gold = '#e7b04a',
  paving = '#c8baa5',
  asphalt = '#4b4c51',
  green = '#3f7b5c';
const signs = [-1, 1];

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
  // Open back: a dark cabin with benches, a step, a rail and tail lamps.
  m.box(0, 0.6, -1.71, 1.2, 1.2, 0.03, '#2b2b2f');
  for (const s of signs) {
    m.box(s * 0.42, 0.85, -1.73, 0.3, 0.12, 0.03, '#7b3a2c');
    m.box(s * 0.6, 0.6, -1.74, 0.05, 1.2, 0.05, '#c9ccc8');
    m.box(s * 0.63, 0.46, -1.73, 0.12, 0.12, 0.04, '#c8282c');
    m.box(s * 0.44, 0.72, 1.56, 0.17, 0.17, 0.04, '#fff4c9');
  }
  m.box(0, 0.3, -1.85, 1.1, 0.06, 0.3, '#55595c');
  m.box(0, 1.98, 0.9, 0.9, 0.22, 0.08, band);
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
    // Rear door with its window, lamps, number plate and bumper.
    m.box(0, 1.22, -2.26, 1.42, 0.6, 0.03, '#2f3b44');
    m.box(0, 0.62, -2.27, 0.5, 0.15, 0.03, '#f2c53d');
    m.box(0, 0.32, -2.3, 1.7, 0.16, 0.12, '#4a4d50');
    m.box(0, 0.32, 2.42, 1.7, 0.16, 0.12, '#4a4d50');
    m.box(0, 1.92, 1.5, 0.9, 0.2, 0.1, stripe);
    for (const s of signs) {
      m.box(s * 0.76, 0.72, -2.27, 0.16, 0.42, 0.04, '#c8282c');
      m.box(s * 1.0, 1.3, 1.95, 0.16, 0.22, 0.08, '#26292c');
      for (let k = 0; k < 3; k++) m.box(s * 0.88, 1.24, -1.35 + k * 1.05, 0.02, 0.6, 0.07, white);
    }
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
// The gate road's paving. Kanti Path's own surface is in kantiBend.ts.
export function gateRoadPaving() {
  const m = villageMesh(true);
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
  for (const [a, b] of [
    [gateRoad.left, gl],
    [gr, gateRoad.right],
  ])
    m.box((a + b) / 2, -0.2, (kanti.north + kanti.kerbN) / 2, b - a, 0.33, kanti.north - kanti.kerbN, paving);
  // Ground beyond the south side, out to the end of the city ground.
  m.box(60, -0.3, -421, 370, 0.3, 51, '#7b8c52');
  return m.vertices();
}

/** The divider: a low brick planter with flowers and shrubs, palms, and the wider island with its big tree. */
export function kantiDivider() {
  const m = villageMesh(true);
  const brick = '#9b4f3d',
    soil = '#5b4435',
    flowers = ['#d8263a', '#f2c33b', '#ef8fb8', '#ffffff', '#e86a2a'];
  const runs: [number, number, number, number][] = [];
  let x: number = kanti.medianEnd;
  const stops = [...kantiCrossings.filter((c) => c > kanti.medianEnd).map((c) => [c - 2.4, c + 2.4]), [island.from, island.to]].sort((a, b) => a[0] - b[0]);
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
  // The old tree stands at the hospital end so that the pagoda stays in view.
  bigTree(m, -25, 0.5, (island.north + island.south) / 2, 1.05);
  for (const px of [-68, -38]) palm(m, px, 0.5, (island.north + island.south) / 2, 6.5, 0.6);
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

const bigTreeMesh = () => {
  const m = villageMesh(true);
  bigTree(m, 0, 0, 0, 1.15);
  return m.vertices();
};
export function addKanti(put: Put, kit: { railing: () => Float32Array; cableSpan: () => Float32Array }) {
  const absolute = (build: () => Float32Array, cx: number, cz: number, radius: number, range: number) =>
    put(build, 0, 0, radius, 0, 0, range, cx, cz);
  absolute(gateRoadPaving, 110, -350, 40, 130);
  absolute(kantiDivider, 82, -379, 166, 110);
  absolute(parkCorner, 180, -350, 75, 120);
  put(welfareBuilding, gateRoad.left, -344, 26, Math.PI / 2, 0, 150);
  put(armyHospital, 25, kanti.north, 76, Math.PI, 0, 200);
  put(microvanPark, 95, kanti.south, 58, 0, 0, 140);
  put(templeRow, 13, kanti.south, 28, 0, 0, 140);
  addMahankal(put, bigTreeMesh);
  addKantiBend(put, kit);
  // A shop row carries on toward the right past the park.
  put(() => houses(['GARAGE', 'SPARE PARTS', 'TYRES', 'TEA', 'LODGE', 'MOBILE', 'BANK', 'CAFE'], 6, 12), 200, kanti.south, 30, 0, 0, 120);

  // Vehicles waiting in the red lane.
  for (const v of redLane)
    put(v.kind === 'tempo' ? tempo : v.kind === 'taxi' ? taxiCab : microvanStripes[Math.round(v.x) % 2], v.x, redLaneZ, 3, Math.PI / 2, 0, 75);
  // Railings, lamps and cables.
  for (const [a, b, z] of kantiRails)
    for (let x = a + 5; x + 5 <= b + 0.1; x += 10)
      if (!kantiCrossings.some((c) => Math.abs(x - c) < 7.5)) put(kit.railing, x, z + (z === kanti.kerbN ? -0.35 : 0.35), 5.4, 0, -0.02, 64);
  for (const r of gateRoad.rails)
    for (const [a, b] of gateRails) for (let z = b - 5; z - 5 >= a - 0.1; z -= 10) put(kit.railing, r, z, 5.4, Math.PI / 2, -0.02, 64);
  for (const l of kantiLamps) put(streetLamp, l.x, l.z, 4, l.side > 0 ? Math.PI : 0, 0.14, 95);
  for (let x = 0; x < 140; x += 20) put(kit.cableSpan, x, kanti.kerbS - 1.3, 21, 0, 0.14, 82);
  for (let z = -326; z > -362; z -= 20) put(kit.cableSpan, gateRoad.left + 1.1, z, 21, Math.PI / 2, 0.14, 82);
}
const microvanStripes = [microvan('#2b5fb0'), microvan('#2f8a4c')];
