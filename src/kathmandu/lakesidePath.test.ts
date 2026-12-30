import { describe, it, expect } from 'vitest';
import { canRide, streetRoute } from './avenue';
import { canWalk, ground, type Point } from './hill';
import {
  enteringRosie,
  rosieDoorstep,
  ason,
  bridgeStep,
  oldTownLabel,
  lakeViews,
  jamalViews,
  squareX,
  squareZ,
} from './oldTown';
import { schoolFenceX, schoolPathEdge, lakeBounds, flights, landings, pier, pond, flyoverHeight } from './lakesidePath';
import { houses, laneMesh } from './basantapur';
import { inCameraPath, margLoop, margTraffic, mayaluLane } from './jamalPath';

const w = (x: number, z: number) => ({ x: x + squareX, z: z + squareZ });
const local = (p: Point) => [p.x - squareX, p.z - squareZ];
type Walker = Point & { deck: boolean };
function follow(start: Walker, path: Point[], ride = false) {
  const p = { ...start };
  for (const end of path) {
    const n = Math.ceil(Math.hypot(end.x - p.x, end.z - p.z) / 0.17);
    for (let i = n; i > 0; i--) {
      const x = p.x + (end.x - p.x) / i,
        z = p.z + (end.z - p.z) / i;
      const height = ground(p.z, p.x, p.deck);
      for (const step of [
        { x, z: p.z },
        { x, z },
      ]) {
        const deck = bridgeStep(p, step.x, step.z, canWalk);
        if (deck === undefined) throw Error('Blocked at ' + local(step) + ' going to ' + local(end));
        Object.assign(p, step, { deck });
      }
      if (Math.abs(ground(p.z, p.x, p.deck) - height) > 0.21) throw Error('Jump at ' + local(p));
      if (ride && (!canRide(p.z, p.x, p.deck) || height !== 0.075)) throw Error('Dismount at ' + local(p));
    }
  }
  return p;
}
describe('Rani Pokhari and the two Jamal bridges', () => {
  it('walks through the aligned gate, up the eleven steps and back without stepping into water', () => {
    const start = { ...w(-398, pond.z), deck: false };
    const end = follow(start, [w(-432, pond.z)]);
    expect(oldTownLabel(end)).toBe('Rani Pokhari');
    expect(ground(end.z, end.x)).toBeCloseTo(1.885);
    expect(canWalk(end.x, end.z + 1.7)).toBe(false);
    follow(end, [w(-398, pond.z)]);
    for (const x of [-399.35, -386.65]) expect(canWalk(squareX + x, squareZ - 46)).toBe(false);
    expect(canWalk(squareX - 469, squareZ + 38.22)).toBe(false);
  });
  it('takes both lanes past the back of Mayalu hall before recycling', () => {
    for (const outer of [true, false]) {
      const end = mayaluLane(outer, outer ? 246 : 235);
      expect(end.x).toBeGreaterThan(-600);
      expect(end.x).toBeLessThan(-553);
      expect(end.z).toBeLessThan(11);
    }
  });
  it('enters Rosie on the final step toward either door and returns outside', () => {
    expect(enteringRosie(lakeViews[5], 1)).toBe(false);
    expect(enteringRosie(rosieDoorstep, 1)).toBe(false);
    for (const offset of [-0.8, 0, 0.8]) {
      const x = rosieDoorstep.x + offset;
      for (let z = lakeViews[5].z; z < squareZ + 42; z += 0.1) expect(canWalk(x, z)).toBe(true);
      const p = { x, z: squareZ + 41.8 };
      expect(enteringRosie(p, 1)).toBe(true);
      expect(enteringRosie(p, 0)).toBe(false);
      expect(enteringRosie(p, -1)).toBe(false);
    }
    expect(enteringRosie(w(-487, 42), 1)).toBe(false);
  });

  it('keeps the Bishnumati houses and raised embankments off the Mayalu roads', () => {
    const overlaps = (x: number, z: number, right: number, far: number) =>
      lakeBounds.some(
        ([a, b, c, d]) => x <= squareX + c && right >= squareX + a && z <= squareZ + d && far >= squareZ + b,
      );
    // The townhouses have an 8.91 m base and projecting windows and balconies.
    for (const { x, z } of houses)
      expect(overlaps(x - 5, z - 5, x + 5, z + 5), 'House at ' + [x, z]).toBe(false);
    const mesh = laneMesh();
    for (let i = 0; i < mesh.length; i += 33) {
      if (Math.max(mesh[i + 1], mesh[i + 12], mesh[i + 23]) <= 0.076) continue;
      const xs = [mesh[i], mesh[i + 11], mesh[i + 22]];
      const zs = [mesh[i + 2], mesh[i + 13], mesh[i + 24]];
      if (overlaps(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)))
        throw Error('River scenery in the street at ' + [xs[0], zs[0]]);
    }
  });
  it('keeps the follow camera clear without hiding people beyond the rider', () => {
    const camera = { x: 3, z: 4 },
      rider = { x: 0, z: 0 };
    expect(inCameraPath(camera, rider, 1.5, 2, 0.75)).toBe(true);
    expect(inCameraPath(camera, rider, 3.1, 4, 0.75)).toBe(true);
    expect(inCameraPath(camera, rider, -1.5, -2, 0.75)).toBe(false);
    expect(inCameraPath(camera, rider, 3, 0, 0.75)).toBe(false);
    expect(inCameraPath(rider, rider, 0, 0, 0.75)).toBe(true);
  });
  it('guides a rider under the first span, right of the pier and left of the garden in either direction', () => {
    for (const [a, b] of [
      [ason, lakeViews[7]],
      [lakeViews[7], ason],
    ]) {
      const path = streetRoute(a, b, canWalk);
      expect(path.at(-1)).toBe(b);
      for (const pt of [
        [-391, -76],
        [-398, 28],
        [-543, 42],
      ])
        expect(path.map(local)).toContainEqual(pt);
      follow({ ...a, deck: false }, path, true);
    }
  });
  it('reaches each labelled viewpoint and returns to the Jamal turn at road level', () => {
    const start = jamalViews.at(-1)!;
    for (const site of lakeViews) {
      expect(oldTownLabel(site)).toBe(site.name);
      for (const [a, b] of [
        [start, site],
        [site, start],
      ]) {
        const path = streetRoute(a, b, canWalk);
        expect(path.at(-1)).toBe(b);
        follow({ ...a, deck: false }, path, true);
      }
    }
  });
  it('links the other Ason lane to the left opening and keeps straight travel possible', () => {
    const via = lakeViews[8];
    const path = streetRoute(ason, via, canWalk);
    expect(path.some((p) => p.x < squareX - 284 && p.z > squareZ - 69)).toBe(true);
    follow({ ...ason, deck: false }, [...path, w(-305, 32), w(-386, 32), w(-388, 32), w(-388, 65)], true);
    for (const [x, z] of [
      [pond.x, pond.z],
      [pier.x, pier.z],
      [-538, 31],
      [-380, -34],
    ])
      expect(canWalk(squareX + x, squareZ + z)).toBe(false);
  });
  it('keeps walkers on the upper crossing until they reach a stair foot', () => {
    const p = follow({ ...w(-373, -75), deck: false }, [w(-393, -75)]);
    expect(p.deck).toBe(true);
    expect(bridgeStep(p, p.x, p.z + 1.4, canWalk)).toBeUndefined();
    expect(bridgeStep({ ...w(-386.2, -75), deck: false }, squareX - 386.1, p.z, canWalk)).toBeUndefined();
    expect(follow(p, streetRoute(p, lakeViews[0], canWalk)).deck).toBe(false);
  });
  it('climbs all six flights, crosses the pier and descends with the guide', () => {
    expect(flights).toHaveLength(6);
    for (const [i, [x, z, yaw]] of flights.entries()) {
      const pad = landings[Math.floor(i / 2)];
      const top = follow({ ...w(x - 0.3 * Math.sin(yaw), z - 0.3 * Math.cos(yaw)), deck: false }, [
        w(pad.x, pad.z),
        w(-393, 32),
      ]);
      expect(ground(top.z, top.x, top.deck)).toBeCloseTo(0.075 + flyoverHeight);
      expect(canRide(top.z, top.x, top.deck)).toBe(false);
      const bottom = w(x - 1.8 * Math.sin(yaw), z - 1.8 * Math.cos(yaw));
      expect(follow(top, [w(pad.x, pad.z), bottom]).deck).toBe(false);
      const route = streetRoute(top, lakeViews[4], canWalk);
      expect(route.at(-1)).toBe(lakeViews[4]);
      expect(follow(top, route).deck).toBe(false);
    }
  });
  it('resumes the guide partway up any flight without jumping a railing', () => {
    for (const [x, z, yaw] of flights) {
      const start = { ...w(x + 7 * Math.sin(yaw), z + 7 * Math.cos(yaw)), deck: true };
      expect(
        bridgeStep(start, start.x + 1.35 * Math.cos(yaw), start.z - 1.35 * Math.sin(yaw), canWalk),
      ).toBeUndefined();
      const path = streetRoute(start, jamalViews.at(-1)!, canWalk);
      expect(path.at(-1)).toBe(jamalViews.at(-1));
      expect(follow(start, path).deck).toBe(false);
    }
  });
  it('takes the Durbar Marg stream round its loop and clear of the bridge pier', () => {
    for (let d = 1; d < margLoop; d++) {
      const a = margTraffic(d - 1),
        b = margTraffic(d);
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(1.4);
      expect(Math.hypot(b.x - pier.x, b.z - pier.z)).toBeGreaterThan(3.95);
    }
  });
});

