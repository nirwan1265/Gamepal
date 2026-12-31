// How every crop and fruit tree looks as it grows. A field is about two metres square.
// Each crop says how it grows (its form), how many stand along a side, and its colours.
import type { CropId, TreeId } from './crops';
import { at, light, turned, villageMesh, type V, type VillageMesh } from './shapes';

const tau = Math.PI * 2;
const greens = ['#4f8f2f', '#6cab35', '#8cc043', '#5b9c33'];

/** A folded leaf from `p`, pointing along angle `a`. */
function leaf(m: VillageMesh, p: V, a: number, length: number, width: number, lift: number, color: string) {
  const pt = (u: number, v: number, h: number): V => [p[0] + Math.cos(a) * length * u - Math.sin(a) * width * v, p[1] + h, p[2] + Math.sin(a) * length * u + Math.cos(a) * width * v];
  const [l, r, tip, mid] = [pt(0.56, 1, lift * 0.73), pt(0.56, -1, lift * 0.73), pt(1, 0, lift), pt(0.55, 0, lift * 0.73 + width * 0.5)];
  m.tri(p, l, mid, color);
  m.tri(p, mid, r, color);
  m.tri(mid, l, tip, color);
  m.tri(mid, tip, r, color);
}
/** A ring of leaves round a stem. */
function rosette(m: VillageMesh, x: number, y: number, z: number, n: number, length: number, width: number, lift: number, colors: string[], turn = 0) {
  for (let i = 0; i < n; i++) leaf(m, [x, y, z], turn + (i * tau) / n, length * (0.9 + 0.15 * Math.cos(i * 2)), width, lift * (0.85 + 0.2 * Math.sin(i * 3)), colors[i % colors.length]);
}
type Draw = (m: VillageMesh, ripe: boolean, i: number) => void;
type Look = { across: number; draw: Draw; tall?: boolean };

