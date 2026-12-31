// Small models of everything in storage: vegetables, fruit, jars, flour and cooked food.
// They are used for the shop's pictures, on the counters, and floating over things that are ready.
// Each is about a metre across and stands on y 0.
import { at, barrel, cream, darkWood, gold, hoop, paleWood, pot, sack, straw, turned, villageMesh, type V, type VillageMesh } from './shapes';

const PI = Math.PI;
const leafGreen = '#4f9430',
  paleGreen = '#86bf3f';
const steel = '#c9d2d8',
  brass = '#e0a83c';

function leaf(m: VillageMesh, x: number, y: number, z: number, a: number, long: number, wide: number, up: number, color = leafGreen) {
  const p = (u: number, v: number, h: number): V => [x + Math.cos(a) * long * u - Math.sin(a) * wide * v, y + h, z + Math.sin(a) * long * u + Math.cos(a) * wide * v];
  const [l, r, tip, mid] = [p(0.55, 1, up * 0.7), p(0.55, -1, up * 0.7), p(1, 0, up), p(0.55, 0, up * 0.7 + wide * 0.4)];
  for (const [b, c] of [[l, mid], [mid, r]]) {
    m.tri([x, y, z], b, c, color);
    m.tri(b, tip, c, color);
  }
}
/** Three or so round things in a pile, each with a little stalk. */
function pile(m: VillageMesh, color: string, r = 0.3, stalk: string | null = leafGreen, second = color) {
  for (const [i, [x, y, z]] of ([[-0.27, 0, 0.1], [0.27, 0, 0.1], [0, 0, -0.26], [0, r * 1.05, 0.02]] as const).entries()) {
    m.crown(x, y + r * 0.74, z, r, i % 2 ? second : color);
    m.crown(x - r * 0.35, y + r * 1.05, z + r * 0.55, r * 0.22, '#ffffff');
    if (stalk) {
      m.branch([x, y + r * 1.35, z], [x + 0.03, y + r * 1.7, z], 0.028, 0.02, '#6b4a2a');
      leaf(m, x, y + r * 1.42, z, i * 1.9, r * 0.8, r * 0.26, 0.05, stalk);
    }
  }
}
/** Long vegetables lying side by side. */
function longs(m: VillageMesh, color: string, thick: number, tip = thick * 0.4, top: string = leafGreen, bumps = false) {
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * thick * 2.1;
    const y = thick * 0.95 + (i === 1 ? 0.06 : 0);
    m.branch([x, y, 0.42], [x, y, -0.18], tip, thick, color);
    m.branch([x, y, -0.18], [x, y, -0.36], thick, thick * 0.6, color);
    m.crown(x, y, -0.34, thick * 0.62, color);
    if (bumps) for (let k = 0; k < 9; k++) m.crown(x + thick * 0.75 * Math.sin(k * 2.4), y + thick * 0.62 * Math.abs(Math.cos(k * 2.4)), -0.28 + k * 0.075, thick * 0.32, color);
    for (let k = 0; k < 3; k++) leaf(m, x, y + 0.02, -0.38, -PI / 2 + (k - 1) * 0.6, 0.3, 0.07, 0.12, top);
  }
}
function leaves(m: VillageMesh, color: string, stem: string, n = 11, tall = 0.75) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      r = 0.05 + 0.012 * i;
    m.branch([0, 0, 0], [r * 2.2 * Math.cos(a), tall * 0.45, r * 2.2 * Math.sin(a)], 0.035, 0.025, stem);
    leaf(m, r * 2 * Math.cos(a), tall * 0.4, r * 2 * Math.sin(a), a, 0.42, 0.17, tall * (0.72 - i * 0.03), i % 2 ? color : paleGreen);
  }
  m.branch([0, 0.14, 0], [0, 0.22, 0], 0.13, 0.13, '#d9b27a');
}
function sheaf(m: VillageMesh, stem: string, ear: string, droop = 0.2, full = 1) {
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      r = 0.06 + 0.02 * i;
    const tip: V = [r * 1.35 * Math.cos(a), 0.86 - r * 0.35, r * 1.35 * Math.sin(a)];
    m.branch([r * 0.7 * Math.cos(a), 0, r * 0.7 * Math.sin(a)], tip, 0.022, 0.016, stem);
    for (let k = 0; k < 4; k++) m.crown(tip[0] + droop * 0.28 * k * Math.cos(a), tip[1] + 0.05 * k * (1 - droop * 1.4), tip[2] + droop * 0.28 * k * Math.sin(a), 0.055 * full, ear);
  }
  m.branch([0, 0.36, 0], [0, 0.45, 0], 0.2, 0.2, '#c8452d');
}
function plate(m: VillageMesh, r = 0.52, color = '#fdfbf4', rim = '#d9e4ea') {
  turned(m, 0, 0, [[0, r * 0.62], [0.05, r * 0.98], [0.075, r]], rim, 18);
  turned(m, 0, 0, [[0.05, r * 0.86], [0.052, r * 0.4]], color, 18);
}
function bowl(m: VillageMesh, r: number, color: string, food: string, bits: string[] = [], y = 0) {
  turned(m, 0, 0, [[y, r * 0.5], [y + r * 0.35, r * 0.88], [y + r * 0.72, r]], color, 16);
  turned(m, 0, 0, [[y + r * 0.64, r * 0.93], [y + r * 0.72, r * 0.5], [y + r * 0.74, r * 0.1]], food, 16);
  bits.forEach((c, i) => m.crown(r * 0.62 * Math.sin(i * 2.4) * Math.sqrt((i + 1) / bits.length), y + r * 0.76, r * 0.62 * Math.cos(i * 2.4) * Math.sqrt((i + 1) / bits.length), r * 0.13, c));
}
function jar(m: VillageMesh, fill: string, bits: string, lid = '#c8452d') {
  turned(m, 0, 0, [[0, 0.27], [0.05, 0.32], [0.58, 0.32], [0.7, 0.23]], (i, k) => (k === 1 && i % 5 === 1 ? '#fff6da' : fill), 14);
  for (let i = 0; i < 12; i++) m.crown(0.29 * Math.sin(i * 2.4), 0.12 + 0.036 * i, 0.29 * Math.cos(i * 2.4), 0.06, bits);
  turned(m, 0, 0, [[0.7, 0.27], [0.84, 0.27], [0.86, 0.1]], lid, 14);
  m.box(0, 0.2, 0.315, 0.32, 0.24, 0.03, cream);
}
function bottle(m: VillageMesh, fill: string, cap = gold) {
  turned(m, 0, 0, [[0, 0.2], [0.04, 0.24], [0.52, 0.24], [0.7, 0.1], [0.86, 0.09]], (i, k) => (k === 1 && i % 6 === 1 ? '#ffffff' : fill), 14);
  turned(m, 0, 0, [[0.86, 0.11], [0.97, 0.11]], cap, 12);
  m.box(0, 0.17, 0.24, 0.27, 0.25, 0.03, cream);
}
function glass(m: VillageMesh, drink: string, top: string, straw_ = '#ff5d78', garnish?: string) {
  turned(m, 0, 0, [[0, 0.2], [0.07, 0.21], [0.75, 0.29]], (i, k) => (k && i % 6 === 1 ? '#ffffff' : k ? drink : '#e6f3f8'), 16);
  turned(m, 0, 0, [[0.75, 0.29], [0.8, 0.2], [0.82, 0.05]], top, 16);
  m.branch([0.06, 0.3, 0], [0.24, 1.12, 0], 0.03, 0.03, straw_);
  if (garnish) m.crown(-0.26, 0.82, 0.05, 0.13, garnish);
}
function cup(m: VillageMesh, drink: string, clay = '#c9713f') {
  turned(m, 0, 0, [[0, 0.21], [0.08, 0.27], [0.5, 0.31]], clay, 16);
  turned(m, 0, 0, [[0.27, 0.315], [0.34, 0.32]], cream, 16);
  turned(m, 0, 0, [[0.44, 0.285], [0.47, 0.05]], drink, 16);
  hoop(at(m, 0.35, 0.28, 0), 0, 0, 0, 0.15, 0.05, 0.07, clay, 10);
  for (let i = 0; i < 3; i++) m.crown(0.05 * Math.sin(i * 2), 0.66 + i * 0.15, 0, 0.07 + i * 0.02, '#f3f6f7');
}
function momo(m: VillageMesh, sauce: string, broth?: string) {
  plate(m, 0.55);
  if (broth) bowl(m, 0.52, '#e8edf0', broth, [], 0.02);
  const y = broth ? 0.42 : 0.06;
  for (let i = 0; i < 7; i++) {
    const [x, z] = i ? [0.31 * Math.sin((i * PI) / 3), 0.31 * Math.cos((i * PI) / 3)] : [0, 0];
    turned(m, x, z, [[y, 0.12], [y + 0.07, 0.155], [y + 0.14, 0.12], [y + 0.19, 0.035], [y + 0.22, 0.045]], (k) => (k % 2 ? '#fff6e3' : '#f0dfbe'), 10);
  }
  if (!broth) {
    pot(m, 0.5, 0.05, 0.28, 0.15, '#3f7093', sauce);
  } else for (let i = 0; i < 6; i++) m.crown(0.4 * Math.sin(i * 1.3), y + 0.02, 0.4 * Math.cos(i * 1.3), 0.03, leafGreen);
}
function thali(m: VillageMesh, mound: string, sides: [string, string, string]) {
  turned(m, 0, 0, [[0, 0.52], [0.09, 0.6]], brass, 20);
  turned(m, 0, 0, [[0.04, 0.55], [0.045, 0.2]], '#f3cf7a', 20);
  turned(m, 0, 0.04, [[0.05, 0.3], [0.2, 0.22], [0.27, 0.06]], mound, 12);
  sides.forEach((c, i) => {
    const a = -0.9 + i * 0.9;
    const q = at(m, 0.4 * Math.sin(a + PI), 0.05, 0.4 * Math.cos(a + PI));
    turned(q, 0, 0, [[0, 0.1], [0.12, 0.15]], brass, 12);
    turned(q, 0, 0, [[0.1, 0.13], [0.13, 0.04]], c, 12);
  });
  for (let i = 0; i < 5; i++) leaf(m, -0.34 + i * 0.05, 0.06, 0.34, i, 0.18, 0.06, 0.06, i % 2 ? leafGreen : '#3a7a2c');
}
function flour(m: VillageMesh, color: string, grain: string) {
  sack(m, 0, 0, '#eadcc0', 1.5, 0, color);
  m.box(0, 0.24, 0.32, 0.36, 0.26, 0.04, grain);
  for (let i = 0; i < 6; i++) m.crown(-0.3 + i * 0.12, 0.03, 0.4 + 0.04 * (i % 2), 0.055, grain);
}
function pizza(m: VillageMesh, toppings: string[], crust = '#d99a4a') {
  m.box(0, 0, 0, 1.12, 0.05, 1.12, '#b07843');
  turned(m, 0, 0, [[0.05, 0.5], [0.13, 0.52], [0.13, 0.42]], crust, 20);
  turned(m, 0, 0, [[0.11, 0.44], [0.115, 0.1]], '#f6cf5c', 20);
  toppings.forEach((c, i) => {
    const r = 0.36 * Math.sqrt((i + 0.6) / toppings.length);
    m.crown(r * Math.sin(i * 2.4), 0.125, r * Math.cos(i * 2.4), 0.07, c);
  });
  for (let i = 0; i < 3; i++) m.branch([0, 0.135, 0], [0.5 * Math.sin((i * PI) / 1.5), 0.145, 0.5 * Math.cos((i * PI) / 1.5)], 0.008, 0.008, '#b06f2c');
}
function burger(m: VillageMesh, middle: string, extra: string) {
  turned(m, 0, 0, [[0, 0.38], [0.15, 0.42]], '#d98f3f', 16);
  turned(m, 0, 0, [[0.15, 0.46], [0.19, 0.48]], '#6cb33f', 9);
  turned(m, 0, 0, [[0.19, 0.42], [0.3, 0.43]], middle, 14);
  m.box(0, 0.3, 0, 0.72, 0.03, 0.72, extra);
  turned(m, 0, 0, [[0.33, 0.42], [0.37, 0.43]], '#e2472f', 14);
  turned(m, 0, 0, [[0.38, 0.43], [0.52, 0.4], [0.63, 0.26], [0.68, 0.06]], '#e59c48', 16);
  for (let i = 0; i < 12; i++) m.crown(0.3 * Math.sin(i * 2.4) * Math.sqrt((i + 1) / 12), 0.67 - 0.012 * i, 0.3 * Math.cos(i * 2.4) * Math.sqrt((i + 1) / 12), 0.028, '#fff3d0');
}
function noodles(m: VillageMesh, base: string, bits: string[], dish = '#d2333a') {
  bowl(m, 0.52, dish, base);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4,
      r = 0.34 * Math.sqrt((i + 1) / 26);
    const p: V = [r * Math.sin(a), 0.4 + 0.1 * (1 - r / 0.4), r * Math.cos(a)];
    m.branch(p, [p[0] + 0.17 * Math.sin(a + 1.9), p[1] - 0.02, p[2] + 0.17 * Math.cos(a + 1.9)], 0.028, 0.028, i % 3 ? '#f2c65a' : '#e3ae3f');
  }
  bits.forEach((c, i) => m.crown(0.28 * Math.sin(i * 2.1), 0.5, 0.28 * Math.cos(i * 2.1), 0.06, c));
  for (const s of [0, 1]) m.branch([-0.1 + s * 0.1, 0.42, 0], [0.55 + s * 0.06, 0.95, -0.25], 0.018, 0.012, '#8a5230');
}
function rings(m: VillageMesh, color: string, dark: string, n = 4) {
  plate(m, 0.55);
  for (let k = 0; k < n; k++) {
    const q = at(m, (k % 2) * 0.12 - 0.06, 0.07 + k * 0.09, (k % 3) * 0.05 - 0.04, k * 0.7);
    for (let i = 0; i < 16; i++) {
      const p = (j: number): V => [0.3 * Math.sin((j * PI) / 8), 0.045, 0.3 * Math.cos((j * PI) / 8)];
      q.branch(p(i), p(i + 1), 0.062, 0.062, i % 4 === 0 ? dark : color);
    }
  }
}
function flat(m: VillageMesh, color: string, spots: string, n: number, on: [string, number][] = []) {
  plate(m, 0.56);
  for (let i = 0; i < n; i++) turned(m, 0.03 * (i % 2), 0.02 * (i % 3), [[0.06 + i * 0.05, 0.43], [0.1 + i * 0.05, 0.43]], color, 16);
  const y = 0.1 + (n - 1) * 0.05;
  for (let i = 0; i < 8; i++) turned(m, 0.3 * Math.sin(i * 2.4) * Math.sqrt((i + 1) / 8), 0.3 * Math.cos(i * 2.4) * Math.sqrt((i + 1) / 8), [[y, 0.06], [y + 0.006, 0.02]], spots, 7);
  on.forEach(([c, r], i) => m.crown(0.2 * Math.sin(i * 2.2), y + r * 0.6, 0.2 * Math.cos(i * 2.2), r, c));
}
function block(m: VillageMesh, color: string, top: string, holes = false) {
  m.box(0, 0, 0, 1, 0.05, 0.75, paleWood);
  m.box(-0.08, 0.05, 0, 0.6, 0.34, 0.46, color, top);
  m.box(0.34, 0.05, 0.05, 0.12, 0.34, 0.44, color, top);
  if (holes) for (let i = 0; i < 6; i++) m.crown(-0.3 + (i % 3) * 0.2, 0.13 + 0.13 * Math.floor(i / 3), 0.235, 0.04, '#d9a43a');
}

