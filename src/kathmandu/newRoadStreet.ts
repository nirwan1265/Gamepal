// New Road meshes, from the Juddha Shamsher statue to the New Road Gate.
// Layout and walking are in newRoadPath.ts; addNewRoad places everything in the
// sukraScene chain, so drawBazaar.ts draws it with culling and shared buffers.
// Shop names are invented; real banks and brands are not used.
//
// Frontage builders face +Z with the shopfront plane at z = 0 and the building
// behind it (toward -Z), spanning x -w/2..w/2. The Bishal Bazar side (-x) turns
// them by +90° and the park side (+x) by -90°.
import { villageMesh, type V, type VillageMesh } from '../lounge/mesh';
import { letters } from './shops';
import { label } from './pasal';
import { houses } from './sukraShops';
import { crossStreet, crossings, gatePiers, lampPosts, railRuns, street } from './newRoadPath';

const ink = '#211b26',
  ivory = '#fff2d6',
  gold = '#f2b844',
  red = '#a8222c',
  glass = '#2f3d48',
  lit = '#f6dba0',
  white = '#f3efe6',
  plaster = '#e4ddd0',
  tile = '#a24a36';
const signs = [-1, 1];

/** A shop sign board facing +Z with centred letters. */
function board(
  m: VillageMesh,
  text: string,
  x: number,
  y: number,
  z: number,
  w: number,
  paint: string,
  txt: string,
  h = 0.78,
) {
  m.box(x, y, z, w, h, 0.14, paint);
  const size = Math.min(h * 0.46, (w - 0.35) / Math.max(1, text.length));
  letters(m, text, y + (h - size * 0.95) / 2, z + 0.075, size, txt, x);
}
/** A grid of framed windows on a facade facing +Z. */
function windows(
  m: VillageMesh,
  x: number,
  y: number,
  z: number,
  cols: number,
  rows: number,
  w: number,
  h: number,
  pitchX: number,
  pitchY: number,
  frame: string,
  pane = glass,
) {
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const u = x + (c - (cols - 1) / 2) * pitchX,
        v = y + r * pitchY;
      m.box(u, v, z, w + 0.16, h + 0.16, 0.08, frame);
      m.box(u, v + 0.08, z + 0.03, w, h, 0.08, pane);
      m.box(u, v + h / 2, z + 0.06, 0.05, h * 0.92, 0.06, frame);
    }
}
/** A shopfront set just proud of the wall, so nothing shares a plane with it:
 * a closed rolling shutter, a glass shop with its door, or closed wooden doors. */
function shopfront(m: VillageMesh, x: number, w: number, name: string, paint: string, txt: string, i: number) {
  const inner = w - 0.5;
  m.box(x, 0, 0.04, w - 0.1, 2.62, 0.1, '#4a3f3c');
  const kind = i % 3;
  if (kind === 0) {
    m.box(x, 0.06, 0.12, inner, 2.46, 0.04, '#a7acae');
    for (let r = 0; r < 17; r++) m.box(x, 0.16 + r * 0.14, 0.145, inner, 0.03, 0.02, '#858b8e');
    m.box(x, 0.12, 0.16, 0.5, 0.07, 0.05, '#5b6063');
  } else if (kind === 1) {
    const door = 1.05,
      pane = inner - door - 0.1;
    m.box(x - (door + 0.1) / 2, 0.5, 0.12, pane, 1.95, 0.04, '#33424d');
    m.box(x - (door + 0.1) / 2, 0.06, 0.12, pane, 0.44, 0.05, '#cfc3b0');
    for (let k = 0; k < 3; k++) {
      const u = x - (door + 0.1) / 2 - pane / 2 + (k + 0.5) * (pane / 3);
      m.box(u, 0.9 + (k % 2) * 0.35, 0.15, pane / 3 - 0.35, 0.5, 0.03, k % 2 ? gold : lit);
    }
    m.box(x + inner / 2 - door / 2, 0.06, 0.12, door, 2.36, 0.04, '#2c3a44');
    m.box(x + inner / 2 - door / 2 - 0.36, 1.1, 0.16, 0.05, 0.3, 0.04, '#d8d2c4');
  } else {
    for (const s2 of signs) {
      m.box(x + s2 * inner * 0.25, 0.06, 0.12, inner * 0.48, 2.46, 0.04, '#6b3b2a');
      for (const y of [0.4, 1.4]) m.box(x + s2 * inner * 0.25, y, 0.15, inner * 0.36, 0.75, 0.02, '#7d4a37');
    }
    m.box(x, 2.0, 0.15, inner, 0.08, 0.02, '#5a3325');
  }
  m.box(x, 0, 0.32, w - 0.4, 0.1, 0.42, '#8a7f78');
  board(m, name, x, 2.62, 0.17, w - 0.1, paint, txt);
}
function aircon(m: VillageMesh, x: number, y: number, z: number) {
  m.box(x, y, z + 0.2, 0.82, 0.56, 0.4, '#e6e8e4');
  m.box(x - 0.12, y + 0.08, z + 0.41, 0.42, 0.42, 0.02, '#9aa3a6');
}
function tree(m: VillageMesh, x: number, y: number, z: number, h: number, r: number, shade = 0) {
  const leaves = [
    ['#2f5d32', '#467a3a', '#5f8f43'],
    ['#2a4f2f', '#3d6b37', '#6d9a4a'],
  ][shade % 2];
  m.branch([x, y, z], [x, y + h * 0.55, z], r * 0.12, r * 0.08, '#5a4434');
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4;
    m.crown(x + r * 0.45 * Math.cos(a), y + h * (0.62 + 0.06 * (i % 3)), z + r * 0.45 * Math.sin(a), r * 0.62, leaves[i % 3]);
  }
  m.crown(x, y + h * 0.84, z, r * 0.7, leaves[1]);
}

