import { villageMesh, type VillageMesh } from '../lounge/mesh';
import { turn } from './chaityas';
import { tank } from './marketHouses';
import { windowBay, wire } from './newRoad';
import { bouquet, kettle, type ShopKind } from './pasal';
import { letters } from './shops';
import { dark, wood, edge, elevation, ivory, niche, signs } from './templeCarving';

// Face 3 looks across the lane towards the pottery shops. A shopper heading
// towards the monument passes the bays in order of decreasing local z.
const kinds: ShopKind[] = [
  'metal',
  'fabric',
  'art',
  'metal',
  'dress',
  'book',
  'shutter',
  'gold',
  'shutter',
  'spices',
  'clay',
  'kirana',
  'clay',
  'home',
  'spices',
  'clay',
  'kirana',
  'clay',
  'bowls',
  'lokta',
  'medicine',
  'cycle',
  'shoes',
  'sweet',
  'mobile',
  'fabric',
];
const start = 35.8,
  pitch = 3.4;
const edgeZ = (i: number) => start - i * pitch;
const inset = (i: number) => (i >= 13 && i <= 18 ? 1.02 : 0);
export const rightShops = kinds.map((kind, i) => ({ kind, z: edgeZ(i + 0.5), x: 116.11 + inset(i) }));
const iron = '#282831',
  brick = '#98452f',
  pink = '#cc9084',
  cream = '#d8c8ac',
  green = '#205448',
  gold = '#e6bb64';

function sign(m: VillageMesh, z: number, y: number, text: string, c: string, vertical = false) {
  const x = 115.36 + inset(Math.floor((start - z) / pitch)),
    h = vertical ? 1.77 : 1.09;
  m.box(x + 0.17, y + h, z, 1.39, 0.046, 0.046, iron);
  m.box(x, y, z, 0.899, h, 0.096, c);
  for (const d of [0.05, h - 0.073]) m.box(x, y + d, z, 0.865, 0.023, 0.119, gold);
  if (vertical) {
    for (let j = 0; j < text.length; j++)
      letters(m, text[j], y + h - 0.282 - j * 0.194, z + 0.055, 0.139, c === gold ? wood : ivory, x);
  } else {
    letters(m, text, y + 0.166, z + 0.056, 0.78 / text.length, ivory, x);
    if (text === 'PHARMACY' || text === 'CLINIC') {
      m.box(x, y + 0.474, z + 0.058, 0.138, 0.426, 0.031, ivory);
      m.box(x, y + 0.613, z + 0.058, 0.419, 0.135, 0.033, ivory);
    } else if (text === 'TEA') {
      m.box(x, y + 0.53, z + 0.072, 0.359, 0.231, 0.058, ivory);
      m.box(x, y + 0.477, z + 0.068, 0.504, 0.041, 0.061, ivory);
      m.box(x + 0.17, y + 0.558, z + 0.063, 0.15, 0.158, 0.043, gold);
    } else
      for (let j = 0; j < 3; j++)
        m.box(
          x + 0.04 * (j % 2),
          y + 0.477 + j * 0.115,
          z + 0.08,
          0.416,
          0.09,
          0.08,
          [gold, ivory, '#60aca1'][j],
        );
  }
}

function canopy(m: VillageMesh, z: number, width: number, x: number, y: number, c: string) {
  const n = Math.ceil(width / 0.205);
  for (let j = 0; j < n; j++) {
    const a = z - width / 2 + (width * j) / n,
      b = a + width / n;
    const color = j % 2 ? c : '#344550';
    m.quad([x, y, a], [x, y, b], [x - 1.04, y - 0.28, b], [x - 1.04, y - 0.28, a], color);
    m.box(x - 1.04, y - 0.39, (a + b) / 2, 0.035, 0.12, b - a, color);
    if (j % 4 === 0) m.branch([x, y - 0.78, a], [x - 1, y - 0.268, a], 0.021, 0.019, iron);
  }
}

