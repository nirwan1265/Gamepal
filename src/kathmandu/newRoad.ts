import { villageMesh, type V, type VillageMesh } from '../lounge/mesh';
import { turn } from './chaityas';
import { roof } from './district';
import { cornerTrees, junction, polePositions } from './gangaPath';
import { tank } from './marketHouses';
import type { ShopKind } from './pasal';
import { letters } from './shops';
import { elevation, dark, wood, edge, ivory, niche, signs } from './templeCarving';

// The left-hand frontage faces +X. Its horizontal coordinate u = -z increases
// from the tower to the intersection. Shop modules share the existing pasal meshes.
const pitch = 3.4,
  brick = '#984a36',
  green = '#25604b',
  iron = '#29252a',
  lime = '#ded3bc';
const rows: [number, number, ShopKind[]][] = [
  [-38, 103.86, ['clay', 'kirana']],
  [-29.8, 102.91, ['lokta']],
  [-26.4, 103.86, ['clay', 'spices', 'clay', 'kirana', 'clay']],
  [-9.4, 103.86, ['mobile', 'bowls', 'hardware', 'optics', 'shutter', 'gold', 'fabric']],
  [18.4, 103.86, ['bakery', 'travel', 'cycle', 'hardware']],
  [32, 103.86, ['photo', 'fruit', 'dress', 'mobile', 'sweet', 'shoes']],
];
export const newRoadShops = rows.flatMap(([a, x, kinds]) =>
  kinds.map((kind, i) => ({ x, z: -a - (i + 0.5) * pitch, kind })),
);
export const shopScale = 0.82;
export const shopWidth = pitch / (5.84 * shopScale);
const shopTop = 3.3;

export function windowBay(
  m: VillageMesh,
  u: number,
  y: number,
  v: number,
  style: Style,
  seed: number,
  face = 1,
) {
  const { at, box } = elevation(m, face);
  if (style === 'lattice' || style === 'carved') {
    niche(m, face, u, y + 0.14, v, 1.02, true);
    for (const s of signs)
      box(u, y + 1.19 + 0.069 * s, v + 0.096, 1.31 + 0.12 * s, 0.074, 0.24, s === 1 ? wood : dark);
    box(u, y + 0.106, v + 0.072, 1.188, 0.071, 0.23, wood);
    return;
  }
  const old = style === 'shutters' || style === 'mint',
    wide = style === 'glass' || style === 'cream';
  const w = wide ? 2.07 : 1.32,
    c = old ? wood : ivory;
  if (style === 'white') box(u, y - 0.08, v, w + 0.31, 1.55, 0.13, '#9a4435');
  box(u, y, v + 0.071, w + 0.12, 1.404, 0.101, c);
  box(u, y + 0.063, v + 0.13, w, 1.28, 0.032, wide ? '#385065' : iron);
  box(u, y - 0.05, v + 0.13, w + 0.248, 0.08, 0.276, ivory);
  if (style === 'mint' || wide) box(u, y + 1.41, v + 0.16, w + 0.28, 0.074, 0.48, lime);
  for (const t of signs) {
    const x = u + t * w * 0.336;
    if (style !== 'glass') {
      box(x, y + 0.062, v + 0.153, w * 0.281, 1.263, 0.014, old ? '#bc9278' : '#763431');
      for (let j = -2; j <= 2; j++)
        box(x + j * w * 0.055, y + 0.067, v + 0.164, 0.022, 1.26, 0.013, old ? '#966856' : '#5b2425');
    }
    if (old) {
      const angle = 0.18 + 1.37 * (0.5 + 0.5 * Math.sin(seed * 17 + t * 7));
      const pt = (d: number, h: number) =>
        at(u + t * (0.714 + d * Math.cos(angle)), y + h, v + 0.165 + d * Math.sin(angle));
      for (let j = 0; j < 5; j++) {
        const a = j * 0.128;
        m.quad(pt(a, 0), pt(a + 0.128, 0), pt(a + 0.128, 1.406), pt(a, 1.406), j % 2 ? green : '#2b6951');
      }
      for (const h of [0.164, 1.197])
        m.quad(pt(0, h), pt(0.64, h), pt(0.64, h + 0.058), pt(0, h + 0.058), '#20503e');
    }
  }
  const bars = style === 'glass' ? 3 : 8;
  for (let i = 1; i < bars; i++)
    box(
      u + w * (i / bars - 0.5),
      y + 0.04,
      v + 0.188,
      i === bars / 2 || bars === 3 ? 0.043 : 0.018,
      1.318,
      0.028,
      c,
    );
  for (const h of style === 'glass' ? [1.05] : [0.43, 0.91]) box(u, y + h, v + 0.192, w, 0.025, 0.021, c);
  if (style !== 'glass')
    for (let i = 0; i < 8; i++) {
      const x = u - w / 2 + (i * w) / 8;
      for (const t of signs) {
        const f = (d: number, h: number) => at(x + (d * w) / 8, y + 0.66 + h * t, v + 0.217);
        m.quad(f(0, 0), f(0.5, 0.21), f(0.5, 0.244), f(0, 0.034), c);
        m.quad(f(1, 0), f(0.5, 0.21), f(0.5, 0.244), f(1, 0.034), c);
      }
    }
}