// ---------------------------------------------------------------------------
// Paving: carriageway, raised pavements, kerbs, markings and zebra crossings.
export function newRoadPaving() {
  const m = villageMesh(true);
  const [kl, kr] = street.kerbs,
    len = street.start - street.gate,
    mid = (street.start + street.gate) / 2;
  // Asphalt runs through the gate into the street beyond.
  m.box(110, -0.2, mid - 3, kr - kl, 0.2, len + 6, '#4b4c51');
  for (const [a, b] of [
    [street.left, kl],
    [kr, street.right],
  ]) {
    m.box((a + b) / 2, -0.2, mid, b - a, 0.34, len, '#c8baa5');
    // Pavement slabs.
    for (let z = street.start - 1.2; z > street.gate; z -= 1.2) m.box((a + b) / 2, 0.14, z, b - a, 0.004, 0.035, '#a89a86');
    for (let x = a + 1.2; x < b - 0.2; x += 1.2) m.box(x, 0.14, mid, 0.035, 0.004, len, '#ad9f8b');
  }
  // Kerb stones in alternating grey and cream, like the Sukra Path kerb.
  for (const x of [kl, kr])
    for (let i = 0; i < len; i++)
      m.box(x + (x < 110 ? 0.11 : -0.11), -0.05, street.start - 0.5 - i, 0.22, 0.2, 1, i % 2 ? '#5a5554' : '#d5cbb9');
  // Centre dashes and yellow edge lines.
  for (let z = street.start - 6; z > street.gate + 4; z -= 6)
    if (!crossings.some((c) => Math.abs(z - c) < 5)) m.box(110, 0, z, 0.16, 0.012, 3, '#f1efe6');
  for (const x of [kl + 0.4, kr - 0.4]) m.box(x, 0, mid, 0.12, 0.012, len, '#e2bd3a');
  for (const c of crossings) {
    for (let x = kl + 0.8; x < kr - 0.5; x += 1.1) m.box(x, 0, c, 0.55, 0.014, 4.4, '#f1efe6');
    for (const s of signs) m.box(110, 0, c + s * 3.2, kr - kl - 0.8, 0.012, 0.3, '#f1efe6');
  }
  // Pavements through the gate's side arches.
  for (const [a, b] of [
    [gatePiers[0][0], gatePiers[1][1]],
    [gatePiers[2][0], gatePiers[3][1]],
  ])
    m.box((a + b) / 2, -0.2, (street.gate + crossStreet.north) / 2, b - a, 0.34, street.gate - crossStreet.north, '#c8baa5');
  return m.vertices();
}

// ---------------------------------------------------------------------------
// Street furniture.
/** Tall street lamp; the arm reaches toward +Z (over the road). */
export function streetLamp() {
  const m = villageMesh(true);
  m.box(0, 0, 0, 0.42, 0.5, 0.42, '#8b8377');
  m.branch([0, 0.5, 0], [0, 7.4, 0], 0.1, 0.07, '#3d4448');
  m.branch([0, 7.1, 0], [0, 7.75, 1.4], 0.06, 0.05, '#3d4448');
  m.box(0, 7.55, 1.75, 0.34, 0.16, 0.7, '#3d4448');
  m.box(0, 7.48, 1.75, 0.26, 0.06, 0.6, '#fff4bf');
  // Festival flag and a small round sign half way up.
  m.box(0.08, 3.6, 0.2, 0.04, 1.1, 0.5, '#c8202c');
  m.box(0.08, 3.6, 0.2, 0.05, 0.12, 0.5, '#f2c54b');
  return m.vertices();
}

