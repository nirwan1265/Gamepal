import { describe, expect, it } from 'vitest';
import { canRide, streetRoute } from './avenue';
import { ground, canWalk, type Point } from './hill';
import { ason, jamalViews, squareX, squareZ, oldTownLabel } from './oldTown';
import {
  island,
  bridgeHeight,
  bridgeZ,
  farFoot,
  foot,
  police,
  whiteShrine,
  stairs,
} from './jamalPath';

const world = (x: number, z: number) => ({ x: x + squareX, z: z + squareZ });
const junction = jamalViews.at(-1)!;
describe('Ason to the Jamal turn', () => {
  it('guides in both directions on the right of the police post and white shrine', () => {
    for (const [from, to] of [
      [ason, junction],
      [junction, ason],
    ]) {
      const path = streetRoute(from, to, canWalk);
      expect(path.at(-1)).toBe(to);
      let a: Point = from;
      for (const b of path) {
        const n = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) * 10);
        for (let i = 0; i < n; i++) {
          const x = a.x + ((b.x - a.x) * i) / n,
            z = a.z + ((b.z - a.z) * i) / n;
          if (!canWalk(x, z) || !canRide(z, x) || ground(z, x) !== 0.075)
            throw new Error(`Blocked at ${x}, ${z}`);
          for (const landmark of [police, whiteShrine])
            if (Math.abs(x - squareX - landmark.x) < 1) expect(z - squareZ).toBeLessThan(landmark.z - 2);
        }
        a = b;
      }
    }
  });
  it('keeps both fork entrances open around the post and shrine', () => {
    for (const { x, z } of [police, whiteShrine]) expect(canWalk(x + squareX, z + squareZ)).toBe(false);
    for (const z of [-66, -80]) expect(canWalk(squareX - 287, squareZ + z)).toBe(true);
    expect(oldTownLabel(jamalViews[1])).toBe('Chittadhar Marg');
    expect(oldTownLabel(jamalViews[2])).toBe('Bhotahity');
    expect(oldTownLabel(junction)).toBe('Jamal turn');
  });
  it('climbs both stairways on foot and keeps the raised crossing distinct from the road', () => {
    const z = squareZ + bridgeZ;
    for (const { start, depth, y } of stairs) {
      const d = start + depth / 2;
      for (const x of [squareX + foot - d, squareX + farFoot + d]) {
        expect(canWalk(x, z)).toBe(true);
        expect(canRide(z, x)).toBe(false);
        expect(ground(z, x)).toBeCloseTo(0.075 + y);
      }
    }
    expect(ground(z, squareX - 393, true)).toBeCloseTo(0.075 + bridgeHeight);
    expect(ground(z, squareX - 393)).toBeCloseTo(0.075);
    expect(canWalk(squareX - 393, z + 1.5)).toBe(true);
    const end = world(farFoot - 1, bridgeZ);
    for (const [a, b] of [
      [junction, end],
      [end, junction],
    ]) {
      const path = streetRoute(a, b, canWalk);
      expect(path.at(-1)).toBe(b);
      expect(path.some((p) => p.x === foot + squareX)).toBe(true);
    }
  });
});
