// Animal homes: a shelter at the back, a fenced yard in front, a trough and something of its own.
// The animals themselves are drawn by the renderer so that they can walk about.
import { tile } from './grid';
import { homes, type HomeId } from './homes';
import { at, barrel, bush, crate, cream, darkStone, darkWood, gable, gold, paleWood, stone, straw, turned, villageMesh, wood, type VillageMesh } from './shapes';

const PI = Math.PI;
const water = '#4db7e0';
const mud = '#c99a58';

function yard(m: VillageMesh, w: number, d: number, ground: string, rail: string, cap: string) {
  m.box(0, -0.02, 0, w, 0.05, d, ground);
  for (let i = 0; i < 16; i++) m.crown(((i * 0.618) % 1) * (w - 0.6) - w / 2 + 0.3, 0.02, ((i * 0.382) % 1) * (d - 0.6) - d / 2 + 0.3, 0.07 + 0.03 * (i % 3), i % 2 ? straw : '#b98a48');
  const post = (x: number, z: number) => {
    m.box(x, 0, z, 0.12, 0.62, 0.12, rail);
    m.box(x, 0.6, z, 0.16, 0.06, 0.16, cap);
  };
  const [r, f] = [w / 2 - 0.1, d / 2 - 0.1];
  const nx = Math.round(w / 0.9),
    nz = Math.round(d / 0.9);
  for (let i = 0; i <= nx; i++) {
    const x = -r + (2 * r * i) / nx;
    // A gap in the middle of the front for the gate.
    if (Math.abs(x) > 0.3 || nx % 2) post(x, f);
    post(x, -f);
  }
  for (let i = 1; i < nz; i++) for (const s of [-1, 1]) post(s * r, -f + (2 * f * i) / nz);
  for (const y of [0.22, 0.44]) {
    m.box(0, y, -f, 2 * r, 0.07, 0.06, rail, cap);
    for (const s of [-1, 1]) {
      m.box(s * r, y, 0, 0.06, 0.07, 2 * f, rail, cap);
      m.box((s * (r + 0.42)) / 2, y, f, r - 0.42, 0.07, 0.06, rail, cap);
    }
  }
  for (const s of [-1, 1]) post(s * 0.42, f);
  // The gate, standing open.
  const g = at(m, 0.42, 0, f, -1.1);
  for (const y of [0.18, 0.44]) g.box(-0.38, y, 0, 0.74, 0.07, 0.05, cap);
  g.branch([-0.72, 0.2, 0], [-0.05, 0.48, 0], 0.03, 0.03, cap);
}
function trough(m: VillageMesh, x: number, z: number, w: number, fill: string, yaw = 0) {
  const q = at(m, x, 0, z, yaw);
  q.box(0, 0.06, 0, w, 0.24, 0.36, wood, fill);
  for (const s of [-1, 1]) {
    q.box(0, 0.06, s * 0.2, w + 0.06, 0.3, 0.05, paleWood);
    q.box((s * w) / 2, 0, 0, 0.07, 0.36, 0.44, darkWood);
  }
}
function hay(m: VillageMesh, x: number, z: number, r = 0.3) {
  for (let i = 0; i < 7; i++) m.crown(x + r * 0.6 * Math.sin(i * 2.4), r * (0.3 + 0.12 * i * 0.6), z + r * 0.6 * Math.cos(i * 2.4), r * 0.55, i % 2 ? straw : gold);
}
/** An open-fronted shed. */
function shed(m: VillageMesh, x: number, z: number, w: number, d: number, h: number, wall: string, roof: string[], trim = darkWood) {
  m.box(x, 0, z - d / 2 + 0.06, w, h, 0.12, wall);
  for (const s of [-1, 1]) {
    m.box(x + s * (w / 2 - 0.06), 0, z, 0.12, h, d, wall);
    m.box(x + s * (w / 2 - 0.06), 0, z + d / 2, 0.14, h, 0.14, trim);
  }
  for (let i = 0; i < Math.round(w / 0.3); i++) m.box(x - w / 2 + 0.15 + i * 0.3, 0.05, z - d / 2 + 0.13, 0.02, h - 0.1, 0.02, trim);
  gable(m, x, h, z, w + 0.4, d + 0.5, 0.62, roof, wall);
}
const tiles = ['#8d3f2c', '#a14c34', '#93432f'];
const thatch = ['#c79a3f', '#d6aa4b', '#c08f38'];
const tin = ['#5f9a8c', '#6aa898', '#5f9a8c'];