// ---------------------------------------------------------------------------
// Bishal Bazar's New Road gate: maroon pillars, a black sign, a tiled roof and a gilded finial.
export function bishalGate() {
  const m = villageMesh(true);
  const brick = '#a9533f',
    maroon = '#7a2f28',
    names = ['SILVER LINE', 'OM GOLD', 'KANCHAN GEMS', 'SHREE GOLD'];
  // The bazaar building behind, set back above the shops.
  m.box(0, 3.4, -8.5, 18, 9.6, 13, brick);
  m.box(0, 13, -8.5, 18.3, 0.25, 13.3, '#c78f72');
  for (let i = 0; i < 18; i++) m.box(-8.75 + i * 1.03, 13.25, -2.1, 0.05, 0.85, 0.05, ink);
  m.box(0, 14.05, -2.1, 18, 0.06, 0.06, ink);
  for (const [n, s] of signs.entries()) {
    const sx = s * 6.1;
    for (let k = 0; k < 2; k++) shopfront(m, sx + (k - 0.5) * 2.9, 2.9, names[n * 2 + k], k ? '#611326' : red, k ? gold : ivory, n + k);
    for (let j = 0; j < 3; j++) {
      const y = 4.1 + j * 3;
      // Galleries with railings like the Bishal arcade over Sukra Path.
      m.box(sx, y - 0.2, 0.5, 5.8, 0.16, 1.4, '#c99a7d');
      for (let q = 0; q < 14; q++) m.box(sx - 2.8 + q * 0.43, y - 0.04, 1.15, 0.04, 0.9, 0.04, ink);
      m.box(sx, y + 0.86, 1.15, 5.8, 0.05, 0.06, ink);
      windows(m, sx, y + 0.3, -2, 3, 1, 1.15, 1.75, 1.8, 0, '#d7cfbd');
      if (j < 2) aircon(m, sx + s * 2.1, y + 0.1, -0.4);
    }
  }
  // Gateway.
  for (const s of signs) {
    m.box(s * 2.85, 0, 0.25, 0.9, 0.55, 1.15, '#c9baa5');
    m.box(s * 2.85, 0.55, 0.25, 0.7, 4.3, 0.92, maroon);
    for (const y of [1.6, 3.3]) m.box(s * 2.85, y, 0.25, 0.76, 0.1, 0.98, '#b14a3c');
  }
  m.box(0, 4.6, 0.25, 6.6, 0.48, 1.05, maroon);
  m.box(0, 3.5, 0.74, 5.3, 0.98, 0.1, '#19181d');
  for (const y of [3.5, 4.43]) m.box(0, y, 0.8, 5.3, 0.05, 0.03, gold);
  letters(m, 'BISHAL BAZAR', 3.66, 0.8, 0.36, gold, 0);
  label(m, 'सुन चाँदी', 0, 4.12, 0.8, 0.26, gold);
  // Pitched tiled roof along the gateway, with ribs and a gilded finial.
  const eave = 5.05,
    ridge = 6.35;
  for (const s of signs) {
    m.quad([-4, eave, 0.25 + s * 1.55], [4, eave, 0.25 + s * 1.55], [3.6, ridge, 0.25], [-3.6, ridge, 0.25], tile);
    for (let i = 0; i < 16; i++) {
      const x = -3.75 + i * 0.5;
      m.branch([x, eave + 0.03, 0.25 + s * 1.55], [x * 0.95, ridge, 0.25], 0.04, 0.03, '#7c3324');
    }
    m.tri([s * 4, eave, -1.3], [s * 4, eave, 1.8], [s * 3.6, ridge, 0.25], '#8f3d2c');
  }
  m.branch([-3.65, ridge, 0.25], [3.65, ridge, 0.25], 0.09, 0.09, '#7c3324');
  m.box(0, ridge, 0.25, 0.5, 0.3, 0.5, gold);
  for (const [y, r] of [
    [6.85, 0.26],
    [7.2, 0.2],
    [7.5, 0.15],
  ])
    m.crown(0, y, 0.25, r, gold);
  m.branch([0, 7.6, 0.25], [0, 8.25, 0.25], 0.06, 0.01, gold);
  // Corridor into the bazaar, lined with lit shop windows.
  m.box(0, -0.02, -7, 5, 0.04, 14, '#8d7f72');
  m.box(0, 4.35, -7, 5, 0.12, 14, '#2a2027');
  for (const s of signs)
    for (let k = 0; k < 5; k++) {
      m.box(s * 2.45, 0.3, -1.6 - k * 2.6, 0.1, 2.6, 2.1, k % 2 ? lit : '#efe4c3');
      m.box(s * 2.4, 2.95, -1.6 - k * 2.6, 0.12, 0.42, 2.2, k % 2 ? red : '#611326');
    }
  for (let k = 0; k < 4; k++) m.crown(0, 4.05, -1.5 - k * 3.3, 0.16, '#fff4bf');
  return m.vertices();
}

/** A bank or office sign mounted across the first floor. */
function bankSign(name: string, paint: string, txt: string, w: number) {
  return () => {
    const m = villageMesh(true);
    board(m, name, 0, 4.25, 0.5, w, paint, txt, 1.05);
    m.box(0, 4.15, 0.36, w + 0.2, 0.1, 0.25, '#cfcac2');
    return m.vertices();
  };
}

// ---------------------------------------------------------------------------
// Pipal Bot: a single-storey shop strip with the walled sacred fig and a small white shikhara behind.
export function pipalBot() {
  const m = villageMesh(true);
  m.box(0, 0, -3, 20, 3.35, 6, '#ebe7de');
  const shops = [
    ['BRIGHT HOME', '#e9edf0', '#1d55a8'],
    ['TIMES CORNER', '#1f4f9a', ivory],
    ['MOBILE', '#1f4f9a', ivory],
    ['ELECTRIC', '#e9edf0', '#1d55a8'],
  ] as const;
  shops.forEach(([name, paint, txt], k) => {
    const x = -7.5 + 5 * k;
    m.box(x, 0.02, 0.02, 4.4, 2.62, 0.06, '#9aa0a3');
    for (let r = 0; r < 20; r++) m.box(x, 0.12 + r * 0.125, 0.06, 4.4, 0.025, 0.02, '#7d8386');
    board(m, name, x, 2.66, 0.16, 4.7, paint, txt, 0.66);
  });
  // Parapet with the roof terrace and a dish.
  m.box(0, 3.35, -0.3, 20, 1.05, 0.6, '#f4f1ea');
  m.box(0, 4.4, -0.3, 20.2, 0.1, 0.75, '#d9d3c8');
  m.box(3.5, 3.35, -3.2, 7, 2.6, 5, '#f0ece4');
  m.branch([1.2, 4.4, -1.2], [1.2, 5.1, -1.2], 0.03, 0.03, '#888888');
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      b = ((i + 1) * Math.PI) / 5;
    m.tri([1.2, 5.3, -1.05], [1.2 + 0.5 * Math.cos(a), 5.3 + 0.5 * Math.sin(a), -1.2], [1.2 + 0.5 * Math.cos(b), 5.3 + 0.5 * Math.sin(b), -1.2], '#e8e8e6');
  }
  // White shikhara behind the wall on the statue side.
  const sx = -6.5,
    sz = -5.5;
  m.box(sx, 3.35, sz, 2.6, 0.6, 2.6, '#e7e0d3');
  for (let i = 0; i < 9; i++) {
    const w = 2.1 - i * 0.2;
    m.box(sx, 3.95 + i * 0.55, sz, w, 0.56, w, i % 2 ? white : '#ece6da');
  }
  m.crown(sx, 9, sz, 0.32, white);
  m.branch([sx, 9.2, sz], [sx, 10, sz], 0.05, 0.01, gold);
  // The great pipal: a thick trunk, spreading limbs and a broad canopy.
  const tx = 2,
    tz = -8.5;
  m.box(tx, 0, tz, 6, 0.8, 6, '#cfc6b8');
  m.branch([tx, 0.8, tz], [tx, 6.5, tz], 1.05, 0.7, '#6a5444');
  const leaves = ['#2d5a2e', '#3f7034', '#56853d', '#2a4c2c'];
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9,
      r = 3.8 + (i % 2);
    const end: V = [tx + r * Math.cos(a), 9.5 + (i % 3) * 0.8, tz + r * Math.sin(a) * 0.8];
    m.branch([tx, 6, tz], end, 0.42, 0.18, '#6a5444');
    m.crown(end[0], end[1] + 1.2, end[2], 2.6 + (i % 3) * 0.4, leaves[i % 4]);
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7;
    m.crown(tx + 2.6 * Math.cos(a), 12.2 + (i % 3) * 0.7, tz + 2.6 * Math.sin(a), 2.9, leaves[(i + 1) % 4]);
  }
  m.crown(tx, 14, tz, 3.2, leaves[2]);
  return m.vertices();
}

