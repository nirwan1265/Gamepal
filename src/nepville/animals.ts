// The farm animals that Chautari does not have: ducks, pigs, buffalo, sheep and bees.
// Hens, cows, goats and yaks come from lounge/livestock.ts. All face +z.
import { animalMesh } from '../lounge/livestock';
import type { HomeId } from './homes';
import { villageMesh, type VillageMesh } from './shapes';

const dark = '#241c1c';
/** Joints 24 and 25 swing the legs in the shared shader. */
function legs(m: VillageMesh, draw: () => void) {
  const start = m.length;
  draw();
  return start;
}
function finish(m: VillageMesh, start: number) {
  const data = m.vertices();
  for (let i = start; i < data.length; i += 11) data[i + 10] = data[i] * data[i + 2] > 0 ? 24 : 25;
  return data;
}
function fourLegs(m: VillageMesh, x: number, z: number, top: number, r: number, color: string, hoof: string) {
  return legs(m, () => {
    for (const s of [-1, 1]) for (const d of [-1, 1]) {
      m.branch([s * x, top, d * z], [s * x, 0.1, d * z], r, r * 0.7, color);
      m.box(s * x, 0, d * z + 0.01, r * 1.7, 0.12, r * 2, hoof);
    }
  });
}
const eyes = (m: VillageMesh, x: number, y: number, z: number, r: number) => {
  for (const s of [-1, 1]) {
    m.crown(s * x, y, z, r, dark);
    m.crown(s * x * 1.06, y + r * 0.4, z + r * 0.55, r * 0.36, '#ffffff');
  }
};
const models: Record<string, () => Float32Array> = {
  Duck() {
    const m = villageMesh(true);
    m.crown(0, 0.28, -0.02, 0.27, '#ffffff');
    m.crown(0, 0.3, -0.22, 0.17, '#ffffff');
    m.branch([0, 0.34, -0.3], [0, 0.5, -0.46], 0.1, 0.02, '#ffffff');
    m.branch([0, 0.36, 0.16], [0, 0.62, 0.22], 0.1, 0.085, '#ffffff');
    m.crown(0, 0.66, 0.24, 0.145, '#ffffff');
    m.box(0, 0.6, 0.41, 0.13, 0.05, 0.17, '#ff9a1e');
    eyes(m, 0.105, 0.7, 0.31, 0.028);
    for (const s of [-1, 1]) {
      m.branch([s * 0.2, 0.34, 0.08], [s * 0.21, 0.32, -0.28], 0.12, 0.03, '#eef0ea');
      m.branch([s * 0.09, 0.12, 0], [s * 0.09, 0.02, 0.03], 0.024, 0.02, '#ff9a1e');
      m.box(s * 0.09, 0, 0.07, 0.12, 0.025, 0.15, '#ff9a1e');
    }
    return m.vertices();
  },
  Pig() {
    const m = villageMesh(true);
    const pink = '#f7a3a8';
    m.branch([0, 0.62, -0.42], [0, 0.62, 0.36], 0.36, 0.36, pink);
    m.crown(0, 0.62, -0.42, 0.39, pink);
    m.crown(0, 0.63, 0.36, 0.38, pink);
    m.crown(0, 0.82, 0.68, 0.3, '#fab0b4');
    m.branch([0, 0.76, 0.86], [0, 0.75, 1.04], 0.145, 0.135, '#f08a92');
    m.branch([0, 0.75, 1.04], [0, 0.75, 1.05], 0.135, 0.01, '#f08a92');
    for (const s of [-1, 1]) {
      m.crown(s * 0.055, 0.76, 1.05, 0.03, '#8f3f48');
      m.branch([s * 0.17, 1, 0.66], [s * 0.25, 1.1, 0.86], 0.11, 0.02, '#f08a92');
    }
    eyes(m, 0.15, 0.92, 0.9, 0.04);
    for (let i = 0; i < 6; i++) m.branch([0.06 * Math.sin(i * 1.6), 0.74 + 0.05 * Math.cos(i * 1.6), -0.76 - i * 0.025], [0.06 * Math.sin((i + 1) * 1.6), 0.74 + 0.05 * Math.cos((i + 1) * 1.6), -0.785 - i * 0.025], 0.025, 0.022, '#f08a92');
    m.crown(0.2, 0.85, -0.2, 0.16, '#8f6a62');
    return finish(m, fourLegs(m, 0.2, 0.33, 0.45, 0.115, pink, '#7a4a4c'));
  },
  Buffalo() {
    const m = villageMesh(true);
    const coat = '#3c3a42';
    m.branch([0, 1, -0.55], [0, 1.02, 0.45], 0.42, 0.43, coat);
    m.crown(0, 1.02, -0.55, 0.45, coat);
    m.crown(0, 1.04, 0.46, 0.46, coat);
    m.branch([0, 1.08, 0.5], [0, 1.16, 0.92], 0.33, 0.24, coat);
    m.crown(0, 1.16, 0.96, 0.28, coat);
    m.branch([0, 1.12, 1.05], [0, 0.98, 1.38], 0.2, 0.15, '#4c4a52');
    m.crown(0, 0.97, 1.38, 0.16, '#6b6770');
    for (const s of [-1, 1]) {
      m.crown(s * 0.07, 1, 1.52, 0.03, dark);
      m.branch([s * 0.24, 1.22, 0.92], [s * 0.5, 1.12, 0.86], 0.09, 0.03, coat);
      // Wide flat horns that sweep back and curl up.
      m.branch([s * 0.15, 1.36, 0.92], [s * 0.52, 1.42, 0.68], 0.085, 0.07, '#8a8278');
      m.branch([s * 0.52, 1.42, 0.68], [s * 0.66, 1.62, 0.42], 0.07, 0.045, '#8a8278');
      m.branch([s * 0.66, 1.62, 0.42], [s * 0.5, 1.8, 0.32], 0.045, 0.008, '#a39b90');
    }
    eyes(m, 0.2, 1.2, 1.14, 0.045);
    m.branch([0, 1.18, -0.94], [0, 0.5, -1.08], 0.05, 0.035, coat);
    m.crown(0, 0.46, -1.08, 0.08, dark);
    m.branch([0, 1.02, 0.72], [0, 1.02, 0.78], 0.37, 0.36, '#c8452d');
    m.crown(0, 0.68, 0.86, 0.09, '#ffc647');
    return finish(m, fourLegs(m, 0.25, 0.5, 0.8, 0.14, coat, dark));
  },
  Sheep() {
    const m = villageMesh(true);
    for (let i = 0; i < 20; i++) {
      const a = i * 2.4,
        z = -0.42 + i * 0.045;
      m.crown(0.26 * Math.sin(a), 0.68 + 0.22 * Math.cos(a), z, 0.21, i % 2 ? '#fffaf0' : '#efe7d8');
    }
    m.crown(0, 0.68, 0, 0.36, '#fffaf0');
    m.crown(0, 0.92, 0.56, 0.2, '#3a3234');
    m.branch([0, 0.9, 0.62], [0, 0.8, 0.82], 0.15, 0.1, '#3a3234');
    m.crown(0, 1.08, 0.5, 0.17, '#fffaf0');
    for (const s of [-1, 1]) m.branch([s * 0.16, 0.98, 0.54], [s * 0.34, 0.9, 0.54], 0.06, 0.02, '#3a3234');
    eyes(m, 0.115, 0.96, 0.71, 0.034);
    m.crown(0, 0.7, -0.56, 0.12, '#fffaf0');
    return finish(m, fourLegs(m, 0.16, 0.3, 0.45, 0.065, '#3a3234', dark));
  },
  Bee() {
    const m = villageMesh(true);
    for (let i = 0; i < 4; i++) m.branch([0, 0, -0.12 + i * 0.06], [0, 0, -0.06 + i * 0.06], 0.07 + 0.015 * (i % 3), 0.075, i % 2 ? dark : '#ffc02e');
    m.crown(0, 0.01, 0.15, 0.07, dark);
    for (const s of [-1, 1]) m.quad([0, 0.07, 0.02], [s * 0.2, 0.17, 0.08], [s * 0.22, 0.16, -0.08], [0, 0.07, -0.04], '#e4f4fb');
    return m.vertices();
  },
};
/** The model for whoever lives in a home, and how big to draw it. */
export const animalOf: Record<HomeId, { mesh: () => Float32Array; size: number }> = {
  coop: { mesh: () => animalMesh('hen'), size: 1 },
  cowshed: { mesh: () => animalMesh('cow'), size: 0.86 },
  goatshed: { mesh: () => animalMesh('goat'), size: 0.62 },
  duckpond: { mesh: models.Duck, size: 0.95 },
  beehives: { mesh: models.Bee, size: 1 },
  pigsty: { mesh: models.Pig, size: 0.92 },
  buffaloshed: { mesh: models.Buffalo, size: 0.86 },
  sheepfold: { mesh: models.Sheep, size: 0.92 },
  yakshed: { mesh: () => animalMesh('yak'), size: 0.92 },
};
