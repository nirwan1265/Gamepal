// The house, barn, silo, water tank, well and order board, in all their styles.
import type { BuildingId } from './buildings';
import { at, barrel, base, brick, bush, crate, cream, darkStone, darkWood, door, gable, gold, hip, hoop, paleWood, sack, sign, stone, straw, tin, turned, villageMesh, windowPane, wood, type V, type VillageMesh } from './shapes';

const tiles = ['#8d3f2c', '#a14c34', '#93432f', '#a8543a', '#97472f'];
const slate = ['#4c5868', '#566374', '#4a5564', '#5b687a', '#505c6c'];
const thatch = ['#c79a3f', '#d6aa4b', '#c08f38', '#dcb457', '#c99d42'];

const houses: Record<string, (m: VillageMesh) => void> = {
  // White and ochre walls, a porch and a tiled roof.
  village(m) {
    base(m, 4.2, 3.9, 0.22);
    m.box(0, 0.22, -0.35, 3.7, 2.6, 2.7, '#f5e6c6');
    m.box(0, 0.22, -0.35, 3.74, 0.85, 2.74, '#b5533a');
    m.box(0, 1.05, -0.35, 3.78, 0.07, 2.78, darkWood);
    const front = 1.02;
    door(at(m, 0, 0.22, 0), 0, front, 0.78, 1.6);
    for (const s of [-1, 1]) {
      windowPane(m, s * 1.2, 1.3, front, 0.72, 0.8);
      m.box(s * 1.66, 0.22, 1.72, 0.13, 2.05, 0.13, wood);
      m.box(s * 0.72, 0.22, 1.72, 0.1, 2.05, 0.1, wood);
      m.box(s * 1.2, 0.72, 1.72, 0.85, 0.07, 0.07, wood);
      for (let i = 0; i < 4; i++) m.box(s * (0.86 + i * 0.22), 0.22, 1.72, 0.05, 0.52, 0.05, paleWood);
      bush(m, s * 1.6, 2, 0.24, '#ff8a2a');
    }
    m.quad([-2, 2.18, 1.98], [2, 2.18, 1.98], [2, 2.72, 0.9], [-2, 2.72, 0.9], '#a14c34');
    m.box(0, 2.12, 1.95, 4, 0.09, 0.09, darkWood);
    gable(m, 0, 2.8, -0.35, 4.3, 3.6, 1.35, tiles, '#f5e6c6');
    windowPane(at(m, 1.95, 0, -0.35, Math.PI / 2), 0, 3.05, 0, 0.55, 0.5);
    m.box(-1.1, 3.4, -0.9, 0.42, 1.2, 0.42, brick);
    m.box(-1.1, 4.55, -0.9, 0.54, 0.12, 0.54, darkStone);
    // Maize hung to dry under the eave.
    for (let i = 0; i < 7; i++) m.branch([-1.5 + i * 0.5, 2.1, 1.9], [-1.5 + i * 0.5, 1.82, 1.9], 0.05, 0.03, '#ffc23a');
    m.box(0, 0.05, 2, 0.95, 0.12, 0.34, stone);
  },
  // Three narrow floors of brick with carved windows and struts.
  newari(m) {
    base(m, 4.1, 3.9, 0.25, '#b9a68c');
    for (let f = 0; f < 3; f++) m.box(0, 0.25 + f * 1.42, -0.2, 3.5 - f * 0.06, 1.42, 2.9 - f * 0.06, f % 2 ? '#b0553a' : brick);
    const front = 1.26;
    for (let f = 1; f < 3; f++) m.box(0, 0.25 + f * 1.42 - 0.07, -0.2, 3.62, 0.13, 3.02, darkWood);
    for (let y = 0; y < 14; y++) m.box(0, 0.42 + y * 0.29, front - 0.01, 3.46, 0.02, 0.02, '#c67a5b');
    door(at(m, 0, 0.25, 0), 0, front, 0.7, 1.15, '#5b2f1c');
    for (const s of [-1, 1]) {
      m.box(s * 1.13, 0.25, front + 0.05, 0.9, 1.1, 0.1, darkWood);
      m.box(s * 1.13, 0.33, front + 0.09, 0.72, 0.9, 0.06, '#3a221a');
      windowPane(m, s * 1.12, 1.98, front, 0.6, 0.86, '#4a281a', '#6e4a2e');
    }
    // The carved middle window, wider than its frame.
    m.box(0, 1.92, front + 0.03, 1.05, 1, 0.12, '#4a281a');
    m.box(0, 1.84, front + 0.1, 1.35, 0.1, 0.3, darkWood);
    m.box(0, 2.88, front + 0.1, 1.45, 0.1, 0.3, darkWood);
    for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) m.box(-0.38 + i * 0.19, 2.02 + k * 0.2, front + 0.1, 0.07, 0.1, 0.05, '#8a5a34');
    for (let i = -2; i <= 2; i++) windowPane(m, i * 0.62, 3.3, front - 0.04, 0.52, 0.78, '#4a281a', '#503225');
    for (let i = -3; i <= 3; i++) m.branch([i * 0.52, 3.9, front - 0.02], [i * 0.52, 4.42, front + 0.55], 0.045, 0.045, i % 2 ? '#c8452d' : gold);
    gable(m, 0, 4.42, -0.2, 4.35, 4.3, 1.15, tiles, brick);
    turned(m, 0, -0.2, [[5.5, 0.13], [5.72, 0.17], [5.8, 0.05], [6.05, 0]], gold, 8);
    for (const s of [-1, 1]) bush(m, s * 1.65, 1.75, 0.26, '#ff4d5e');
  },
  // Thick stone, small bright windows, a flat roof with firewood and flags.
  sherpa(m) {
    base(m, 4.2, 3.9, 0.2);
    m.box(0, 0.2, -0.25, 3.8, 2.75, 3, '#d8d0c0');
    for (let y = 0; y < 8; y++) for (let i = 0; i < 9; i++) m.box(-1.7 + i * 0.42 + (y % 2) * 0.1, 0.26 + y * 0.34, 1.255, 0.36, 0.26, 0.03, ['#b8ae9d', '#a59b8a', '#c4bbaa', '#978d7e'][(i * 3 + y) % 4]);
    m.box(0, 1.62, 1.27, 3.72, 1.15, 0.05, '#f7f2e6');
    door(at(m, -1.05, 0.2, 0), 0, 1.29, 0.74, 1.3, '#2b6b8f', '#1d4761');
    for (let i = 0; i < 3; i++) {
      const x = -1.05 + i * 1.05;
      windowPane(m, x, 1.78, 1.28, 0.72, 0.72, ['#c8452d', '#2b6b8f', '#c8452d'][i], '#4a6170');
      m.box(x, 2.54, 1.34, 0.86, 0.12, 0.16, ['#2b6b8f', gold, '#2b6b8f'][i]);
    }
    windowPane(m, 0.75, 0.62, 1.28, 0.85, 0.66, '#2b6b8f', '#4a6170');
    m.box(0, 2.95, -0.25, 4.2, 0.16, 3.4, darkWood);
    m.box(0, 3.1, -0.25, 4.1, 0.14, 3.3, '#8f8778', '#a39a89');
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) for (let k = 0; k < 2; k++) m.branch([-1.7 + i * 0.48, 3.33 + k * 0.17, s * 1.45 - 0.28], [-1.32 + i * 0.48, 3.33 + k * 0.17, s * 1.45 - 0.28], 0.09, 0.09, i % 2 ? '#b47a48' : wood);
    for (const s of [-1, 1]) m.branch([s * 1.8, 3.2, -0.25], [s * 1.8, 4.9, -0.25], 0.045, 0.035, cream);
    const flags = ['#2a62b8', '#ffffff', '#d2333a', '#2f9b5c', '#ffc526'];
    for (let i = 0; i < 10; i++) {
      const p = (k: number, d = 0): V => [-1.8 + k * 0.36, 4.8 - 0.5 * Math.sin((k * PI) / 10) - d, -0.25];
      m.branch(p(i), p(i + 1), 0.012, 0.012, darkWood);
      m.quad(p(i + 0.1, 0.32), p(i + 0.85, 0.32), p(i + 0.85), p(i + 0.1), flags[i % 5]);
    }
    turned(m, 1.4, -1, [[3.24, 0.22], [3.9, 0.19]], '#5d6066', 8);
  },
  // A round mud house in ochre and white under deep thatch.
  thatched(m) {
    turned(m, 0, 0, [[0, 2], [0.22, 2]], darkStone, 16);
    turned(m, 0, 0, [[0.22, 1.62], [1.2, 1.6]], '#c8693c', 16);
    turned(m, 0, 0, [[1.2, 1.6], [2.35, 1.58]], '#f7ecd6', 16);
    turned(m, 0, 0, [[1.16, 1.64], [1.25, 1.64]], '#7c3a24', 16);
    turned(m, 0, 0, [[1.95, 2.25], [2.3, 1.95], [2.85, 1.4], [3.35, 0.85], [3.85, 0.22], [4.1, 0.05]], (i, k) => thatch[(i + k * 2) % 5], 18);
    turned(m, 0, 0, [[3.78, 0.32], [3.92, 0.3], [4.2, 0.06]], '#a87a2c', 10);
    door(at(m, 0, 0.22, 0), 0, 1.6, 0.74, 1.35, '#5b2f1c');
    for (const a of [-0.95, 0.95]) windowPane(at(m, 1.58 * Math.sin(a), 0, 1.58 * Math.cos(a), a), 0, 1.15, 0, 0.55, 0.6);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 2 * PI + 0.35;
      m.branch([1.92 * Math.sin(a), 0.2, 1.92 * Math.cos(a)], [1.96 * Math.sin(a), 2.2, 1.96 * Math.cos(a)], 0.06, 0.05, wood);
    }
    m.box(0, 0.02, 2.02, 0.95, 0.16, 0.36, stone);
    for (let i = 0; i < 5; i++) m.crown(-1.75 + i * 0.05, 2.75 - i * 0.02, 0.4 + i * 0.12, 0.15, '#ff9422');
    bush(m, 1.72, 1.35, 0.25, '#ffd23c');
  },
  // Glass, a roof garden and a water tank, like the new houses in Kathmandu.
  modern(m) {
    base(m, 4.2, 4, 0.16, '#d5d6d3');
    m.box(-0.35, 0.16, -0.45, 3.3, 1.75, 2.7, '#f4f4ef');
    m.box(0.3, 1.91, -0.2, 3.3, 1.8, 2.9, '#ffffff');
    m.box(0.3, 1.86, -0.2, 3.42, 0.12, 3.02, '#5d6970');
    m.box(0.3, 3.7, -0.2, 3.5, 0.16, 3.1, '#5d6970');
    m.box(-1.25, 0.16, 0.95, 1.35, 1.72, 0.12, '#b0744a');
    for (let i = 0; i < 6; i++) m.box(-1.8 + i * 0.22, 0.18, 1.02, 0.03, 1.66, 0.03, '#8f5a36');
    m.box(0.45, 0.24, 0.93, 1.5, 1.5, 0.06, '#36454f');
    m.box(0.45, 0.3, 0.96, 1.4, 1.38, 0.04, '#8fc6de');
    m.box(0.45, 0.24, 0.99, 0.05, 1.5, 0.03, '#36454f');
    m.box(0.8, 2.1, 1.27, 2.1, 1.35, 0.06, '#36454f');
    m.box(0.8, 2.16, 1.29, 2, 1.23, 0.05, '#9fd2e6');
    for (const x of [0.3, 1.3]) m.box(x, 2.1, 1.32, 0.05, 1.35, 0.03, '#36454f');
    m.box(-0.95, 2.02, 1.3, 1.05, 1.5, 0.05, '#e2703f');
    m.box(0.3, 1.95, 1.75, 3.2, 0.09, 0.9, '#e6e6e0');
    for (let i = 0; i <= 8; i++) m.box(-1.25 + i * 0.388, 2.04, 2.15, 0.03, 0.5, 0.03, '#5d6970');
    m.box(0.3, 2.52, 2.15, 3.2, 0.05, 0.05, '#5d6970');
    for (let i = 0; i < 5; i++) bush(at(m, -1 + i * 0.62, 3.84, 0.95), 0, 0, 0.22, ['#ff5d78', '#ffd23c'][i % 2]);
    turned(m, 1.35, -1, [[3.86, 0.42], [4.7, 0.42], [4.85, 0.2]], '#24282c', 12);
    for (let i = 0; i < 2; i++) m.quad([-0.9 + i * 0.75, 3.92, -0.5], [-0.25 + i * 0.75, 3.92, -0.5], [-0.25 + i * 0.75, 4.3, -1.25], [-0.9 + i * 0.75, 4.3, -1.25], i ? '#27406e' : '#2d4b80');
    m.box(-1.6, 1.98, -0.45, 0.8, 0.1, 2.7, '#7fae4a');
  },
  // A small white palace with columns, green shutters and a dome.
  darbar(m) {
    base(m, 4.4, 4.1, 0.3, '#e6dfd0');
    m.box(0, 0.3, -0.35, 3.9, 2.9, 2.9, '#fbf7ec');
    m.box(0, 1.72, -0.35, 4, 0.1, 3, '#e3d6b8');
    m.box(0, 3.2, -0.35, 4.2, 0.18, 3.2, '#e3d6b8');
    for (let i = 0; i <= 12; i++) m.box(-1.98 + i * 0.33, 3.38, 1.18, 0.12, 0.34, 0.12, '#fbf7ec');
    m.box(0, 3.7, 1.18, 4.1, 0.08, 0.16, '#fbf7ec');
    for (const s of [-1, 1]) {
      m.box(s * 1.98, 3.38, -0.35, 0.1, 0.36, 3.1, '#fbf7ec');
      for (const x of [0.52, 1.02]) turned(m, s * x, 1.62, [[0.3, 0.17], [0.4, 0.12], [2.9, 0.1], [3, 0.17], [3.06, 0.17]], '#ffffff', 10);
      for (const y of [0.62, 2])
        for (const x of [1.5]) {
          windowPane(m, s * x, y, 1.12, 0.5, 0.9, '#ffffff', '#5f7e86');
          for (const q of [-1, 1]) m.box(s * x + q * 0.34, y, 1.13, 0.17, 0.9, 0.06, '#3f7f5c');
        }
    }
    door(at(m, 0, 0.3, 0), 0, 1.12, 0.8, 1.3, '#2f6b4b', '#ffffff');
    windowPane(m, 0, 2, 1.12, 0.62, 0.9, '#ffffff', '#5f7e86');
    m.box(0, 3.06, 1.5, 2.6, 0.16, 0.9, '#e3d6b8');
    m.tri([-1.3, 3.22, 1.96], [1.3, 3.22, 1.96], [0, 3.95, 1.96], '#fbf7ec');
    m.quad([-1.35, 3.22, 2], [0, 3.99, 2], [0, 3.99, 1.1], [-1.35, 3.22, 1.1], '#e3d6b8');
    m.quad([0, 3.99, 2], [1.35, 3.22, 2], [1.35, 3.22, 1.1], [0, 3.99, 1.1], '#e3d6b8');
    turned(m, 0, 1.97, [[3.4, 0.01], [3.44, 0.01]], gold, 8);
    turned(m, 0, -0.5, [[3.38, 0.78], [3.85, 0.75], [4.25, 0.62], [4.6, 0.36], [4.75, 0.12], [4.95, 0.07], [5.3, 0]], (i, k) => (k > 3 ? gold : i % 2 ? '#4f9b78' : '#5cab87'), 14);
    m.box(0, 0.08, 2.02, 1.8, 0.14, 0.26, '#e6dfd0');
    for (const s of [-1, 1]) bush(m, s * 1.7, 1.8, 0.28, '#ff5d9e');
  },
};
const PI = Math.PI;