// ---------------------------------------------------------------------------
/** The tall white tower beside Pipal Bot: dark glass bays, pilasters and corner balconies. */
export function glassTower() {
  const m = villageMesh(true);
  const h = 22.4;
  m.box(0, 0, -5.5, 12, h, 11, '#f2f0ea');
  shopfront(m, -3, 5.6, 'TECH POINT', '#24479a', ivory, 0);
  shopfront(m, 3, 5.6, 'WATCH HOUSE', '#242229', gold, 1);
  for (let j = 0; j < 6; j++) {
    const y = 3.8 + j * 3.05;
    m.box(-2.4, y + 0.15, 0.05, 6.2, 2.6, 0.1, glass);
    for (let k = 0; k < 4; k++) m.box(-5.1 + k * 1.8, y + 0.15, 0.12, 0.08, 2.6, 0.08, '#9fb0bc');
    windows(m, 3.9, y + 0.5, 0.05, 2, 1, 0.9, 1.6, 1.4, 0, '#bfc2bc');
    m.box(3.9, y - 0.1, 0.65, 3.6, 0.14, 1.3, '#e3e0d8');
    for (let q = 0; q < 9; q++) m.box(2.2 + q * 0.42, y + 0.04, 1.28, 0.035, 0.95, 0.035, '#6f7579');
    m.box(3.9, y + 0.98, 1.28, 3.6, 0.05, 0.05, '#6f7579');
  }
  for (const x of [-5.85, 0.95, 5.85]) m.box(x, 3.4, 0.15, 0.45, h - 3.4, 0.35, '#fbfaf6');
  m.box(0, h, -5.5, 12.4, 0.3, 11.4, '#d8d4cc');
  for (let i = 0; i < 24; i++) m.box(-6 + i * 0.52, h + 0.3, 0, 0.04, 0.9, 0.04, '#6f7579');
  m.branch([-3, h + 0.3, -6], [-3, h + 2.3, -6], 0.75, 0.75, '#2b2b2e');
  return m.vertices();
}

/** A modern shopping block with ribbon windows, cornices and a water tank. */
function modernBlock(w: number, floors: number, wall: string, names: string[], accent = '#24479a') {
  return () => {
    const m = villageMesh(true);
    const h = 3.6 + floors * 3;
    m.box(0, 0, -6, w, h, 12, wall);
    const n = names.length,
      bay = w / n;
    names.forEach((name, i) =>
      shopfront(m, -w / 2 + bay * (i + 0.5), bay, name, i % 2 ? accent : red, i % 3 === 2 ? gold : ivory, i),
    );
    for (let j = 0; j < floors; j++) {
      const y = 3.9 + j * 3;
      m.box(0, y - 0.32, 0.12, w, 0.16, 0.36, '#ffffff');
      const cols = Math.max(2, Math.round(w / 2.4));
      windows(m, 0, y + 0.35, 0.02, cols, 1, w / cols - 0.6, 1.7, w / cols, 0, '#7b8288', j % 2 ? glass : '#3c4c58');
      if ((j + floors) % 2) aircon(m, -w / 2 + 1.4 + (j % 3) * 3.1, y + 0.1, 0.05);
    }
    m.box(0, h, -6, w + 0.3, 0.25, 12.3, '#cfc9bf');
    for (let i = 0; i < Math.floor(w / 0.6); i++) m.box(-w / 2 + 0.3 + i * 0.6, h + 0.25, 0, 0.04, 0.85, 0.04, ink);
    m.branch([w / 2 - 2, h + 0.25, -7], [w / 2 - 2, h + 2.1, -7], 0.7, 0.7, '#24242a');
    return m.vertices();
  };
}

