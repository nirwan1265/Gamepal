import { courtyard as inPark, inside, height as deckHeight, parkWalkable } from '../games/skate/park';
import { parkWalk } from './transit';
import { aisleRoute } from '../nepville/plot';
import { leftRim, rightRim, rearRim, precinctBlocked, wheelBanks } from './summit';
import { eastOfHill, inOldTown, oldTownGround } from './oldTown';
import { gateZ, margX, inMarg, onAvenue, palaceHeight } from './avenue';
import { center, rise, run, stairAt, stepAt, top } from './ascent';
export { center, rise, run, stepAt, steps, top } from './ascent';
export const wheelRadius = 10.6;
export const tau = Math.PI * 2;
// The paired eastern doors use a wider opening than the seven single niches.
// Wheel hit points, canopy edges and railings share the same angular spans.
const octant = tau / 8;
export const sanctuaries = [
  ...[-1, 1].map((s) => ({ x: s * 1.15, z: 9.56, angle: 0 })),
  ...Array.from({ length: 7 }, (_, i) => {
    const angle = (i + 1) * octant;
    return { x: 9.68 * Math.sin(angle), z: 9.68 * Math.cos(angle), angle };
  }),
];
export const galleries = Array.from({ length: 8 }, (_, i) => {
  const start = i * octant + (i === 0 ? 0.218 : 0.11);
  const end = (i + 1) * octant - (i === 7 ? 0.218 : 0.11);
  return { start, end, angle: (start + end) / 2, short: i === 0 || i === 7 };
});
export const wheelsPerGallery = 12;
export const wheels = galleries.flatMap(({ start, end }) =>
  Array.from({ length: wheelsPerGallery }, (_, i) => {
    const angle = start + ((end - start) * (i + 0.5)) / wheelsPerGallery;
    return { x: wheelRadius * Math.sin(angle), z: center + wheelRadius * Math.cos(angle), angle };
  }),
);

export const pavilionWheels = wheelBanks.map((w) => ({ ...w, z: center + w.z }));
export const allWheels = [...wheels, ...pavilionWheels];

export type Point = { x: number; z: number };
export const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
export const ground = (z: number, x = 0, deck = false) => {
  if (inside(x, z)) return deckHeight(x, z);
  if (z <= 0 && !eastOfHill(x)) return stepAt(z) * rise;
  if (inOldTown(x, z)) return oldTownGround(x, z, deck);
  if (!inMarg({ x, z })) return 0;
  x -= margX;
  if (z >= gateZ) return palaceHeight(x, z);
  return Math.abs(x) > 9 ? 0.075 : 0;
};
export function canWalk(x: number, z: number) {
  if (inPark(x, z)) return parkWalkable(x, z);
  if (z >= 14 || inOldTown(x, z)) return onAvenue(x, z);
  if (z >= 0) {
    if (x < -13) return parkWalk(x, z);
    if (x > 13) return false;
    if (x < -4.34 && x > -7.88 && z > 0.65 && z < 4.53) return false;
    return true;
  }
  if (z > -run) {
    const stair = stairAt(-z);
    const offset = Math.abs(x - stair.x);
    return offset <= stair.width - 0.33 && offset >= stair.divider;
  }
  return summitClear(x, z);
}

export function summitClear(x: number, z: number, camera = false) {
  const dz = z - center;
  if (
    !camera &&
    (x < leftRim + 0.78 || x > rightRim - 0.78 || dz < rearRim + 0.78 || (dz > 26.1 && Math.abs(x) >= 3.62))
  )
    return false;
  return Math.hypot(x, dz) >= wheelRadius + 0.54 && !precinctBlocked(x, dz, camera);
}

export const leftCourt = { x: -26.5, z: center + 17.25 };
export function summitPath(p: Point, target: Point) {
  const samples = aisleRoute(p, target, (x, z) => z <= -run && canWalk(x, z));
  // Keep turns, skipping intermediate samples on straight sections.
  return samples.filter((q, i) => {
    const a = samples[i - 1],
      b = samples[i + 1];
    return !a || !b || (a.x !== b.x && a.z !== b.z);
  });
}

// Retrigger only after leaving a wheel. A stationary visitor can't keep it spinning.
export function spinNearby(p: Point, speeds: number[], touching: boolean[]) {
  let count = 0;
  allWheels.forEach((w, i) => {
    const near = Math.hypot(p.x - w.x, p.z - w.z) <= (i < wheels.length ? 1.45 : 1.13);
    if (near && !touching[i]) {
      speeds[i] = 11;
      count++;
    }
    touching[i] = near;
  });
  return count;
}

// Drag vertically to look down onto the wheel galleries from above the roofs.
export function stupaCamera(angle: number, elevation: number) {
  const radius = 28 - 8 * elevation,
    height = 13 + 20 * elevation;
  const lower = Math.atan2(height, radius - 11),
    upper = Math.atan2(height - 23.7, radius);
  return {
    x: radius * Math.sin(angle),
    z: center + radius * Math.cos(angle),
    y: top + height,
    angle,
    tilt: (lower + upper) / 2,
    orbitStupa: true,
  };
}