function barn(m: VillageMesh, [wall, trim, roof, foot]: [string, string, string[], string]) {
  base(m, 5.3, 4.2, 0.16);
  m.box(0, 0.16, -0.15, 4.7, 2.3, 3.3, wall);
  m.box(0, 0.16, -0.15, 4.76, 0.5, 3.36, foot);
  const front = 1.51;
  for (let i = 0; i < 15; i++) m.box(-2.2 + i * 0.314, 0.66, front, 0.03, 1.8, 0.03, foot);
  // Big crossed doors under a loft hatch.
  for (const s of [-1, 1]) {
    m.box(s * 0.56, 0.16, front + 0.03, 1.08, 1.9, 0.09, trim);
    m.box(s * 0.56, 0.26, front + 0.06, 0.9, 1.7, 0.08, wall);
    m.branch([s * 0.14, 0.3, front + 0.12], [s * 0.98, 1.92, front + 0.12], 0.05, 0.05, trim);
    m.branch([s * 0.98, 0.3, front + 0.12], [s * 0.14, 1.92, front + 0.12], 0.05, 0.05, trim);
    windowPane(m, s * 1.72, 1.05, front, 0.72, 0.72, trim);
    m.box(s * 2.33, 0.16, front, 0.12, 2.35, 0.12, trim);
  }
  m.box(0, 2.42, -0.15, 4.95, 0.12, 3.5, trim);
  // A barn roof: steep below, gentle above, open to the front.
  const rise: [number, number][] = [[2.62, 2.5], [1.72, 3.62], [0, 4.45]];
  for (const s of [-1, 1])
    for (let k = 0; k < 2; k++) {
      const [[x0, y0], [x1, y1]] = [rise[k], rise[k + 1]];
      for (let i = 0; i < 8; i++) {
        const z0 = -2 + i * 0.47,
          z1 = z0 + 0.47;
        const p = (x: number, y: number, z: number): V => [s * x, y, z];
        if (s > 0) m.quad(p(x0, y0, z1), p(x0, y0, z0), p(x1, y1, z0), p(x1, y1, z1), roof[(i + k) % roof.length]);
        else m.quad(p(x0, y0, z0), p(x0, y0, z1), p(x1, y1, z1), p(x1, y1, z0), roof[(i + k) % roof.length]);
      }
      m.branch([s * x0, y0, 1.76], [s * x1, y1, 1.76], 0.07, 0.07, trim);
    }
  for (const z of [front - 0.02, -1.8]) {
    m.quad([-2.35, 2.5, z], [2.35, 2.5, z], [1.55, 3.58, z], [-1.55, 3.58, z], wall);
    m.tri([-1.55, 3.58, z], [1.55, 3.58, z], [0, 4.38, z], wall);
  }
  m.box(0, 2.72, front + 0.03, 1, 0.95, 0.08, trim);
  m.box(0, 2.8, front + 0.06, 0.84, 0.8, 0.06, '#3a221a');
  for (let i = 0; i < 4; i++) m.crown(-0.3 + i * 0.2, 2.86, front + 0.12, 0.14, straw);
  m.box(0, 4.36, -0.12, 0.2, 0.14, 3.9, trim);
  crate(m, 2.2, 0.16, 1.75, 0.6, 0.36, 0.44, '#e8432e');
  sack(m, -2.1, 1.8, '#d9bd8a', 1, 0.16);
  sack(m, -1.72, 1.85, '#cfae78', 0.9, 0.16);
}
const barns: Record<string, [string, string, string[], string]> = {
  red: ['#c2402f', '#fff1d3', ['#6a4a3b', '#745342'], '#8f2c22'],
  blue: ['#5b93b8', '#ffffff', ['#3e5568', '#48617a'], '#3f7093'],
  stone: ['#c9bfae', '#6b4026', slate, '#8f8574'],
};