/** A jeweller under a deep red portal frame. */
export function redJeweller() {
  const m = villageMesh(true);
  m.box(0, 0, -6, 8, 16, 12, '#ebe6dc');
  m.box(0, 0.02, 0.04, 7, 4.6, 0.06, '#f8e9c9');
  for (const s of signs) m.box(s * 3.75, 0, 0.3, 0.7, 6.2, 0.9, '#d8261e');
  m.box(0, 4.9, 0.3, 8.2, 1.5, 0.9, '#d8261e');
  board(m, 'NARAYANI GOLD', 0, 5.12, 0.78, 7, '#d8261e', ivory, 1);
  label(m, 'सुन चाँदी', 0, 4.68, 0.78, 0.32, gold);
  for (let k = 0; k < 4; k++) {
    m.box(-2.4 + k * 1.6, 0.9, 0.3, 1.1, 0.06, 0.4, gold);
    m.box(-2.4 + k * 1.6, 1.6, 0.3, 1.1, 0.06, 0.4, gold);
  }
  windows(m, 0, 7, 0.02, 3, 3, 1.7, 1.9, 2.3, 2.9, '#c5c0b5');
  return m.vertices();
}

/** Pink Newari house by the gate: carved dark windows, a round window and a tiled eave. */
export function newariCorner() {
  const m = villageMesh(true);
  const w = 25,
    wood = '#3b2420',
    pink = '#e2ae9c';
  m.box(0, 0, -5.5, w, 10.4, 11, pink);
  ['TRIPURA JEWELLERS', 'SUN CHANDI', 'HIMAL GEMS', 'SHREE SILVER', 'GOLDEN TOUCH'].forEach((name, i) =>
    shopfront(m, -w / 2 + 2.5 + i * 5, 5, name, [wood, red, '#611326', wood, red][i], gold, i),
  );
  m.box(0, 3.4, 0.05, w, 0.22, 0.4, '#c8907e');
  for (let i = 0; i < 6; i++) {
    const x = -w / 2 + 2.3 + i * 3.6;
    if (i === 5) continue;
    // First floor: carved frames with lattice.
    m.box(x, 4.3, 0.06, 1.9, 1.8, 0.12, wood);
    for (let q = 0; q < 6; q++) m.box(x - 0.75 + q * 0.3, 4.45, 0.13, 0.05, 1.5, 0.04, '#6b4a3e');
    for (let q = 0; q < 5; q++) m.box(x, 4.5 + q * 0.3, 0.14, 1.6, 0.04, 0.04, '#6b4a3e');
    m.box(x, 6.1, 0.1, 2.4, 0.22, 0.24, wood);
    // Second floor: a long tiki jhya.
    m.box(x, 7, 0.06, 2.6, 1.4, 0.12, wood);
    for (let q = 0; q < 9; q++) m.box(x - 1.15 + q * 0.29, 7.1, 0.13, 0.04, 1.2, 0.04, '#7a5546');
  }
  // Round window.
  const rx = w / 2 - 3.3,
    ry = 6.4;
  for (let i = 0; i < 20; i++) {
    const a = (i * Math.PI) / 10,
      b = ((i + 1) * Math.PI) / 10;
    m.quad([rx + 1.3 * Math.cos(a), ry + 1.3 * Math.sin(a), 0.08], [rx + 1.3 * Math.cos(b), ry + 1.3 * Math.sin(b), 0.08], [rx + Math.cos(b), ry + Math.sin(b), 0.08], [rx + Math.cos(a), ry + Math.sin(a), 0.08], wood);
    m.tri([rx, ry, 0.06], [rx + Math.cos(a), ry + Math.sin(a), 0.06], [rx + Math.cos(b), ry + Math.sin(b), 0.06], '#2b1d1b');
  }
  for (const s of signs) m.box(rx + s * 0.4, ry - 0.9, 0.1, 0.05, 1.8, 0.04, '#7a5546');
  m.box(rx, ry - 0.05, 0.1, 1.9, 0.05, 0.04, '#7a5546');
  // Tiled eave on carved struts.
  m.quad([-w / 2 - 0.4, 10.2, 1.4], [w / 2 + 0.4, 10.2, 1.4], [w / 2 + 0.4, 11.5, -2.5], [-w / 2 - 0.4, 11.5, -2.5], '#7a3a2e');
  for (let i = 0; i < 13; i++) m.branch([-w / 2 + 1 + i * 1.92, 8.6, 0.05], [-w / 2 + 1 + i * 1.92, 10.1, 1.2], 0.07, 0.06, wood);
  m.box(0, 11.5, -6, w, 1.2, 9, pink);
  return m.vertices();
}

/** The market block beside the gate: yellow walls, blue fins and a tin-roofed shed. */
export function gateMarket() {
  const m = villageMesh(true);
  const w = 26,
    blue = '#2f63b8';
  m.box(0, 0, -6.5, w, 14.5, 13, '#ebc96e');
  for (let i = 0; i < 12; i++) m.box(-w / 2 + 1.1 + i * 2.2, 3.8, 0.12, 0.45, 10.5, 0.5, blue);
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 11; i++) m.box(-w / 2 + 2.2 + i * 2.2, 4.4 + j * 3.3, 0.04, 1.5, 2, 0.08, '#2b4f78');
  board(m, 'GATE MARKET', 2, 11.9, 0.5, 15, '#24479a', '#ffffff', 1.7);
  // Covered stalls under a sloping tin roof.
  m.quad([-w / 2, 3.3, 0], [w / 2, 3.3, 0], [w / 2, 2.7, 3.4], [-w / 2, 2.7, 3.4], '#a7b0b3');
  for (let i = 0; i <= 8; i++) m.branch([-w / 2 + i * 3.25, 0, 3.2], [-w / 2 + i * 3.25, 2.75, 3.2], 0.06, 0.06, '#5d6a74');
  ['SNACKS', 'TEA', 'CARDS', 'TOYS', 'BAGS', 'SHOES', 'TOYS', 'TEA'].forEach((name, i) => {
    const x = -w / 2 + 1.6 + i * 3.25;
    m.box(x, 0, 0.05, 2.9, 2.6, 0.08, ink);
    m.box(x, 0.7, 0.5, 2.6, 0.9, 1, ['#e8b04a', '#c9403a', '#4f8ab0', '#e3d8c1'][i % 4]);
    board(m, name, x, 2.15, 0.12, 2.8, i % 2 ? red : '#24479a', ivory, 0.5);
  });
  return m.vertices();
}