type Style = 'shutters' | 'carved' | 'lattice' | 'white' | 'cream' | 'glass' | 'mint';
function house(
  m: VillageMesh,
  a: number,
  b: number,
  floors: number,
  color: string,
  style: Style,
  front = 104,
) {
  const { at, box } = elevation(m, 1),
    u = (a + b) / 2,
    w = b - a;
  const timber = style === 'shutters' || style === 'carved',
    masonry = style === 'lattice';
  const band = timber ? wood : masonry ? '#72362d' : '#c4a879';
  const n = Math.max(1, Math.round(w / (masonry || style === 'carved' ? 2.07 : 2.84)));
  const top = shopTop + floors * 2.58;
  box(u, 0, front - 4.83, w, shopTop, 6.7, dark);
  box(u, 3.02, front - 0.56, w, 0.29, 1.97, band);
  for (let i = 0; i < floors; i++) {
    const y = shopTop + i * 2.58,
      v = front + (i > 0 && timber ? 0.44 : 0);
    box(u, y, v - 4.1, w, 2.58, 8.2, color);
    box(u, y, v + 0.042, w, 0.113, 0.256, band);
    if (timber) {
      box(u, y + 0.106, v + 0.094, w, 0.058, 0.221, '#9a6040');
      if (i === 1)
        for (let j = a + 0.16; j < b; j += 0.394) box(j, y - 0.207, v - 0.15, 0.121, 0.205, 0.82, wood);
    }
    for (let j = 0; j < n; j++) {
      const x = a + ((j + 0.5) * w) / n;
      if (i === 1 && a === -16.2) continue; // The projecting timber gallery occupies this bay.
      windowBay(m, x, y + 0.59, v, style, Math.floor(a) + j + 3 * i);
      if (style === 'white') {
        box(x - 1.2, y + 0.98, v, 0.44, 0.415, 0.19, iron);
        for (let q = 0; q < 4; q++) box(x - 1.2, y + 1 + q * 0.105, v + 0.103, 0.466, 0.039, 0.039, ivory);
      }
    }
  }
  if (timber) {
    roof(m, front - 3.6, top, -u, 10.23, w + 0.05, 1.257, '#92513e');
    for (let j = a + 0.29; j < b; j += 1.46)
      m.branch(at(j, top - 0.998, front + 0.43), at(j, top + 0.019, front + 1.419), 0.071, 0.096, wood);
  } else {
    box(u, top, front - 4.05, w + 0.04, 0.173, 8.86, band, lime);
    for (const h of [0.27, 0.68]) box(u, top + h, front + 0.12, w, 0.03, 0.038, iron);
    for (let j = a + 0.16; j < b; j += 1.48) box(j, top, front + 0.12, 0.035, 0.72, 0.035, iron);
  }
  box(a + 0.07, shopTop, front + 0.128, 0.074, top - shopTop, 0.092, timber ? dark : '#726865');
}

