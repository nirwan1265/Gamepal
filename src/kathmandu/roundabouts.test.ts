import { describe, expect, it } from 'vitest';
import { canRide, circleZ, crossings, destinations, fenceSpans, gateZ, margX, streetRoute } from './avenue';
import { streams, vehicleAt } from './cityTraffic';
import { canWalk } from './hill';
import { lakeViews, squareX, squareZ } from './oldTown';
import { fork, house, houseBikes, mayaluIsland, onFork, onMayaluIsland, onPolicePost, policePost } from './roundabouts';
import { brickHouse, forkKerb, island, mayaluMarkings, palaceFlags, policeCircle } from './roundaboutMeshes';

const stream = (name: string) => streams.find((s) => s.name === name)!;
const far = 60; // everything past Mayalu, going up Durbar Marg

describe('the palace roundabout', () => {
  it('sends all the traffic round the police post, past the statue on both sides', () => {
    const { path } = stream('b');
    const sides = new Set<number>();
    let turned = 0,
      last: number | undefined;
    for (let d = 0; d < path.length; d += 0.25) {
      const { x, z } = path.at(d);
      if (x > -560 || z < far) continue;
      const at = [x + squareX, z + squareZ] as const;
      if (!canWalk(...at)) throw Error('Traffic meets an obstacle at ' + [x, z]);
      if (Math.abs(at[1] - circleZ) < 0.15) sides.add(Math.sign(at[0] - margX));
      const away = Math.hypot(x - policePost.x, z - policePost.z);
      expect(away).toBeGreaterThan(policePost.kerb + 1.5);
      if (away > 5.3) continue;
      const angle = Math.atan2(z - policePost.z, x - policePost.x);
      if (last !== undefined) turned += Math.atan2(Math.sin(angle - last), Math.cos(angle - last));
      last = angle;
    }
    expect(sides.size).toBe(2);
    expect(turned).toBeGreaterThan(3); // half way round, keeping left
  });
  it('leaves the top of the avenue open, apart from the post', () => {
    const post = squareZ + policePost.z;
    expect(Math.max(...fenceSpans)).toBeLessThan(post - 15);
    expect(crossings.every((z) => Math.abs(z - post) > 8)).toBe(true);
    expect(canWalk(margX, post)).toBe(false);
    for (let a = 0; a < 7; a += 0.05) {
      const at = { x: margX + 3.2 * Math.cos(a), z: post + 3.2 * Math.sin(a) };
      expect(canWalk(at.x, at.z)).toBe(true);
      expect(canRide(at.z, at.x, false, true)).toBe(true);
    }
  });
});

describe('Mayalu', () => {
  it('only lets traffic drive away beside the house', () => {
    // Anywhere along the front of the house or beside its corner, vehicles go toward Jamal
    // or left down the side road. Nothing comes back the other way.
    let seen = 0;
    for (const { path } of streams)
      for (let d = 0; d < path.length; d += 0.5) {
        const { x, z, yaw } = path.at(d);
        if (x < house.x - 5 || x > -543 || z < 8 || z > 34) continue;
        seen++;
        expect(Math.sin(yaw), [x, z].join()).toBeGreaterThan(-0.05);
        expect(Math.cos(yaw), [x, z].join()).toBeLessThan(0.1);
      }
    expect(seen).toBeGreaterThan(100);
  });
  it('keeps every vehicle off the island, the garden, the house and the pavements', () => {
    for (const { path } of streams)
      for (let d = 0; d < path.length; d += 0.5) {
        const { x, z, yaw } = path.at(d);
        if (x > -515 || z > far) continue;
        for (const side of [-1, 1]) {
          const u = x + side * Math.cos(yaw),
            v = z - side * Math.sin(yaw);
          expect(onMayaluIsland(u, v) || onFork(u, v), [x, z].join()).toBe(false);
          expect(Math.abs(u - house.x) < house.half + 0.3 && v > house.front - 12.3 && v < house.pavement, [x, z].join()).toBe(false);
        }
      }
  });
  it('circles the house for ever, starting and ending out of sight behind it', () => {
    const lap = stream('h');
    expect(lap.count * lap.gap).toBeCloseTo(lap.path.length, 5);
    const [a, b] = [lap.path.at(0), lap.path.at(lap.path.length)];
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.01);
    expect(a.z).toBeLessThan(house.front - 12);
    for (let t = 0; t < 40; t += 0.7) for (let i = 0; i < lap.count; i++) expect(vehicleAt(lap, i, t)).toBeDefined();
  });
  it('lets the player walk round the island and ride from Mayalu to the palace and back', () => {
    const at = (x: number, z: number) => canWalk(x + squareX, z + squareZ);
    expect(at(mayaluIsland.x, mayaluIsland.z)).toBe(false);
    expect(at(fork.tip - 8, fork.z)).toBe(false);
    for (let a = 0; a < 7; a += 0.05)
      expect(at(mayaluIsland.x + 6.6 * Math.cos(a), mayaluIsland.z + 6.6 * Math.sin(a))).toBe(true);
    for (const [x, z] of houseBikes) expect(z).toBeLessThan(house.pavement);
    const palace = destinations.find((d) => d.name === 'Palace garden')!;
    for (const [from, to] of [[lakeViews[7], palace], [palace, lakeViews[7]]]) {
      let a: { x: number; z: number } = from;
      const route = streetRoute(from, to, canWalk);
      expect(route.at(-1)).toEqual(to);
      for (const b of route) {
        const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * 8);
        for (let i = 0; i < n; i++) {
          const x = a.x + ((b.x - a.x) * i) / n,
            z = a.z + ((b.z - a.z) * i) / n;
          expect(canWalk(x, z), [x - squareX, z - squareZ].join()).toBe(true);
          expect(canRide(z, x)).toBe(true);
        }
        a = b;
      }
    }
    expect(gateZ).toBeGreaterThan(squareZ + policePost.z + 10);
  });
});

it('builds every piece from finite numbers', () => {
  for (const build of [brickHouse, forkKerb, island, mayaluMarkings, palaceFlags, policeCircle]) {
    const mesh = build();
    expect(mesh.length).toBeGreaterThan(0);
    expect(mesh.every(Number.isFinite), build.name).toBe(true);
  }
});
