// The mills and food stations as they stand on the farm. Each fits its tiles and faces +z.
import { putGood } from './goodsMesh';
import { at, awning, barrel, base, brick, bush, counter, crate, cream, darkStone, darkWood, door, gable, gold, hip, hoop, paleWood, posts, pot, puff, sack, sign, stone, straw, tin, turned, villageMesh, windowPane, wood, type VillageMesh } from './shapes';
import type { StationId } from './stations';

const PI = Math.PI;
const tiles = ['#8d3f2c', '#a14c34', '#93432f', '#a8543a'];
const thatch = ['#c79a3f', '#d6aa4b', '#c08f38', '#dcb457'];
const water = '#4db7e0';
const fire = ['#ff8a1c', '#ffc02e'];

function flames(m: VillageMesh, x: number, y: number, z: number, size = 1) {
  for (let i = 0; i < 5; i++) m.branch([x + (i - 2) * 0.07 * size, y, z], [x + (i - 2) * 0.05 * size, y + (0.16 + 0.07 * (i % 2)) * size, z], 0.055 * size, 0.004, fire[i % 2]);
}
/** A mud stove with a pot or pan on it. */
function chulo(m: VillageMesh, x: number, z: number) {
  m.box(x, 0, z, 0.72, 0.42, 0.6, '#b8653a', '#9a5230');
  m.box(x, 0.04, z + 0.29, 0.34, 0.24, 0.05, '#2b1a12');
  flames(m, x, 0.06, z + 0.32, 0.8);
  for (let i = 0; i < 3; i++) m.branch([x - 0.12 + i * 0.1, 0.05, z + 0.3], [x - 0.2 + i * 0.16, 0.04, z + 0.62], 0.035, 0.03, wood);
}
/** An uneven round patch painted on a front wall. */
function spot(m: VillageMesh, x: number, y: number, z: number, r: number, color: string) {
  const p = (i: number): [number, number, number] => {
    const q = r * (1 + 0.22 * Math.sin(i * 2.3));
    return [x + q * Math.cos((i * PI) / 5), y + q * 0.8 * Math.sin((i * PI) / 5), z];
  };
  for (let i = 0; i < 10; i++) m.tri([x, y, z], p(i), p((i + 1) % 10), color);
}
/** Someone's stool. */
function stool(m: VillageMesh, x: number, z: number, color = '#d2333a') {
  turned(m, x, z, [[0, 0.17], [0.05, 0.12], [0.36, 0.12], [0.42, 0.2], [0.47, 0.2]], (_, k) => (k > 2 ? color : paleWood), 10);
}

