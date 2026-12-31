import { describe, expect, it } from 'vitest';
import { canRide, streetRoute } from './avenue';
import { canWalk, ground } from './hill';
import { island as jamalIsland } from './jamalPath';
import { gap, speed, streams, vehicleAt } from './cityTraffic';
import {
  bendCrossings,
  frame,
  kantiStops,
  kantiVisitors,
  kerbLeft,
  kerbRight,
  locate,
  mahankalSite,
  pathEnd,
  temple,
  wallRight,
} from './kantiPath';
import { pier } from './lakesidePath';
import { jamalViews, oldTownLabel, squareX, squareZ } from './oldTown';

const at = (x: number, z: number) => [squareX + x, squareZ + z] as const;
const on = (s: number, d: number) => {
  const p = frame(s, d);
  return at(p.x, p.z);
};
describe('Kanti Path to Jamal', () => {
  it('describes any spot along the bend either way round', () => {
    for (const s of [20, 180, 247, 260, 400, 600, 640, 680])
      for (const d of [-12, 0, 9]) {
        const p = frame(s, d),
          q = locate(p.x, p.z);
        expect(q.s).toBeCloseTo(s, 6);
        expect(q.d).toBeCloseTo(d, 6);
      }
  });
  it('walks and rides the whole way from the hospital into Jamal', () => {
    for (let s = 202; s < pathEnd - 1; s += 0.5) {
      const outer = 0.5 - wallRight(s); // behind the saplings and lamps
      for (const d of [outer, -3, 3, 11.2]) expect(canWalk(...on(s, d)), `${s},${d}`).toBe(true);
      const [x, z] = on(s, -3);
      expect(canRide(z, x, false, true)).toBe(true);
      expect(ground(z, x)).toBeCloseTo(0.075);
      const [px, pz] = on(s, outer);
      expect(ground(pz, px)).toBeCloseTo(0.215);
      expect(canRide(pz, px, false, true)).toBe(false);
      for (const d of [-17, 14]) expect(canWalk(...on(s, d))).toBe(false);
    }
    // And straight on into the Jamal turn.
    for (let z = -100; z < -70; z += 0.5) expect(canWalk(...at(-391, z)), String(z)).toBe(true);
    for (const c of bendCrossings) for (let d = -11; d < 11; d += 0.5) expect(canWalk(...on(c, d))).toBe(true);
    expect(oldTownLabel({ x: on(400, 0)[0], z: on(400, 0)[1] })).toBe('Kanti Path');
  });
  it('climbs either flight to the temple and walks round the pagoda', () => {
    const { x, z } = mahankalSite,
      g = temple.gate.x;
    for (const side of [-1, 1]) {
      let last = 0.215;
      for (let u = 4; u > 0; u -= 0.1) {
        const [wx, wz] = at(x + g + side * u, z + 0.75);
        expect(canWalk(wx, wz), `${side} ${u}`).toBe(true);
        const h = ground(wz, wx);
        expect(h - last).toBeLessThan(0.16);
        last = Math.max(last, h);
      }
      expect(last).toBeCloseTo(0.215 + temple.floor);
    }
    const start = { x: squareX + x, z: squareZ - 385 };
    for (const [u, v] of [
      [4.4, -1.6],
      [-8.3, -9],
      [6, -17.5],
    ]) {
      const goal = { x: squareX + x + u, z: squareZ + z + v };
      expect(canWalk(goal.x, goal.z)).toBe(true);
      expect(streetRoute(start, goal, canWalk).at(-1)).toBe(goal);
    }
    expect(canWalk(...at(x + temple.pagoda.x, z + temple.pagoda.z))).toBe(false);
    expect(canWalk(...at(x - 5, z - 0.4))).toBe(false);
  });
  it('offers places and people only where a visitor can stand', () => {
    for (const q of kantiStops) expect(canWalk(...at(q.x, q.z)), q.name).toBe(true);
    expect(kantiVisitors.length).toBeGreaterThan(50);
    for (const q of kantiVisitors) expect(canWalk(...at(q.x, q.z))).toBe(true);
    const goal = { ...jamalViews[0] };
    const start = { x: on(300, -3)[0], z: on(300, -3)[1] };
    expect(streetRoute(start, goal, canWalk).at(-1)).toBe(goal);
  });
});
describe('two-way traffic', () => {
  it('keeps left on Kanti Path and Jamal, inside the kerbs and clear of the pier and island', () => {
    for (const { name, path } of streams.filter((s) => s.name !== 'h')) {
      for (let i = 1; i < path.length; i++) {
        const p = path.at(i - 1),
          q = path.at(i);
        expect(Math.hypot(p.x - q.x, p.z - q.z), name + i).toBeLessThan(1.02);
        expect(Math.abs(Math.atan2(Math.sin(p.yaw - q.yaw), Math.cos(p.yaw - q.yaw))), name + i).toBeLessThan(0.3);
        expect(Math.hypot(q.x - pier.x, q.z - pier.z), `${name} ${i} pier`).toBeGreaterThan(3.7);
        expect(Math.hypot(q.x - jamalIsland.x, q.z - jamalIsland.z)).toBeGreaterThan(5);
        const { s, d } = locate(q.x, q.z);
        if (q.x > -148 ? q.z > -372.4 : q.z > -84) continue;
        if (q.x > 98 && q.x < 121) continue; // turning at the gate road
        expect(d).toBeLessThan(kerbLeft(s) - 1);
        expect(d).toBeGreaterThan(1 - kerbRight(s));
        // Lane b leaves on the left and comes home on the other side.
        const homeward = name === 'c' || (name === 'b' && i > path.length / 2);
        expect(Math.sign(d)).toBe(homeward ? -1 : 1);
      }
    }
  });
  it('never lets two vehicles meet', () => {
    let closest = Infinity,
      where = '';
    for (let t = 0; t < (2 * gap) / speed; t += 0.08) {
      const cars = streams.flatMap((q) =>
        Array.from({ length: q.count }, (_, i) => ({ q, i, p: vehicleAt(q, i, t) })).filter((c) => c.p),
      );
      for (let i = 0; i < cars.length; i++)
        for (let j = i + 1; j < cars.length; j++) {
          const a = cars[i].p!,
            b = cars[j].p!;
          const dx = a.x - b.x,
            dz = a.z - b.z;
          if (Math.abs(dx) > 9 || Math.abs(dz) > 9) continue;
          // Cars are about 4 m long and 1.8 m wide.
          const along = Math.abs(dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw)),
            across = Math.abs(dx * Math.cos(a.yaw) - dz * Math.sin(a.yaw));
          const free = Math.max(along - 3.4, across - 1.8);
          if (free < closest) {
            closest = free;
            where = `${cars[i].q.name}${cars[j].q.name} ${a.x.toFixed(1)},${a.z.toFixed(1)} ${b.x.toFixed(1)},${b.z.toFixed(1)}`;
          }
        }
    }
    expect(closest, where).toBeGreaterThan(0.2);
  });
});