function gable(m: VillageMesh, z: number, w: number, h: number, x: number) {
  const mid = x + 4.2;
  for (const s of signs) {
    const a = mid + 5.48 * s;
    m.quad(
      [a, h, z - w / 2],
      [mid, h + 2.81, z - w / 2],
      [mid, h + 2.81, z + w / 2],
      [a, h, z + w / 2],
      '#80503d',
    );
    m.box(a, h - 0.125, z, 0.15, 0.187, w, dark);
    if (s === 1)
      for (let j = -3; j <= 3; j++)
        m.branch([x, h - 1.08, z + (j * w) / 7], [x - 1.18, h + 0.017, z + (j * w) / 7], 0.071, 0.093, wood);
    const side = z + s * (w / 2 - 0.035);
    m.tri([x - 1.28, h, side], [mid, h + 2.81, side], [x + 9.68, h, side], '#844330');
  }
}

function balcony(m: VillageMesh, z: number, y: number, side: boolean, cloth: boolean) {
  const { box, at } = elevation(m, side ? 2 : 3);
  const u = side ? -118.65 : z,
    v = side ? 52.6 : -116;
  box(u, y, v + 0.47, 2.85, 0.134, 1.1, '#af8661', cream);
  for (const h of [0.24, 0.94]) box(u, y + h, v + 1, 2.82, 0.038, 0.051, iron);
  for (let i = -7; i <= 7; i++) {
    box(u + i * 0.197, y + 0.12, v + 1, 0.025, 0.82, 0.024, iron);
    if (i % 2 === 0) m.crown(...at(u + i * 0.197, y + 0.749, v + 1), 0.061, iron);
  }
  for (const s of signs) box(u + s * 1.38, y + 0.94, v + 0.5, 0.044, 0.049, 1, iron);
  if (cloth) {
    box(u - 0.34, y + 0.41, v + 1.04, 0.63, 0.613, 0.061, '#ae2945');
    box(u + 0.388, y + 0.57, v + 1.04, 0.459, 0.456, 0.069, '#f1ddba');
  } else bouquet(m, ...at(u + 0.73, y + 0.14, v + 0.52), '#d55243');
}