// ---------------------------------------------------------------------------
/** The New Road Gate, both faces alike: a wide central arch, two pedestrian arches,
 * a red-fringed tile awning, lion faces, relief niches and two towers with red roofs
 * and gilded finials. Faces +Z toward New Road; local x is world x - 110. */
export function newRoadGate() {
  const m = villageMesh(true);
  const shade = '#ddd5c6',
    blue = '#3f7fb0',
    teal = '#3d8c86',
    roofRed = '#9b2d2a';
  const piers = gatePiers.map(([a, b]) => [a - 110, b - 110]);
  const depth = 4,
    top = 9.2;
  for (const [a, b] of piers) {
    m.box((a + b) / 2, 0, 0, b - a, top, depth, white);
    m.box((a + b) / 2, 0, 0, b - a + 0.3, 0.6, depth + 0.3, shade);
  }
  // Spans over the side arches and the central arch.
  m.box((piers[0][1] + piers[1][0]) / 2, 3.4, 0, piers[1][0] - piers[0][1], top - 3.4, depth, white);
  m.box((piers[2][1] + piers[3][0]) / 2, 3.4, 0, piers[3][0] - piers[2][1], top - 3.4, depth, white);
  m.box(0, 6.3, 0, piers[2][0] - piers[1][1], top - 6.3, depth, white);
  const span = piers[3][1] - piers[0][0] + 0.4;
  m.box(0, top, 0, span, 0.32, depth + 0.4, shade);
  for (let i = 0; i < 40; i++) m.box(-span / 2 + 0.3 + i * (span - 0.6) / 39, top + 0.32, 0, 0.18, 0.55, depth * 0.8, white);
  m.box(0, top + 0.87, 0, span, 0.14, depth + 0.2, shade);
  for (const f of signs) {
    const z = f * (depth / 2);
    const out = (v: number) => z + f * v;
    // Mouldings and the red-fringed tile awning.
    for (const y of [5.9, 8.7]) m.box(0, y, out(0.08), span - 0.4, 0.14, 0.16, shade);
    m.quad([-span / 2, 7.35, out(0)], [span / 2, 7.35, out(0)], [span / 2, 6.85, out(0.95)], [-span / 2, 6.85, out(0.95)], '#8b5a43');
    for (let i = 0; i < 70; i++) {
      const x = -span / 2 + 0.2 + i * (span - 0.4) / 69;
      m.box(x, 6.55, out(0.95), 0.3, 0.3, 0.04, i % 2 ? '#b3242c' : '#f4e9d9');
    }
    // Medallion above the central arch.
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12,
        b = ((i + 1) * Math.PI) / 12;
      const ring = (r: number, t: number, y: number, col: string) =>
        m.tri([0, 8.1, out(y)], [r * Math.cos(t), 8.1 + r * Math.sin(t), out(y)], [r * Math.cos(t + Math.PI / 12), 8.1 + r * Math.sin(t + Math.PI / 12), out(y)], col);
      ring(0.8, a, 0.05, blue);
      ring(0.62, a, 0.07, white);
      ring(0.3, a, 0.09, gold);
      void b;
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 11;
      m.box(1.05 * Math.cos(a), 8.1 + 1.05 * Math.sin(a), out(0.06), 0.22, 0.22, 0.12, shade);
    }
    // Lion faces holding the corners of the central arch.
    for (const s of signs) {
      const x = s * 4.6;
      m.crown(x, 6.75, out(0.25), 0.62, teal);
      m.crown(x, 7.15, out(0.42), 0.34, '#4fa59c');
      for (const e of signs) {
        m.crown(x + e * 0.22, 6.92, out(0.62), 0.12, ivory);
        m.crown(x + e * 0.22, 6.92, out(0.71), 0.06, ink);
      }
      m.crown(x, 6.45, out(0.62), 0.15, '#c33a2c');
      m.box(x - s * 0.7, 6.35, out(0.25), 0.6, 0.4, 0.3, '#b8862f');
    }
    // Painted relief panels between the awning and the arches.
    for (const [a, b] of [
      [piers[0][1], piers[1][0]],
      [piers[2][1], piers[3][0]],
    ]) {
      const x = (a + b) / 2;
      m.box(x, 4.4, out(0.04), b - a - 0.4, 1.1, 0.1, gold);
      m.box(x, 4.5, out(0.08), b - a - 0.6, 0.9, 0.1, blue);
      for (let k = 0; k < 3; k++) m.crown(x - 0.8 + k * 0.8, 4.95, out(0.18), 0.22, ['#e3b04b', '#c33a2c', '#5bae7c'][k]);
    }
    // Niches with Ganesh and Bhairav on the central piers.
    for (const [i, [a, b]] of [piers[1], piers[2]].entries()) {
      const x = (a + b) / 2;
      m.box(x, 2.5, out(0.02), 1.3, 1.9, 0.1, '#c9bba6');
      m.box(x, 2.6, out(0.06), 1.05, 1.65, 0.1, '#5a4a45');
      const body = i ? '#2f3a5c' : '#e08a2e';
      m.crown(x, 3.15, out(0.2), 0.32, body);
      m.crown(x, 3.62, out(0.2), 0.22, body);
      m.crown(x, 3.92, out(0.2), 0.14, gold);
      if (!i) m.branch([x, 3.55, out(0.35)], [x + 0.08, 3.1, out(0.45)], 0.07, 0.04, body);
      for (const s of signs) m.branch([x + s * 0.25, 3.3, out(0.2)], [x + s * 0.45, 3.5, out(0.3)], 0.05, 0.04, body);
    }
    // Small sign plaques on the outer piers.
    for (const [a, b] of [piers[0], piers[3]]) m.box((a + b) / 2, 4.2, out(0.04), 0.9, 0.6, 0.08, '#2b5c43');
  }
  // Corner towers with lattice windows, red tiered roofs and gilded finials.
  for (const [a, b] of [piers[0], piers[3]]) {
    const x = (a + b) / 2 + (a < 0 ? 0.6 : -0.6);
    m.box(x, top + 1, 0, 2.6, 2.3, 2.6, white);
    for (const f of signs) {
      m.box(x, top + 1.45, f * 1.32, 1.5, 1.3, 0.08, '#2a1d1c');
      for (let q = 0; q < 5; q++) m.box(x - 0.6 + q * 0.3, top + 1.5, f * 1.37, 0.04, 1.2, 0.03, '#6b4a3e');
    }
    for (const [y, r, h] of [
      [top + 3.3, 2.1, 0.85],
      [top + 4.15, 1.2, 0.7],
    ] as const) {
      const corners: V[] = [
        [x - r, y, -r],
        [x + r, y, -r],
        [x + r, y, r],
        [x - r, y, r],
      ];
      for (let i = 0; i < 4; i++) m.tri(corners[i], corners[(i + 1) % 4], [x, y + h, 0], roofRed);
      m.box(x, y - 0.12, 0, r * 2, 0.12, r * 2, '#6f2220');
    }
    for (const [y, r] of [
      [top + 5, 0.22],
      [top + 5.32, 0.17],
      [top + 5.58, 0.12],
    ])
      m.crown(x, y, 0, r, gold);
    m.branch([x, top + 5.6, 0], [x, top + 6.3, 0], 0.05, 0.01, gold);
  }
  return m.vertices();
}