// ---------------------------------------------------------------------------
// Forms. Each draws one plant at 0, 0.
/** Leaves on top with the root's shoulder showing when it is ready. */
const root = (color: string, r: number, leaves: Partial<{ n: number; length: number; width: number; lift: number; colors: string[] }> = {}, across = 3): Look => ({
  across,
  draw(m, ripe, i) {
    const { n = 7, length = 0.26, width = 0.07, lift = 0.42, colors = greens } = leaves;
    if (ripe) turned(m, 0, 0, [[0, r * 0.95], [r * 0.9, r], [r * 1.5, r * 0.6], [r * 1.7, r * 0.2]], color, 8);
    rosette(m, 0, ripe ? r * 1.5 : 0.04, 0, n, length, width, lift, colors, i);
  },
});
/** Roots dug up into a small heap beside a leafy plant. */
const tuber = (color: string, leafColors: string[], tall = 0.42): Look => ({
  across: 3,
  draw(m, ripe, i) {
    for (let k = 0; k < 3; k++) rosette(m, 0, 0.05 + k * tall * 0.3, 0, 4, 0.27 - k * 0.05, 0.1, tall * 0.36, leafColors, i + k * 0.7);
    if (ripe) for (let k = 0; k < 3; k++) m.crown(0.16 * Math.cos(k * 2.1 + i), 0.08, 0.2 * Math.sin(k * 2.1 + i), 0.105, color);
  },
});
const grain = (o: { stalk: string; green: string; head: (m: VillageMesh, top: V, ripe: boolean) => void; height?: number }): Look => ({
  across: 5,
  draw(m, ripe, i) {
    for (let k = 0; k < 2; k++) {
      const h = (o.height ?? 0.66) + 0.1 * Math.cos(i * 3.5 + k),
        x = k * 0.13 - 0.06,
        z = 0.05 * Math.sin(i + k * 2);
      const top: V = [x + 0.07, h, z + 0.03];
      m.branch([x, 0, z], top, 0.02, 0.013, ripe ? o.stalk : o.green);
      for (let j = 0; j < 2; j++) leaf(m, [x, h * (0.2 + j * 0.25), z], j * 2.8 + i + k, 0.24, 0.032, 0.17, ripe ? o.stalk : greens[(i + j) % 4]);
      o.head(m, top, ripe);
    }
  },
});
/** A leafy bush with something hanging or sitting on it. */
const bush = (o: { height: number; leaf?: number; colors?: string[]; flower?: string; across?: number; fruit?: (m: VillageMesh, x: number, y: number, z: number, a: number) => void; count?: number; cane?: boolean }): Look => ({
  across: o.across ?? 3,
  draw(m, ripe, i) {
    const { height: h, leaf: size = 0.24, colors = greens, count = 5 } = o;
    m.branch([0, 0, 0], [0, h, 0], 0.035, 0.018, '#5d7a30');
    if (o.cane) m.branch([0.05, 0, 0], [0.05, h + 0.14, 0], 0.018, 0.018, '#b98a4c');
    const rows = Math.max(2, Math.round(h / 0.17));
    for (let k = 0; k < rows; k++) {
      const u = k / (rows - 1);
      rosette(m, 0, 0.08 + u * (h - 0.05), 0, 5, size * (1.1 - 0.45 * u), size * 0.34, 0.07 + 0.09 * u, colors, i + k * 0.9);
    }
    for (let k = 0; k < count; k++) {
      const a = k * 2.4 + i,
        y = h * (0.42 + (0.5 * k) / count),
        r = size * 0.74;
      if (ripe) o.fruit?.(m, r * Math.cos(a), y, r * Math.sin(a), a);
      else if (o.flower && k < 3) m.crown(r * 0.7 * Math.cos(a), y + 0.08, r * 0.7 * Math.sin(a), 0.045, o.flower);
    }
  },
});
const ball = (color: string, r: number) => (m: VillageMesh, x: number, y: number, z: number) => m.crown(x, y, z, r, color);
const pod = (color: string, length: number, r: number, tip = color) => (m: VillageMesh, x: number, y: number, z: number, a: number) => {
  m.branch([x, y, z], [x + 0.06 * Math.cos(a), y - length * 0.6, z + 0.06 * Math.sin(a)], r, r * 0.8, color);
  m.branch([x + 0.06 * Math.cos(a), y - length * 0.6, z + 0.06 * Math.sin(a)], [x + 0.03 * Math.cos(a), y - length, z + 0.03 * Math.sin(a)], r * 0.8, 0.004, tip);
};
/** A head sitting in big outer leaves. */
const head = (outer: string[], middle: Draw): Look => ({
  across: 3,
  draw(m, ripe, i) {
    rosette(m, 0, 0.03, 0, 7, 0.33, 0.14, 0.2, outer, i);
    rosette(m, 0, 0.05, 0, 5, 0.22, 0.11, 0.26, outer.slice().reverse(), i + 0.4);
    if (ripe) middle(m, ripe, i);
  },
});
/** A vine lying on the ground with one or two big fruits. */
const vine = (across: number, flower: string, fruit: Draw): Look => ({
  across,
  draw(m, ripe, i) {
    const reach = across > 2 ? 0.3 : 0.44;
    for (let k = 0; k < 8; k++) {
      const a = k * 2.4 + i,
        r = reach * Math.sqrt((k + 1) / 8);
      const p: V = [r * Math.cos(a), 0.05, r * Math.sin(a)];
      m.branch([0, 0.03, 0], p, 0.014, 0.012, '#6f9a3a');
      rosette(m, p[0], 0.05, p[2], 4, across > 2 ? 0.14 : 0.2, across > 2 ? 0.08 : 0.12, 0.12, greens, a);
    }
    if (ripe) fruit(m, ripe, i);
    else for (let k = 0; k < 2; k++) m.crown(0.2 * Math.cos(k * 3 + i), 0.18, 0.2 * Math.sin(k * 3 + i), 0.06, flower);
  },
});
/** Climbing up a bamboo frame, with the fruit hanging under it. */
const trellis = (hang: (m: VillageMesh, x: number, y: number, z: number) => void, flower = '#ffe14a'): Look => ({
  across: 1,
  tall: true,
  draw(m, ripe) {
    const h = 1.15;
    for (const x of [-0.82, 0.82]) for (const z of [-0.7, 0.7]) m.branch([x, 0, z], [x, h, z], 0.035, 0.03, '#a8923f');
    for (const z of [-0.7, 0, 0.7]) m.branch([-0.9, h, z], [0.9, h, z], 0.022, 0.022, '#c2ab52');
    for (const x of [-0.82, 0, 0.82]) m.branch([x, h, -0.8], [x, h, 0.8], 0.022, 0.022, '#c2ab52');
    for (const x of [-0.6, 0.6]) for (const z of [-0.5, 0.5]) {
      m.branch([x, 0, z], [x * 0.9, h, z * 0.9], 0.022, 0.018, '#6f9a3a');
      for (let k = 0; k < 3; k++) rosette(m, x * (1 - k * 0.03), 0.25 + k * 0.3, z, 3, 0.18, 0.09, 0.05, greens, k + x);
    }
    for (let k = 0; k < 20; k++) {
      const x = ((k * 0.618) % 1) * 1.6 - 0.8,
        z = ((k * 0.755 + 0.2) % 1) * 1.4 - 0.7;
      rosette(m, x, h + 0.03, z, 4, 0.23, 0.12, 0.06, greens, k);
      if (!ripe && k % 5 === 0) m.crown(x, h + 0.13, z, 0.05, flower);
    }
    if (ripe) for (let k = 0; k < 7; k++) hang(m, ((k * 0.618 + 0.1) % 1) * 1.3 - 0.65, h - 0.04, 0.55 - (k % 3) * 0.5);
  },
});