type Style = 'glass' | 'white' | 'mint' | 'carved' | 'lattice' | 'shutters';
function house(
  m: VillageMesh,
  a: number,
  b: number,
  floors: number,
  c: string,
  style: Style,
  roof: 'flat' | 'gable' | 'shared' = 'flat',
) {
  const { box, at } = elevation(m, 3);
  const near = edgeZ(a),
    w = (b - a) * pitch,
    z = near - w / 2,
    x = 116 + inset(a);
  const timber = style === 'shutters' || style === 'lattice' || style === 'carved';
  const top = 3.3 + floors * 2.72;
  box(z, 0, -x - 4.96, w, 3.3, 6.94, dark);
  box(z, 3.015, -x - 0.606, w, 0.29, 2.22, timber ? wood : '#a68b75');
  for (let j = 0; j < floors; j++) {
    const y = 3.3 + j * 2.72,
      v = -x + (timber && j > 0 ? 0.238 : 0);
    box(z, y, v - 4.21, w, 2.72, 8.42, c);
    box(z, y, v + 0.074, w, 0.139, 0.28, timber ? wood : a > 18 ? '#935249' : '#aa9c8d');
    if (timber) {
      box(z, y + 0.143, v + 0.13, w, 0.046, 0.22, edge);
      if (j === 1)
        for (let k = 0.19; k < w; k += 0.413) box(near - k, y - 0.16, v - 0.09, 0.116, 0.17, 0.668, wood);
    }
    const count = Math.round(w / (style === 'carved' ? 2.2 : 3.21));
    for (let k = 0; k < count; k++) {
      const u = near - ((k + 0.5) * w) / count;
      if ((a === 10 || a === 14) && j === 1 && k === 1) {
        box(u, y + 0.34, v + 0.28, 2.52, 1.766, 0.611, wood);
        for (const q of [-1, 0, 1]) niche(m, 3, u + q * 0.762, y + 0.687, v + 0.61, 0.914, true);
        for (const d of [0.28, 0.51, 1.72, 1.99]) box(u, y + d, v + 0.41, 2.77, 0.134, 0.684, dark);
      } else
        windowBay(
          m,
          u,
          y + 0.61,
          v,
          style === 'carved' && j === floors - 1 ? 'white' : style,
          k + j * 5 + a,
          3,
        );
      if (!timber && k === 0) {
        box(u + 1.376, y + 1.136, v + 0.046, 0.442, 0.548, 0.139, iron);
        for (let q = 0; q < 5; q++)
          box(u + 1.376, y + 1.179 + q * 0.104, v + 0.118, 0.479, 0.028, 0.059, ivory);
      }
    }
    if (a === 24) {
      balcony(m, z - 1.56, y, false, j === 2);
      balcony(m, z, y, true, j === 3);
      for (const p of [118.65, 122.3]) windowBay(m, -p, y + 0.57, 52.6, 'white', j, 2);
    }
    if (!timber && j % 2 === 0) {
      const u = near - w * 0.35;
      for (let r = 0; r < 7; r++) {
        const f = (q: number) =>
          at(u + 0.235 * Math.sin(q * 1.85), y + 0.386 + 0.126 * Math.cos(q * 0.938), v + 0.016);
        m.tri(f(r), f(r + 1), at(u, y + 0.383, v + 0.016), '#89776a');
      }
    }
  }
  box(near - 0.089, 3.18, -x + 0.138, 0.087, top - 3.18, 0.112, '#766a61');
  if (roof === 'gable') gable(m, z, w, top, x);
  else if (roof === 'flat') {
    box(z, top, -x - 4.08, w + 0.03, 0.191, 9.12, '#8c7562', cream);
    box(z, top + 0.19, -x - 0.106, w, 0.42, 0.197, c);
    if (a % 2 === 0) tank(m, x + 3.38, top + 0.191, z);
  }
}

function marketCorner(m: VillageMesh) {
  const { box } = elevation(m, 3);
  // Pink flank of the existing split brick and plaster corner, facing the lane.
  box(32.64, 3.62, -116, 10, 14.8, 0.072, pink);
  box(32.64, 3.02, -116.69, 10, 0.6, 1.71, '#a1786f');
  box(36.72, 0, -116.06, 1.84, 3.11, 0.21, pink);
  box(36.72, 0.11, -115.944, 1.17, 2.51, 0.131, green);
  for (const s of signs) {
    box(36.72 + s * 0.091, 1.22, -115.861, 0.041, 0.327, 0.048, gold);
    box(36.72 + s * 0.272, 2.08, -115.86, 0.377, 0.33, 0.034, iron);
  }

  for (let j = 0; j < 5; j++) {
    const y = 3.62 + j * 2.96;
    for (const z of [29.4, 32.74, 36.11]) windowBay(m, z, y + 0.72, -115.938, 'mint', j + z, 3);
  }
  box(34.41, 5.27, -115.739, 0.904, 1.62, 0.13, green);
  box(34.41, 5.89, -115.645, 0.192, 0.836, 0.09, ivory);
  box(34.41, 6.22, -115.645, 0.76, 0.164, 0.09, ivory);
  house(m, 2.4, 4, 3, brick, 'glass');
  house(m, 4, 6, 4, '#c2ad98', 'glass');
  house(m, 6, 8, 2, '#cbb06c', 'carved');
  house(m, 8, 10, 2, '#d8c7b7', 'carved');
  for (const i of [6, 8]) {
    const z = rightShops[i].z;
    m.box(115.41, 0.398, z, 0.433, 0.091, 1.974, wood);
    for (const s of signs) m.box(115.41, 0, z + s * 0.809, 0.348, 0.398, 0.123, '#69442e');
  }
  canopy(m, 22.2, 6.67, 116, 2.37, green);
  canopy(m, 4.96, 3.23, 116, 2.394, '#858583');
  for (const [z, name, c] of [
    [35.38, 'PHARMACY', green],
    [30.51, 'TEA', '#23565a'],
    [23.6, 'BOOKS', '#203c64'],
    [17, 'JEWELS', iron],
    [10.38, 'LODGE', wood],
  ] as const)
    sign(m, z, 3.57, name, c);
}