it('fits overtaking bicycles between the school steps and the rail, reserving the road for motors', () => {
  for (let z = -57; z <= 1; z += 0.25) {
    for (const x of [-386, -384.1]) {
      const p = w(x, z);
      expect(canWalk(p.x, p.z), [x, z].join()).toBe(true);
      expect(canRide(p.z, p.x, false, false)).toBe(true);
      expect(canRide(p.z, p.x, false, true)).toBe(false);
    }
    const lane = w(-390, z);
    expect(canRide(lane.z, lane.x, false, true)).toBe(true);
  }
});

it('allows the gap at the Ason brass shop without crossing the parked bike', () => {
  for (let z = -72; z >= -75; z -= 0.1) {
    const p = w(-254.78, z);
    expect(canWalk(p.x, p.z)).toBe(true);
  }
  const bike = w(-256, -73.45);
  expect(canWalk(bike.x, bike.z)).toBe(false);
});

it('keeps the entire pavement outside both school fences, including the old Jamal rail line', () => {
  for (let z = -66; z <= 6; z += .5) {
    for (const x of [-385.13, schoolPathEdge - .05]) {
      const p = w(x, z);
      expect(canWalk(p.x, p.z)).toBe(true);
    }
    const fence = w(schoolFenceX, z);
    expect(canWalk(fence.x, fence.z)).toBe(false);
  }
});