function arcade(m: VillageMesh) {
  const { box } = elevation(m, 1);
  house(m, -38, -34.6, 2, brick, 'carved');
  house(m, -34.6, -31.2, 2, lime, 'shutters');
  house(m, -29.8, -26.4, 3, '#87402c', 'shutters', 103.05);
  house(m, -26.4, -21.3, 3, '#d6a18a', 'shutters');
  house(m, -21.3, -16.2, 3, '#b6c4be', 'carved');
  house(m, -16.2, -12.8, 3, brick, 'shutters');
  house(m, -12.8, -9.4, 3, '#dbb77c', 'shutters');
  box(-14.5, 6, 104.68, 2.55, 1.98, 0.58, wood);
  for (const j of [-1, 0, 1]) niche(m, 1, -14.5 + j * 0.75, 6.42, 104.98, 0.89, true);
  for (const y of [5.9, 6.18, 7.47, 7.75, 7.98]) box(-14.5, y, 104.724, 2.69, 0.099, 0.717, dark);
  for (const shop of newRoadShops) {
    if (shop.z < 9.4) continue;
    const { x, z } = shop;
    box(-z, 0.1, x - 0.018, 3.2, 0.48, 0.29, brick);
    box(-z, 0.582, x + 0.064, 3.26, 0.064, 0.301, lime);
    for (const s of signs) {
      const u = -z + s * 1.65;
      box(u, 0, x, 0.106, 3.12, 0.182, wood);
      box(u, 2.82, x, 0.215, 0.212, 0.28, edge);
    }
    for (let j = -8; j <= 8; j++) box(-z + j * 0.189, 3.09, x + 0.518, 0.081, 0.09, 0.108, edge);
  }
  m.box(97, -0.13, 30.5, 14, 0.13, 1.4, '#8e7f6c');
  m.box(92, 0, 30.5, 5, 9, 4, brick);
}

function hangingSign(m: VillageMesh, u: number, word: string, c: string, vertical = false) {
  const y = 3.96 + 0.357 * Math.cos(u),
    x = 104.62,
    z = -u,
    h = vertical ? 1.812 : 1.04;
  const ink = c === '#eaddbc' || c === '#edbd42' ? '#8f2531' : '#fff4bf';
  m.box(x, y + h, z, 1.33, 0.044, 0.049, iron);
  m.box(x, y, z, 0.953, h, 0.111, c);
  for (const s of signs) m.box(x + s * 0.45, y, z, 0.026, h, 0.133, '#cea36a');
  if (vertical)
    for (let i = 0; i < word.length; i++)
      letters(m, word[i], y + h - 0.318 - i * 0.257, z + 0.061, 0.162, ink, x);
  else {
    letters(m, word, y + 0.169, z + 0.061, 0.807 / word.length, ink, x);
    if (word === 'PHARMACY') {
      m.box(x, y + 0.481, z + 0.062, 0.11, 0.403, 0.024, ink);
      m.box(x, y + 0.627, z + 0.062, 0.401, 0.111, 0.024, ink);
    } else if (word === 'BOWLS') {
      m.branch([x, y + 0.472, z + 0.123], [x, y + 0.68, z + 0.123], 0.093, 0.214, '#daac55');
    } else {
      for (const s of signs) m.box(x, y + 0.64 + s * 0.089, z + 0.062, 0.46, 0.029, 0.025, '#eac47e');
    }
  }
}