const models: Record<HomeId, (m: VillageMesh, w: number, d: number) => void> = {
  coop(m, w, d) {
    yard(m, w, d, '#e2bd72', '#a9683a', '#e2b57c');
    // A little house on legs with a ladder.
    for (const x of [-0.5, 0.5]) for (const z of [-1.35, -0.6]) m.box(x, 0, z, 0.1, 0.4, 0.1, darkWood);
    m.box(0, 0.4, -0.97, 1.35, 0.78, 0.95, '#d2483a');
    for (let i = 0; i < 6; i++) m.box(-0.56 + i * 0.225, 0.42, -0.485, 0.02, 0.74, 0.02, '#a8332a');
    m.box(0, 0.46, -0.48, 0.36, 0.46, 0.04, '#2b1a12');
    m.box(0, 0.42, -0.45, 0.5, 0.05, 0.12, cream);
    for (const s of [-1, 1]) m.box(s * 0.46, 0.68, -0.47, 0.24, 0.22, 0.05, cream), m.box(s * 0.46, 0.71, -0.45, 0.17, 0.16, 0.04, '#3a4a55');
    gable(m, 0, 1.18, -0.97, 1.75, 1.45, 0.52, thatch, '#d2483a');
    m.quad([-0.17, 0.02, 0.12], [0.17, 0.02, 0.12], [0.17, 0.44, -0.44], [-0.17, 0.44, -0.44], paleWood);
    for (let i = 0; i < 4; i++) m.box(0, 0.08 + i * 0.1, 0.03 - i * 0.135, 0.34, 0.03, 0.03, darkWood);
    trough(m, 1.05, 0.35, 0.8, '#ffc93c', PI / 2);
    turned(m, -1.1, -0.9, [[0, 0.32], [0.16, 0.36]], (i) => (i % 2 ? straw : '#b98232'), 10);
    for (let i = 0; i < 3; i++) m.crown(-1.1 + 0.12 * Math.sin(i * 2.1), 0.2, -0.9 + 0.12 * Math.cos(i * 2.1), 0.09, '#fff3dd');
    turned(m, 0.05, -0.97, [[1.68, 0.02], [1.98, 0.02]], darkWood, 6);
    m.box(0.05, 1.96, -0.97, 0.34, 0.16, 0.03, gold);
  },
  cowshed(m, w, d) {
    yard(m, w, d, mud, '#8a5632', '#c98f55');
    shed(m, 0, -0.95, 3.3, 1.35, 1.5, '#b0754a', tin);
    hay(m, -1.1, -1.05, 0.42);
    hay(m, 1.05, -1.1, 0.36);
    trough(m, 0, -0.35, 1.3, '#7fb83f');
    trough(m, 1.75, 0.6, 0.9, water, PI / 2);
    barrel(m, -1.95, 1.2, 0.2, 0.42);
    m.branch([1.2, 1.1, -0.25], [1.2, 0.96, -0.25], 0.09, 0.06, gold);
  },
  goatshed(m, w, d) {
    yard(m, w, d, '#cfa766', '#8a5632', '#c98f55');
    // A raised hut goats can climb.
    for (const x of [-0.7, 0.7]) for (const z of [-1.35, -0.55]) m.box(x, 0, z, 0.12, 0.5, 0.12, darkWood);
    m.box(0, 0.48, -0.95, 1.8, 0.09, 1.15, paleWood);
    shed(at(m, 0, 0.55, 0), 0, -1, 1.7, 0.95, 0.95, '#9a7a4a', thatch);
    m.quad([0.35, 0.02, 0.55], [0.8, 0.02, 0.55], [0.8, 0.56, -0.4], [0.35, 0.56, -0.4], paleWood);
    for (let i = 0; i < 6; i++) m.box(0.575, 0.08 + i * 0.09, 0.43 - i * 0.158, 0.45, 0.03, 0.04, darkWood);
    for (const [x, z, r] of [[-1, 0.2, 0.34], [-1.15, 0.6, 0.24], [-0.7, 0.05, 0.22]]) m.crown(x, r * 0.5, z, r, x < -1.1 ? darkStone : stone);
    trough(m, 0.1, 1.12, 0.9, '#7fb83f');
  },
  duckpond(m, w, d) {
    yard(m, w, d, '#8fbf4a', '#c98f55', '#f0cf94');
    // A pond with reeds, and a small blue house.
    for (let i = 0; i < 18; i++) {
      const a = (i * PI) / 9;
      m.crown(0.15 + 1.12 * Math.cos(a), 0.05, 0.3 + 0.88 * Math.sin(a), 0.15 + 0.03 * (i % 3), i % 2 ? stone : darkStone);
      const b = ((i + 1) * PI) / 9;
      m.tri([0.15, 0.055, 0.3], [0.15 + 1.12 * Math.cos(b), 0.055, 0.3 + 0.88 * Math.sin(b)], [0.15 + 1.12 * Math.cos(a), 0.055, 0.3 + 0.88 * Math.sin(a)], i % 2 ? water : '#5cc0e6');
    }
    for (const [x, z] of [[-0.6, 0.65], [0.95, -0.1], [0.75, 0.85]]) for (let i = 0; i < 4; i++) {
      m.branch([x + i * 0.06, 0, z], [x + i * 0.07, 0.55 + 0.08 * (i % 2), z + 0.02 * i], 0.014, 0.01, '#5a8a2c');
      m.branch([x + i * 0.068, 0.45, z], [x + i * 0.07, 0.6 + 0.08 * (i % 2), z + 0.02 * i], 0.035, 0.035, '#7a4a2a');
    }
    m.box(-0.75, 0.1, -1.05, 1, 0.7, 0.75, '#4a94c0');
    m.box(-0.75, 0.1, -0.66, 0.36, 0.42, 0.04, '#1f2f3c');
    gable(m, -0.75, 0.8, -1.05, 1.3, 1.1, 0.42, tiles, '#4a94c0');
    for (const [x, z] of [[0.3, 0.5], [0.55, 0.25]]) turned(m, x, z, [[0.06, 0.16], [0.065, 0.02]], '#4f9430', 8), m.crown(x, 0.12, z, 0.07, '#ff8fc0');
  },
  beehives(m, w, d) {
    m.box(0, -0.02, 0, w - 0.1, 0.05, d - 0.1, '#8fbf4a');
    // Three hives: two log hives and a painted box, with flowers round them.
    m.box(-0.55, 0.03, -0.35, 0.62, 0.3, 0.55, darkWood);
    for (let k = 0; k < 3; k++) m.box(-0.55, 0.33 + k * 0.24, -0.35, 0.56 - (k === 2 ? 0.02 : 0), 0.22, 0.5, ['#ffc02e', '#fff1d3', '#5cc0e6'][k]);
    m.box(-0.55, 1.05, -0.35, 0.68, 0.08, 0.62, '#a14c34');
    m.box(-0.55, 0.38, -0.09, 0.24, 0.06, 0.02, '#2b1a12');
    for (const [x, z, y] of [[0.5, -0.45, 0.5], [0.42, 0.3, 0.42]] as const) {
      for (const s of [-1, 1]) m.box(x + s * 0.2, 0, z, 0.08, y - 0.15, 0.3, darkWood);
      m.branch([x - 0.42, y, z], [x + 0.42, y, z], 0.21, 0.21, '#b0743f');
      for (const s of [-1, 1]) m.branch([x + s * 0.42, y, z], [x + s * 0.44, y, z], 0.21, 0.02, '#e2b57c');
      m.quad([x - 0.5, y + 0.12, z + 0.26], [x + 0.5, y + 0.12, z + 0.26], [x + 0.5, y + 0.3, z], [x - 0.5, y + 0.3, z], straw);
      m.quad([x + 0.5, y + 0.12, z - 0.26], [x - 0.5, y + 0.12, z - 0.26], [x - 0.5, y + 0.3, z], [x + 0.5, y + 0.3, z], '#c79a3f');
      m.crown(x, y, z + 0.2, 0.05, '#2b1a12');
    }
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        [x, z] = [0.95 * Math.cos(a), 0.95 * Math.sin(a) * 0.95];
      m.branch([x, 0, z], [x, 0.24, z], 0.014, 0.012, '#4f9430');
      m.crown(x, 0.28, z, 0.065, ['#ffd92e', '#ffffff', '#ff8fc0', '#b48ae8'][i % 4]);
    }
  },
  pigsty(m, w, d) {
    yard(m, w, d, '#b98650', '#a9683a', '#e2b57c');
    shed(m, -0.75, -0.95, 2.4, 1.3, 1.15, '#d98a7a', tiles, '#8f3f34');
    // Mud to roll in.
    for (const [r, y, c] of [[0.85, 0.035, '#7a4c2a'], [0.6, 0.045, '#5f3a20']] as const)
      for (let i = 0; i < 12; i++) {
        const p = (k: number): [number, number, number] => [0.95 + r * (1 + 0.12 * Math.sin(k * 2.1)) * Math.cos((k * PI) / 6), y, 0.45 + r * 0.72 * Math.sin((k * PI) / 6)];
        m.tri([0.95, y, 0.45], p((i + 1) % 12), p(i), c);
      }
    trough(m, -0.9, 0.35, 1.2, '#c79a5b');
    crate(m, 1.55, 0, -1.15, 0.62, 0.36, 0.46, '#c79a5b');
    hay(m, -0.9, -1.1, 0.3);
    m.branch([0.35, 0, -1.4], [0.35, 1.5, -1.4], 0.05, 0.04, darkWood);
    m.box(0.35, 1.3, -1.36, 0.55, 0.26, 0.04, '#ff9aa8');
  },
  buffaloshed(m, w, d) {
    yard(m, w, d, '#b58a55', '#6b4026', '#a9744a');
    shed(m, 0.3, -0.95, 3.2, 1.35, 1.55, '#a89a86', thatch);
    hay(m, -0.6, -1.05, 0.42);
    // A bathing pool, because buffalo want one.
    m.box(-1.5, 0, 0.55, 1.15, 0.2, 1.5, stone, water);
    for (const s of [-1, 1]) m.box(-1.5 + s * 0.6, 0, 0.55, 0.12, 0.28, 1.6, darkStone, stone);
    for (const s of [-1, 1]) m.box(-1.5, 0, 0.55 + s * 0.8, 1.3, 0.28, 0.12, darkStone, stone);
    trough(m, 0.9, -0.3, 1.4, '#7fb83f');
    // A straw rick on a pole.
    turned(m, 1.7, 1.05, [[0, 0.36], [0.5, 0.42], [0.95, 0.24], [1.2, 0.05]], (i) => (i % 2 ? straw : '#d6aa4b'), 10);
  },
  sheepfold(m, w, d) {
    yard(m, w, d, '#9cc454', darkStone, '#d6cdbc');
    for (let i = 0; i < 11; i++) for (const s of [-1, 1]) m.crown(-2 + i * 0.4, 0.14, s * (d / 2 - 0.12), 0.17, i % 2 ? stone : darkStone);
    shed(m, -0.6, -0.95, 2.6, 1.3, 1.2, '#d8d0c0', ['#4c5868', '#566374', '#4a5564'], '#6b4026');
    hay(m, 0.1, -1.05, 0.36);
    trough(m, -1, 0.2, 1.1, '#7fb83f');
    m.box(1.55, 0, -0.95, 0.8, 0.5, 0.55, straw, gold);
    m.box(1.5, 0.5, -0.95, 0.7, 0.42, 0.5, gold, '#ffe08a');
    bush(m, 1.8, 0.95, 0.2, '#ffffff');
  },
  yakshed(m, w, d) {
    yard(m, w, d, '#a9b46a', '#7a7266', '#c4bbaa');
    // Dry-stone walls, a flat turf roof and prayer flags.
    m.box(0, 0, -1.4, 3.6, 1.35, 1.4, stone);
    for (let y = 0; y < 4; y++) for (let i = 0; i < 8; i++) m.box(-1.6 + i * 0.44 + (y % 2) * 0.12, 0.03 + y * 0.32, -0.69, 0.38, 0.26, 0.03, ['#b8ae9d', '#978d7e', '#c4bbaa'][(i * 2 + y) % 3]);
    for (const x of [-0.85, 0.85]) m.box(x, 0, -0.68, 1, 1.05, 0.06, '#2b2420'), m.box(x, 1.02, -0.66, 1.15, 0.12, 0.12, darkWood);
    m.box(0, 1.35, -1.4, 3.9, 0.14, 1.75, darkWood, '#7fae4a');
    for (let i = 0; i < 9; i++) m.crown(-1.7 + i * 0.42, 1.53, -1.9 + 0.12 * (i % 3), 0.15, i % 3 ? stone : '#6b9a3c');
    for (const s of [-1, 1]) m.branch([s * 1.8, 1.4, -1.4], [s * 1.8, 2.6, -1.4], 0.04, 0.03, cream);
    const flags = ['#2a62b8', '#ffffff', '#d2333a', '#2f9b5c', '#ffc526'];
    for (let i = 0; i < 10; i++) {
      const p = (k: number, drop = 0): [number, number, number] => [-1.8 + k * 0.36, 2.55 - 0.35 * Math.sin((k * PI) / 10) - drop, -1.4];
      m.branch(p(i), p(i + 1), 0.01, 0.01, darkWood);
      m.quad(p(i + 0.12, 0.26), p(i + 0.86, 0.26), p(i + 0.86), p(i + 0.12), flags[i % 5]);
    }
    trough(m, -0.9, 0.1, 1.3, '#e8b4bd');
    for (const [x, z, r] of [[1.6, 0.2, 0.36], [1.85, 0.7, 0.24]]) m.crown(x, r * 0.45, z, r, darkStone);
    hay(m, 1.4, 1.4, 0.36);
  },
};
export function homeMesh(kind: HomeId) {
  const m = villageMesh(true);
  const [w, d] = homes[kind].size;
  models[kind](m, w * tile - 0.12, d * tile - 0.12);
  return m.vertices();
}