const silos: Record<string, (m: VillageMesh) => void> = {
  // A woven bamboo grain basket under thatch, on legs to keep the mice out.
  bhakari(m) {
    for (let i = 0; i < 6; i++) m.box(1.05 * Math.sin((i * PI) / 3), 0, 1.05 * Math.cos((i * PI) / 3), 0.2, 0.55, 0.2, darkStone);
    turned(m, 0, 0, [[0.5, 1.32], [0.64, 1.32]], wood, 14);
    for (let k = 0; k < 9; k++) turned(m, 0, 0, [[0.64 + k * 0.24, 1.2 + 0.05 * Math.sin(k * 0.5)], [0.88 + k * 0.24, 1.2 + 0.05 * Math.sin((k + 1) * 0.5)]], (i) => ((i + k) % 2 ? '#d8a957' : '#c08f3f'), 22);
    for (const y of [1.3, 2.2]) turned(m, 0, 0, [[y, 1.29], [y + 0.09, 1.29]], '#8a5a2a', 14);
    turned(m, 0, 0, [[2.62, 1.65], [2.95, 1.35], [3.45, 0.8], [3.95, 0.16], [4.15, 0]], (i, k) => thatch[(i + k * 2) % 5], 16);
    m.box(0, 1.35, 1.24, 0.6, 0.62, 0.1, darkWood);
    m.box(0, 1.4, 1.27, 0.48, 0.5, 0.1, '#eab33c');
    ladder(m, 0.85, 1.38, 2.4);
    for (let i = 0; i < 8; i++) m.crown(-0.35 + (i % 4) * 0.22, 0.12 + 0.12 * Math.floor(i / 4), 1.45, 0.17, straw);
  },
  red(m) {
    base(m, 2.6, 2.6);
    turned(m, 0, 0, [[0.12, 1.02], [3.7, 1.02]], (i) => (i % 2 ? '#c2402f' : '#cd4a38'), 18);
    for (const y of [0.7, 1.7, 2.7]) turned(m, 0, 0, [[y, 1.05], [y + 0.12, 1.05]], '#fff1d3', 18);
    turned(m, 0, 0, [[3.66, 1.25], [4.3, 0.55], [4.65, 0.05]], (i) => (i % 2 ? '#5b3a2d' : '#69463a'), 18);
    ladder(m, 0, 1.12, 3.5);
    crate(m, 1.05, 0.12, 0.85, 0.5, 0.32, 0.4, straw);
  },
  steel(m) {
    for (let i = 0; i < 6; i++) m.branch([0.85 * Math.sin((i * PI) / 3 + 0.5), 0, 0.85 * Math.cos((i * PI) / 3 + 0.5)], [0.85 * Math.sin((i * PI) / 3 + 0.5), 1.4, 0.85 * Math.cos((i * PI) / 3 + 0.5)], 0.055, 0.055, '#66727c');
    turned(m, 0, 0, [[0.55, 0.14], [1.35, 0.95], [1.42, 1], [3.6, 1], [4.15, 0.5], [4.3, 0.22], [4.45, 0.22]], (i, k) => (k === 2 ? (i % 2 ? '#b9c6cf' : '#aab8c2') : '#93a2ad'), 18);
    for (const y of [1.9, 2.5, 3.1]) turned(m, 0, 0, [[y, 1.02], [y + 0.05, 1.02]], '#7f8e99', 18);
    ladder(m, 0, 1.08, 3.5, '#e2703f');
    m.box(0.55, 2.35, 0.88, 0.5, 0.5, 0.05, gold);
    sack(m, 0.55, 1, '#d9bd8a', 0.9);
  },
  // Three small roofs, like a temple for rice.
  pagoda(m) {
    base(m, 2.7, 2.7, 0.3, '#b9a68c');
    m.box(0, 0.3, 0, 1.7, 1.5, 1.7, brick);
    door(at(m, 0, 0.3, 0), 0, 0.86, 0.6, 1, '#5b2f1c');
    for (const s of [-1, 1]) for (const t of [-1, 1]) m.box(s * 0.82, 0.3, t * 0.82, 0.13, 1.5, 0.13, darkWood);
    hip(m, 0, 1.78, 0, 2.7, 2.7, 0.75, tiles.slice(0, 4), 0.44);
    m.box(0, 2.45, 0, 1.15, 0.65, 1.15, brick);
    windowPane(m, 0, 2.55, 0.58, 0.5, 0.42);
    hip(m, 0, 3.08, 0, 1.95, 1.95, 0.6, tiles.slice(0, 3), 0.4);
    m.box(0, 3.62, 0, 0.7, 0.4, 0.7, brick);
    hip(m, 0, 4, 0, 1.25, 1.25, 0.6, ['#e0a52e', gold, '#ffd768']);
    turned(m, 0, 0, [[4.55, 0.1], [4.68, 0.14], [4.78, 0.03], [5.05, 0]], gold, 8);
    sack(m, 1.05, 1.1, '#d9bd8a', 0.9, 0.3);
  },
  snow(m) {
    base(m, 2.6, 2.6, 0.14, '#eef4f7');
    turned(m, 0, 0, [[0.14, 1], [3.4, 1]], (i) => (Math.floor(i / 2) % 2 ? '#ffffff' : '#3f8f5f'), 20);
    for (const y of [0.9, 2.2]) turned(m, 0, 0, [[y, 1.05], [y + 0.12, 1.05]], '#d2333a', 20);
    turned(m, 0, 0, [[3.36, 1.24], [3.6, 1.2], [4.1, 0.75], [4.5, 0.12], [4.6, 0]], '#f8fcff', 18);
    for (let i = 0; i < 10; i++) turned(m, 1.15 * Math.sin(i * 0.628), 1.15 * Math.cos(i * 0.628), [[3.12, 0.01], [3.4, 0.07]], '#dff0fa', 5);
    door(at(m, 0, 0.14, 0), 0, 1, 0.55, 1.05, '#d2333a');
    for (let i = 0; i < 6; i++) m.crown(-0.75 + i * 0.3, 0.18, 1.15 + 0.08 * (i % 2), 0.17, '#f8fcff');
  },
};
function ladder(m: VillageMesh, x: number, z: number, h: number, color = paleWood) {
  for (const s of [-1, 1]) m.branch([x + s * 0.17, 0, z + 0.32], [x + s * 0.17, h, z], 0.032, 0.032, color);
  for (let i = 1; i < h / 0.3; i++) m.branch([x - 0.17, i * 0.3, z + 0.32 * (1 - (i * 0.3) / h)], [x + 0.17, i * 0.3, z + 0.32 * (1 - (i * 0.3) / h)], 0.026, 0.026, color);
}
const water = '#4db7e0';
const tanks: Record<string, (m: VillageMesh) => void> = {
  timber(m) {
    for (const x of [-0.68, 0.68]) for (const z of [-0.68, 0.68]) m.branch([x * 1.1, 0, z * 1.1], [x * 0.9, 1.95, z * 0.9], 0.075, 0.065, wood);
    for (const s of [-1, 1]) {
      m.branch([-0.72, 0.35, s * 0.72], [0.66, 1.65, s * 0.66], 0.035, 0.035, paleWood);
      m.branch([0.72, 0.35, s * 0.72], [-0.66, 1.65, s * 0.66], 0.035, 0.035, paleWood);
    }
    m.box(0, 1.92, 0, 1.75, 0.12, 1.75, darkWood);
    turned(m, 0, 0, [[2.04, 0.78], [3.3, 0.74]], (i) => (i % 2 ? '#c0763f' : '#a9622f'), 16);
    for (const y of [2.25, 2.98]) turned(m, 0, 0, [[y, 0.805], [y + 0.07, 0.8]], '#5d6066', 16);
    turned(m, 0, 0, [[3.28, 0.92], [3.75, 0.45], [4.05, 0.03]], (i) => (i % 2 ? '#74402a' : '#834c33'), 16);
    m.branch([0.5, 2.1, 0.62], [0.5, 0.75, 0.95], 0.04, 0.04, tin);
    pot(m, 0.5);
  },
  black(m) {
    m.box(0, 0, 0, 1.5, 1.55, 1.5, '#c96c4c');
    for (let i = 0; i < 5; i++) m.box(0, 0.2 + i * 0.28, 0, 1.52, 0.025, 1.52, '#e0977c');
    m.box(0, 1.55, 0, 1.8, 0.14, 1.8, '#bdb7ab');
    turned(m, 0, 0, [[1.69, 0.7], [1.9, 0.73], [2.75, 0.73], [2.95, 0.6], [3.05, 0.24], [3.15, 0.24]], (_, k) => (k < 3 ? '#22262b' : '#2d3238'), 18);
    for (const y of [1.98, 2.24, 2.5]) turned(m, 0, 0, [[y, 0.755], [y + 0.06, 0.755]], '#343a41', 18);
    m.box(0, 2.1, 0.74, 0.62, 0.26, 0.03, '#ffffff');
    m.box(0, 2.16, 0.755, 0.46, 0.13, 0.03, '#2a7fc0');
    m.branch([0.55, 1.75, 0.55], [0.55, 0.7, 0.82], 0.035, 0.035, '#e8edf0');
    pot(m, 0.5);
  },
  stone(m) {
    turned(m, 0, 0, [[0, 0.98], [0.2, 0.98], [0.21, 0.86], [2.45, 0.78]], (i, k) => ['#a9a294', '#978f80', '#b5ae9f'][(i + k) % 3], 14);
    for (let y = 0; y < 6; y++) for (let i = 0; i < 7; i++) {
      const a = (i + (y % 2) * 0.5) * 0.9;
      m.crown(0.8 * Math.sin(a), 0.4 + y * 0.36, 0.8 * Math.cos(a), 0.13, ['#8d8576', '#bdb6a7'][(i + y) % 2]);
    }
    turned(m, 0, 0, [[2.45, 1], [2.6, 1], [2.61, 0.9], [3.1, 0.9]], '#7c3a24', 14);
    for (let i = 0; i < 7; i++) m.box(0.88 * Math.sin(i * 0.9), 2.68, 0.88 * Math.cos(i * 0.9), 0.24, 0.34, 0.24, '#56a7cc');
    turned(m, 0, 0, [[3.08, 1.1], [3.65, 0.5], [4, 0.05], [4.35, 0]], (i) => slate[i % 5], 14);
    door(m, 0, 0.84, 0.5, 1, '#5b2f1c');
    pot(m, 0.75);
  },
  flower(m) {
    turned(m, 0, 0, [[0, 0.95], [0.16, 0.95], [0.17, 0.8], [1.25, 0.76]], '#f3e3e6', 8);
    turned(m, 0, 0, [[1.25, 0.95], [1.65, 0.68]], '#4a6c94', 8);
    turned(m, 0, 0, [[1.6, 0.66], [2.75, 0.64]], (i) => (i % 2 ? '#ffffff' : '#a8d8ec'), 8);
    turned(m, 0, 0, [[2.72, 0.92], [3.1, 0.7], [3.55, 0.35], [3.9, 0.04]], (i) => (i % 2 ? '#3f6089' : '#4a6c94'), 8);
    m.crown(0, 4, 0, 0.09, gold);
    for (let i = 0; i < 30; i++) {
      const a = 0.4 + i * 0.13,
        y = 0.1 + i * 0.105;
      const r = y < 1.3 ? 0.84 : y < 1.7 ? 0.86 : 0.74;
      m.crown(r * Math.sin(a), y, r * Math.cos(a), 0.13, i % 2 ? '#3f7f34' : '#5a9a3c');
      m.crown((r + 0.1) * Math.sin(a + 0.1), y + 0.05, (r + 0.1) * Math.cos(a + 0.1), 0.065, i % 3 ? '#ff6fae' : '#ffd1e4');
    }
    m.crown(0, 2.18, 0.64, 0.15, water);
    m.branch([0, 2.18, 0.68], [0, 2.44, 0.68], 0.1, 0, water);
    pot(m, 0.55);
  },
};
function pot(m: VillageMesh, x: number) {
  turned(m, x, 0.98, [[0, 0.24], [0.2, 0.3], [0.22, 0.27]], darkStone, 10);
  turned(m, x, 0.98, [[0.222, 0.25], [0.226, 0.1]], water, 10);
}
function well(m: VillageMesh) {
  turned(m, 0, 0, [[0, 0.98], [0.1, 0.98]], '#b9b0a0', 14);
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < 11; i++) {
      const a = ((i + (k % 2) * 0.5) * 2 * PI) / 11;
      const q = at(m, 0.74 * Math.sin(a), 0.1 + k * 0.26, 0.74 * Math.cos(a), a);
      q.box(0, 0, 0, 0.4, 0.24, 0.22, ['#a9a294', '#958d7e', '#b8b1a2'][(i * 2 + k) % 3]);
    }
  turned(m, 0, 0, [[0.5, 0.64], [0.505, 0.3]], '#2c89b5', 14);
  for (const s of [-1, 1]) {
    m.box(s * 0.8, 0, 0, 0.13, 2.15, 0.13, wood);
    m.branch([s * 0.8, 1.5, 0], [s * 0.45, 2, 0], 0.04, 0.04, wood);
  }
  m.branch([-0.95, 1.62, 0], [0.95, 1.62, 0], 0.075, 0.075, paleWood);
  m.branch([0.95, 1.62, 0], [0.95, 1.38, 0.16], 0.03, 0.03, darkWood);
  m.branch([0.95, 1.38, 0.16], [1.1, 1.38, 0.16], 0.03, 0.03, darkWood);
  for (let i = 0; i < 4; i++) m.branch([-0.18 + i * 0.09, 1.62, 0], [-0.13 + i * 0.09, 1.62, 0], 0.095, 0.095, '#e0c894');
  m.branch([0, 1.6, 0.07], [0, 1.15, 0.07], 0.016, 0.016, '#e0c894');
  barrel(m, 0, 0.07, 0.17, 0.3, 0.84, water);
  gable(m, 0, 2.1, 0, 2.15, 1.75, 0.72, tiles.slice(0, 4), paleWood);
  turned(m, 0.72, 0.86, [[0.1, 0.17], [0.42, 0.21]], '#b98a4a', 9);
  bush(m, -0.8, 0.82, 0.2, '#ffffff');
}
function board(m: VillageMesh) {
  for (const s of [-1, 1]) m.box(s * 0.85, 0, 0, 0.14, 2, 0.14, wood);
  m.box(0, 0.62, 0, 1.85, 1.2, 0.1, '#6d4025');
  m.box(0, 0.7, 0.03, 1.68, 1.04, 0.08, '#d9b27a');
  for (const [i, [x, y, tilt]] of ([[-0.54, 0.98, 0.05], [0.02, 0.93, -0.04], [0.56, 0.99, 0.03]] as const).entries()) {
    const c = ['#fffdf0', '#fff3b8', '#dff3ff'][i];
    m.quad([x - 0.22, y - 0.22 + tilt, 0.085], [x + 0.22, y - 0.22 - tilt, 0.085], [x + 0.22 + tilt, y + 0.3 - tilt, 0.085], [x - 0.22 + tilt, y + 0.3 + tilt, 0.085], c);
    for (let k = 0; k < 3; k++) m.box(x + tilt, y + 0.12 - k * 0.12, 0.09, 0.28, 0.028, 0.01, '#7b6a55');
    m.crown(x + tilt, y + 0.27, 0.1, 0.04, '#d2333a');
  }
  gable(m, 0, 1.92, 0, 2.15, 0.7, 0.36, ['#a14c34', '#8d3f2c'], paleWood);
  sign(m, 'अर्डर बोर्ड', 'Orders', 0, 0.02, 0.1, 1.3, '#2f6b4b');
}

export function buildingMesh(kind: BuildingId, style?: string) {
  const m = villageMesh(true);
  if (kind === 'house') (houses[style ?? 'village'] ?? houses.village)(m);
  else if (kind === 'barn') barn(m, barns[style ?? 'red'] ?? barns.red);
  else if (kind === 'silo') (silos[style ?? 'bhakari'] ?? silos.bhakari)(m);
  else if (kind === 'tank') (tanks[style ?? 'timber'] ?? tanks.timber)(m);
  else if (kind === 'well') well(m);
  else board(m);
  return m.vertices();
}
export { hoop };