function teaCart(m: VillageMesh) {
  const x = 114.62,
    z = -6.89;
  canopy(m, z, 2.65, 115.17, 2.265, '#255298');
  for (const s of signs) {
    m.box(x + 0.423, 0, z + s * 1.087, 0.05, 2.321, 0.055, iron);
    m.box(x, 0, z + s * 0.86, 0.53, 0.886, 0.102, green);
    const u = z + s * 1.491;
    m.box(x, 0.414, u, 0.35, 0.074, 0.33, '#b03726');
    for (const t of signs) m.box(x + t * 0.125, 0, u, 0.057, 0.421, 0.28, '#9d3225');
  }
  m.box(x, 0.793, z, 0.911, 0.145, 2.223, green, cream);
  kettle(m, x, 0.938, z - 0.403);
  for (let k = 0; k < 5; k++)
    turn(
      m,
      x - 0.23,
      0.938,
      z + 0.11 + k * 0.151,
      0.049,
      [
        [0.121, 0.065, ivory],
        [0, 0, wood],
      ],
      8,
    );
  for (let k = 0; k < 2; k++)
    turn(
      m,
      x + 0.08,
      0,
      z + 1.956 + k * 0.39,
      0.143,
      [
        [0.329, 0.184, '#3979a1'],
        [0.081, 0.053, '#508fbc'],
        [0.053, 0.052, iron],
      ],
      10,
    );
}

function timberLane(m: VillageMesh) {
  house(m, 10, 13, 2, brick, 'lattice', 'gable');
  house(m, 13, 14, 3, '#934837', 'mint');
  house(m, 14, 17, 3, '#cfc2ad', 'carved', 'shared');
  house(m, 17, 19, 3, brick, 'shutters', 'shared');
  gable(m, edgeZ(16.5), 5 * pitch, 3.3 + 3 * 2.72, 116 + inset(14));
  m.box(116.4, -0.14, -18.6, 1.201, 0.14, 20.4, '#9d8070');
  for (let i = 10; i < 19; i++) {
    const { x, z } = rightShops[i];
    if (i === 13) continue;
    m.box(x - 0.109, 0.15, z, 0.339, 0.407, 3.24, brick);
    m.box(x - 0.15, 0.556, z, 0.425, 0.076, 3.28, cream);
    m.box(x - 0.069, 2.994, z, 0.35, 0.16, 3.381, wood);
    if (i < 13)
      for (let k = 0; k < 26; k++) {
        const y = 2.349 - 0.098 * Math.cos(k * 0.492);
        m.crown(x - 0.483, y, z - 1.553 + k * 0.123, 0.098, k % 2 ? '#fb8b12' : '#ed6712');
      }
  }
  for (const [z, name, c] of [
    [0.79, 'TAILOR', gold],
    [-3.95, 'PASHMINA', '#a5312b'],
    [-7.87, 'MOMO', '#ad332b'],
    [-10.8, 'TEA', green],
    [-14.85, 'ART', '#bb5427'],
    [-18.23, 'TAILOR', gold],
    [-21.6, 'MOMO', '#a72f32'],
    [-25.12, 'PASHMINA', '#923245'],
  ] as const)
    sign(m, z, 3.9, name, c, name !== 'TEA');
  teaCart(m);
}

