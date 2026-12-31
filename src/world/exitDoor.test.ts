import { describe, expect, it } from 'vitest';
import { clear as casinoClear, exit as casinoExit, spawn as casinoSpawn } from '../casino/floor';
import { gamepalStore } from '../pasal/gamepal';
import { jewelleryStore } from '../pasal/jewellery';
import { pahiranStore } from '../pasal/room';
import { pangraStore } from '../pasal/pangra';
import { phatphateStore } from '../pasal/phatphate';
import { entrance, exit as rosieExit, openFloor } from '../rosie/room';
import { atExit, cameraWall, clearOfDoor, exitDoor, slideOf, throughExit } from './exitDoor';

const buildings = [
  ...[pahiranStore, gamepalStore, jewelleryStore, pangraStore, phatphateStore].map((s) => ({ name: s.title, exit: s.exit, start: s.spawn, clear: s.clear })),
  { name: 'Rosie', exit: rosieExit, start: entrance, clear: openFloor },
  { name: 'Soltini Casino', exit: casinoExit, start: casinoSpawn, clear: casinoClear },
];

describe.each(buildings)('the exit door of $name', ({ exit, start, clear }) => {
  it('is closed on arrival, opens on the way and leads out', () => {
    expect(atExit(exit, start)).toBe(false);
    expect(slideOf(exit, start)).toBeLessThan(0.1);
    const p = { x: 0, z: start.z };
    let steps = 0;
    while (!throughExit(exit, p) && steps++ < 200) {
      const z = p.z + exit.side * 0.05;
      expect(clear(p.x, z) && clearOfDoor(exit, p.x, z), `blocked at z ${z}`).toBe(true);
      p.z = z;
    }
    expect(throughExit(exit, p)).toBe(true);
    expect(slideOf(exit, p)).toBe(1.34);
  });
  it('keeps the camera inside and lets nobody walk through the open doors', () => {
    expect((exit.z - cameraWall(exit)) * exit.side).toBeGreaterThan(0.8);
    expect(clearOfDoor(exit, 1.5 * (exit.size ?? 1), cameraWall(exit) + 0.2 * exit.side)).toBe(false);
  });
});

it('builds finite doors that slide apart', () => {
  const at: number[] = [];
  const draw = exitDoor((data) => (expect(data.every(Number.isFinite)).toBe(true), data), rosieExit);
  draw({ x: 0, z: 1 }, (_, x) => at.push(x));
  expect(at[0]).toBe(0);
  expect(Math.abs(at[1] - at[2])).toBeCloseTo(2.68);
});