const models: Record<StationId, (m: VillageMesh) => void> = {
  // A stone mill house over a stream, with a wooden wheel turning at the side.
  watermill(m) {
    m.box(1.65, -0.02, 0, 1.2, 0.06, 3.3, darkStone, water);
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) m.crown(1.65 + s * 0.62, 0.06, -1.5 + i * 0.43, 0.15 + 0.03 * (i % 3), i % 2 ? stone : darkStone);
    m.box(-0.6, 0, -0.1, 3, 2, 2.7, stone);
    for (let y = 0; y < 6; y++) for (let i = 0; i < 7; i++) m.box(-1.9 + i * 0.43 + (y % 2) * 0.1, 0.05 + y * 0.33, 1.255, 0.37, 0.26, 0.03, ['#b8ae9d', '#978d7e', '#c4bbaa'][(i * 2 + y) % 3]);
    door(m, -1.35, 1.29, 0.72, 1.35);
    windowPane(m, 0.1, 0.95, 1.28, 0.62, 0.55);
    gable(m, -0.6, 1.95, -0.1, 3.5, 3.4, 1.25, thatch, stone);
    // The axle and the wooden chute that feeds the wheel (see wheelMesh).
    m.branch([0.7, 1.12, 0.1], [2, 1.12, 0.1], 0.09, 0.09, darkWood);
    m.quad([1.35, 2.2, -1.55], [1.95, 2.2, -1.55], [1.95, 2.02, -0.5], [1.35, 2.02, -0.5], water);
    for (const x of [1.33, 1.97]) m.branch([x, 2.28, -1.58], [x, 2.08, -0.48], 0.06, 0.06, wood);
    for (const x of [1.33, 1.97]) m.branch([x, 0, -1.4], [x, 2.2, -1.4], 0.06, 0.06, wood);
    for (let i = 0; i < 4; i++) m.crown(1.45 + i * 0.12, 0.12, 1.15, 0.11, '#e9f7fc');
    sack(m, -0.35, 1.45, '#eadcc0', 1.05, 0, '#ffffff');
    sack(m, -0.72, 1.5, '#d9bd8a', 0.95);
    sign(m, 'घट्ट', 'Water mill', -0.6, 1.72, 1.68, 1.5, '#2f5a73');
  },
  // A round hut like an orange, with a press at the counter.
  juicehouse(m) {
    base(m, 3.1, 3.1, 0.1, '#e8d9b4');
    turned(m, 0, -0.2, [[0.1, 1.1], [0.55, 1.3], [1.2, 1.36], [1.8, 1.16], [2.25, 0.75], [2.45, 0.2], [2.4, 0.02]], (i, k) => ((i + k) % 2 ? '#ff9a1e' : '#ffa83a'), 18);
    m.branch([0, 2.4, -0.2], [0.08, 2.75, -0.2], 0.1, 0.07, '#6b4a2a');
    for (const s of [-1, 1]) m.quad([0, 2.5, -0.2], [s * 0.4, 2.62, 0.05], [s * 0.95, 2.6, -0.2], [s * 0.4, 2.78, -0.45], '#4f9430');
    m.box(0, 0.95, 1.06, 1.45, 0.85, 0.14, '#3a221a');
    m.box(0, 0.95, 1, 1.6, 0.06, 0.4, paleWood);
    counter(m, 0, 1.22, 1.75, 0.42, '#58a83a', 0.86);
    awning(m, 0, 2, 1.05, 1.9, 0.62, 0.32, ['#ffffff', '#58a83a']);
    putGood(m, 'orangeJuice', -0.52, 0.94, 1.22, 0.34);
    putGood(m, 'appleJuice', -0.16, 0.94, 1.26, 0.34);
    m.box(0.45, 0.94, 1.2, 0.32, 0.1, 0.28, tin);
    turned(m, 0.45, 1.2, [[1.04, 0.13], [1.24, 0.16]], '#e9f1f4', 10);
    m.branch([0.45, 1.24, 1.2], [0.45, 1.5, 1.2], 0.03, 0.03, tin);
    m.branch([0.3, 1.5, 1.28], [0.6, 1.5, 1.12], 0.03, 0.03, '#d2333a');
    crate(m, 1.15, 0.1, 1.1, 0.56, 0.32, 0.46, '#ff9414');
    crate(m, -1.18, 0.1, 1.05, 0.56, 0.32, 0.46, '#e0301f');
    sign(m, 'जुस घर', 'Juice', 0, 2.08, 1.16, 1.3, '#2f6b4b');
  },
  dairy(m) {
    base(m, 3.2, 3.2);
    m.box(0, 0.12, -0.3, 2.7, 1.9, 2.2, '#f7fbfd');
    m.box(0, 0.12, -0.3, 2.74, 0.55, 2.24, '#5aa3cc');
    // Black patches, like a cow.
    for (const [x, y, r] of [[-0.95, 1.4, 0.3], [0.9, 1.1, 0.26], [0.35, 1.7, 0.2]]) spot(m, x, y, 0.812, r, '#2b2a2e');
    door(at(m, 0, 0.12, 0), -0.05, 0.81, 0.7, 1.3, '#5aa3cc', '#ffffff');
    windowPane(m, 0.85, 0.82, 0.8, 0.5, 0.5, '#ffffff', '#8fc6de');
    gable(m, 0, 2, -0.3, 3.1, 2.9, 1.05, ['#3f7ba3', '#4a8ab5', '#3f7ba3', '#4a8ab5'], '#f7fbfd');
    putGood(m, 'milk', -1.1, 0.12, 1.2, 0.72);
    putGood(m, 'milk', -0.68, 0.12, 1.32, 0.62);
    counter(m, 0.85, 1.25, 1.05, 0.42, '#f7fbfd', 0.72);
    putGood(m, 'curd', 0.58, 0.8, 1.25, 0.34);
    putGood(m, 'ghee', 0.92, 0.8, 1.25, 0.34);
    putGood(m, 'goatCheese', 1.2, 0.8, 1.25, 0.24);
    sign(m, 'डेरी', 'Dairy', 0, 1.8, 1.22, 1.35, '#2f5a73');
  },
  // The old kol: a heavy wooden mortar with a beam, under a tiled shelter.
  oilpress(m) {
    base(m, 3.2, 3.2, 0.1, '#c9a878');
    posts(m, 2.6, 2.5, 2.05);
    hip(m, 0, 2.05, 0, 3.3, 3.2, 1.05, tiles, 0.25);
    turned(m, -0.3, -0.1, [[0.1, 0.5], [0.3, 0.42], [0.95, 0.5], [1.05, 0.58]], (i) => (i % 2 ? '#7a4a2a' : '#8a5632'), 12);
    turned(m, -0.3, -0.1, [[1.052, 0.5], [1.056, 0.2]], '#f0c22e', 12);
    m.branch([-0.3, 0.7, -0.1], [-0.1, 1.75, 0], 0.13, 0.09, darkWood);
    m.branch([-0.1, 1.72, 0], [1.25, 0.62, 0.55], 0.08, 0.08, wood);
    m.box(1.15, 0.36, 0.52, 0.5, 0.32, 0.5, stone);
    m.branch([-0.3, 0.28, 0.35], [-0.3, 0.22, 0.72], 0.05, 0.05, paleWood);
    barrel(m, -0.3, 0.92, 0.2, 0.32, 0.1, '#e5a81e');
    for (const [i, x] of [-1.05, -0.78, -0.51].entries()) putGood(m, ['mustardOil', 'mustardOil', 'soyOil'][i], x, 0.1, 1.28, 0.46);
    sack(m, 0.55, 1.15, '#d9bd8a', 1, 0.1, '#ffd92e');
    sack(m, 0.98, 1.18, '#cfae78', 0.9, 0.1, '#ffd92e');
    putGood(m, 'mustard', 1.05, 0.1, -0.7, 0.8);
    sign(m, 'तेल मिल', 'Oil press', 0, 1.78, 1.66, 1.7, '#8a5a1e');
  },
  // A foot-worked beam that pounds rice in a stone bowl.
  ricemill(m) {
    base(m, 3.2, 2.1, 0.08, '#d2b07a');
    posts(m, 2.9, 1.6, 1.9);
    gable(m, 0, 1.9, 0, 3.4, 2.3, 0.95, thatch);
    m.branch([-1.15, 0.62, 0], [1.1, 0.5, 0], 0.12, 0.1, wood);
    for (const z of [-0.22, 0.22]) m.box(-0.1, 0.08, z, 0.14, 0.62, 0.14, darkWood);
    m.branch([-0.1, 0.55, -0.3], [-0.1, 0.55, 0.3], 0.05, 0.05, darkWood);
    m.branch([1, 0.55, 0], [1, 0.14, 0], 0.09, 0.07, darkWood);
    turned(m, 1, 0, [[0.08, 0.34], [0.22, 0.36], [0.24, 0.26]], darkStone, 12);
    turned(m, 1, 0, [[0.245, 0.24], [0.27, 0.08]], '#fff8e4', 12);
    m.branch([-1.2, 1.15, -0.45], [-1.2, 1.15, 0.45], 0.035, 0.035, paleWood);
    for (const z of [-0.42, 0.42]) m.box(-1.2, 0.08, z, 0.08, 1.08, 0.08, wood);
    putGood(m, 'chiura', 0.2, 0.08, 0.72, 0.62);
    putGood(m, 'bhuja', 0.72, 0.08, 0.78, 0.46);
    sack(m, -0.6, 0.72, '#d9bd8a', 0.95, 0.08, '#fff8e4');
    sign(m, 'ढिकी', 'Dhiki', 0, 1.66, 1.22, 1.2, '#7a4a2a');
  },
  // Cane rollers under a tin roof, with a boiling pan and a chimney.
  sugarmill(m) {
    base(m, 4.3, 3.2, 0.1, '#cfc3a8');
    m.box(-0.95, 0.1, -0.35, 2.1, 2, 2.2, '#d98f62');
    for (let i = 0; i < 6; i++) m.box(-0.95, 0.3 + i * 0.3, 0.76, 2.12, 0.025, 0.02, '#b8704a');
    door(at(m, 0, 0.1, 0), -1.3, 0.78, 0.66, 1.3, '#3f7f5c');
    windowPane(m, -0.4, 0.95, 0.77, 0.5, 0.5);
    gable(m, -0.95, 2.08, -0.35, 2.5, 2.75, 0.95, ['#8794a0', '#7c8a96', '#8794a0', '#7c8a96'], '#d98f62');
    turned(m, 0.35, -0.95, [[0.1, 0.32], [1.2, 0.26], [3.3, 0.18], [3.38, 0.24], [3.5, 0.24]], (_, k) => (k > 2 ? darkStone : brick), 10);
    puff(m, 0.35, 3.7, -0.95, 1.4);
    // The rollers with cane going through.
    m.box(1.35, 0.1, 0.1, 0.95, 0.5, 0.62, '#3f7f5c');
    for (const s of [-1, 1]) m.box(1.35 + s * 0.4, 0.6, 0.1, 0.12, 0.62, 0.5, '#2f6b4b');
    for (const y of [0.76, 1.02]) m.branch([0.98, y, 0.1], [1.72, y, 0.1], 0.125, 0.125, tin);
    hoop(at(m, 1.86, 0.9, 0.1, PI / 2), 0, 0, 0, 0.42, 0.08, 0.08, '#d2333a', 14);
    for (let i = 0; i < 4; i++) at(m, 0, 0, 0).branch([1.1 + i * 0.13, 0.9, -0.45], [1.1 + i * 0.13, 0.9, 0.95], 0.045, 0.045, i % 2 ? '#a9b83f' : '#c2c94c');
    turned(m, 0.45, 0.85, [[0.1, 0.4], [0.45, 0.4], [0.5, 0.52], [0.62, 0.55]], (_, k) => (k < 1 ? brick : '#5d6066'), 14);
    turned(m, 0.45, 0.85, [[0.6, 0.5], [0.605, 0.1]], '#8a4a1c', 14);
    puff(m, 0.45, 0.78, 0.85);
    putGood(m, 'sugar', -0.45, 0.1, 1.22, 0.66);
    putGood(m, 'sugarcane', 1.75, 0.1, 1.05, 0.95);
    putGood(m, 'sugarcane', 1.5, 0.1, 1.2, 0.85);
    sign(m, 'चिनी मिल', 'Sugar mill', -0.95, 1.86, 1.1, 1.75, '#8f2c22');
  },
  // An open loom with a half-woven Dhaka cloth.
  loom(m) {
    base(m, 3.2, 3.2, 0.14, '#d9c29a');
    m.box(0, 0.14, -1.05, 2.8, 1.95, 0.9, '#f0dcb4');
    m.box(0, 0.14, -1.05, 2.84, 0.5, 0.94, '#8f1f3c');
    for (const x of [-0.85, 0.85]) windowPane(m, x, 0.85, -0.58, 0.62, 0.62);
    for (const x of [-1.3, 1.3]) m.box(x, 0.14, 1.15, 0.13, 1.95, 0.13, wood);
    gable(m, 0, 2.08, 0, 3.4, 3.2, 1, tiles, '#f0dcb4');
    const z = 0.35;
    for (const x of [-0.78, 0.78]) {
      m.box(x, 0.14, z - 0.45, 0.1, 1.4, 0.1, wood);
      m.box(x, 0.14, z + 0.45, 0.1, 0.8, 0.1, wood);
      m.box(x, 0.86, z, 0.1, 0.09, 1, wood);
    }
    m.branch([-0.82, 1.46, z - 0.45], [0.82, 1.46, z - 0.45], 0.05, 0.05, paleWood);
    m.branch([-0.82, 0.88, z + 0.45], [0.82, 0.88, z + 0.45], 0.075, 0.075, '#d2333a');
    const colors = ['#d2333a', '#1f2430', '#f3e3c0', '#e8762e', '#2a62b8', '#ffc647'];
    for (let i = 0; i < 12; i++) {
      const x = -0.66 + i * 0.12;
      m.quad([x - 0.02, 1.44, z - 0.44], [x + 0.02, 1.44, z - 0.44], [x + 0.02, 0.95, z], [x - 0.02, 0.95, z], '#fff6e4');
      for (let k = 0; k < 4; k++) m.quad([x - 0.06, 0.95 - k * 0.012, z + k * 0.11], [x + 0.06, 0.95 - k * 0.012, z + k * 0.11], [x + 0.06, 0.938 - k * 0.012, z + (k + 1) * 0.11], [x - 0.06, 0.938 - k * 0.012, z + (k + 1) * 0.11], colors[(i + k * 2) % 6]);
    }
    m.box(0, 0.14, 1.05, 0.95, 0.36, 0.3, paleWood);
    putGood(m, 'yarn', -1, 0.14, 1.05, 0.55);
    putGood(m, 'topi', 1.02, 0.5, 0.75, 0.42);
    m.box(1.02, 0.14, 0.75, 0.5, 0.36, 0.5, wood);
    m.quad([-1.4, 1.7, 1.24], [-0.7, 1.7, 1.24], [-0.7, 1.05, 1.26], [-1.4, 1.05, 1.26], '#b8345a');
    sign(m, 'तान घर', 'Weaving', 0.2, 1.84, 1.66, 1.5, '#5b2f1c');
  },
  // Jars of pickle sunning on a rack.
  achar(m) {
    base(m, 3.2, 2.1, 0.1, '#e0c89a');
    m.box(0, 0.1, -0.55, 2.7, 1.75, 0.75, '#f3d79a');
    m.box(0, 0.1, -0.55, 2.74, 0.42, 0.79, '#c8452d');
    m.box(0, 0.72, -0.16, 1.9, 0.92, 0.1, '#3a221a');
    for (const y of [0.76, 1.2]) {
      m.box(0, y - 0.04, -0.02, 1.95, 0.05, 0.28, paleWood);
      for (let i = 0; i < 6; i++) putGood(m, ['tomatoAchar', 'lapsiAchar', 'mulaAchar', 'akabareAchar'][(i + (y > 1 ? 2 : 0)) % 4], -0.8 + i * 0.32, y, 0, 0.4);
    }
    gable(m, 0, 1.85, -0.5, 3.1, 1.5, 0.75, tiles, '#f3d79a');
    awning(m, 0, 1.8, 0.02, 2.7, 0.75, 0.36, ['#e8432e', '#fff1d3']);
    for (const x of [-1.25, 1.25]) m.branch([x, 0.1, 0.72], [x, 1.48, 0.72], 0.04, 0.04, wood);
    // A tray of chillies and a big ceramic jar.
    m.box(0.5, 0.42, 0.68, 1.1, 0.06, 0.5, straw);
    for (const x of [0.05, 0.95]) m.box(x, 0.1, 0.68, 0.06, 0.34, 0.4, wood);
    for (let i = 0; i < 22; i++) m.branch([0.06 + (i % 8) * 0.125, 0.5, 0.54 + Math.floor(i / 8) * 0.13], [0.13 + (i % 8) * 0.125, 0.5, 0.6 + Math.floor(i / 8) * 0.13], 0.03, 0.008, i % 4 ? '#e22b1c' : '#ff7a2a');
    turned(m, -0.72, 0.62, [[0.1, 0.22], [0.3, 0.34], [0.55, 0.3], [0.68, 0.2], [0.72, 0.24]], (_, k) => (k % 2 ? '#a9622f' : '#fff1d3'), 12);
    turned(m, -0.72, 0.62, [[0.72, 0.22], [0.8, 0.05]], '#c8452d', 12);
    sign(m, 'अचार घर', 'Achar', 0, 1.86, 0.3, 1.6, '#8f2c22');
  },
  // Towers of steamers behind a red counter.
  momo(m) {
    base(m, 3.2, 3.2, 0.1, '#d9d2c4');
    m.box(0, 0.1, -1.2, 2.8, 2.05, 0.35, '#c8322c');
    for (const s of [-1, 1]) m.box(s * 1.33, 0.1, -0.5, 0.14, 2.05, 1.6, '#c8322c');
    m.box(0, 1.2, -1.01, 2.5, 0.8, 0.05, '#fff1d3');
    m.box(0, 2.12, -0.35, 3.05, 0.14, 2.1, '#8f1f1c');
    awning(m, 0, 2.2, 0.6, 3.05, 0.85, 0.42, ['#d2333a', '#fff6e4']);
    for (const x of [-1.42, 1.42]) m.branch([x, 0.1, 1.4], [x, 1.82, 1.4], 0.045, 0.045, wood);
    counter(m, 0, 0.45, 2.7, 0.62, '#c8322c', 0.92);
    // Steamers on the boil.
    for (const [x, n] of [[-0.85, 4], [-0.18, 3]] as const) {
      turned(m, x, 0.42, [[1, 0.27], [1.12, 0.3]], '#aeb9c0', 14);
      for (let k = 0; k < n; k++) {
        turned(m, x, 0.42, [[1.12 + k * 0.15, 0.27], [1.25 + k * 0.15, 0.28]], k % 2 ? '#d9e2e7' : '#c4cfd6', 14);
        turned(m, x, 0.42, [[1.25 + k * 0.15, 0.3], [1.27 + k * 0.15, 0.3]], '#97a4ad', 14);
      }
      turned(m, x, 0.42, [[1.12 + n * 0.15, 0.28], [1.2 + n * 0.15, 0.16], [1.24 + n * 0.15, 0.04]], '#e9f1f4', 14);
    }
    putGood(m, 'vegMomo', 0.5, 1, 0.46, 0.5);
    putGood(m, 'jholMomo', 1.02, 1, 0.42, 0.42);
    // A big momo on the roof.
    turned(m, 0, -0.3, [[2.26, 0.5], [2.5, 0.72], [2.8, 0.62], [3.02, 0.24], [3.16, 0.12], [3.26, 0.17]], (i) => (i % 2 ? '#fff6e3' : '#ecd9b4'), 16);
    for (const s of [-1, 1]) m.crown(s * 0.22, 2.66, 0.38, 0.075, '#3a221a'), m.crown(s * 0.36, 2.52, 0.34, 0.07, '#ff9aa8');
    for (let i = 0; i < 5; i++) m.crown(-0.12 + i * 0.06, 2.53 - 0.05 * Math.sin((i * PI) / 4), 0.43, 0.026, '#c8322c');
    stool(m, -0.75, 1.15);
    stool(m, 0.1, 1.2, gold);
    stool(m, 0.85, 1.12);
    sign(m, 'मःमः', 'Momo', 0, 1.9, 1.52, 1.5, '#8f1f1c', gold);
  },
  chiya(m) {
    base(m, 3.2, 2.1, 0.08, '#cbb68f');
    posts(m, 2.85, 1.55, 1.85);
    gable(m, 0, 1.85, 0, 3.4, 2.35, 0.85, ['#7f8b96', '#8d99a4', '#7f8b96', '#8d99a4']);
    m.box(0, 0.08, -0.75, 2.8, 1.3, 0.1, '#5aa06a');
    counter(m, -0.35, -0.05, 1.9, 0.5, '#e0a83c', 0.82);
    turned(m, -0.95, -0.05, [[0.9, 0.16], [0.96, 0.24], [1.14, 0.25], [1.26, 0.13], [1.3, 0.04], [1.36, 0.05]], '#aeb9c0', 12);
    m.branch([-0.74, 1.06, -0.05], [-0.55, 1.22, -0.05], 0.05, 0.03, '#aeb9c0');
    hoop(m, -0.95, 1.32, -0.05, 0.19, 0.03, 0.03, darkWood, 12);
    puff(m, -0.5, 1.36, -0.05, 0.9);
    for (let i = 0; i < 4; i++) putGood(m, i % 2 ? 'gingerTea' : 'milkTea', -0.28 + i * 0.24, 0.9, 0.05 - 0.13 * (i % 2), 0.24);
    turned(m, 0.42, -0.1, [[0.9, 0.1], [1.12, 0.1]], '#d2333a', 10);
    m.box(1.05, 0.08, 0.15, 0.95, 0.4, 0.34, wood, paleWood);
    m.box(-0.2, 0.08, 0.78, 1.5, 0.38, 0.3, wood, paleWood);
    stool(m, 1.05, 0.75, '#2a62b8');
    putGood(m, 'milkTea', 0.2, 0.46, 0.78, 0.22);
    putGood(m, 'tea', 1.2, 0.08, -0.4, 0.8);
    for (let i = 0; i < 6; i++) m.quad([-1.4 + i * 0.5, 1.84, 0.8], [-1.05 + i * 0.5, 1.84, 0.8], [-1.05 + i * 0.5, 1.62, 0.8], [-1.4 + i * 0.5, 1.62, 0.8], ['#2a62b8', '#ffffff', '#d2333a', '#2f9b5c', '#ffc526'][i % 5]);
    sign(m, 'चिया पसल', 'Chiya', 0, 1.98, 1.02, 1.6, '#2f6b4b');
  },
  // A village kitchen with a mud stove and brass on the shelf.
  bhansa(m) {
    base(m, 4.3, 3.2, 0.16, '#c98a5a');
    m.box(-0.35, 0.16, -0.65, 3.3, 1.95, 1.7, '#f3e3c0');
    m.box(-0.35, 0.16, -0.65, 3.34, 0.7, 1.74, '#b8552f');
    door(at(m, 0, 0.16, 0), -1.35, 0.21, 0.72, 1.4);
    windowPane(m, 0.25, 0.95, 0.2, 0.9, 0.62);
    for (let i = 0; i < 4; i++) pot(m, -0.05 + i * 0.22, 1.02, 0.3, 0.08, gold);
    gable(m, -0.35, 2.1, -0.5, 3.8, 2.6, 1.05, tiles, '#f3e3c0');
    for (const x of [-1.9, 1.2]) m.box(x, 0.16, 0.95, 0.12, 1.75, 0.12, wood);
    m.quad([-2.15, 1.86, 1.1], [1.45, 1.86, 1.1], [1.45, 2.2, 0.35], [-2.15, 2.2, 0.35], '#a14c34');
    chulo(at(m, 0, 0.16, 0), 0.35, 0.72);
    pot(m, 0.35, 0.58, 0.72, 0.27, '#4a4e54', '#fffdf6');
    puff(m, 0.35, 0.98, 0.72, 1.2);
    chulo(at(m, 0, 0.16, 0), 1.15, 0.62);
    pot(m, 1.15, 0.58, 0.62, 0.24, gold, '#f0a52c');
    m.box(-0.7, 0.16, 1.15, 1.2, 0.3, 0.5, wood, paleWood);
    putGood(m, 'dalBhat', -0.98, 0.46, 1.15, 0.42);
    putGood(m, 'kheer', -0.42, 0.46, 1.15, 0.36);
    for (let i = 0; i < 9; i++) m.branch([1.5 + (i % 3) * 0.18, 0.2 + Math.floor(i / 3) * 0.15, -0.9], [1.5 + (i % 3) * 0.18, 0.2 + Math.floor(i / 3) * 0.15, -0.1], 0.08, 0.08, i % 2 ? wood : paleWood);
    bush(m, 1.75, 1.1, 0.24, '#ff9a1e');
    for (let i = 0; i < 6; i++) m.branch([-1.7 + i * 0.32, 1.84, 1.05], [-1.7 + i * 0.32, 1.6, 1.05], 0.045, 0.03, i % 2 ? '#e22b1c' : '#ffc23a');
    sign(m, 'भान्सा घर', 'Bhansa ghar', -0.35, 2.08, 1.08, 1.9, '#5b2f1c');
  },
  selroti(m) {
    base(m, 3.2, 2.1, 0.08, '#e3cfa2');
    posts(m, 2.8, 1.5, 1.9, '#d2333a', 0.1);
    awning(m, 0, 2.2, -0.05, 3.2, 1, 0.42, ['#ffc02e', '#d2333a']);
    awning(at(m, 0, 0, 0, PI), 0, 2.2, 0.05, 3.2, 0.95, 0.42, ['#ffc02e', '#d2333a']);
    chulo(at(m, 0, 0.08, 0), -0.8, 0.25);
    // A wide pan of oil with a sel in it.
    turned(m, -0.8, 0.25, [[0.5, 0.18], [0.58, 0.4], [0.7, 0.48]], '#3a3f45', 16);
    turned(m, -0.8, 0.25, [[0.64, 0.42], [0.645, 0.1]], '#e8a92e', 16);
    putGood(m, 'sel', -0.8, 0.52, 0.25, 0.42);
    puff(m, -0.8, 0.95, 0.25);
    counter(m, 0.55, 0.2, 1.5, 0.52, '#8f1f3c', 0.8);
    putGood(m, 'sel', 0.15, 0.88, 0.2, 0.42);
    putGood(m, 'jeri', 0.62, 0.88, 0.2, 0.4);
    putGood(m, 'malpuwa', 1.05, 0.88, 0.2, 0.36);
    // Finished rings on a pole.
    m.branch([-0.1, 1.55, -0.45], [1.3, 1.55, -0.45], 0.03, 0.03, paleWood);
    for (let i = 0; i < 9; i++) hoop(at(m, 0.02 + i * 0.14, 1.42, -0.45, PI / 2), 0, 0, 0, 0.17, 0.055, 0.05, i % 2 ? '#d9852c' : '#c9701f', 12);
    for (let i = 0; i < 11; i++) m.crown(-1.4 + i * 0.28, 1.72 - 0.12 * Math.sin((i * PI) / 5), 0.98, 0.08, i % 2 ? '#ff9a1e' : '#ffc02e');
    sign(m, 'सेल रोटी', 'Sel roti', 0, 1.98, 0.95, 1.6, '#8f1f3c', gold);
  },
  // A blue handcart with a striped umbrella.
  lassi(m) {
    m.box(0, 0.42, 0, 1.5, 0.62, 0.86, '#3f9fd0', '#e9f7fc');
    m.box(0, 0.46, 0.44, 1.38, 0.5, 0.03, '#ffffff');
    for (let i = 0; i < 5; i++) m.box(-0.55 + i * 0.275, 0.48, 0.46, 0.13, 0.46, 0.02, i % 2 ? '#ffd23c' : '#ff8fa8');
    for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) {
      hoop(m, x, 0.32, z, 0.32, 0.06, 0.06, '#5b3320', 14);
      for (let k = 0; k < 4; k++) m.branch([x, 0.32, z], [x + 0.28 * Math.cos((k * PI) / 2 + 0.4), 0.32 + 0.28 * Math.sin((k * PI) / 2 + 0.4), z], 0.02, 0.02, gold);
    }
    for (const z of [-0.3, 0.3]) m.branch([0.75, 0.85, z], [1.05, 0.98, z], 0.03, 0.03, wood);
    m.branch([1.05, 0.98, -0.34], [1.05, 0.98, 0.34], 0.03, 0.03, wood);
    m.branch([0, 1, -0.2], [0, 2.4, -0.2], 0.035, 0.035, cream);
    turned(m, 0, -0.2, [[1.95, 1.02], [2.2, 0.62], [2.38, 0.12], [2.46, 0]], (i) => (i % 2 ? '#ffffff' : '#ff6f8f'), 12);
    putGood(m, 'mangoLassi', -0.5, 1.04, 0.12, 0.38);
    putGood(m, 'sweetLassi', -0.2, 1.04, 0.2, 0.36);
    putGood(m, 'kulfi', 0.16, 1.04, 0.14, 0.4);
    putGood(m, 'strawberryIce', 0.52, 1.04, 0.1, 0.38);
    stool(m, -0.72, 0.85, '#ff6f8f');
    sign(m, 'लस्सी', 'Lassi', 0, 0.42, 0.5, 0.95, '#c8386a');
  },
  chowmein(m) {
    base(m, 3.2, 2.1, 0.08, '#b9b2a4');
    m.box(0, 0.08, -0.7, 2.9, 2, 0.3, '#2b3340');
    posts(m, 2.85, 1.5, 1.95, '#d2333a', 0.1);
    hip(m, 0, 2, 0, 3.4, 2.3, 0.65, ['#d2333a', '#b8262e', '#d2333a'], 0.35);
    counter(m, 0, 0.15, 2.6, 0.55, '#2b3340', 0.88);
    for (let i = 0; i < 6; i++) m.box(-1.1 + i * 0.44, 0.25, 0.44, 0.2, 0.4, 0.02, i % 2 ? '#ffc02e' : '#d2333a');
    // The wok, mid-toss.
    turned(m, -0.7, 0.15, [[0.98, 0.14], [1.03, 0.32], [1.14, 0.4]], '#22262b', 14);
    m.branch([-0.32, 1.12, 0.2], [0.02, 1.2, 0.32], 0.035, 0.035, wood);
    flames(m, -0.7, 0.92, 0.36, 0.9);
    for (let i = 0; i < 12; i++) m.branch([-0.9 + (i % 5) * 0.09, 1.16 + 0.045 * i, 0.1 + 0.04 * (i % 3)], [-0.76 + (i % 4) * 0.1, 1.22 + 0.045 * i, 0.18], 0.025, 0.025, i % 3 ? '#f2c65a' : '#e3ae3f');
    puff(m, -0.45, 1.75, 0.1, 1);
    putGood(m, 'vegChowmein', 0.28, 0.96, 0.18, 0.42);
    putGood(m, 'thukpa', 0.75, 0.96, 0.14, 0.4);
    putGood(m, 'frenchFries', 1.12, 0.96, 0.15, 0.3);
    for (const x of [-1.15, 1.15]) { turned(m, x, 0.82, [[1.5, 0.1], [1.58, 0.17], [1.74, 0.17], [1.82, 0.1]], '#ff5a3c', 10); m.branch([x, 1.82, 0.82], [x, 1.98, 0.82], 0.01, 0.01, darkWood); }
    stool(m, -0.4, 0.82, gold);
    stool(m, 0.45, 0.85);
    sign(m, 'चाउमिन', 'Chowmein', 0, 1.94, 1.08, 1.5, '#8f1f1c', gold);
  },
  bakery(m) {
    base(m, 3.2, 3.2, 0.14, '#e8d6b0');
    m.box(0, 0.14, -0.35, 2.7, 1.85, 2.1, '#fbe3c4');
    m.box(0, 0.14, -0.35, 2.74, 0.5, 2.14, '#c9793a');
    door(at(m, 0, 0.14, 0), -0.8, 0.72, 0.66, 1.35, '#c9793a', '#fff6e4');
    m.box(0.5, 0.72, 0.7, 1.35, 0.92, 0.08, '#8a4a24');
    m.box(0.5, 0.78, 0.72, 1.23, 0.8, 0.07, '#ffe9b8');
    m.box(0.5, 0.66, 0.86, 1.42, 0.08, 0.36, paleWood);
    putGood(m, 'bread', 0.12, 0.74, 0.88, 0.4);
    putGood(m, 'carrotCake', 0.62, 0.74, 0.88, 0.4);
    putGood(m, 'cheeseToast', 1, 0.74, 0.9, 0.3);
    awning(m, 0.5, 1.9, 0.7, 1.55, 0.6, 0.28, ['#c9793a', '#fff6e4']);
    gable(m, 0, 1.98, -0.35, 3.1, 2.75, 0.98, ['#7a4632', '#8a5340', '#7a4632', '#8a5340'], '#fbe3c4');
    m.box(0.8, 2.4, -0.8, 0.42, 1.15, 0.42, brick);
    m.box(0.8, 3.52, -0.8, 0.54, 0.1, 0.54, darkStone);
    puff(m, 0.8, 3.75, -0.8, 1.2);
    sack(m, -1.2, 1.15, '#eadcc0', 1, 0.14, '#ffffff');
    bush(m, 1.25, 1.35, 0.2, '#ff8fa8');
    // A big loaf over the door.
    putGood(m, 'bread', -0.8, 1.68, 0.86, 0.62);
    sign(m, 'बेकरी', 'Bakery', 0.4, 2.02, 1.12, 1.35, '#8a4a24');
  },
  pizza(m) {
    base(m, 3.2, 3.2, 0.12, '#cfc4b0');
    // The dome oven with a fire inside.
    m.box(-0.55, 0.12, -0.45, 1.9, 0.82, 1.8, '#c96c4c');
    for (let y = 0; y < 3; y++) m.box(-0.55, 0.3 + y * 0.22, -0.45, 1.93, 0.025, 1.83, '#e0977c');
    turned(m, -0.55, -0.5, [[0.94, 0.9], [1.3, 0.86], [1.65, 0.66], [1.88, 0.34], [1.95, 0.05]], (i, k) => ((i + k) % 2 ? '#e8dcc4' : '#f3ead6'), 16);
    m.box(-0.55, 0.94, 0.36, 0.86, 0.6, 0.14, brick);
    m.box(-0.55, 0.96, 0.42, 0.62, 0.46, 0.06, '#1f1410');
    flames(m, -0.65, 0.98, 0.44, 1.3);
    m.box(-0.55, 0.9, 0.62, 1, 0.07, 0.42, stone);
    putGood(m, 'margherita', -0.4, 0.97, 0.66, 0.36);
    turned(m, -0.55, -0.75, [[1.8, 0.17], [2.6, 0.15], [2.62, 0.21], [2.72, 0.21]], brick, 10);
    puff(m, -0.55, 2.92, -0.75, 1.2);
    // A green counter with an umbrella.
    counter(m, 0.92, 0.35, 0.72, 1.5, '#2f8a4c', 0.86);
    putGood(m, 'margherita', 0.92, 0.94, 0.72, 0.5);
    putGood(m, 'mushroomPizza', 0.92, 0.94, 0.05, 0.5);
    m.branch([1.25, 0.12, -0.55], [1.25, 2.35, -0.55], 0.04, 0.04, cream);
    turned(m, 1.05, 0.1, [[1.95, 0.95], [2.2, 0.55], [2.36, 0.08], [2.42, 0]], (i) => ['#2f8a4c', '#ffffff', '#d2333a'][i % 3], 12);
    m.branch([1.25, 2.3, -0.55], [1.05, 2.3, 0.1], 0.03, 0.03, cream);
    for (let i = 0; i < 6; i++) m.branch([-1.42, 0.16 + (i % 3) * 0.16, 0.5 + Math.floor(i / 3) * 0.2], [-1.42 + 0.001, 0.16 + (i % 3) * 0.16, 1.2 + Math.floor(i / 3) * 0.1], 0.075, 0.075, i % 2 ? wood : paleWood);
    crate(m, 0.25, 0.12, 1.28, 0.55, 0.3, 0.42, '#e0301f');
    stool(m, 0.92, 1.36, '#d2333a');
    sign(m, 'पिज्जा', 'Pizza', -0.55, 1.62, 0.52, 1.2, '#2f6b4b');
  },
  newari(m) {
    base(m, 4.3, 3.2, 0.16, '#b9a68c');
    m.box(0, 0.16, -0.45, 3.7, 1.55, 2, brick);
    for (let y = 0; y < 5; y++) m.box(0, 0.4 + y * 0.27, 0.56, 3.72, 0.02, 0.02, '#c67a5b');
    // A row of carved arches across the front.
    for (let i = 0; i < 4; i++) {
      const x = -1.35 + i * 0.9;
      m.box(x, 0.16, 0.57, 0.68, 1.15, 0.05, '#2b1a12');
      for (const s of [-1, 1]) m.box(x + s * 0.4, 0.16, 0.62, 0.13, 1.35, 0.13, darkWood);
      m.box(x, 1.22, 0.62, 0.7, 0.2, 0.1, '#6d4025');
      for (let k = 0; k < 4; k++) m.crown(x - 0.24 + k * 0.16, 1.24, 0.69, 0.05, gold);
    }
    m.box(0, 1.68, -0.45, 3.9, 0.12, 2.2, darkWood);
    m.box(0, 1.8, -0.5, 3.3, 0.72, 1.6, '#b0553a');
    for (let i = -2; i <= 2; i++) windowPane(m, i * 0.6, 1.88, 0.31, 0.46, 0.56, '#4a281a', '#6e4a2e');
    gable(m, 0, 2.52, -0.45, 4.3, 2.9, 0.95, tiles, '#b0553a');
    turned(m, 0, -0.45, [[3.42, 0.1], [3.56, 0.13], [3.64, 0.03], [3.85, 0]], gold, 8);
    m.quad([-2.05, 1.5, 1.2], [2.05, 1.5, 1.2], [2.05, 1.85, 0.6], [-2.05, 1.85, 0.6], '#a14c34');
    m.box(0, 0.16, 1.12, 2.6, 0.34, 0.5, wood, paleWood);
    putGood(m, 'samayBaji', -0.9, 0.5, 1.12, 0.42);
    putGood(m, 'yomari', -0.3, 0.5, 1.12, 0.4);
    putGood(m, 'chatamari', 0.3, 0.5, 1.12, 0.4);
    putGood(m, 'bara', 0.88, 0.5, 1.12, 0.38);
    pot(m, 1.72, 0.16, 1.15, 0.24, gold);
    pot(m, -1.75, 0.16, 1.1, 0.22, '#8a5230', '#fffaf0');
    sign(m, 'नेवारी खाजा', 'Newari khaja', 0, 1.52, 1.24, 2.1, '#5b2f1c', gold);
  },
  // A yellow van with its side window open.
  burger(m) {
    m.box(-0.35, 0.42, 0, 3, 1.55, 1.5, '#ffc02e');
    m.box(-0.35, 0.42, 0, 3.02, 0.4, 1.52, '#d2333a');
    m.box(-0.35, 1.97, 0, 3.06, 0.1, 1.56, '#fff6e4');
    m.box(1.5, 0.42, 0, 0.75, 1, 1.46, '#ffc02e');
    m.quad([1.88, 1.42, 0.68], [1.88, 1.42, -0.68], [1.2, 1.95, -0.68], [1.2, 1.95, 0.68], '#8fc6de');
    m.box(1.9, 0.5, 0, 0.08, 0.26, 1.3, tin);
    for (const z of [-0.5, 0.5]) m.crown(1.9, 0.92, z, 0.1, '#fff4bf');
    for (const x of [-1.25, 1.2]) for (const s of [-1, 1]) {
      hoop(m, x, 0.36, s * 0.72, 0.36, 0.16, 0.16, '#22262b', 16);
      turned(at(m, x, 0.36, s * 0.8), 0, 0, [[-0.02, 0.001], [0, 0.001]], tin, 5);
      hoop(m, x, 0.36, s * 0.73, 0.2, 0.18, 0.18, tin, 10);
    }
    m.box(-0.5, 1, 0.74, 1.85, 0.72, 0.06, '#3a221a');
    m.box(-0.5, 0.94, 0.9, 1.95, 0.07, 0.36, tin);
    awning(m, -0.5, 1.92, 0.75, 1.95, 0.6, 0.22, ['#d2333a', '#fff6e4']);
    putGood(m, 'vegBurger', -1.1, 1, 0.9, 0.34);
    putGood(m, 'frenchFries', -0.62, 1, 0.9, 0.3);
    putGood(m, 'eggBurger', -0.18, 1, 0.9, 0.34);
    putGood(m, 'lemonTea', 0.25, 1, 0.9, 0.3);
    putGood(m, 'vegBurger', -0.5, 2.06, 0, 1.15);
    stool(m, 0.75, 0.98, '#d2333a');
    sign(m, 'बर्गर', 'Burger', 0.92, 1.15, 0.72, 0.85, '#8f1f1c', gold);
  },
};
/** The water wheel, standing upright round its middle. It is drawn on its own so that it can turn. */
export const wheelSpot = { x: 1.62, y: 1.12, z: 0.1 };
export function wheelMesh() {
  const m = villageMesh(true);
  hoop(m, 0, 0, 0, 1.1, 0.1, 0.62, wood, 18);
  hoop(m, 0, 0, 0, 0.22, 0.14, 0.72, darkWood, 10);
  for (let i = 0; i < 12; i++) {
    const [c, s] = [Math.cos((i * PI) / 6), Math.sin((i * PI) / 6)];
    for (const z of [-0.26, 0.26]) m.branch([0, 0, z], [1.05 * c, 1.05 * s, z], 0.035, 0.035, paleWood);
    m.quad([0.86 * c, 0.86 * s, -0.3], [0.86 * c, 0.86 * s, 0.3], [1.16 * c, 1.16 * s, 0.3], [1.16 * c, 1.16 * s, -0.3], '#a9683a');
  }
  return m.vertices();
}
export function stationMesh(kind: StationId) {
  const m = villageMesh(true);
  models[kind](m);
  return m.vertices();
}