// ---------------------------------------------------------------------------
/** Beyond the gate: buildings along the one-way street and the park behind its fence. */
export function gateSurroundings() {
  const m = villageMesh(true);
  const { from, to, north, kerb, far, edge } = crossStreet;
  m.box((from + to) / 2, -0.2, (kerb + far) / 2, to - from, 0.2, far - kerb, '#4b4c51');
  for (const [a, b] of [
    [from, gatePiers[1][1]],
    [gatePiers[2][0], to],
  ])
    m.box((a + b) / 2, -0.2, (north + kerb) / 2, b - a, 0.34, kerb - north, '#c8baa5');
  m.box((from + to) / 2, -0.2, (far + edge) / 2, to - from, 0.34, far - edge, '#c8baa5');
  for (let x = from + 3; x < to; x += 6) m.box(x, 0, (kerb + far) / 2, 3, 0.012, 0.16, '#f1efe6');
  // One-way arrows pointing toward Bhotahiti and Jamal (decreasing x).
  for (const x of [70, 150])
    for (const z of [-330.5, -334.5]) {
      m.box(x, 0, z, 2.4, 0.013, 0.28, '#f1efe6');
      m.tri([x - 1.2, 0.014, z - 0.6], [x - 2.2, 0.014, z], [x - 1.2, 0.014, z + 0.6], '#f1efe6');
    }
  // Park fence: brick posts, iron pickets and a hedge.
  for (let x = from; x <= to; x += 3) {
    m.box(x, 0.14, edge - 0.2, 0.4, 1.4, 0.4, '#9a5a44');
    m.crown(x, 1.66, edge - 0.2, 0.17, '#fff4bf');
  }
  for (let x = from; x < to; x += 0.25) m.box(x, 0.4, edge - 0.2, 0.025, 1, 0.025, '#2c3134');
  m.box((from + to) / 2, 0.14, edge - 0.2, to - from, 0.28, 0.32, '#9a5a44');
  m.box((from + to) / 2, -0.05, -381, to - from + 60, 0.08, 78, '#7f9b4c');
  for (let i = 0; i < 36; i++) {
    const x = from - 20 + (i % 12) * 17 + 4 * Math.sin(i * 2.1),
      z = edge - 5 - Math.floor(i / 12) * 14 - 3 * Math.cos(i * 1.7);
    tree(m, x, 0, z, 9 + 3 * Math.sin(i), 3.6 + Math.sin(i * 0.7), i);
  }
  return m.vertices();
}
const crossNames = [
  ['TEA HOUSE', 'BOOK CORNER', 'CITY GEMS', 'SHOES', 'PHARMACY', 'MOMO HOUSE', 'TRAVELS', 'FINE COLLECTION', 'BAKERY'],
  ['SILVER HOUSE', 'GOLD PALACE', 'MOBILE', 'COLD DRINKS', 'TAILORS', 'TOYS', 'HARDWARE', 'TRAVELS', 'TEA HOUSE'],
];