const dishes: Record<string, (m: VillageMesh) => void> = {
  // --- vegetables and grain
  radish: (m) => longs(m, '#fdf3f0', 0.13),
  grass: (m) => { for (let i = 0; i < 26; i++) leaf(m, 0.12 * Math.cos(i * 2.4), 0, 0.12 * Math.sin(i * 2.4), i * 2.4, 0.16 + 0.012 * i, 0.04, 0.95 - i * 0.018, ['#5fa336', '#7dbb3f', '#4a8a2c'][i % 3]); m.branch([0, 0.26, 0], [0, 0.36, 0], 0.17, 0.17, '#d9b27a'); },
  tomato: (m) => pile(m, '#ea3b25'),
  wheat: (m) => sheaf(m, '#d9a43a', '#f0c04c', 0.15),
  maize: (m) => { for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.28; m.branch([x, 0.05, 0.1], [x * 1.25, 0.86, -0.05], 0.13, 0.07, '#ffc93c'); for (let k = 0; k < 14; k++) m.crown(x * (1 + 0.017 * k) + 0.105 * Math.sin(k * 2.4), 0.1 + k * 0.05, 0.1 - k * 0.01 + 0.105 * Math.cos(k * 2.4), 0.042, k % 3 ? '#ffd65c' : '#f5b52a'); for (const s of [-1, 1]) leaf(m, x, 0, 0.12, s > 0 ? 0.4 : PI - 0.4, 0.22, 0.12, 0.6, '#8dba45'); } },
  potato: (m) => pile(m, '#c79a5b', 0.29, null, '#b98a4b'),
  carrot: (m) => longs(m, '#f9862a', 0.12, 0.03),
  greens: (m) => leaves(m, '#4f9430', '#dcebc4'),
  chilli: (m) => { for (let i = 0; i < 6; i++) { const a = i * 1.05; m.branch([0.06 * Math.cos(a), 0.3, 0.06 * Math.sin(a)], [0.36 * Math.cos(a), 0.12, 0.36 * Math.sin(a)], 0.075, 0.05, '#e22b1c'); m.branch([0.36 * Math.cos(a), 0.12, 0.36 * Math.sin(a)], [0.5 * Math.cos(a), 0.2, 0.5 * Math.sin(a)], 0.05, 0.004, '#e22b1c'); m.crown(0.05 * Math.cos(a), 0.33, 0.05 * Math.sin(a), 0.075, leafGreen); } m.branch([0, 0.3, 0], [0.03, 0.55, 0], 0.03, 0.025, leafGreen); },
  peas: (m) => { for (let i = 0; i < 3; i++) { const z = (i - 1) * 0.25; m.branch([-0.45, 0.14, z], [0, 0.1, z], 0.02, 0.12, '#6cb33f'); m.branch([0, 0.1, z], [0.45, 0.14, z], 0.12, 0.02, '#6cb33f'); for (let k = 0; k < 5; k++) m.crown(-0.24 + k * 0.12, 0.2, z, 0.075, '#a4dc5c'); } },
  onion: (m) => { pile(m, '#b04a78', 0.28, null, '#c76a90'); for (let i = 0; i < 4; i++) m.branch([[-0.27, 0.27, 0, 0][i], 0.36 + (i === 3 ? 0.3 : 0), [0.1, 0.1, -0.26, 0][i]], [[-0.27, 0.27, 0, 0][i], 0.52 + (i === 3 ? 0.3 : 0), [0.1, 0.1, -0.26, 0][i]], 0.05, 0.015, '#d9b27a'); },
  cabbage: (m) => { m.crown(0, 0.36, 0, 0.4, '#a9d35f'); for (let i = 0; i < 9; i++) leaf(m, 0.14 * Math.cos(i * 2.4), 0.02, 0.14 * Math.sin(i * 2.4), i * 2.4, 0.42, 0.3, 0.5, i % 2 ? '#7fb83f' : '#c3e281'); },
  cauliflower: (m) => { for (let i = 0; i < 9; i++) leaf(m, 0, 0, 0, i * 0.7, 0.55, 0.2, 0.44, i % 2 ? '#7fb83f' : leafGreen); for (let i = 0; i < 16; i++) m.crown(0.3 * Math.sin(i * 2.4) * Math.sqrt((i + 1) / 16), 0.5 - 0.008 * i, 0.3 * Math.cos(i * 2.4) * Math.sqrt((i + 1) / 16), 0.13, i % 3 ? '#fffbea' : '#f3ecd2'); },
  garlic: (m) => { pile(m, '#fbf6ea', 0.27, null, '#f0e6e0'); for (let i = 0; i < 3; i++) m.branch([[-0.27, 0.27, 0][i], 0.34 + (i === 2 ? 0.28 : 0), [0.1, 0.1, 0.02][i]], [[-0.27, 0.27, 0][i], 0.58 + (i === 2 ? 0.28 : 0), [0.1, 0.1, 0.02][i]], 0.07, 0.02, '#eadcc0'); },
  rice: (m) => sheaf(m, '#c9b04a', '#f1d786', 0.62),
  mustard: (m) => { for (let i = 0; i < 9; i++) { const a = i * 2.4; const p: V = [0.24 * Math.cos(a), 0.7 + 0.02 * i, 0.24 * Math.sin(a)]; m.branch([0, 0, 0], p, 0.024, 0.016, '#6fae3a'); for (let k = 0; k < 4; k++) m.crown(p[0] + 0.06 * Math.cos(k * 1.7), p[1] + 0.05 * k, p[2] + 0.06 * Math.sin(k * 1.7), 0.06, '#ffd92e'); } m.branch([0, 0.2, 0], [0, 0.28, 0], 0.12, 0.12, '#c8452d'); },
  spinach: (m) => leaves(m, '#2f7a2f', '#a9d06a', 10, 0.68),
  tea: (m) => { m.branch([0, 0, 0], [0, 0.4, 0], 0.035, 0.025, '#6b7a32'); for (let i = 0; i < 9; i++) leaf(m, 0, 0.1 + i * 0.05, 0, i * 2.4, 0.42 - i * 0.02, 0.13, 0.12 + i * 0.035, i > 5 ? '#a8d84a' : '#4c8f34'); },
  lentils: (m) => { bowl(m, 0.48, '#c98f55', '#e8743a'); for (let i = 0; i < 26; i++) m.crown(0.38 * Math.sin(i * 2.4) * Math.sqrt((i + 1) / 26), 0.38 - 0.002 * i, 0.38 * Math.cos(i * 2.4) * Math.sqrt((i + 1) / 26), 0.055, i % 3 ? '#f08a4a' : '#d9602c'); },
  cucumber: (m) => longs(m, '#5d9e36', 0.125, 0.085, paleGreen),
  beans: (m) => { for (let i = 0; i < 8; i++) { const x = -0.35 + i * 0.1; m.branch([x, 0.07 + (i % 2) * 0.07, -0.42], [x + 0.05, 0.1 + (i % 2) * 0.07, 0.05], 0.03, 0.055, '#6cb33f'); m.branch([x + 0.05, 0.1 + (i % 2) * 0.07, 0.05], [x - 0.04, 0.07 + (i % 2) * 0.07, 0.45], 0.055, 0.012, '#5a9e34'); } },
  eggplant: (m) => { for (const s of [-1, 1]) { m.crown(s * 0.22, 0.24, 0.16, 0.27, '#5d2a7a'); m.branch([s * 0.22, 0.24, 0.12], [s * 0.2, 0.42, -0.3], 0.23, 0.12, '#6d3590'); m.crown(s * 0.2, 0.45, -0.33, 0.13, leafGreen); m.branch([s * 0.2, 0.45, -0.35], [s * 0.18, 0.6, -0.42], 0.04, 0.03, leafGreen); } },
  pumpkin: (m) => { for (let i = 0; i < 10; i++) m.crown(0.22 * Math.sin((i * PI) / 5), 0.3, 0.22 * Math.cos((i * PI) / 5), 0.33, i % 2 ? '#ff8a1c' : '#f27a12'); m.branch([0, 0.5, 0], [0.08, 0.74, 0], 0.08, 0.05, '#6b7a32'); leaf(m, 0, 0.52, 0, 0.6, 0.45, 0.2, 0.05); },
  sugarcane: (m) => { for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.13; for (let k = 0; k < 5; k++) { m.branch([x + 0.015 * i * k, k * 0.2, 0.03 * i], [x + 0.015 * i * (k + 1), k * 0.2 + 0.19, 0.03 * i], 0.055, 0.055, k % 2 ? '#a9b83f' : '#c2c94c'); m.branch([x + 0.015 * i * k, k * 0.2, 0.03 * i], [x + 0.015 * i * k, k * 0.2 + 0.02, 0.03 * i], 0.062, 0.062, '#7a5a2a'); } leaf(m, x + 0.07 * i, 1, 0.03 * i, i * 1.3, 0.4, 0.05, 0.2, '#7fb83f'); } },
  ginger: (m) => { for (const [x, y, z, r] of [[0, 0.16, 0, 0.2], [0.24, 0.16, 0.05, 0.16], [-0.24, 0.15, 0.03, 0.16], [0.36, 0.3, 0, 0.11], [-0.32, 0.29, 0.1, 0.11], [0.06, 0.32, -0.12, 0.13], [0.02, 0.13, 0.24, 0.13]] as const) m.crown(x, y, z, r, '#d9aa62'); for (let i = 0; i < 5; i++) m.crown(-0.3 + i * 0.16, 0.24 + 0.05 * (i % 2), 0.13, 0.045, '#f0cf94'); },
  gourd: (m) => longs(m, '#6aa83a', 0.13, 0.03, leafGreen, true),
  turmeric: (m) => { for (const [x, y, z, r] of [[-0.05, 0.14, 0, 0.17], [0.2, 0.13, 0.12, 0.14], [-0.28, 0.13, 0.1, 0.13], [0.1, 0.12, -0.22, 0.13]] as const) m.crown(x, y, z, r, '#c98a2c'); for (const x of [-0.18, 0.28]) { m.branch([x, 0.12, 0.3], [x + 0.18, 0.13, 0.36], 0.1, 0.1, '#ff9d1e'); m.crown(x + 0.19, 0.13, 0.365, 0.1, '#ffb52e'); } },
  strawberry: (m) => { for (const [x, y, z] of [[-0.24, 0.24, 0.1], [0.24, 0.24, 0.1], [0, 0.28, -0.2]] as const) { turned(m, x, z, [[y - 0.24, 0.03], [y - 0.08, 0.17], [y + 0.1, 0.21], [y + 0.17, 0.1]], '#ee2b45', 10); for (let i = 0; i < 10; i++) m.crown(x + 0.18 * Math.sin(i * 2.4), y - 0.08 + i * 0.018, z + 0.18 * Math.cos(i * 2.4), 0.018, '#ffe27a'); for (let i = 0; i < 5; i++) leaf(m, x, y + 0.16, z, i * 1.26, 0.18, 0.06, 0.03); } },
  millet: (m) => sheaf(m, '#9aa53f', '#a4562c', 0.4, 1.15),
  lauka: (m) => { for (const s of [-1, 1]) { m.crown(s * 0.24, 0.24, 0.22, 0.25, '#b5dc7a'); m.branch([s * 0.24, 0.24, 0.2], [s * 0.2, 0.24, -0.28], 0.22, 0.12, '#a6d169'); m.crown(s * 0.2, 0.24, -0.3, 0.13, '#a6d169'); m.branch([s * 0.2, 0.26, -0.38], [s * 0.17, 0.34, -0.52], 0.035, 0.03, '#6b7a32'); } leaf(m, 0, 0.3, -0.42, -1.2, 0.4, 0.2, 0.1); },
  iskus: (m) => { for (const [x, z] of [[-0.25, 0.08], [0.25, 0.08], [0, -0.26]]) { m.crown(x, 0.26, z, 0.27, '#a9d86b'); m.crown(x, 0.42, z, 0.17, '#a9d86b'); for (let i = 0; i < 5; i++) m.branch([x + 0.24 * Math.sin(i * 1.26), 0.2, z + 0.24 * Math.cos(i * 1.26)], [x + 0.1 * Math.sin(i * 1.26), 0.52, z + 0.1 * Math.cos(i * 1.26)], 0.02, 0.02, '#8cc04f'); } leaf(m, 0, 0.5, -0.2, 0.4, 0.4, 0.2, 0.12); },
  buckwheat: (m) => { for (let i = 0; i < 9; i++) { const a = i * 2.4; const p: V = [0.27 * Math.cos(a), 0.66 + 0.02 * i, 0.27 * Math.sin(a)]; m.branch([0, 0, 0], p, 0.024, 0.016, '#c2413a'); for (let k = 0; k < 4; k++) m.crown(p[0] + 0.06 * Math.cos(k * 1.7), p[1] + 0.045 * k, p[2] + 0.06 * Math.sin(k * 1.7), 0.06, k % 2 ? '#ffe3ea' : '#ffffff'); } m.branch([0, 0.2, 0], [0, 0.28, 0], 0.12, 0.12, '#d9b27a'); },
  broccoli: (m) => { m.branch([0, 0, 0], [0, 0.4, 0], 0.13, 0.17, '#9ccc58'); for (let i = 0; i < 18; i++) m.crown(0.33 * Math.sin(i * 2.4) * Math.sqrt((i + 1) / 18), 0.62 - 0.012 * i, 0.33 * Math.cos(i * 2.4) * Math.sqrt((i + 1) / 18), 0.14, i % 3 ? '#3f8a34' : '#57a340'); },
  coffee: (m) => { m.branch([-0.4, 0.3, 0], [0.4, 0.42, 0], 0.03, 0.02, '#7a5230'); for (let i = 0; i < 12; i++) m.crown(-0.32 + (i % 6) * 0.13, 0.3 + (i % 6) * 0.02 + (i < 6 ? -0.1 : 0.02), i < 6 ? 0.08 : -0.06, 0.09, i % 4 === 1 ? '#f0a02c' : '#d22b2b'); for (let i = 0; i < 5; i++) leaf(m, -0.3 + i * 0.16, 0.35, 0, i % 2 ? 1.3 : -1.3, 0.4, 0.13, 0.16); },
  akabare: (m) => pile(m, '#e0201a', 0.21, leafGreen, '#f04a22'),
  pepper: (m) => { for (const [x, z, c] of [[-0.24, 0.1, '#e8432e'], [0.24, 0.1, '#ffc02e'], [0, -0.24, '#58a83a']] as const) { for (let i = 0; i < 4; i++) m.crown(x + 0.1 * Math.sin(i * 1.57), 0.25, z + 0.1 * Math.cos(i * 1.57), 0.2, c); m.branch([x, 0.36, z], [x + 0.03, 0.55, z], 0.04, 0.035, leafGreen); } },
  marigold: (m) => { for (const [x, y, z, c] of [[-0.24, 0.3, 0.1, '#ff9a1e'], [0.24, 0.32, 0.08, '#ffb62e'], [0, 0.5, -0.15, '#ff7e18']] as const) { m.branch([0, 0, 0], [x, y, z], 0.025, 0.02, leafGreen); for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) m.crown(x + (0.17 - k * 0.055) * Math.sin(i * 0.785 + k), y + 0.05 + k * 0.055, z + (0.17 - k * 0.055) * Math.cos(i * 0.785 + k), 0.065, c); } for (let i = 0; i < 6; i++) leaf(m, 0, 0.05, 0, i, 0.36, 0.09, 0.12); },
  watermelon: (m) => { for (let i = 0; i < 12; i++) m.crown(0.1 * Math.sin(i * 0.5236) - 0.12, 0.36, 0.1 * Math.cos(i * 0.5236) - 0.1, 0.38, i % 2 ? '#2f7a34' : '#7fbf4a'); for (let i = 0; i < 8; i++) { const p = (a: number, r: number): V => [0.3 + r * Math.cos(a), 0.02 + r * Math.sin(a), 0.42]; m.quad(p((i * PI) / 8, 0.36), p(((i + 1) * PI) / 8, 0.36), p(((i + 1) * PI) / 8, 0.3), p((i * PI) / 8, 0.3), '#3f8a34'); m.tri(p((i * PI) / 8, 0.3), p(((i + 1) * PI) / 8, 0.3), [0.3, 0.02, 0.42], '#f8394e'); if (i % 2) m.crown(...p((i * PI) / 8, 0.18), 0.025, '#2a1a1a'); } },
  soybean: (m) => { for (let i = 0; i < 5; i++) { const x = -0.34 + i * 0.17; for (let k = 0; k < 3; k++) m.crown(x + 0.02 * k, 0.14 + k * 0.15, 0.06 * (i % 2), 0.095, '#9cba4a'); m.branch([x + 0.05, 0.5, 0.06 * (i % 2)], [x + 0.08, 0.66, 0], 0.03, 0.02, '#6b7a32'); } for (let i = 0; i < 9; i++) m.crown(-0.35 + i * 0.09, 0.06, 0.34 + 0.05 * (i % 2), 0.06, '#f0dba4'); },
  beetroot: (m) => { for (const [x, z] of [[-0.23, 0.12], [0.23, 0.12], [0, -0.2]]) { m.crown(x, 0.24, z, 0.24, '#8f1f4c'); m.branch([x, 0.12, z], [x, 0, z + 0.05], 0.06, 0.01, '#8f1f4c'); for (let i = 0; i < 4; i++) { m.branch([x, 0.4, z], [x + 0.08 * Math.cos(i * 1.6), 0.62, z + 0.08 * Math.sin(i * 1.6)], 0.022, 0.018, '#c2335f'); leaf(m, x + 0.07 * Math.cos(i * 1.6), 0.58, z + 0.07 * Math.sin(i * 1.6), i * 1.6, 0.26, 0.1, 0.2); } } },
  banana: (m) => { for (let i = 0; i < 6; i++) { const a = -0.75 + i * 0.3; const p = (k: number): V => [Math.sin(a) * (0.1 + 0.46 * Math.sin(k * 1.25)), 0.72 - k * 0.52 + 0.2 * k * k, 0.14 + 0.28 * k + 0.05 * Math.cos(a)]; for (let k = 0; k < 3; k++) m.branch(p(k / 3), p((k + 1) / 3), [0.05, 0.095, 0.09][k], [0.095, 0.09, 0.03][k], i % 2 ? '#ffd83a' : '#f7c92a'); } m.branch([0, 0.66, 0.12], [0, 0.92, 0], 0.09, 0.06, '#7a6a2a'); },
  pineapple: (m) => { turned(m, 0, 0, [[0, 0.2], [0.12, 0.3], [0.45, 0.31], [0.62, 0.2]], '#e59c2c', 12); for (let k = 0; k < 5; k++) for (let i = 0; i < 9; i++) m.crown(0.3 * Math.sin((i + (k % 2) / 2) * 0.698), 0.1 + k * 0.11, 0.3 * Math.cos((i + (k % 2) / 2) * 0.698), 0.055, (i + k) % 2 ? '#f5b83c' : '#c97f1e'); for (let i = 0; i < 13; i++) leaf(m, 0, 0.6, 0, i * 2.4, 0.32 - i * 0.015, 0.06, 0.16 + i * 0.028, i % 2 ? '#4f9430' : '#6cb33f'); },
  // --- fruit
  apple: (m) => pile(m, '#e0301f', 0.3, leafGreen, '#ec5a2c'),
  lemon: (m) => { pile(m, '#ffe03a', 0.26, leafGreen, '#e6e04a'); },
  orange: (m) => pile(m, '#ff9414', 0.3),
  mango: (m) => { for (const [x, y, z, a] of [[-0.24, 0.2, 0.12, 0.5], [0.24, 0.2, 0.12, -0.5], [0, 0.5, 0, 1.2]] as const) { m.branch([x, y, z], [x + 0.16 * Math.cos(a), y + 0.03, z - 0.16 * Math.sin(a)], 0.22, 0.15, '#ffb42a'); m.crown(x, y, z, 0.24, '#ffc23a'); m.crown(x - 0.06, y + 0.08, z + 0.06, 0.17, '#f2683a'); } leaf(m, 0, 0.62, 0, 0.4, 0.42, 0.1, 0.12); },
  guava: (m) => { pile(m, '#bcd955', 0.27); m.crown(0.36, 0.17, 0.36, 0.17, '#f5a3a8'); },
  papaya: (m) => { m.crown(-0.12, 0.26, -0.08, 0.27, '#f2a52c'); m.branch([-0.12, 0.26, -0.08], [0.1, 0.36, -0.4], 0.24, 0.1, '#c9b83a'); turned(at(m, 0.22, 0.1, 0.24), 0, 0, [[0, 0.1], [0.12, 0.26], [0.2, 0.26]], '#f2a52c', 12); turned(at(m, 0.22, 0.1, 0.24), 0, 0, [[0.2, 0.24], [0.205, 0.1]], '#ff7a3a', 12); for (let i = 0; i < 8; i++) m.crown(0.22 + 0.07 * Math.sin(i * 2.4), 0.32, 0.24 + 0.07 * Math.cos(i * 2.4), 0.035, '#2b2420'); },
  lapsi: (m) => pile(m, '#c9c84a', 0.2, leafGreen, '#b5b53c'),
  litchi: (m) => { for (let i = 0; i < 11; i++) { const [x, y, z] = [0.28 * Math.sin(i * 2.4) * Math.sqrt((i + 1) / 11), 0.16 + 0.22 * ((i * 5) % 3) * 0.6, 0.28 * Math.cos(i * 2.4) * Math.sqrt((i + 1) / 11)]; m.crown(x, y, z, 0.15, i % 3 ? '#d93a4c' : '#e8596a'); for (let k = 0; k < 4; k++) m.crown(x + 0.13 * Math.sin(k * 1.6), y + 0.03, z + 0.13 * Math.cos(k * 1.6), 0.03, '#b32a3a'); } for (let i = 0; i < 4; i++) leaf(m, 0, 0.5, 0, i * 1.6, 0.36, 0.1, 0.1); },
  pear: (m) => { for (const [x, z] of [[-0.24, 0.12], [0.24, 0.12], [0, -0.24]]) { m.crown(x, 0.23, z, 0.25, '#cbd04a'); m.crown(x, 0.44, z, 0.15, '#d9da62'); m.branch([x, 0.52, z], [x + 0.04, 0.68, z], 0.022, 0.018, '#6b4a2a'); leaf(m, x, 0.55, z, 0.6, 0.22, 0.08, 0.05); } },
  pomegranate: (m) => { pile(m, '#c8283c', 0.29, null, '#d93a4a'); for (const [x, y, z] of [[-0.27, 0.42, 0.1], [0.27, 0.42, 0.1], [0, 0.72, 0.02]] as const) for (let i = 0; i < 5; i++) m.branch([x, y - 0.03, z], [x + 0.08 * Math.sin(i * 1.26), y + 0.08, z + 0.08 * Math.cos(i * 1.26)], 0.03, 0.01, '#e0603a'); },
  jackfruit: (m) => { m.crown(0, 0.36, 0, 0.42, '#9aac3a'); m.crown(0, 0.58, 0, 0.3, '#9aac3a'); for (let i = 0; i < 46; i++) { const y = 0.08 + i * 0.016, r = 0.42 * Math.sqrt(Math.max(0.05, 1 - ((y - 0.38) / 0.5) ** 2)); m.crown(r * Math.sin(i * 2.4), y, r * Math.cos(i * 2.4), 0.055, i % 2 ? '#b8c44c' : '#84982e'); } m.branch([0, 0.8, 0], [0.04, 1, 0], 0.05, 0.05, '#6b4a2a'); },
  walnut: (m) => { pile(m, '#b98a52', 0.25, null, '#a87840'); for (let i = 0; i < 3; i++) m.branch([[-0.27, 0.27, 0][i], 0.36 + (i === 2 ? 0.27 : 0), [0.32, 0.32, 0.24][i]], [[-0.27, 0.27, 0][i], 0.04 + (i === 2 ? 0.27 : 0), [0.32, 0.32, 0.24][i]], 0.02, 0.02, '#7a5230'); },
  // --- from the animals
  egg: (m) => { for (let i = 0; i < 14; i++) m.branch([0.42 * Math.sin(i * 0.449), 0.06 + 0.04 * (i % 2), 0.42 * Math.cos(i * 0.449)], [0.42 * Math.sin(i * 0.449 + 0.8), 0.14, 0.42 * Math.cos(i * 0.449 + 0.8)], 0.06, 0.05, i % 2 ? '#d9a84a' : '#b98232'); for (const [x, z, c] of [[-0.16, 0.08, '#fff3dd'], [0.16, 0.08, '#f0cfa4'], [0, -0.16, '#fbe6c4']] as const) turned(m, x, z, [[0.06, 0.08], [0.16, 0.16], [0.28, 0.14], [0.38, 0.06], [0.4, 0]], c, 10); },
  duckEgg: (m) => { dishes.egg(m); for (const [x, z] of [[-0.16, 0.08], [0.16, 0.08], [0, -0.16]]) turned(m, x, z, [[0.06, 0.09], [0.16, 0.17], [0.29, 0.15], [0.4, 0.06], [0.42, 0]], '#bfe0dc', 10); },
  milk: (m) => { turned(m, 0, 0, [[0, 0.3], [0.05, 0.33], [0.5, 0.33], [0.66, 0.2], [0.8, 0.2], [0.86, 0.25]], steel, 16); turned(m, 0, 0, [[0.86, 0.2], [0.97, 0.18], [1, 0.05]], '#eef4f7', 16); m.crown(0, 0.3, 0.33, 0.1, '#ffffff'); for (const s of [-1, 1]) m.branch([s * 0.33, 0.45, 0], [s * 0.24, 0.72, 0], 0.03, 0.03, '#98a4ac'); },
  buffaloMilk: (m) => { dishes.milk(m); m.box(0, 0.16, 0.325, 0.3, 0.26, 0.05, '#4a3a34'); for (const s of [-1, 1]) m.branch([s * 0.08, 0.36, 0.36], [s * 0.2, 0.48, 0.36], 0.03, 0.008, '#4a3a34'); },
  goatCheese: (m) => { turned(m, 0, 0, [[0, 0.46], [0.3, 0.46], [0.34, 0.42]], (i) => (i < 3 ? '#fff4cf' : '#f7ead0'), 20); m.box(0.2, 0.34, 0.2, 0.28, 0.04, 0.28, leafGreen); m.box(-0.12, 0.34, -0.05, 0.3, 0.22, 0.26, '#fff8e2'); },
  honey: (m) => { turned(m, 0, 0, [[0, 0.24], [0.1, 0.34], [0.36, 0.36], [0.56, 0.26], [0.62, 0.28]], (_, k) => (k % 2 ? '#f5a81e' : '#ffbd38'), 14); turned(m, 0, 0, [[0.62, 0.3], [0.74, 0.3], [0.78, 0.06]], '#fff1d3', 14); m.branch([0.1, 0.7, 0], [0.42, 1.12, 0], 0.03, 0.03, paleWood); for (let i = 0; i < 4; i++) m.branch([0.02 + i * 0.03, 0.76 + i * 0.035, 0], [0.04 + i * 0.03, 0.785 + i * 0.035, 0], 0.09, 0.09, '#c98f55'); m.box(0, 0.18, 0.355, 0.26, 0.2, 0.03, cream); },
  mushroom: (m) => { for (const [x, z, h, r, c] of [[-0.2, 0.08, 0.36, 0.26, '#b0743f'], [0.22, 0.12, 0.28, 0.22, '#c98f55'], [0.03, -0.2, 0.52, 0.28, '#9a5f32']] as const) { turned(m, x, z, [[0, 0.08], [h, 0.07]], '#fbf1dc', 9); turned(m, x, z, [[h - 0.03, r], [h + 0.08, r * 0.94], [h + 0.18, r * 0.6], [h + 0.22, 0]], c, 12); } },
  wool: (m) => { for (let i = 0; i < 14; i++) m.crown(0.3 * Math.sin(i * 2.4) * Math.sqrt((i + 1) / 14), 0.2 + 0.2 * ((i * 3) % 4) * 0.5, 0.3 * Math.cos(i * 2.4) * Math.sqrt((i + 1) / 14), 0.2, i % 2 ? '#fffaf0' : '#f0e8da'); m.branch([-0.5, 0.36, 0.05], [0.5, 0.36, 0.05], 0.018, 0.018, '#d2333a'); },
  yakButter: (m) => block(m, '#ffe28a', '#fff0b4'),
  // --- mills
  wheatFlour: (m) => flour(m, '#fbf3df', '#e5b03a'),
  maizeFlour: (m) => flour(m, '#ffe08a', '#ffc02e'),
  riceFlour: (m) => flour(m, '#ffffff', '#efe3b8'),
  milletFlour: (m) => flour(m, '#b98a74', '#8f4a2c'),
  buckwheatFlour: (m) => flour(m, '#cfc4b4', '#6f5a48'),
  appleJuice: (m) => glass(m, '#f2b23a', '#ffd98a', '#58a83a', '#e0301f'),
  carrotJuice: (m) => glass(m, '#ff8a2a', '#ffb066', '#58a83a', '#f9862a'),
  orangeJuice: (m) => glass(m, '#ffa51e', '#ffcf6a', '#ff5d78', '#ff9414'),
  caneJuice: (m) => glass(m, '#cfd96a', '#eef2b4', '#3f8a34', '#ffe03a'),
  pomegranateJuice: (m) => glass(m, '#c8283c', '#ee7a88', '#ffc647', '#c8283c'),
  curd: (m) => pot(m, 0, 0, 0, 0.45, '#b8653a', '#fffdf6'),
  jujuDhau: (m) => { pot(m, 0, 0, 0, 0.47, '#8f4426', '#ffe9b8'); for (let i = 0; i < 6; i++) m.crown(0.2 * Math.sin(i), 0.6, 0.2 * Math.cos(i), 0.04, i % 2 ? '#7fb83f' : '#d9a43a'); },
  paneer: (m) => { plate(m, 0.55); for (let i = 0; i < 9; i++) m.box(-0.24 + (i % 3) * 0.23, 0.06 + (i > 5 ? 0.17 : 0), -0.14 + Math.floor((i % 6) / 3) * 0.26, 0.19, 0.17, 0.19, '#fffaf0', '#ffffff'); leaf(m, 0.3, 0.07, 0.3, 0.5, 0.22, 0.08, 0.04); },
  ghee: (m) => { turned(m, 0, 0, [[0, 0.3], [0.06, 0.34], [0.55, 0.34], [0.6, 0.31]], '#ffcf3a', 14); turned(m, 0, 0, [[0.6, 0.35], [0.76, 0.35], [0.78, 0.1]], '#3f8a34', 14); m.box(0, 0.16, 0.33, 0.36, 0.28, 0.03, cream); m.crown(0, 0.3, 0.35, 0.07, gold); },
  chhurpi: (m) => { m.branch([0, 0.95, 0], [0, 0.05, 0], 0.014, 0.014, '#b98a4a'); for (let i = 0; i < 5; i++) m.box(0.02 * (i % 2), 0.02 + i * 0.18, 0, 0.3, 0.15, 0.3, i % 2 ? '#e8c98a' : '#f3dca6', '#f9e8bf'); },
  mustardOil: (m) => bottle(m, '#f0b420'),
  soyOil: (m) => bottle(m, '#f7e08a', '#3f8a34'),
  walnutOil: (m) => bottle(m, '#a8702c', '#5b3320'),
  chiura: (m) => { bowl(m, 0.5, '#8a5230', '#fff8e4'); for (let i = 0; i < 40; i++) m.crown(0.4 * Math.sin(i * 2.4) * Math.sqrt((i + 1) / 40), 0.46 - 0.003 * i, 0.4 * Math.cos(i * 2.4) * Math.sqrt((i + 1) / 40), 0.055, i % 3 ? '#fffaf0' : '#f0e4c4'); },
  bhuja: (m) => { turned(m, 0, 0, [[0, 0.03], [0.62, 0.32]], '#e9d9a8', 10); turned(m, 0, 0, [[0.3, 0.17], [0.42, 0.23]], '#d2333a', 10); for (let i = 0; i < 26; i++) m.crown(0.28 * Math.sin(i * 2.4) * Math.sqrt((i + 1) / 26), 0.72 - 0.004 * i, 0.28 * Math.cos(i * 2.4) * Math.sqrt((i + 1) / 26), 0.07, i % 4 ? '#fffdf4' : '#ffe9a0'); },
  sugar: (m) => { sack(m, -0.08, -0.1, '#ffffff', 1.4, 0, '#ffffff'); m.box(-0.08, 0.2, 0.2, 0.34, 0.24, 0.04, '#3f7fc0'); for (let i = 0; i < 4; i++) m.box(0.14 + (i % 2) * 0.19, 0 + (i > 2 ? 0.16 : 0), 0.3 - Math.floor(i / 2) * 0.05, 0.16, 0.15, 0.16, '#ffffff', '#f3f8fb'); },
  chaku: (m) => { plate(m, 0.52, '#8dba45'); turned(m, 0, 0, [[0.06, 0.34], [0.2, 0.36], [0.28, 0.26]], '#6b3418', 14); for (let i = 0; i < 9; i++) m.crown(0.24 * Math.sin(i * 2.4), 0.29, 0.24 * Math.cos(i * 2.4), 0.045, i % 2 ? '#fff3d0' : '#e8c07a'); },
  yarn: (m) => { for (const [x, z, c] of [[-0.24, 0.1, '#d2333a'], [0.26, 0.08, '#2a62b8'], [0, -0.22, '#ffc647']] as const) { m.crown(x, 0.26, z, 0.27, c); for (let i = 0; i < 5; i++) hoop(at(m, x, 0.24, z, i * 0.6), 0, 0, 0, 0.275, 0.03, 0.03, '#ffffff', 12); } },
  topi: (m) => { turned(m, 0, 0, [[0, 0.44], [0.3, 0.42]], (i) => ['#d2333a', '#1f2430', '#f3e3c0', '#e8762e'][i % 4], 20); turned(m, 0, 0, [[0.3, 0.42], [0.56, 0.2], [0.5, 0.02]], (i) => ['#f3e3c0', '#d2333a', '#1f2430', '#e8762e'][i % 4], 20); for (let i = 0; i < 12; i++) m.box(0.43 * Math.sin(i * 0.5236), 0.1, 0.43 * Math.cos(i * 0.5236), 0.07, 0.09, 0.07, i % 2 ? '#ffffff' : gold); },
  shawl: (m) => { for (let i = 0; i < 4; i++) m.box(0.02 * (i % 2), i * 0.12, 0, 0.86 - i * 0.02, 0.11, 0.62, ['#8f1f3c', '#a8284a'][i % 2], '#b8345a'); for (let i = 0; i < 9; i++) m.box(-0.38 + i * 0.095, 0.36, 0.31, 0.05, 0.12, 0.03, i % 2 ? gold : '#ffffff'); for (let i = 0; i < 12; i++) m.box(-0.4 + i * 0.073, -0.02 + 0.02, 0.36, 0.02, 0.1, 0.02, gold); },
  // --- achar
  tomatoAchar: (m) => jar(m, '#e0432a', '#f4714a'),
  gundruk: (m) => { bowl(m, 0.5, '#8a5230', '#6b6a2c'); for (let i = 0; i < 18; i++) leaf(m, 0.2 * Math.sin(i * 2.4), 0.38, 0.2 * Math.cos(i * 2.4), i * 1.7, 0.24, 0.06, 0.07, ['#7a7a30', '#5c5c24', '#94883a'][i % 3]); },
  mulaAchar: (m) => jar(m, '#f0c25a', '#fff6e4', '#58a83a'),
  aluAchar: (m) => { bowl(m, 0.5, '#3f7093', '#f0b83a'); for (let i = 0; i < 12; i++) m.box(0.32 * Math.sin(i * 2.4) * Math.sqrt((i + 1) / 12), 0.36, 0.32 * Math.cos(i * 2.4) * Math.sqrt((i + 1) / 12), 0.13, 0.12, 0.13, i % 3 ? '#ffd36a' : '#f7bf44'); for (let i = 0; i < 7; i++) m.crown(0.3 * Math.sin(i * 1.7), 0.5, 0.3 * Math.cos(i * 1.7), 0.03, i % 2 ? '#d2333a' : leafGreen); },
  lapsiAchar: (m) => jar(m, '#8a4a1c', '#c98a3a', '#ffc647'),
  akabareAchar: (m) => jar(m, '#f0a02c', '#e0201a', '#8f2c22'),
  // --- momo
  vegMomo: (m) => momo(m, '#e8602a'),
  paneerMomo: (m) => { momo(m, '#58a83a'); for (let i = 0; i < 4; i++) m.box(-0.36 + i * 0.06, 0.08, 0.42, 0.06, 0.06, 0.06, '#ffffff'); },
  jholMomo: (m) => momo(m, '', '#e8842c'),
  mushroomMomo: (m) => { momo(m, '#6b3a1c'); for (const x of [-0.46, -0.36]) { turned(m, x, 0.36, [[0.05, 0.03], [0.14, 0.03]], '#fbf1dc', 7); turned(m, x, 0.36, [[0.13, 0.09], [0.19, 0.05], [0.2, 0]], '#b0743f', 8); } },
  chilliMomo: (m) => { plate(m, 0.55); for (let i = 0; i < 8; i++) m.crown(0.3 * Math.sin(i * 2.4) * Math.sqrt((i + 1) / 8), 0.17 + 0.03 * (i % 2), 0.3 * Math.cos(i * 2.4) * Math.sqrt((i + 1) / 8), 0.16, i % 2 ? '#d9481e' : '#e8662c'); for (let i = 0; i < 12; i++) m.box(0.36 * Math.sin(i * 1.9), 0.2, 0.36 * Math.cos(i * 1.9), 0.09, 0.05, 0.06, ['#58a83a', '#e0201a', '#ffc02e'][i % 3]); },
  // --- tea
  milkTea: (m) => cup(m, '#c98a4e'),
  lemonTea: (m) => { glass(m, '#d9862c', '#f0b04a', '#ffffff', '#ffe03a'); },
  gingerTea: (m) => { cup(m, '#b9743a', '#3f7093'); m.crown(-0.42, 0.09, 0.22, 0.11, '#d9aa62'); m.crown(-0.5, 0.13, 0.12, 0.07, '#d9aa62'); },
  coffeeCup: (m) => { cup(m, '#4a2a18', '#ffffff'); for (let i = 0; i < 4; i++) m.crown(-0.4 + i * 0.09, 0.05, 0.36, 0.05, '#4a2a18'); },
  butterTea: (m) => { bowl(m, 0.42, '#8f2c22', '#f0c890'); m.box(0, 0.33, 0, 0.16, 0.06, 0.14, '#fff0b4'); for (let i = 0; i < 3; i++) m.crown(0.05 * Math.sin(i * 2), 0.55 + i * 0.15, 0, 0.07 + i * 0.02, '#f3f6f7'); },
  // --- kitchen
  parotha: (m) => flat(m, '#e5b061', '#a8682c', 3, [['#fff0b4', 0.07]]),
  dalBhat: (m) => thali(m, '#fffdf6', ['#f0a52c', '#4f9430', '#d9432a']),
  friedRice: (m) => { bowl(m, 0.52, '#2a62b8', '#f0c25a', ['#58a83a', '#f9862a', '#58a83a', '#fff3c8', '#f9862a', '#58a83a']); turned(m, 0, 0, [[0.4, 0.2], [0.43, 0.17]], '#ffffff', 10); m.crown(0, 0.46, 0, 0.08, '#ffb52e'); },
  kheer: (m) => bowl(m, 0.5, '#e0a83c', '#fff6e4', ['#7fb83f', '#d9a43a', '#c98f55', '#7fb83f', '#e8762e', '#d9a43a']),
  dhindo: (m) => thali(m, '#6b4030', ['#7a7a30', '#f0a52c', '#ffd98a']),
  kwati: (m) => bowl(m, 0.52, '#8a5230', '#a8602c', ['#6cb33f', '#e8743a', '#f0dba4', '#7a3a2c', '#6cb33f', '#f0dba4', '#c23a2c', '#a4dc5c', '#f0dba4']),
  // --- sweets
  sel: (m) => rings(m, '#d9852c', '#b8621c'),
  malpuwa: (m) => flat(m, '#d98a34', '#f0b45a', 4, [['#ffffff', 0.04], ['#7fb83f', 0.04]]),
  jeri: (m) => { plate(m, 0.55); for (let k = 0; k < 3; k++) { const q = at(m, (k - 1) * 0.2, 0.09 + (k === 1 ? 0.09 : 0), (k % 2) * 0.12 - 0.04, k); for (let i = 0; i < 22; i++) { const p = (j: number): V => [(0.05 + j * 0.0095) * Math.sin(j * 0.72), 0.03, (0.05 + j * 0.0095) * Math.cos(j * 0.72)]; q.branch(p(i), p(i + 1), 0.035, 0.035, i % 5 ? '#ff9a14' : '#ffc04a'); } } },
  honeySel: (m) => { rings(m, '#e8a03a', '#c97a22'); m.crown(0, 0.46, 0, 0.13, '#ffbd38'); for (let i = 0; i < 6; i++) m.branch([0.24 * Math.sin(i), 0.44, 0.24 * Math.cos(i)], [0.3 * Math.sin(i), 0.2, 0.3 * Math.cos(i)], 0.04, 0.02, '#ffbd38'); },
  // --- cold
  sweetLassi: (m) => glass(m, '#fffaf0', '#ffffff', '#ff5d78', '#7fb83f'),
  mangoLassi: (m) => glass(m, '#ffb42a', '#ffe0a0', '#58a83a', '#ffc23a'),
  kulfi: (m) => { for (const [i, c] of ['#f3dca6', '#b8d98a', '#ffc7d4'].entries()) { const x = (i - 1) * 0.34; turned(m, x, 0, [[0.3, 0.07], [0.34, 0.14], [0.85, 0.1], [0.95, 0.03]], c, 10); m.branch([x, 0.32, 0], [x, 0, 0], 0.025, 0.025, '#e0b97a'); for (let k = 0; k < 5; k++) m.crown(x + 0.11 * Math.sin(k * 2.4), 0.44 + k * 0.08, 0.11 * Math.cos(k * 2.4), 0.022, '#8a6a34'); } },
  strawberryIce: (m) => { turned(m, 0, 0, [[0, 0.02], [0.5, 0.24]], (i) => (i % 2 ? '#d99a4a' : '#e8b061'), 12); m.crown(-0.1, 0.62, 0, 0.21, '#ff8fa8'); m.crown(0.12, 0.62, 0.03, 0.2, '#ffd1dc'); m.crown(0, 0.84, 0, 0.19, '#ff6f8f'); turned(m, 0, 0, [[0.92, 0.09], [1.03, 0.07], [1.08, 0]], '#ee2b45', 8); },
  // --- noodles
  vegChowmein: (m) => noodles(m, '#e3ae3f', ['#58a83a', '#f9862a', '#a9d35f', '#58a83a', '#f9862a']),
  eggChowmein: (m) => noodles(m, '#e3ae3f', ['#ffffff', '#ffc02e', '#ffffff', '#58a83a', '#ffc02e'], '#2a62b8'),
  thukpa: (m) => noodles(m, '#d9742c', ['#2f7a2f', '#ffffff', '#d2333a', '#2f7a2f', '#ffffff'], '#1f2430'),
  frenchFries: (m) => { m.quad([-0.3, 0, 0.16], [0.3, 0, 0.16], [0.38, 0.55, 0.2], [-0.38, 0.55, 0.2], '#d2333a'); m.box(0, 0, 0, 0.6, 0.5, 0.3, '#b8262e'); m.box(0, 0.2, 0.18, 0.3, 0.16, 0.03, gold); for (let i = 0; i < 15; i++) { const x = -0.28 + (i % 8) * 0.08; m.branch([x, 0.3, i < 8 ? 0.06 : -0.06], [x * 1.25, 0.78 + 0.1 * Math.sin(i * 2.3), i < 8 ? 0.08 : -0.08], 0.042, 0.042, i % 2 ? '#ffd24a' : '#f7bf34'); } },
  // --- bakery
  bread: (m) => { m.box(0, 0, 0, 0.95, 0.42, 0.42, '#d99a4a'); m.branch([-0.475, 0.42, 0], [0.475, 0.42, 0], 0.25, 0.25, '#c2803a'); for (let i = 0; i < 4; i++) m.branch([-0.3 + i * 0.2, 0.66, -0.12], [-0.2 + i * 0.2, 0.66, 0.12], 0.028, 0.028, '#f0cf94'); m.box(0.48, 0.02, 0, 0.02, 0.4, 0.38, '#fbe6bc'); },
  butterRoti: (m) => flat(m, '#efcf94', '#b8803a', 5, [['#fff0b4', 0.1]]),
  cheeseToast: (m) => { plate(m, 0.55); for (const s of [-1, 1]) { const q = at(m, s * 0.17, 0.06 + (s > 0 ? 0.09 : 0), 0.02 * s, s * 0.3); q.box(0, 0, 0, 0.46, 0.09, 0.5, '#c9853c', '#fff0b0'); q.box(0, 0.09, 0, 0.4, 0.035, 0.44, '#ffc93c'); for (let i = 0; i < 4; i++) q.branch([-0.15 + i * 0.1, 0.1, 0.22], [-0.15 + i * 0.1, 0.02, 0.27], 0.03, 0.02, '#ffc93c'); } },
  carrotCake: (m) => { turned(m, 0, 0, [[0, 0.52], [0.04, 0.55]], '#eef4f7', 18); turned(m, 0, 0, [[0.04, 0.42], [0.24, 0.42]], '#c9793a', 18); turned(m, 0, 0, [[0.24, 0.43], [0.3, 0.43]], '#fffaf0', 18); turned(m, 0, 0, [[0.3, 0.42], [0.5, 0.42]], '#c9793a', 18); turned(m, 0, 0, [[0.5, 0.44], [0.58, 0.43], [0.6, 0.05]], '#fffaf0', 18); for (let i = 0; i < 7; i++) { const a = i * 0.898; m.branch([0.31 * Math.sin(a), 0.72, 0.31 * Math.cos(a)], [0.31 * Math.sin(a), 0.58, 0.31 * Math.cos(a)], 0.055, 0.015, '#f9862a'); m.crown(0.31 * Math.sin(a), 0.75, 0.31 * Math.cos(a), 0.045, leafGreen); } },
  // --- pizza
  margherita: (m) => pizza(m, ['#e0301f', '#fff8e4', '#e0301f', leafGreen, '#fff8e4', '#e0301f', '#fff8e4', leafGreen, '#e0301f', '#fff8e4', leafGreen, '#e0301f']),
  mushroomPizza: (m) => pizza(m, ['#c9a47a', '#8a5a34', '#fff8e4', '#c9a47a', '#8a5a34', leafGreen, '#c9a47a', '#fff8e4', '#8a5a34', '#c9a47a']),
  himalPizza: (m) => pizza(m, ['#2f7a2f', '#fff0b4', '#e0301f', '#2f7a2f', '#fff0b4', '#2f7a2f', '#e0301f', '#fff0b4', '#2f7a2f', '#fff0b4'], '#8a6448'),
  // --- newari
  bara: (m) => flat(m, '#c98a34', '#8a5a1e', 3, [['#fff3c8', 0.09], [leafGreen, 0.03]]),
  chatamari: (m) => flat(m, '#fbf1dc', '#e8d3a4', 1, [['#ffb52e', 0.1], ['#e0301f', 0.06], [leafGreen, 0.05], ['#e0301f', 0.06], [leafGreen, 0.05]]),
  yomari: (m) => { plate(m, 0.56, '#8dba45'); for (const [x, z, a] of [[-0.22, 0.1, 0.4], [0.24, 0.08, -0.4], [0, -0.22, 0]] as const) { const q = at(m, x, 0.06, z, a); turned(q, 0, 0, [[0, 0.1], [0.1, 0.17], [0.24, 0.13], [0.38, 0.05], [0.46, 0.012]], '#fffaf0', 10); for (const s of [-1, 1]) q.branch([s * 0.02, 0.44, 0], [s * 0.05, 0.52, 0], 0.02, 0.008, '#fffaf0'); } },
  samayBaji: (m) => { turned(m, 0, 0, [[0, 0.56], [0.05, 0.6]], '#4f9430', 18); turned(m, 0, 0, [[0.05, 0.22], [0.16, 0.14], [0.2, 0.03]], '#fffaf0', 12); const sides = ['#6b3418', '#f0b83a', '#e8dcb0', '#c23a2c', '#4f9430', '#f0a52c']; sides.forEach((c, i) => turned(m, 0.4 * Math.sin((i * PI) / 3), 0.4 * Math.cos((i * PI) / 3), [[0.05, 0.13], [0.12, 0.09], [0.15, 0.02]], c, 9)); turned(at(m, 0.4 * Math.sin(1), 0.12, 0.4 * Math.cos(1)), 0, 0, [[0, 0.07], [0.08, 0.09], [0.16, 0.03]], '#ffffff', 8); },
  // --- burgers
  vegBurger: (m) => burger(m, '#a8682c', '#ffc93c'),
  eggBurger: (m) => burger(m, '#fff3dd', '#ffb52e'),
  buffaloCheese: (m) => burger(m, '#6b3a1c', '#fff0b4'),
  // --- the signs over things that want something
  waterDrop: (m) => { turned(m, 0, 0, [[0, 0.05], [0.1, 0.26], [0.3, 0.33], [0.52, 0.24], [0.75, 0.09], [0.95, 0]], (i) => (i === 1 ? '#dff6ff' : '#34a8e0'), 12); },
  hungry: (m) => { pot(m, 0, 0, 0, 0.36, '#c98f55'); for (let i = 0; i < 12; i++) m.branch([0.1 * Math.sin(i * 2.4), 0.3, 0.1 * Math.cos(i * 2.4)], [0.34 * Math.sin(i * 2.4), 0.86, 0.34 * Math.cos(i * 2.4)], 0.03, 0.02, i % 2 ? straw : '#8dba45'); },
  bucket: (m) => { barrel(m, 0, 0, 0.34, 0.6, 0, '#4db7e0'); hoop(m, 0, 0.6, 0, 0.32, 0.03, 0.03, darkWood, 14); },
};
export const hasGoodsMesh = (id: string) => Object.hasOwn(dishes, id);
/** Draw a small model into another one, for counters and carts. */
export function putGood(m: VillageMesh, id: string, x: number, y: number, z: number, scale = 0.3, yaw = 0) {
  dishes[id]?.(at(m, x, y, z, yaw, scale));
}
export function goodsMesh(id: string) {
  const m = villageMesh();
  dishes[id](m);
  return m.vertices();
}
