import { villageMesh } from '../lounge/mesh';
import type { Place } from './janbahal';
import { pave } from './jamalJunction';
import { wire } from './newRoad';
import { label } from './pasal';
import { letters } from './shops';
import { schoolFenceX, kerbs, flights, flyoverHeight, pond, pier } from './lakesidePath';
import { school, schoolBay, lakeShrine, reservoir } from './lakeLandmarks';
import { flight, flyover, flyoverSigns, forkGarden, hall } from './jamalFlyover';
import { mayalu, bishwo, dental, block, tower, gateway } from './jamalShops';

const white = '#fff7df',
  black = '#28282f',
  green = '#164637',
  brick = '#974630',
  road = '#504c56';
function paving() {
  const m = villageMesh(true);
  pave(m, -393, 23, 16, 106, road);
  pave(m, -496, 32, 190, 22, road);
  pave(m, -570, 35, 56, 34, road, -0.001);
  pave(m, -537, 15, 24, 12, road);
  // Continue around the ends of the market hall and along its rear wall.
  pave(m, -575, 5, 62, 12, road);
  pave(m, -549.6, 14, 7, 22, road, 0.003);
  pave(m, -601, 22, 8, 44, road, 0.003);
  for (let i = 0; i < 12; i++) {
    m.box(-597 + i * 4, 0.016, 5, 2, 0.014, 0.12, white);
    m.box(-527 - i * 4, 0.016, 40 + Math.min(4, i * 0.5), 2, 0.014, 0.12, white);
  }
  for (let i = 0; i < 6; i++) m.box(-549.6, 0.016, 11 + i * 4, 0.12, 0.014, 2, white);
  for (const [cx, cz, r, sign] of [
    [-559, 59, 21, -1],
    [-555, 11, 5.4, 1],
  ]) {
    for (let i = 0; i < 10; i++) {
      const a = ((i + 0.5) * Math.PI) / 20;
      m.branch(
        [cx + sign * r * Math.cos(a - 0.043), 0.022, cz - r * Math.sin(a - 0.043)],
        [cx + sign * r * Math.cos(a + 0.043), 0.022, cz - r * Math.sin(a + 0.043)],
        0.065,
        0.065,
        white,
      );
    }
  }
  m.box(-386, -0.302, 0, 34, 0.292, 156, '#ae9377');
  m.box(-494, -0.63, 48, 222, 0.52, 48, '#a38f75');
  for (const s of [-1, 1]) {
    const curb = -393 + s * 6.35;
    const edge = s > 0 ? schoolFenceX : -403;
    m.box((curb+edge)/2, -0.2, -27, Math.abs(edge-curb), 0.26, 89, '#cbad90');
    m.box(-466, -0.2, 32 + 8.7 * s, 121, 0.27, 5, '#cbb79c');
    for (let i = 0; i < 20; i++) m.box(-393 + s * 3.4, 0.013, -27 + i * 4.22, 0.094, 0.012, 2, white);
    for (let i = 0; i < 26; i++) m.box(-410 - i * 4.26, 0.016, 32 + (s > 0 ? 6 : -2), 2, 0.009, 0.087, white);
  }
  // The two directions are kept apart by a solid line: down Jamal and out to Mayalu.
  for (const z of [-8, 58]) m.box(-393, 0.013, z, 0.12, 0.012, z < 0 ? 42 : 34, white);
  m.box(-458, 0.016, 32.2, 100, 0.009, 0.12, white);
  // Carry the pavements beneath both flights at every corner. Leave
  // the Ason lane clear under the raised eastern landing.
  for (const s of [-1, 1]) {
    m.box(-393 + s * 8.3, -0.18, 13, 4.06, 0.245, 25, '#cbb79c');
    m.box(-393 + s * 8.3, -0.18, 50, 3.62, 0.245, 23, '#cbb79c');
    m.box(-409, -0.17, 32 + s * 8.46, 26, 0.242, 4.07, '#cbb79c');
  }
  // The flagged Ason exit bends around the school block.
  m.box(-298, -0.16, -66, 18, 0.168, 5, '#c3a88b');
  m.box(-305, -0.172, -15, 5, 0.172, 101, '#c3a88b');
  m.box(-345, -0.169, 32, 78, 0.17, 7, '#afa18b');
  return m.vertices();
}
function fence() {
  const m = villageMesh(true);
  m.box(0, 0, 0, 6, 0.47, 0.37, brick);
  for (let i = 0; i < 4; i++) m.box(0, i * 0.109, 0.194, 6, 0.018, 0.027, '#cb8a64');
  for (const y of [0.47, 1.99]) m.box(0, y, 0, 6, 0.08, 0.17, green);
  for (let i = 0; i < 24; i++) {
    const x = -2.92 + i * 0.25;
    m.box(x, 0.51, 0, 0.049, 1.61, 0.058, green);
    m.box(x, 2.12, 0, 0.064, 0.14, 0.07, '#c89542');
    m.tri([x - 0.047, 2.26, 0.036], [x + 0.047, 2.26, 0.036], [x, 2.37, 0.036], '#ffcc66');
  }
  return m.vertices();
}
function rail() {
  const m = villageMesh(true);
  for (const x of [-2.25, -0.75, 0.75, 2.25]) {
    m.box(x, 0, 0, 1.5, 0.151, 0.29, x < 0 !== Math.abs(x) > 1 ? white : black);
    if (x !== -0.75 && x !== 2.25) continue;
    for (let i = 0; i < 4; i++) m.box(x, 0.146 + 0.228 * i, 0, 0.183, 0.229, 0.18, i % 2 ? white : black);
  }
  for (const y of [0.396, 0.915]) m.box(0, y, 0, 6, 0.066, 0.079, '#cccabe');
  return m.vertices();
}
function light() {
  const m = villageMesh(true);
  m.branch([0, 0, 0], [0, 7.76, 0], 0.11, 0.061, white);
  m.branch([0, 0, 0], [0, 2, 0], 0.13, 0.123, green);
  m.branch([0, 7.34, 0], [0, 8, 2.01], 0.065, 0.038, white);
  m.branch([0, 6.62, 0], [0, 7.63, 0.91], 0.039, 0.034, white);
  m.box(0, 7.93, 2, 0.31, 0.126, 0.83, '#fff5bd');
  m.box(0, 4.22, 0.51, 0.08, 1.45, 0.94, '#c13561');
  for (let i = 0; i < 4; i++) m.box(0, 4.64 + 0.165 * i, 0.54, 0.094, 0.044, 0.52 - i * 0.04, white);
  return m.vertices();
}
function cables() {
  const m = villageMesh(true);
  for (let i = 0; i < 5; i++)
    wire(
      m,
      (t) => [18 * t, 7.28 - i * 0.22 - (0.51 + i * 0.125) * Math.sin(Math.PI * t), i * 0.12],
      i ? 0.018 : 0.033,
      6,
    );
  return m.vertices();
}
function wall() {
  const m = villageMesh(true);
  m.box(0, 0, 0, 9, 2.27, 0.5, '#d2c4a8');
  m.box(0, 2.27, 0, 9, 1.36, 0.38, '#483e34');
  for (let i = 0; i < 9; i++) m.box(i - 4, 0, 0.19, 0.18, 2.29, 0.19, '#bbaa96');
  return m.vertices();
}
function mural() {
  const m = villageMesh(true);
  m.box(0, 0, 0, 8.8, 3.82, 0.14, '#252933');
  wire(m, (t) => [t * 8 - 4, 1.65 + 0.48 * Math.sin(6 * t), 0.104], 0.034);
  for (let i = 0; i < 8; i++)
    m.tri([0, 1.87, 0.12], [-1.7, 2.08, 0.12], [0.62 + i * 0.17, 3.43 - i * 0.19, 0.12], white);
  m.tri([-0.4, 1.94, 0.13], [1.19, 0.9, 0.13], [0.34, 1.97, 0.13], white);
  return m.vertices();
}
function lakeSign() {
  const m = villageMesh(true);
  m.box(0, 0, 0, 3.42, 1, 0.111, green);
  label(m, 'रानीपोखरी', 0, 0.47, 0.063, 0.46, white);
  letters(m, 'RANI POKHARI', 0.12, 0.067, 0.231, white);
  return m.vertices();
}
export function addLakeside(put: Place, trees: (() => Float32Array)[]) {
  const left = Math.PI,
    across = left / 2;
  put(paving, 0, 0, 185, 0, 0, 66, -444, 0);
  put(school, schoolFenceX + 5.98, -34, 35, -across);
  for (let i = -6; i <= 9; i++) put(schoolBay, schoolFenceX + 5.98, -34 + 3.17 * i, 10, -across, 0, 88);
  put(reservoir, pond.x, pond.z, 62);
  put(lakeShrine, pond.x, pond.z, 15, 0, 0, 170);
  put(lakeSign, -402.74, -27.85, 3, across, 1.64);
  for (let i = 0; i < 15; i++) {
    if (i !== 7) put(fence, -403, pond.z + (i - 7) * 6, 4, across);
    put(fence, -406 - 6 * i, 20, 4);
    if (i > 0 && i < 8) put(fence, schoolFenceX, -37 + i * 6, 4, -across);
  }
  for (const k of kerbs) put(rail, k.x, k.z, 4, k.alongZ ? across : 0);
  for (let i = 0; i < 4; i++) {
    put(light, -402, -63 + 18 * i, 9, across);
    put(cables, -402, -63 + 18 * i, 19, -across);
    put(cables, schoolFenceX + .75, -68 + 18 * i, 19, -across);
  }
  for (let i = 0; i < 7; i++) {
    if (i > 0) put(light, -412 - i * 18, 23, 9);
    if (i > 0) put(cables, -430 - i * 18, 23, 19);
    if (i > 0) put(cables, -430 - i * 18, 41.72, 19);
    put(trees[i % 3], -481, -60 + i * 12, 8);
    put(trees[(i + 1) % 3], -474 + i * 11, -67, 8);
    put(trees[i % 3], -418 - i * 10, 18.95, 8);
  }
  for (let i = 0; i < 9; i++) {
    if (i !== 5 && i !== 6) put(wall, -497.5 - i * 9, 20, 6);
    put(trees[i % 3], -498 - i * 8, 18, 8);
  }
  put(mural, -497.5, 20.39, 5);
  for (const z of [-61, -49, -15, -6]) put(trees[1], schoolFenceX + 1.4, z, 8);
  put(flyover, pier.x, pier.z, 15);
  put(flyoverSigns, pier.x + 3.2, 30.26, 9, left, flyoverHeight - 0.72);
  for (const [x, z, yaw] of flights) put(flight, x, z, 17, yaw);
  put(dental, -380.7, 12, 22, -across);
  put(tower, -377.5, 48, 22, -across);
  put(bishwo, -440, 43.42, 31, left);
  put(gateway, -489, 43.54, 13, left);
  put(mayalu, -513, 43.41, 24, left);
  put(forkGarden, -529, 31, 18);
  put(trees[2], -542, 31, 9, 0, 0.61);
  put(hall, -575, 24, 25);
  const blocks = new Map<string, () => Float32Array>();
  function shops(x: number, z: number, yaw: number, w: number, n: number, c: string, name = '') {
    const key = [w, n, c, name].join();
    if (!blocks.has(key)) blocks.set(key, () => block(w, n, c, name));
    put(blocks.get(key)!, x, z, Math.max(n * 3.4 + 4, w), yaw, 0, 103);
  }
  shops(-380, -2, -across, 9, 4, '#d79754', 'CAFE');
  shops(-382, 24.9, -across, 6, 3, '#cc906b', 'TEA');
  shops(-384, 62, -across, 11, 3, '#c59283');
  shops(-404, 49, across, 11, 4, '#86b6ac');
  shops(-413, 43, left, 8, 2, '#ce7b56', 'BYTE BARI');
  shops(-421, 43, left, 8, 2, '#e28861', 'SUNRISE CUP');
  shops(-469, 43, left, 12, 3, '#aeaba4', 'MOBILE');
  shops(-479, 43, left, 8, 3, '#adb8bc', 'CAFE');
  shops(-496, 43, left, 2, 3, '#bbbbad');
  shops(-534, 44, left, 10, 3, '#aa6146', 'TICK TOL');
  for (let i = 0; i < 4; i++)
    shops(-608, 12 + 12 * i, across, 12, 2 + (i % 3), i % 2 ? '#935747' : '#bc9984');
  for (let i = 0; i < 2; i++)
    shops(-547 - 10 * i, 52, left, 10, 3 + (i % 2), i % 2 ? '#cc8660' : '#b9b9ad', 'MARKET');
  for (let i = 0; i < 12; i++) {
    // The last lot is the pavement of Kanti Path's bend.
    const x = -483 + i * 6.51;
    shops(x, -99, 0, 6.5, 2 + (i % 4), i % 2 ? '#a26a50' : '#eee2cd');
    put(trees[i % 3], x, -89, 8);
  }
  for (let i = 0; i < 8; i++)
    shops(-486, -61 + 10 * i, across, 10, 2 + (i % 3), i % 2 ? '#edc35b' : '#e1a27f');
  for (const s of [-1, 1]) {
    for (let i = 0; i < 15; i++)
      shops(
        -305 + s * 2.65,
        -61 + i * 6,
        -s * across,
        6,
        2 + (i % 3),
        i % 2 ? '#c88362' : '#d6a67b',
        i % 2 ? 'CHIYA' : 'PASAL',
      );
    for (let i = 0; i < 10; i++)
      shops(
        -312 - i * 6,
        32 + s * 3.67,
        s > 0 ? left : 0,
        6,
        2 + (i % 3),
        i % 2 ? '#b8806a' : '#dbaf78',
        'STORE',
      );
  }
}
