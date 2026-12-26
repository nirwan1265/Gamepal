import { gateZ, onAvenue, palaceHeight } from './avenue';
// Local +Z points east, back down the stairway to the bus.
export const steps = 365;
export const rise = 0.165;
export const tread = 0.36;
export const run = steps * tread;
export const top = steps * rise;
export const center = -run - 27;
export const wheelRadius = 10.6;
export const tau = Math.PI * 2;
export const wheels = Array.from({ length: 96 }, (_, i) => {
  const angle = (i * tau) / 96;
  return { x: wheelRadius * Math.sin(angle), z: center + wheelRadius * Math.cos(angle), angle };
});

export type Point = { x: number; z: number };
export const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
export const stepAt = (z: number) => clamp(Math.ceil(-z / tread), 0, steps);
export const ground = (z: number, x = 0) => {
  if (z <= 0) return stepAt(z) * rise;
  if (z >= gateZ) return palaceHeight(x, z);
  if (x < -18.8 && x > -29.2 && z >= 300.27 && z <= 303.09) return 0.35;
  return z >= 14 && Math.abs(x) > 9 ? 0.075 : 0;
};
export const towers = [-10, 10];
export const shrines = [-1, 1].flatMap((side) =>
  [0, 1, 2, 3].map((i) => ({
    x: side * (i < 2 ? 17 : 8),
    z: center + [6, -7, -17, 16][i],
  })),
);
export const buildings = [
  { x: -21, z: center - 17, width: 9, depth: 9 },
  { x: 19, z: center - 18, width: 11, depth: 8 },
  { x: 0, z: center - 22, width: 8, depth: 6 },
  { x: -21, z: center + 15, width: 8, depth: 7 },
  { x: 21, z: center + 15, width: 8, depth: 7 },
];

export function canWalk(x: number, z: number) {
  if (z >= 14) return onAvenue(x, z);
  if (z >= 0) {
    if (Math.abs(x) > 13 || (z > 8.4 && z < 12.5 && x < -2 && x > -10)) return false;
    return !(Math.abs(Math.abs(x) - 5.6) < 1.95 && z < 3.4);
  }
  if (z > -run) return Math.abs(x) < 3.64 && Math.abs(x) > 0.26;
  const dz = z - center;
  if (Math.abs(x) > 25.5 || dz < -25.5 || Math.hypot(x, dz) < wheelRadius + 0.54) return false;
  if (Math.abs(x) < 2.85 && Math.abs(dz - 20) < 1.18) return false;
  if (towers.some((tx) => Math.abs(x - tx) < 2.65 && Math.abs(dz - 20) < 2.65)) return false;
  if (shrines.some((p) => Math.hypot(x - p.x, z - p.z) < 1.25)) return false;
  return !buildings.some((b) => Math.abs(x - b.x) < b.width / 2 + 0.35 && Math.abs(z - b.z) < b.depth / 2 + 0.35);
}

// Retrigger only after leaving a wheel. A stationary visitor can't keep it spinning.
export function spinNearby(p: Point, speeds: number[], touching: boolean[]) {
  let count = 0;
  wheels.forEach((w, i) => {
    const near = Math.hypot(p.x - w.x, p.z - w.z) <= 1.45;
    if (near && !touching[i]) {
      speeds[i] = 11;
      count++;
    }
    touching[i] = near;
  });
  return count;
}