function bazaar(m: VillageMesh) {
  const { box, at } = elevation(m, 1);
  house(m, -9.4, -2.6, 3, '#e7decb', 'white');
  house(m, -2.6, 7.6, 4, '#dbbf8b', 'cream');
  house(m, 7.6, 14.4, 4, '#e0dacf', 'glass');
  house(m, 18.4, 21.8, 2, '#b2c7d4', 'mint');
  house(m, 21.8, 25.2, 2, '#c9b4c3', 'mint');
  house(m, 25.2, 28.6, 2, lime, 'glass');
  house(m, 28.6, 32, 2, '#cbbcd1', 'mint');
  box(27.2, 8.63, 100.7, 4.1, 2.02, 4.16, '#af97ad');
  box(27.2, 10.65, 100.7, 4.42, 0.124, 4.46, lime);
  for (const s of signs) tank(m, 100.8, 10.774, -27.2 + s * 0.835);
  tank(m, 100.2, 11.21, 5);
  house(m, 32, 37.1, 3, brick, 'lattice');
  house(m, 37.1, 40.5, 3, '#b69679', 'lattice');
  house(m, 40.5, 43.9, 3, '#a8b6c4', 'lattice');
  house(m, 43.9, 49, 5, '#934331', 'lattice');
  house(m, 49, 52.4, 5, '#c79275', 'lattice');
  for (const u of [-5.87, 8.13, 14, 31.97, 42.25, 51.83]) {
    box(u, 3.55, 104.27, 0.887, 0.592, 0.436, '#b7aa98');
    m.branch(at(u - 0.104, 3.858, 104.493), at(u - 0.104, 3.858, 104.502), 0.241, 0.005, iron);
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3;
      m.tri(
        at(u - 0.104, 3.858, 104.53),
        at(u - 0.104 + 0.23 * Math.cos(a), 3.858 + 0.23 * Math.sin(a), 104.53),
        at(u - 0.104 + 0.18 * Math.cos(a + 0.65), 3.858 + 0.18 * Math.sin(a + 0.65), 104.53),
        lime,
      );
    }
    for (const s of signs)
      m.branch(at(u + s * 0.296, 3.3, 104), at(u + s * 0.296, 3.56, 104.44), 0.021, 0.021, iron);
  }
  for (const [u, text, color] of [
    [-8.7, 'PHARMACY', '#eaddbc'],
    [-4.2, 'TAILOR', '#edbd42'],
    [-1, 'BOWLS', iron],
    [4.5, 'JEWELS', iron],
    [9.2, 'SARI', '#742241'],
    [13, 'DENTAL', '#265476'],
    [19, 'PAPER', '#185145'],
    [22, 'MOMO', '#a73127'],
    [26, 'TAILOR', '#edbd42'],
    [30, 'METAL', wood],
    [34, 'PHOTO', '#274470'],
    [38, 'SARI', '#682749'],
    [41.2, 'TAILOR', '#edbd42'],
    [44.5, 'MOBILE', '#b32a27'],
    [48, 'TEA', green],
    [51, 'PHARMACY', '#eaddbc'],
  ] as const)
    hangingSign(m, u, text, color, text === 'TAILOR' || text === 'MOMO' || text === 'MOBILE');
  for (const u of [7, 21.6, 30, 41.9, 49.2])
    for (const s of signs) {
      box(u + s * 0.194, 0, 104.39, 0.363, 0.325, 0.359, '#ae7442');
      box(u + s * 0.194, 0.19, 104.581, 0.113, 0.087, 0.01, '#953726');
    }
  // Painted roller shutters and paper notices beneath the upper fascias.
  for (const [u, color] of [
    [20.1, green],
    [23.5, '#46748b'],
    [27, '#ada184'],
    [50.7, '#42628b'],
  ] as const) {
    box(u, 0.16, 104.245, 3.07, 0.907, 0.092, color);
    for (let j = 0; j < 12; j++) box(u, 0.163 + j * 0.074, 104.303, 3.06, 0.017, 0.045, '#524943');
    for (const s of signs) {
      box(u + 0.29 * s, 0.42, 104.338, 0.386, 0.455, 0.016, '#2b4046');
      for (let j = 0; j < 4; j++) box(u + 0.29 * s, 0.49 + j * 0.077, 104.35, 0.257, 0.025, 0.014, lime);
    }
  }
  // A lane between the concrete blocks, with a folding snack cart at the corner.
  box(16.4, -0.15, 94, 4, 0.15, 21, '#a38a72');
  box(16.4, 0, 82, 15, 11, 6, brick);
  for (let i = 0; i < 3; i++) {
    m.box(101 + i * 0.61, 1.54, -18.39, 0.494, 0.651, 0.045, '#bb3024');
    m.box(101 + i * 0.61, 1.73, -18.36, 0.15, 0.203, 0.02, ivory);
  }
  for (const s of signs) {
    m.branch([102.6 + s * 0.22, 0, -17.77], [102.6 + s * 0.22, 0.945, -16.56], 0.021, 0.021, wood);
    m.branch([102.6 + s * 0.22, 0, -16.56], [102.6 + s * 0.22, 0.945, -17.77], 0.021, 0.021, wood);
    m.box(102.6, 0.93, -17.16 + s * 0.736, 0.67, 0.61, 0.048, '#b8311e');
  }
  for (const y of [0.917, 1.511]) m.box(102.6, y, -17.16, 0.694, 0.064, 1.54, '#c03622');
  for (let j = 0; j < 7; j++)
    for (let k = 0; k < 3; k++)
      m.crown(102.71, 1.081 + k * 0.159, -17.16 + (j - 3) * 0.201, 0.109, k === 1 ? '#e39932' : '#b67127');
  turn(m, 103.03, 0, -15.53, 0.24, [
    [0.694, 0.295, '#1d5287'],
    [0.065, 0.318, iron],
    [0, 0, iron],
  ]);
}

// Thin cables use crossed ribbons so the bundles read head-on and from beneath.
export function wire(m: VillageMesh, at: (t: number) => V, r: number, segments = 10) {
  for (let i = 0; i < segments; i++) {
    const a = at(i / segments),
      b = at((i + 1) / segments);
    const tip = ([x, y, z]: V, d: number): V => [x, y + d, z];
    const side = ([x, y, z]: V, d: number): V => [x + d, y, z - d];
    m.quad(tip(a, -r), tip(b, -r), tip(b, r), tip(a, r), iron);
    m.quad(side(a, -r), side(b, -r), side(b, r), side(a, r), iron);
  }
}

