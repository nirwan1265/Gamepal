import { villageMesh, type V, type VillageMesh } from '../lounge/mesh';
import { roof } from './district';
import { letters } from './shops';
import { palms } from './avenue';

const brick = '#bd593c',
  sand = '#f1d9ba',
  slate = '#383743',
  glass = '#253846',
  light = '#fff4bf',
  brass = '#ffbe54',
  tile = '#565c60';
function block(m: VillageMesh, x: number, z: number, w: number, d: number, floors: number) {
  const h = 3.14 * floors;
  m.box(x, 0, z, w, h, d, brick);
  for (let j = 0; j < floors; j++) {
    const y = j * 3.14;
    m.box(x, y, z, w + 0.13, 0.218, d + 0.13, sand);
    for (const side of [-1, 1]) {
      // Front windows and the returns facing the pool.
      for (let i = 0; i < Math.floor(w / 2.6); i++) {
        const px = x + ((i + 0.5) / Math.floor(w / 2.6) - 0.5) * w,
          pz = z + (side * d) / 2;
        m.box(px, y + 0.57, pz, 1.66, 2.23, 0.17, sand);
        m.box(px, y + 0.75, pz + side * 0.108, 1.36, 1.84, 0.13, (i + 3 * j) % 7 ? glass : light);
        m.box(px, y + 0.75, pz + side * 0.19, 0.081, 1.84, 0.1, sand);
        m.box(px, y + 2.63, pz, 1.97, 0.125, 0.55, slate);
      }
      for (let i = 0; i < Math.floor(d / 3); i++) {
        const px = x + (side * w) / 2,
          pz = z + ((i + 0.5) / Math.floor(d / 3) - 0.5) * d;
        m.box(px, y + 0.57, pz, 0.17, 2.23, 1.63, sand);
        m.box(px + side * 0.11, y + 0.72, pz, 0.13, 1.91, 1.33, (i + j) % 4 ? glass : light);
        m.box(px + side * 0.18, y + 0.72, pz, 0.1, 1.91, 0.089, sand);
      }
    }
  }
  m.box(x, h - 0.12, z, w + 0.37, 0.22, d + 0.37, sand);
  m.box(x, h + 0.09, z, w + 1.51, 0.33, d + 1.51, slate);
  m.box(x, h + 0.41, z, w + 2, 0.146, d + 2, sand);
  roof(m, x, h + 0.54, z, w + 2.4, d + 2.4, 1.9, tile);
}
function palm(m: VillageMesh, x: number, z: number, h: number) {
  m.branch([x, 0, z], [x + 0.23, h, z], 0.26, 0.14, '#7a5846');
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4;
    const leaf = (r: number, y: number, w: number): V => [
      x + 0.23 + r * Math.cos(a) - w * Math.sin(a),
      h + y,
      z + r * Math.sin(a) + w * Math.cos(a),
    ];
    const tip = leaf(2.18 + (i % 3) * 0.34, -0.97 + (i % 4) * 0.46, 0),
      knee = leaf(1, 0.39 + (i % 4) * 0.18, 0);
    for (const s of [-1, 1]) {
      const mid = leaf(1.12, 0.29 + (i % 4) * 0.17, 0.34 * s);
      m.tri(leaf(0, 0, 0), knee, mid, '#41713a');
      m.tri(mid, knee, tip, i % 2 ? '#3c7335' : '#67903d');
    }
  }
}
export function hotel() {
  const m = villageMesh(true);
  m.box(0, -0.41, -17, 40, 0.482, 34, '#c2ac94');
  block(m, 0, -30, 39.98, 10, 3);
  block(m, 16.44, -15, 7.09, 20, 6);
  block(m, 16.44, -5, 8.49, 4.81, 7);
  block(m, -16, -15, 7.98, 19.7, 2);
  block(m, -13, -4.64, 13.9, 8.99, 2);
  block(m, -5, -28.3, 9, 8.1, 5);
  // Brick-lined arrival walk to the main portico.
  m.box(9.6, 0.073, -12.5, 3.64, 0.026, 25, '#bf7960');
  for (const x of [7.86, 11.34]) m.box(x, 0.102, -12.5, 0.09, 0.016, 25, sand);
  m.box(8, 0.1, -24.8, 7.81, 3.2, 0.52, glass);
  for (let i = -3; i <= 3; i++) m.box(8 + i * 1.06, 0.1, -24.47, 0.076, 3.12, 0.135, brass);
  for (const s of [-1, 1]) m.box(8 + s * 0.16, 1.11, -24.35, 0.065, 1.04, 0.09, light);
  m.box(8, 3.16, -23.51, 8.71, 0.5, 3.44, slate);
  for (const s of [-1, 1]) {
    m.box(8 + 3.92 * s, 0.08, -22, 0.42, 3.22, 0.44, brick);
    m.box(8 + 3.92 * s, 2.91, -22, 0.69, 0.33, 0.62, sand);
  }
  roof(m, 8, 3.66, -23.5, 9.33, 4.38, 1.12, tile);
  // Low entrance wall with a gilded nameplate.
  m.box(1, 0.06, -0.72, 11.5, 1.76, 0.92, brick);
  m.box(1, 1.82, -0.72, 11.85, 0.16, 1.14, sand);
  m.box(1, 0.34, -0.23, 10.71, 1.34, 0.15, slate);
  letters(m, 'SOLTINI HOTEL', 0.67, -0.11, 0.656, light, 1);
  for (const x of [-4.8, 6.82, 12.46]) {
    m.box(x, 0, -0.72, 0.69, 2.37, 0.72, brick);
    m.box(x, 2.37, -0.72, 0.93, 0.15, 0.98, sand);
    m.crown(x, 2.83, -0.72, 0.414, brass);
  }
  // Separate casino marquee in the south wing.
  m.box(-13, 0, -0.058, 12.36, 3.17, 0.336, '#4e1e33');
  m.box(-13, 0.11, 0.13, 4.24, 2.86, 0.09, glass);
  m.box(-13, 2.8, 0.5, 10.58, 1.36, 1.26, '#841c37');
  letters(m, 'CASINO', 3.03, 1.15, 0.84, light, -13);
  for (const s of [-1, 1]) {
    m.box(-13 + s * 0.19, 1, 0.218, 0.081, 1, 0.081, brass);
    m.box(-13 + s * 3.67, 0.09, 0.27, 0.32, 2.79, 0.32, sand);
    for (let i = 0; i < 6; i++) m.crown(-13 + s * (3.15 + i * 0.33), 3.49, 1.161, 0.094, brass);
  }
  for (let i = -10; i <= 10; i++) m.crown(-13 + i * 0.473, 2.79, 1.11, 0.087, light);
  // Pool, coping, timber footbridge and a pair of lawns.
  m.box(-0.47, 0.074, -10, 13.17, 0.14, 10.28, sand);
  m.box(-0.47, 0.215, -10, 12.54, 0.016, 9.66, '#22cce9');
  for (const z of [-5.45, -14.55]) m.box(-0.47, 0.232, z, 12.25, 0.006, 0.17, '#1687b1');
  m.box(-0.47, 0.076, -18.86, 13.13, 0.055, 5.93, '#81ad4c');
  for (let i = 0; i < 9; i++) {
    m.box(-3 + i * 0.33, 0.235, -10, 0.317, 0.116, 10.38, '#895139');
  }
  for (const x of [-3.09, -0.27]) {
    m.box(x, 1.16, -10, 0.083, 0.076, 10.3, slate);
    for (let i = 0; i < 9; i++) m.box(x, 0.33, -15 + i * 1.25, 0.069, 0.86, 0.064, slate);
  }
  for (let j = 0; j < 4; j++) {
    const z = -6.31 - j * 2.41;
    m.box(-9.39, 0.079, z, 2.44, 0.4, 0.99, slate);
    m.box(-9.39, 0.48, z, 2.47, 0.13, 1, sand);
    m.box(-10.22, 0.61, z, 0.66, 0.18, 0.87, light);
  }
  for (const { x, z } of palms) {
    m.box(x, 0.08, z, 1.63, 0.34, 1.63, brick);
    m.box(x, 0.42, z, 1.74, 0.124, 1.74, sand);
    m.crown(x, 0.78, z, 0.93, '#456927');
    palm(m, x, z, 5.69 + Math.sin(x) * 0.7);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      m.crown(s * 5.09, 0.49, -16.39 - i * 0.63, 0.6, '#36653b');
      m.crown(s * 5.09, 0.91, -16.39 - i * 0.63, 0.217, i % 2 ? '#de527b' : '#ffb927');
    }
  }
  return m.vertices();
}