// ---------------------------------------------------------------------------
const ear = (color: string, unripe: string, droop: number) => (m: VillageMesh, [x, y, z]: V, ripe: boolean) => {
  for (let k = 0; k < 3; k++) {
    const u = k / 3;
    m.branch([x + droop * u * u, y + 0.07 * k - droop * u * u * 0.9, z], [x + droop * u * u + 0.02, y + 0.07 * k + 0.09 - droop * u, z], 0.038, 0.022, ripe ? color : unripe);
  }
};
const cobs: Look = {
  across: 3,
  tall: true,
  draw(m, ripe, i) {
    const h = 1.12 + 0.1 * Math.cos(i * 3);
    m.branch([0, 0, 0], [0.03, h, 0], 0.034, 0.02, '#79a53c');
    for (let k = 0; k < 6; k++) leaf(m, [0.01, 0.14 + k * 0.14, 0], k * 2.7 + i, 0.4, 0.065, 0.17 - k * 0.012, greens[k % 4]);
    for (let k = 0; k < 4; k++) m.branch([0.03, h, 0], [0.03 + 0.1 * Math.cos(k * 1.6), h + 0.17, 0.1 * Math.sin(k * 1.6)], 0.014, 0.008, '#e3c65a');
    if (ripe) for (const s of [0, 1]) {
      const a = i + s * 2.8,
        [x, z] = [0.08 * Math.cos(a), 0.08 * Math.sin(a)];
      m.branch([x, 0.42 + s * 0.15, z], [x * 2, 0.72 + s * 0.15, z * 2], 0.062, 0.036, '#ffcf2b');
      leaf(m, [x, 0.4 + s * 0.15, z], a + 0.5, 0.15, 0.06, 0.26, '#a5c650');
      m.crown(x * 2.1, 0.74 + s * 0.15, z * 2.1, 0.028, '#a9562c');
    }
  },
};
const cane: Look = {
  across: 3,
  tall: true,
  draw(m, ripe, i) {
    for (let c = 0; c < 3; c++) {
      const x = 0.1 * Math.cos(c * 2.1 + i),
        z = 0.1 * Math.sin(c * 2.1 + i),
        h = 1.15 + 0.12 * Math.cos(i + c);
      for (let k = 0; k < 5; k++) {
        m.branch([x, (h * k) / 5, z], [x, (h * (k + 1)) / 5 - 0.015, z], 0.04, 0.036, ripe ? (k % 2 ? '#b8b23e' : '#a08a3a') : k % 2 ? '#9cc04a' : '#83ad3e');
        m.branch([x, (h * (k + 1)) / 5 - 0.015, z], [x, (h * (k + 1)) / 5, z], 0.045, 0.045, '#6d5a2c');
      }
      for (let k = 0; k < 4; k++) leaf(m, [x, h - 0.05, z], k * 1.7 + i + c, 0.42, 0.04, 0.26 - 0.1 * (k % 2), greens[(k + c) % 4]);
    }
  },
};
const banana: Look = {
  across: 2,
  tall: true,
  draw(m, ripe, i) {
    m.branch([0, 0, 0], [0.03, 1.1, 0], 0.1, 0.065, '#93ad58');
    for (let k = 0; k < 7; k++) {
      const a = (k * tau) / 7 + i,
        c = Math.cos(a),
        s = Math.sin(a);
      // Long leaves that arch over.
      const p = (u: number, v: number): V => [0.03 + c * u * 0.62 - s * v, 1.08 + 0.42 * Math.sin(u * 2.3) - 0.1 * u, s * u * 0.62 + c * v];
      for (let j = 0; j < 3; j++) {
        const w = [0.03, 0.12, 0.13, 0.01];
        for (const side of [-1, 1]) m.quad(p(j / 3, 0), p((j + 1) / 3, 0), p((j + 1) / 3, side * w[j + 1]), p(j / 3, side * w[j]), greens[(k + j) % 4]);
      }
    }
    if (ripe) {
      m.branch([0.05, 1.12, 0.05], [0.16, 0.8, 0.2], 0.022, 0.018, '#7f9a4a');
      for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) {
        const a = k * 1.05,
          y = 1 - r * 0.11;
        m.branch([0.1 + r * 0.03, y, 0.12 + r * 0.04], [0.1 + r * 0.03 + 0.12 * Math.cos(a), y + 0.09, 0.12 + r * 0.04 + 0.12 * Math.sin(a)], 0.032, 0.014, k % 2 ? '#ffd931' : '#f5c51f');
      }
      m.branch([0.16, 0.8, 0.2], [0.17, 0.64, 0.21], 0.05, 0.004, '#8f2f5a');
    }
  },
};
const rows = (across: number, draw: Draw): Look => ({ across, draw });