// ---------------------------------------------------------------------------
type Put = (
  build: () => Float32Array,
  x: number,
  z: number,
  radius: number,
  yaw?: number,
  y?: number,
  range?: number,
  cx?: number,
  cz?: number,
) => void;

/** Place New Road in the sukraScene chain. */
export function addNewRoad(
  put: Put,
  kit: { railing: () => Float32Array; cableSpan: () => Float32Array },
) {
  const absolute = (build: () => Float32Array, cx: number, cz: number, radius: number, range: number) =>
    put(build, 0, 0, radius, 0, 0, range, cx, cz);
  absolute(newRoadPaving, 110, -196, 128, 150);
  absolute(gateSurroundings, 110, -350, 95, 170);
  put(newRoadGate, 110, -320, 15, 0, 0, 270);

  // Bishal Bazar side, from the statue to the gate (fronts face +x).
  const leftSide: [() => Float32Array, number][] = [
    [bishalGate, 18],
    [() => houses(['GURANS JEWELLERS', 'GURANS DIAMONDS', 'UNIQUE CENTRE'], 5, 2), 15],
    [pipalBot, 20],
    [glassTower, 12],
    [() => houses(['BAKERY CORNER', 'CAMERA AND MOBILE', 'MUSIC CONNECTION', 'NEW STORE', 'CITY OPTICAL', 'PHONE HUB'], 5, 4), 30],
    [() => houses(['DHAULAGIRI BANK', 'KIRAN STORE'], 6, 7), 12],
    [modernBlock(22, 6, '#efe7d6', ['SHOE PALACE', 'CITY MOBILE', 'GOLD SOUK', 'WATCHES']), 22],
    [() => houses(['GOLD AND SILVER', 'FASHION HOUSE', 'SAREE SANSAR', 'MOMENTS', 'SILVER STORE', 'PHARMACY'], 6, 9), 36],
    [modernBlock(18, 5, '#e5e0d6', ['ELECTRONICS', 'CAMERA HOUSE', 'SPORTS']), 18],
    [() => houses(['JAI SHREE JEWELLERY', 'CITY GEMS', 'PRINCE FASHION', 'DOVE PLAZA', 'CLOUD SHOES', 'GAURAV'], 6, 3), 36],
    [newariCorner, 25],
  ];
  let z = street.start - 1;
  for (const [build, w] of leftSide) {
    put(build, street.left, z - w / 2, w / 2 + 6, Math.PI / 2, 0, 140);
    z -= w;
  }
  put(bankSign('MAKALU BANK', '#c8202c', ivory, 9), street.left, -99.5, 6, Math.PI / 2, 0, 90);
  put(bankSign('DHAULAGIRI BANK', '#1f8f4e', ivory, 10), street.left, -175, 6, Math.PI / 2, 0, 90);

  // Park side, after New Skate Park (fronts face -x; listed from the gate back toward the park).
  const rightSide: [() => Float32Array, number][] = [
    [gateMarket, 26],
    [modernBlock(40, 6, '#dfe3e6', ['ALLURE FASHION', 'MOBILE WORLD', 'GOLD SOUK', 'CAFE', 'TRAVELS'], '#1d7f74'), 40],
    [() => houses(['SILVER ESTATE', 'WINGS COLLECTION', 'MITRO IMPEX', 'GOLD PALACE', 'TUKI TAILORS', 'CITY GEMS'], 6, 11), 36],
    [modernBlock(28, 5, '#f0ede6', ['ICE CREAM', 'FINE COLLECTION', 'SHREE OM JEWELS', 'BAKERY']), 28],
    [redJeweller, 8],
    [() => houses(['AARYA STATIONERY', 'QUALITY GOLD', 'PURNA JEWELLERS', 'SMART MOBILE', 'SWEET HOUSE'], 5.6, 1), 28],
  ];
  z = street.gate;
  for (const [build, w] of rightSide) {
    put(build, street.right, z + w / 2, w / 2 + 6, -Math.PI / 2, 0, 140);
    z += w;
  }
  put(bankSign('SUMMIT FINANCE', '#2c4f8f', ivory, 8), street.right, -158, 6, -Math.PI / 2, 0, 90);

  // Railings, lamps and the cable poles along both kerbs.
  for (const [i, rail] of street.rails.entries())
    for (const [a, b] of railRuns)
      for (let zc = b - 5; zc - 5 >= a - 0.1; zc -= 10) put(kit.railing, rail, zc, 5.4, Math.PI / 2, -0.02, 64);
  for (const z0 of lampPosts)
    for (const rail of street.rails) {
      const left = rail < 110;
      put(streetLamp, left ? rail - 0.7 : rail + 0.7, z0, 4, left ? Math.PI / 2 : -Math.PI / 2, 0.14, 95);
    }
  for (let z0 = -90; z0 > -300; z0 -= 20) {
    put(kit.cableSpan, street.left + 1.1, z0, 21, Math.PI / 2, 0.14, 82);
    put(kit.cableSpan, street.right - 1.1, z0 - 20, 21, -Math.PI / 2, 0.14, 82);
  }

  // Shop rows facing the one-way street beyond the gate.
  put(() => houses(crossNames[0], 6, 5), 68, crossStreet.north, 30, Math.PI, 0, 120);
  put(() => houses(crossNames[1], 6, 8), 155, crossStreet.north, 30, Math.PI, 0, 120);
}
