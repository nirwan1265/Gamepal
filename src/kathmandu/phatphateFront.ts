// Phatphate from the street: the corner of Ason Chowk where the brass shop was. One house front has
// the door, the other is an open window with real bikes in it. Inside is src/pasal/phatphate.ts.
import { villageMesh, type V, type VillageMesh } from '../lounge/mesh';
import type { Vehicle } from '../vehicles/garage';
import { bikeModel } from '../vehicles/models';
import type { Place } from './janbahal';
import { label } from './pasal';
import { letters } from './shops';

const timber = '#3f261c',
  carved = '#5d3827',
  light = '#8a5636',
  indigo = '#2b1f73',
  gold = '#ffbe54',
  cream = '#fff4bf',
  dark = '#1d1b29',
  brick = '#a6553c',
  tau = Math.PI * 2;

/** The two fronts, in local metres from Durbar Square: x, z and which way they face. */
const doorFront = { x: -285, z: -60.5, yaw: Math.PI / 2 };
const windowFront = { x: -280, z: -57.5, yaw: Math.PI };
const floor = 0.16;
const inWindow: { bike: Vehicle; x: number; z: number; yaw: number }[] = [
  { bike: 'gaida220', x: -1.85, z: 0.42, yaw: 1.12 },
  { bike: 'aandhi', x: 0.05, z: 0.3, yaw: 1.2 },
  { bike: 'jhilke', x: 1.95, z: 0.42, yaw: 1.12 },
];
// One builder for each bike, so the street renderer uploads each model once.
const builders = Object.fromEntries(inWindow.map(({ bike }) => [bike, () => bikeModel(bike)])) as Record<Vehicle, () => Float32Array>;

/** The room behind both fronts, the posts and the signboard above the awning. */
function shopBay() {
  const m = villageMesh(true);
  const { box } = m;
  box(0, 0, -0.58, 6, 2.75, 0.18, '#7d3f2d');
  for (let r = 0; r < 13; r++) for (let c = 0; c < 8; c++) box(-2.62 + c * 0.75 - (r % 2) * 0.12, 0.1 + r * 0.2, -0.485, 0.7, 0.172, 0.02, ['#9a4b35', brick, '#8d422f', '#b06045'][(r * 7 + c * 3) % 4]);
  box(0, 0, 0.05, 6, 0.1, 1.94, '#6f5a4b', '#a5563f');
  for (const s of [-1, 1]) {
    box(s * 2.9, 0, 0.02, 0.2, 2.83, 0.34, timber);
    for (const y of [0, 1.05, 2.3]) box(s * 2.9, y, 0.02, 0.28, 0.12, 0.42, carved);
  }
  box(0, 2.52, 0.02, 6, 0.24, 0.34, timber);
  // Signboard standing on the front of the awning.
  for (const s of [-1, 1]) box(s * 2.3, 2.7, 1.0, 0.07, 0.5, 0.07, dark);
  box(0, 2.96, 1.06, 5.7, 0.98, 0.1, gold);
  box(0, 3.01, 1.1, 5.56, 0.88, 0.08, indigo);
  letters(m, 'PHATPHATE', 3.22, 1.15, 0.41, gold, 0.78);
  label(m, 'साइकल', -2.0, 3.36, 1.15, 0.4, cream);
  return m;
}

/** A tyre lying flat against the back wall. */
function tyre({ branch }: VillageMesh, x: number, y: number, z: number, r: number, color: string) {
  const at = (i: number): V => [x + r * Math.cos((i * tau) / 14), y + r * Math.sin((i * tau) / 14), z];
  for (let i = 0; i < 14; i++) branch(at(i), at(i + 1), 0.05, 0.05, color);
}