const looks: Record<CropId, Look> = {
  radish: root('#fbf4ee', 0.12, { n: 7, length: 0.24, width: 0.075, lift: 0.34 }),
  carrot: root('#ff8420', 0.11, { n: 9, length: 0.24, width: 0.035, lift: 0.4, colors: ['#5fae3a', '#7cc04a', '#4c9a30'] }),
  beetroot: root('#a3204e', 0.13, { n: 7, length: 0.27, width: 0.08, lift: 0.36, colors: ['#4d8a35', '#7a3048', '#65a23c'] }),
  onion: root('#c9603c', 0.12, { n: 6, length: 0.12, width: 0.022, lift: 0.5, colors: ['#5ea050', '#74b45e'] }),
  garlic: root('#f6eee2', 0.1, { n: 6, length: 0.2, width: 0.026, lift: 0.46, colors: ['#7fae58', '#94c06a'] }, 4),
  potato: tuber('#d3a05a', ['#4a8a34', '#5f9c3c']),
  ginger: tuber('#d9b277', ['#7ab648', '#8fc655'], 0.6),
  turmeric: tuber('#ec8f1c', ['#5fa63c', '#7dbb4a'], 0.66),
  grass: rows(4, (m, ripe, i) => {
    for (let k = 0; k < 9; k++) leaf(m, [0.09 * Math.cos(k * 2.4), 0, 0.09 * Math.sin(k * 2.4)], k * 0.9 + i, 0.17, 0.028, (ripe ? 0.5 : 0.36) - 0.02 * k, ['#6fc23a', '#8fd84c', '#58a832'][k % 3]);
  }),
  greens: rows(3, (m, ripe, i) => {
    for (let k = 0; k < 2; k++) rosette(m, 0, 0.03, 0, 7 - k * 2, 0.34 - k * 0.1, 0.13 - k * 0.02, ripe ? 0.34 + k * 0.14 : 0.24, ['#3f8f3a', '#58a744', '#2f7a34'], i + k * 0.5);
    m.crown(0, 0.12, 0, 0.07, '#d9efc0');
  }),
  spinach: rows(4, (m, ripe, i) => rosette(m, 0, 0.02, 0, 8, 0.23, 0.085, ripe ? 0.26 : 0.16, ['#2c7a34', '#3f9140'], i)),
  wheat: grain({ stalk: '#e0a93a', green: '#7bab3c', head: ear('#f3bf47', '#a9c854', 0.02) }),
  rice: grain({ stalk: '#c9b04a', green: '#6fb03c', head: ear('#efc65a', '#a4cc5a', 0.17) }),
  millet: grain({
    stalk: '#b98d3e', green: '#6f9f3a', height: 0.58,
    head: (m, [x, y, z], ripe) => {
      for (let k = 0; k < 4; k++) m.branch([x, y, z], [x + 0.075 * Math.cos(k * 1.6), y + 0.09, z + 0.075 * Math.sin(k * 1.6)], 0.02, 0.026, ripe ? '#93412a' : '#8fae4a');
    },
  }),
  buckwheat: grain({
    stalk: '#b7443c', green: '#c0594a', height: 0.5,
    head: (m, [x, y, z], ripe) => {
      for (let k = 0; k < 4; k++) m.crown(x + 0.055 * Math.cos(k * 1.7), y + 0.03 * (k % 2), z + 0.055 * Math.sin(k * 1.7), 0.045, ripe ? (k % 2 ? '#ffdfe6' : '#6d4634') : '#fff4f4');
    },
  }),
  mustard: grain({
    stalk: '#8aa83c', green: '#6fa43a', height: 0.62,
    head: (m, [x, y, z], ripe) => {
      for (let k = 0; k < (ripe ? 4 : 2); k++) m.crown(x + 0.06 * Math.cos(k * 2.1), y - 0.05 + 0.05 * k, z + 0.06 * Math.sin(k * 2.1), 0.05, k % 2 ? '#ffd91e' : '#ffe95a');
    },
  }),
  maize: cobs,
  sugarcane: cane,
  banana,
  tomato: bush({ height: 0.72, cane: true, flower: '#ffe04a', fruit: ball('#ee3320', 0.088), count: 6 }),
  chilli: bush({ height: 0.56, flower: '#ffffff', fruit: pod('#e3261a', 0.2, 0.028), count: 7 }),
  akabare: bush({ height: 0.6, flower: '#ffffff', fruit: ball('#e01f16', 0.062), count: 8 }),
  pepper: bush({ height: 0.58, flower: '#ffffff', fruit: (m, x, y, z, a) => m.branch([x, y + 0.03, z], [x, y - 0.13, z], 0.075, 0.05, Math.floor(a) % 3 === 0 ? '#ffc21e' : Math.floor(a) % 3 === 1 ? '#e2341f' : '#4ba53a') }),
  eggplant: bush({ height: 0.64, leaf: 0.29, flower: '#b98ae0', fruit: (m, x, y, z, a) => (pod('#5b2a78', 0.24, 0.062, '#6f3590')(m, x, y, z, a), m.crown(x, y + 0.01, z, 0.05, '#5f8a3a')), count: 5 }),
  beans: bush({ height: 0.86, cane: true, leaf: 0.21, flower: '#ffd3e8', fruit: pod('#7ec843', 0.24, 0.023), count: 8 }),
  peas: bush({ height: 0.72, cane: true, leaf: 0.18, colors: ['#7ec06a', '#94d07c', '#68ad58'], flower: '#fff0fa', fruit: pod('#8edb4f', 0.15, 0.036), count: 8 }),
  lentils: bush({ height: 0.42, across: 4, leaf: 0.17, colors: ['#7fae58', '#93c066'], flower: '#d8c4ff', fruit: ball('#c98a4a', 0.04), count: 7 }),
  soybean: bush({ height: 0.5, flower: '#e6d0ff', fruit: pod('#cdb25a', 0.13, 0.032), count: 8 }),
  tea: rows(3, (m, ripe, i) => {
    // A clipped bush; the young leaves on top are what gets picked.
    for (let k = 0; k < 7; k++) m.crown(0.14 * Math.cos(k * 0.9), 0.2 + 0.05 * (k % 2), 0.14 * Math.sin(k * 0.9), 0.17, k % 2 ? '#357a35' : '#2c6a30');
    m.crown(0, 0.3, 0, 0.2, '#3f8a3a');
    if (ripe) for (let k = 0; k < 9; k++) rosette(m, 0.2 * Math.cos(k * 2.4) * Math.sqrt(k / 9), 0.42, 0.2 * Math.sin(k * 2.4) * Math.sqrt(k / 9), 3, 0.09, 0.035, 0.13, ['#b4e052', '#9fd548'], i + k);
  }),
  coffee: bush({ height: 0.86, leaf: 0.27, colors: ['#2f7434', '#3c8a3c', '#286a30'], flower: '#ffffff', fruit: (m, x, y, z, a) => { for (let k = 0; k < 3; k++) m.crown(x * 0.75 + 0.05 * Math.cos(a + k * 2), y + 0.03 * k, z * 0.75 + 0.05 * Math.sin(a + k * 2), 0.042, k ? '#d92c22' : '#f08a2a'); }, count: 7 }),
  marigold: rows(3, (m, ripe, i) => {
    for (let k = 0; k < 6; k++) m.crown(0.15 * Math.cos(k * 1.05), 0.16, 0.15 * Math.sin(k * 1.05), 0.12, k % 2 ? '#4f9430' : '#6cab35');
    for (let k = 0; k < 7; k++) m.crown(k ? 0.19 * Math.cos(k * 1.05 + i) : 0, 0.33 + 0.04 * (k % 2), k ? 0.19 * Math.sin(k * 1.05 + i) : 0, ripe ? 0.095 : 0.05, ripe ? ((k + i) % 2 ? '#ff9414' : '#ffc21e') : '#8fae3a');
  }),
  cabbage: head(['#79b858', '#93cc6c', '#68a84c'], (m, _, i) => {
    m.crown(0, 0.22, 0, 0.2, '#c5e79a');
    rosette(m, 0, 0.1, 0, 6, 0.16, 0.15, 0.24, ['#aedb80', '#9acd6e'], i);
  }),
  cauliflower: head(['#4f9440', '#69ad50'], (m) => {
    for (let k = 0; k < 9; k++) m.crown(k ? 0.12 * Math.cos(k * 0.785) : 0, 0.24 + (k ? 0 : 0.08), k ? 0.12 * Math.sin(k * 0.785) : 0, 0.095, k % 2 ? '#fffdf2' : '#f3ecd4');
  }),
  broccoli: head(['#3f8a4c', '#5aa55e'], (m) => {
    m.branch([0, 0.05, 0], [0, 0.26, 0], 0.07, 0.09, '#a8cf78');
    for (let k = 0; k < 9; k++) m.crown(k ? 0.12 * Math.cos(k * 0.785) : 0, 0.32 + (k ? 0 : 0.09), k ? 0.12 * Math.sin(k * 0.785) : 0, 0.095, k % 2 ? '#2f8a3c' : '#277534');
  }),
  cucumber: vine(3, '#ffe14a', (m, _, i) => {
    for (const s of [-1, 1]) {
      const q = at(m, s * 0.12, 0.2, s * 0.1, i + s);
      q.branch([-0.17, 0, 0], [0.17, 0.02, 0], 0.066, 0.06, s > 0 ? '#2f7a34' : '#3d8c3a');
      q.branch([0.17, 0.02, 0], [0.21, 0.02, 0], 0.05, 0.01, '#8fc65a');
    }
  }),
  strawberry: vine(3, '#ffffff', (m, _, i) => {
    for (let k = 0; k < 6; k++) {
      const a = k * 1.05 + i,
        [x, z] = [0.22 * Math.cos(a), 0.22 * Math.sin(a)];
      m.branch([x, 0.2, z], [x, 0.07, z], 0.07, 0.012, k % 2 ? '#ee2a3c' : '#f5485a');
      m.crown(x, 0.21, z, 0.035, '#6cab35');
    }
  }),
  pumpkin: vine(2, '#ffb52e', (m) => {
    for (let k = 0; k < 8; k++) m.crown(0.15 * Math.sin((k * tau) / 8), 0.24, 0.15 * Math.cos((k * tau) / 8), 0.22, k % 2 ? '#ff8b1a' : '#f0750f');
    m.branch([0, 0.4, 0], [0.05, 0.56, 0], 0.045, 0.025, '#6b7a2c');
  }),
  watermelon: vine(2, '#ffe14a', (m, _, i) => {
    const q = at(m, 0, 0, 0, i * 0.7);
    for (let k = 0; k < 12; k++) {
      const p = (n: number, u: number): V => [0.36 * Math.sin(u), 0.27 + 0.27 * Math.cos(u) * Math.cos((n * tau) / 12), 0.27 * Math.cos(u) * Math.sin((n * tau) / 12)];
      for (let j = 0; j < 4; j++) {
        const [a, b] = [-Math.PI / 2 + (j * Math.PI) / 4, -Math.PI / 2 + ((j + 1) * Math.PI) / 4];
        q.quad(p(k, a), p(k, b), p(k + 1, b), p(k + 1, a), k % 2 ? '#2c6e34' : '#7fc04c');
      }
    }
  }),
  pineapple: rows(3, (m, ripe, i) => {
    rosette(m, 0, 0.02, 0, 9, 0.36, 0.04, 0.26, ['#5f9c58', '#7ab56c'], i);
    if (!ripe) return;
    turned(m, 0, 0, [[0.14, 0.09], [0.24, 0.13], [0.4, 0.13], [0.52, 0.08]], (s, k) => ((s + k) % 2 ? '#f0a520' : '#d9861c'), 9);
    rosette(m, 0, 0.5, 0, 6, 0.12, 0.03, 0.2, ['#5f9c58', '#86c072'], i);
  }),
  gourd: trellis((m, x, y, z) => {
    m.branch([x, y, z], [x, y - 0.14, z], 0.02, 0.055, '#5fae3c');
    m.branch([x, y - 0.14, z], [x, y - 0.38, z], 0.058, 0.008, '#74c04a');
  }),
  lauka: trellis((m, x, y, z) => {
    m.branch([x, y, z], [x, y - 0.18, z], 0.035, 0.055, '#a9d672');
    m.branch([x, y - 0.18, z], [x, y - 0.44, z], 0.06, 0.095, '#b9e282');
    m.crown(x, y - 0.46, z, 0.095, '#b9e282');
  }, '#ffffff'),
  iskus: trellis((m, x, y, z) => {
    m.branch([x, y, z], [x, y - 0.12, z], 0.03, 0.08, '#a4d66a');
    m.crown(x, y - 0.17, z, 0.1, '#96cb5c');
  }),
};

