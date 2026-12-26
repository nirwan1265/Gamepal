import { describe, it, expect } from 'vitest';
import {
  atSoltini,
  avenueLocation,
  casinoDoor,
  enteringCasino,
  canRide,
  stairStart,
  fenceSpans,
  crossings,
  gateZ,
  palaceZ,
  fountainZ,
  trees,
  treeX,
  circleZ,
  destinations,
  shops,
  streetRoute,
  sprintSpeed,
  lamps,
  beds,
  fountains,
} from './avenue';
import { canWalk, ground, type Point } from './hill';

function checkRoute(from: Point, to: Point) {
  const waypoints = streetRoute(from, to, canWalk);
  expect(waypoints.at(-1)).toEqual(to);
  let a = from,
    distance = 0;
  for (const b of waypoints) {
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    distance += d;
    for (let i = 0; i < d; i += 0.1) {
      const x = a.x + ((b.x - a.x) * i) / d,
        z = a.z + ((b.z - a.z) * i) / d;
      if (!canWalk(x, z)) throw new Error('Route blocked at ' + x + ',' + z);
    }
    a = b;
  }
  return distance;
}
describe('Durbar Marg', () => {
  it('is a straight 30 second sprint from the eastern entrance', () => {
    const [start, finish] = destinations;
    expect(checkRoute(start, finish) / sprintSpeed).toBeCloseTo(30, 0);
    for (let z = start.z; z < finish.z; z += 0.1) expect(canWalk(start.x, z)).toBe(true);
  });
  it('connects the bus stop to Soltini and only enters when moving into the doors', () => {
    checkRoute(destinations[0], casinoDoor);
    expect(avenueLocation(casinoDoor)).toBe('Soltini Casino');
    expect(atSoltini(casinoDoor)).toBe(true);
    expect(atSoltini({ x: -24, z: 291 })).toBe(true);
    expect(atSoltini({ x: 11, z: 313 })).toBe(false);
    const threshold = { x: -13.2, z: casinoDoor.z };
    expect(canWalk(threshold.x, threshold.z)).toBe(true);
    expect(enteringCasino(threshold, -1)).toBe(true);
    expect(enteringCasino(threshold, 0)).toBe(false);
    expect(enteringCasino({ ...threshold, z: 310 }, -1)).toBe(false);
    expect(enteringCasino(casinoDoor, -1)).toBe(false);
  });
  it('allows a rental to reach the door and keeps both staircases on foot', () => {
    for (const p of streetRoute(destinations[0], casinoDoor, canWalk)) expect(canRide(p.z)).toBe(true);
    expect(canRide(-0.01)).toBe(false);
    expect(canRide(stairStart)).toBe(false);
    expect(canRide(gateZ)).toBe(true);
  });
  it('connects every entrance and returns through the gate to the bus', () => {
    for (let i = 0; i < destinations.length; i++)
      checkRoute(destinations[i], destinations[(i + 1) % destinations.length]);
    expect(shops.find((s) => s.sign === 'SOLTINI HOTEL')?.side).toBe(-1);
    expect(ground(palaceZ - 1)).toBeCloseTo(2.24);
  });
  it('places every boutique between the roundabout and the palace gate', () => {
    for (const shop of shops) {
      expect(shop.z).toBeGreaterThan(circleZ);
      expect(shop.z).toBeLessThan(gateZ);
    }
    for (const x of [-27, 27]) checkRoute({ x, z: 250 }, destinations[0]);
    checkRoute({ x: 1.5, z: 0 }, destinations[1]);
  });
  it('routes through the Soltini gate and over the bridge, avoiding the pool', () => {
    expect(canWalk(-24, 300)).toBe(false);
    expect(canWalk(-24, 302)).toBe(true);
    expect(ground(302, -24)).toBeCloseTo(0.35);
    checkRoute({ x: -24, z: 302 }, destinations[1]);
    checkRoute({ x: -24, z: 291 }, destinations[0]);
  });
  it('leaves full crossings through the median and a continuous path past the planters', () => {
    for (const z of fenceSpans) expect(canWalk(0, z)).toBe(false);
    for (const z of crossings.filter((z) => z > circleZ)) {
      for (let x = -12; x <= 12; x += 0.25) expect(canWalk(x, z)).toBe(true);
    }
    for (const side of [-1, 1]) {
      for (const z of trees.filter((z) => z > circleZ)) expect(canWalk(treeX(z) * side, z)).toBe(false);
      for (let z = circleZ + 5; z < gateZ - 1; z += 0.25) expect(canWalk(11.55 * side, z)).toBe(true);
    }
  });
  it('connects the two malls to the new dining and fashion blocks on both sides', () => {
    expect(gateZ - circleZ).toBe(160);
    const blocks = shops.filter((s) => s.z >= 320);
    for (const side of [-1, 1]) {
      const row = blocks.filter((s) => s.side === side);
      expect(row.map((s) => s.z)).toEqual([330, 350, 370, 390]);
      for (const shop of row)
        expect(destinations.find((d) => d.name === shop.name)).toMatchObject({ x: side * 11.55, z: shop.z });
    }
  });
  it('keeps the island, street furniture and gardens solid', () => {
    expect(canWalk(0, circleZ)).toBe(false);
    for (const x of [-7, 7]) expect(canWalk(x, circleZ)).toBe(true);
    for (const z of lamps) expect(canWalk(0, z)).toBe(false);
    for (const b of beds) expect(canWalk(b.x, b.z)).toBe(false);
    for (const x of fountains) expect(canWalk(x, fountainZ)).toBe(false);
  });
});