function lodgeRow(m: VillageMesh) {
  house(m, 19, 20.5, 4, '#e0b75e', 'glass');
  house(m, 20.5, 22, 4, '#a7c4bf', 'white');
  house(m, 22, 24, 5, '#d5c493', 'glass');
  house(m, 24, 26, 5, '#cf896c', 'white');
  for (const [z, name, c] of [
    [-29.67, 'TEA', green],
    [-33.2, 'CLINIC', green],
    [-36, 'TAILOR', gold],
    [-40.7, 'SHOES', wood],
    [-44.54, 'LODGE', wood],
    [-48.16, 'PHOTO', '#23456b'],
  ] as const)
    sign(m, z, 3.71, name, c, name === 'TAILOR');
  const { box } = elevation(m, 3);
  for (const [z, y] of [
    [-34, 8.94],
    [-41, 11.71],
    [-46.79, 6.3],
  ]) {
    box(z, y, -115.74, 0.871, 0.518, 0.437, '#9e9487');
    m.branch([115.507, y + 0.266, z], [115.49, y + 0.266, z], 0.221, 0.012, iron);
    for (let j = -2; j <= 2; j++) box(z + j * 0.079, y + 0.084, -115.467, 0.018, 0.364, 0.026, cream);
  }
  // The end wall faces the tree-lined cross street.
  m.box(120.4, 0, -52.543, 8.16, 3.3, 0.28, pink);
  for (const x of [118.63, 122.15]) {
    m.box(x, 0.1, -52.707, 2.819, 2.77, 0.112, iron);
    for (let i = -5; i <= 5; i++)
      m.box(
        x + i * 0.228,
        0.186,
        -52.786,
        0.178,
        2.11,
        0.087,
        [gold, green, '#ab364b', '#336294'][(i + 5) % 4],
      );
  }
}

function cables(m: VillageMesh) {
  const x = 114.33,
    poles = [1, -11, -23, -35, -47];
  poles.forEach((z, i) => {
    m.box(x, 0, z, 0.157, 7.964, 0.146, '#716963');
    m.box(x - 0.139, 4.631, z, 0.219, 0.416, 0.314, '#ada9a0');
    for (const y of [5.55, 7.4, 7.79]) {
      m.box(x, y, z, 1.153, 0.066, 0.087, iron);
      for (const s of signs) m.box(x + s * 0.451, y + 0.066, z, 0.09, 0.153, 0.098, wood);
    }
    for (let k = 0; k < 3; k++)
      wire(
        m,
        (t) => [
          x - 0.135 - k * 0.044,
          5.384 + (0.26 + k * 0.052) * Math.cos(t * 6.283),
          z + 0.316 * Math.sin(t * 6.283) + k * 0.127,
        ],
        0.021,
        12,
      );
    if (i)
      for (let j = 0; j < 10; j++)
        wire(
          m,
          (t) => [
            x + 0.328 * Math.cos(j * 3.55),
            5.56 + j * 0.032 - (2.5 + Math.sin(j * 5)) * t * (1 - t),
            z + 12 * t,
          ],
          0.016,
        );
    for (let j = 0; j < 4; j++)
      wire(m, (t) => [x - 8.63 * t, 5.57 + j * 0.046 - 2.4 * t * (1 - t), z + 6 * t], 0.014);
    wire(m, (t) => [x + 2.94 * t, 5.4 - 1.38 * t, z + 1.6 * t], 0.017);
  });
  for (let j = 0; j < 3; j++)
    wire(m, (t) => [114.33 + 1.69 * t, 5.59 - 1.548 * t + j * 0.081 - 1.9 * t * (1 - t), 1 + 14 * t], 0.016);
}

export function rightMarket() {
  const m = villageMesh(true);
  marketCorner(m);
  timberLane(m);
  return m.vertices();
}
export function rightLodge() {
  const m = villageMesh(true);
  lodgeRow(m);
  cables(m);
  // Beyond the junction corner; New Skate Park and New Road continue past z -80.
  m.box(133, -0.31, -66.25, 25, 0.265, 27.5, '#86855f');
  m.box(142, 0, -65, 9, 9, 10, brick);
  for (let j = 1; j < 8; j += 2.79)
    for (const k of [-3, 0, 3]) m.box(137.46, j, -65 + k, 0.158, 1.31, 1.77, '#504044');
  return m.vertices();
}