/** Stage 0 is seed in the soil, 1 a sprout, 2 growing, 3 ripe. */
export function cropMesh(id: CropId, stage: number) {
  const m = light(villageMesh(true));
  const { across: n, draw } = looks[id];
  if (stage < 2) {
    for (let i = 0; i < 16; i++) {
      const x = ((i % 4) - 1.5) * 0.48,
        z = (Math.floor(i / 4) - 1.5) * 0.45;
      if (stage === 0) {
        m.crown(x, 0.03, z, 0.085, '#6b3819');
        m.crown(x + 0.02, 0.1, z, 0.034, '#ffe29a');
      } else {
        m.branch([x, 0, z], [x, 0.15, z], 0.018, 0.012, '#6aa738');
        rosette(m, x, 0.13, z, 3, 0.15, 0.06, 0.09, ['#7cc042', '#94d455'], i);
      }
    }
    return m.vertices();
  }
  for (let i = 0; i < n * n; i++) {
    const x = ((i % n) - (n - 1) / 2) * (1.88 / n),
      z = (Math.floor(i / n) - (n - 1) / 2) * (1.84 / n);
    draw(at(m, x, 0, z), stage === 3, i);
  }
  const data = m.vertices();
  // Not grown yet: the same plant, smaller.
  if (stage === 2) for (let i = 0; i < data.length; i += 11) data[i + 1] *= 0.74;
  return data;
}
export const isTall = (id: CropId) => !!looks[id].tall;