function doorway() {
  const m = shopBay();
  const { box, crown, branch, tri } = m;
  // Double doors with glass panes and brass handles, and a mat.
  box(0, 0.02, 1.35, 1.7, 0.04, 0.8, '#5a4636');
  box(0, 0.1, -0.36, 2.2, 2.45, 0.3, carved);
  for (const s of [-1, 1]) {
    box(s * 0.47, 0.1, -0.16, 0.9, 2.3, 0.08, '#e8a93a');
    box(s * 0.47, 0.95, -0.11, 0.7, 1.32, 0.03, '#2c4a55');
    for (const y of [1.36, 1.8]) box(s * 0.47, y, -0.09, 0.7, 0.04, 0.03, '#e8a93a');
    box(s * 0.47, 0.24, -0.11, 0.7, 0.56, 0.03, '#c98620');
    box(s * 0.1, 1.0, -0.06, 0.04, 0.42, 0.07, cream);
    box(s * 1.12, 0.1, -0.14, 0.2, 2.4, 0.26, timber);
    // Helmets on one side, tyres and a pump on the other.
    if (s < 0)
      for (let r = 0; r < 4; r++) {
        box(-2.02, 0.42 + r * 0.54, -0.2, 1.5, 0.05, 0.46, light);
        for (let c = 0; c < 3; c++) {
          const x = -2.5 + c * 0.48,
            color = ['#d6483b', '#f4efe6', '#1f7383', gold, '#26262e'][(r * 2 + c) % 5];
          crown(x, 0.63 + r * 0.54, -0.2, 0.17, color);
          box(x, 0.52 + r * 0.54, -0.06, 0.24, 0.09, 0.08, dark);
        }
      }
    else {
      for (const [x, y, c] of [[1.62, 1.95, dark], [2.4, 1.95, '#b98149'], [2.0, 1.2, dark]] as const) tyre(m, x, y, -0.4, 0.36, c);
      for (let i = 0; i < 4; i++) box(2.35, 0.1 + i * 0.14, 0.05, 0.72 - i * 0.02, 0.13, 0.72 - i * 0.02, i === 2 ? '#b98149' : dark);
      branch([1.5, 0.1, 0.1], [1.5, 0.8, 0.1], 0.05, 0.05, '#d6483b');
      branch([1.36, 0.95, 0.1], [1.64, 0.95, 0.1], 0.028, 0.028, light);
      branch([1.5, 0.8, 0.1], [1.5, 0.95, 0.1], 0.014, 0.014, '#a9b0b8');
    }
    // A marigold pot each side of the door.
    box(s * 1.2, 0, 1.2, 0.36, 0.32, 0.36, '#b4613c');
    crown(s * 1.2, 0.56, 1.2, 0.27, '#357a3a');
    for (let i = 0; i < 7; i++) crown(s * 1.2 + 0.2 * Math.sin(i * 2.4), 0.72 + 0.06 * Math.cos(i * 2), 1.2 + 0.2 * Math.cos(i * 2.4), 0.07, i % 3 ? '#f79a1f' : '#ffc23d');
  }
  // Marigold garland and leaves over the door.
  for (let i = 0; i <= 14; i++) {
    const u = i / 14,
      x = -1.05 + 2.1 * u,
      y = 2.44 - 0.5 * u * (1 - u);
    crown(x, y, 0.02, 0.06, i % 2 ? '#f79a1f' : '#ffc23d');
    if (i % 2) tri([x - 0.05, y - 0.05, 0.03], [x + 0.05, y - 0.05, 0.03], [x, y - 0.24, 0.03], '#3c8a45');
  }
  return m.vertices();
}

function openWindow() {
  const m = shopBay();
  const { box, quad } = m;
  // Raised floor with a lit edge, a steel sill and lamps above.
  box(0, 0.1, 0.24, 5.56, floor - 0.1, 1.4, '#8a5636', '#b98c59');
  box(0, 0.1, 0.96, 5.56, 0.1, 0.05, gold);
  for (const x of [-1.85, 0.05, 1.95]) {
    box(x, 2.44, 0.1, 0.9, 0.06, 0.2, cream);
    // A painted panel behind each bike, with sunrays.
    const c = x < 0 ? '#17171c' : x > 1 ? '#18308f' : '#35208a';
    box(x, 0.4, -0.46, 1.74, 1.92, 0.04, c);
    for (let i = 0; i < 9; i++) {
      const at = (k: number, r: number): V => [x + r * Math.cos((k * Math.PI) / 18), 0.42 + r * Math.sin((k * Math.PI) / 18), -0.432];
      const [a, b] = [i * 2, i * 2 + 1];
      const reach = (k: number) => Math.min(0.85 / Math.max(0.01, Math.abs(Math.cos((k * Math.PI) / 18))), 1.86 / Math.max(0.01, Math.sin((k * Math.PI) / 18)));
      quad(at(a, 0.2), at(b, 0.2), at(b, reach(b)), at(a, reach(a)), x < 0 ? '#3a3020' : x > 1 ? '#2545cf' : '#5a35d6');
    }
  }
  return m.vertices();
}

/** Put both fronts and the bikes in the window on the street. */
export function addPhatphate(put: Place) {
  put(doorway, doorFront.x, doorFront.z, 4, doorFront.yaw, 0, 60);
  put(openWindow, windowFront.x, windowFront.z, 4, windowFront.yaw, 0, 60);
  const s = Math.sin(windowFront.yaw),
    c = Math.cos(windowFront.yaw);
  for (const { bike, x, z, yaw } of inWindow) put(builders[bike], windowFront.x + x * c + z * s, windowFront.z - x * s + z * c, 1.5, windowFront.yaw + yaw, floor, 34);
}