function utilities(m: VillageMesh) {
  const x = 105.7;
  for (const [i, z] of polePositions.entries()) {
    m.box(x, 0, z, 0.179, 7.96, 0.182, '#756e6c');
    turn(
      m,
      x,
      0,
      z,
      0.35,
      [
        [0.183, 0.211, '#9f988e'],
        [0, 0.064, '#b5aca1'],
      ],
      9,
    );
    m.box(x + 0.1, 0, z, 0.045, 5.23, 0.05, iron);
    for (const y of [4.41, 4.56, 5.78, 7.06, 7.71]) {
      m.box(x, y, z, 0.233, 0.066, 0.241, iron);
      if (y < 5) continue;
      m.box(x, y, z, 1.49, 0.081, 0.097, '#575254');
      for (const t of signs) {
        m.branch([x, y - 0.416, z], [x + t * 0.58, y, z], 0.017, 0.017, iron);
        m.box(x + t * 0.56, y + 0.065, z, 0.09, 0.161, 0.093, dark);
      }
    }
    m.box(x + 0.149, 4.66, z, 0.196, 0.444, 0.315, '#b9b7b0');
    m.box(x + 0.249, 4.85, z, 0.024, 0.105, 0.126, '#e2aa24');
    for (let j = 0; j < 4; j++) {
      const r = 0.222 + j * 0.039;
      wire(
        m,
        (t) => [
          x + 0.123 + j * 0.052,
          5.35 + 0.093 * j + r * Math.sin(t * 6.283),
          z + 0.22 * Math.sin(j * 4) + r * Math.cos(t * 6.283),
        ],
        0.021,
        14,
      );
    }
    if (i)
      for (let k = 0; k < 17; k++) {
        const y = k < 4 ? 7.91 - 0.65 * (k % 2) : 5.42 + 0.027 * k;
        const d = k < 4 ? (k < 2 ? -0.56 : 0.56) : 0.411 * Math.cos(k * 3.5);
        const sag = k < 4 ? 0.295 : 0.67 + 0.398 * Math.sin(k * 8 + i);
        wire(
          m,
          (t) => [x + d, y - 4 * t * (1 - t) * sag, z + t * (polePositions[i - 1] - z)],
          k < 4 ? 0.012 : 0.019,
        );
      }
    for (let k = 0; k < 4; k++) {
      const anchor = i === 2 ? (k < 2 ? -4 + k : k + 1) : i === polePositions.length - 1 ? k : (k - 2) * 3;
      wire(m, (t) => [x - 1.84 * t, 5.61 - t * (0.72 + 0.31 * k) - 1.6 * t * (1 - t), z + anchor * t], 0.013);
      if (i === 0)
        wire(
          m,
          (t) => [x + 10.36 * t, 6.04 + 0.19 * k - 3.1 * t * (1 - t), z + t * (2.64 + k * 0.57)],
          0.017,
        );
    }
  }
}

function junctionBackdrop(m: VillageMesh) {
  // The cafe and mall on the Sukra Path corners are drawn separately.
  // New Road itself continues past the junction (newRoadPath.ts, newRoadStreet.ts).
  for (const [x, z] of cornerTrees) {
    turn(
      m,
      x,
      0,
      z,
      2.17,
      [
        [0.163, 2.11, '#5a5655'],
        [0, 0, '#9c9082'],
      ],
      24,
    );
  }
  // Globe lamps flank the stone island without fencing in the real stepped base.
  for (const s of signs) {
    const x = junction.x + s * 5.26,
      z = junction.z;
    turn(m, x, 0, z, 0.201, [
      [0.16, 0.186, iron],
      [0.44, 0.109, iron],
      [0.066, 0.072, iron],
      [2.415, 0.047, iron],
    ]);
    m.crown(x, 3.26, z, 0.212, '#fff4bf');
    for (const t of signs) {
      m.branch([x, 2.06, z], [x, 2.446, z + t * 0.411], 0.044, 0.036, iron);
      m.crown(x, 2.582, z + t * 0.411, 0.185, '#fff4bf');
    }
  }
}

export function potteryRow() {
  const m = villageMesh(true);
  arcade(m);
  return m.vertices();
}
export function newRoadBazaar() {
  const m = villageMesh(true);
  bazaar(m);
  utilities(m);
  return m.vertices();
}
export function newRoadJunction() {
  const m = villageMesh(true);
  junctionBackdrop(m);
  return m.vertices();
}