// ---------------------------------------------------------------------------
type TreeLook = {
  /** Trunk height, how wide the leaves spread, leaf colours, bark. */
  trunk: number;
  spread: number;
  leaves: string[];
  bark?: string;
  fruit: (m: VillageMesh, x: number, y: number, z: number, i: number) => void;
  blossom?: string;
  many?: boolean;
};
const round = (r: number, ...colors: string[]) => (m: VillageMesh, x: number, y: number, z: number, i: number) => m.crown(x, y, z, r, colors[i % colors.length]);
const treeLooks: Record<Exclude<TreeId, 'papaya'>, TreeLook> = {
  apple: { trunk: 1.1, spread: 0.72, leaves: ['#5b9c33', '#75b53c', '#4a8a2f'], fruit: round(0.12, '#e52a1c', '#f0452e') },
  lemon: { trunk: 0.8, spread: 0.6, leaves: ['#5fa63a', '#7cc048', '#4f9434'], fruit: round(0.1, '#ffe22e', '#fff06a'), many: true },
  orange: { trunk: 0.9, spread: 0.68, leaves: ['#3f8a34', '#57a040', '#34782e'], fruit: round(0.12, '#ff8b14', '#ff9f2e'), many: true },
  mango: { trunk: 1.3, spread: 0.8, leaves: ['#2f7434', '#44903a', '#5da544'], fruit: (m, x, y, z, i) => (m.crown(x, y, z, 0.125, i % 2 ? '#ffb01e' : '#f5852a'), m.crown(x + 0.03, y - 0.1, z, 0.09, '#ffc93c')) },
  guava: { trunk: 0.9, spread: 0.62, leaves: ['#74ad4c', '#8cc25c', '#639c40'], bark: '#b98a62', fruit: round(0.11, '#c5e56a', '#b2d656') },
  lapsi: { trunk: 1.5, spread: 0.66, leaves: ['#3f8a44', '#58a252', '#6fb55e'], fruit: round(0.075, '#c9c94a', '#dcd75e'), many: true },
  litchi: { trunk: 0.95, spread: 0.76, leaves: ['#3a7f36', '#4f9640', '#2f6f30'], fruit: (m, x, y, z) => { for (let k = 0; k < 4; k++) m.crown(x + 0.07 * Math.cos(k * 1.7), y - 0.05 * k, z + 0.07 * Math.sin(k * 1.7), 0.075, k % 2 ? '#e8395a' : '#c92c48'); } },
  pear: { trunk: 1.2, spread: 0.62, leaves: ['#6cab45', '#84c053', '#5a9a3a'], fruit: (m, x, y, z) => (m.crown(x, y - 0.06, z, 0.11, '#d5dc52'), m.crown(x, y + 0.05, z, 0.07, '#d5dc52')) },
  pomegranate: { trunk: 0.8, spread: 0.6, leaves: ['#5c9a3c', '#77b04a', '#4b8834'], fruit: (m, x, y, z) => (m.crown(x, y, z, 0.13, '#d22b3c'), m.branch([x, y - 0.1, z], [x, y - 0.19, z], 0.03, 0.05, '#e8574a')) },
  jackfruit: { trunk: 1.5, spread: 0.74, leaves: ['#2f7436', '#3f8a3e', '#286a32'], fruit: (m, x, y, z, i) => i % 3 === 0 && m.crown(x, y, z, 0.09, '#8fae3a') },
  walnut: { trunk: 1.4, spread: 0.82, leaves: ['#5f9a4a', '#78b058', '#4f8a40'], bark: '#8a7a68', fruit: round(0.085, '#8fbf4a', '#a5712f'), many: true },
};
/** Bare branches never show: a tree without fruit has blossom until it is watered. */
export function treeMesh(id: TreeId, ripe: boolean, thirsty = false) {
  const m = light(villageMesh(true), 0.08);
  if (id === 'papaya') return papaya(m, ripe);
  const { trunk, spread, leaves, bark = '#7a4a2c', fruit, many } = treeLooks[id];
  m.branch([0, -0.02, 0], [0.03, trunk + 0.2, 0], 0.17, 0.1, bark);
  for (let i = 0; i < 5; i++) m.branch([0, 0.02, 0], [0.32 * Math.cos(i * 1.26), 0.01, 0.32 * Math.sin(i * 1.26)], 0.09, 0.02, bark);
  const lobes = 9;
  for (let i = 0; i < lobes; i++) {
    const a = i * 2.4,
      top = i >= 6,
      r = (top ? 0.34 : 0.62) * (spread / 0.72),
      y = trunk + (top ? 0.95 : 0.35 + 0.12 * (i % 3));
    const [x, z] = [r * Math.cos(a), r * Math.sin(a)];
    m.branch([0, trunk * 0.72, 0], [x * 0.8, y, z * 0.8], 0.07, 0.03, bark);
    m.crown(x, y, z, spread * (top ? 0.72 : 0.78), leaves[i % 3]);
    if (top) continue;
    for (let k = 0; k < (many ? 4 : 3); k++) {
      const b = a - 0.75 + k * (many ? 0.5 : 0.75),
        q = spread * 0.66;
      const p: V = [x + q * Math.cos(b), y + 0.02 + 0.24 * Math.sin(k * 2.2 + i), z + q * Math.sin(b)];
      if (ripe) fruit(m, p[0], p[1], p[2], i + k);
      else if (!thirsty && k % 2 === 0) m.crown(p[0], p[1] + 0.05, p[2], 0.06, '#fff0f4');
    }
  }
  m.crown(0.02, trunk + 1.28, 0, spread * 0.62, leaves[1]);
  if (id === 'jackfruit' && ripe)
    for (let k = 0; k < 5; k++) {
      const a = k * 1.4;
      const [x, y, z] = [0.24 * Math.cos(a), 0.45 + k * 0.2, 0.24 * Math.sin(a)];
      m.branch([x, y + 0.16, z], [x * 1.2, y - 0.16, z * 1.2], 0.13, 0.1, k % 2 ? '#b9b83e' : '#a3a835');
      m.crown(x * 1.2, y - 0.17, z * 1.2, 0.12, '#b9b83e');
    }
  return m.vertices();
}
function papaya(m: VillageMesh, ripe: boolean) {
  m.branch([0, 0, 0], [0.05, 2, 0], 0.13, 0.09, '#a99a78');
  for (let i = 0; i < 6; i++) m.branch([0.007 * i, 0.3 + i * 0.27, 0], [0.007 * i + 0.002, 0.34 + i * 0.27, 0], 0.13 - i * 0.004, 0.125 - i * 0.004, '#8a7a5a');
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4,
      up = i < 6 ? 0.05 : 0.42;
    const p: V = [0.05 + 0.62 * Math.cos(a), 2 + up, 0.62 * Math.sin(a)];
    m.branch([0.05, 1.96, 0], p, 0.03, 0.02, '#9fc063');
    for (let k = 0; k < 7; k++) leaf(m, p, a - 1.35 + k * 0.45, 0.42, 0.085, -0.13, greens[(i + k) % 4]);
  }
  for (let k = 0; k < 9; k++) {
    const a = k * 2.1,
      y = 1.9 - Math.floor(k / 3) * 0.2;
    const [x, z] = [0.05 + 0.17 * Math.cos(a), 0.17 * Math.sin(a)];
    const c = ripe ? (k % 3 ? '#ff9a2a' : '#f5c23a') : '#7fae48';
    m.branch([x, y + 0.08, z], [x * 1.12, y - 0.12, z * 1.12], 0.06, ripe ? 0.1 : 0.06, c);
    m.crown(x * 1.12, y - 0.13, z * 1.12, ripe ? 0.095 : 0.055, c);
  }
  return m.vertices();
}
