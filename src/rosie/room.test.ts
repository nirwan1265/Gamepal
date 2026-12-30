import { expect, it } from 'vitest';
import { atExit, throughExit } from '../world/exitDoor';
import {
  exit,
  doorView,
  cameraFor,
  guests,
  players,
  companions,
  throwers,
  lanes,
  nearStation,
  dartView,
  tables,
  approach,
  openFloor,
  nearTable,
  entrance,
} from './room';
import { hall, roomProps } from './mesh';
import { gateway } from '../kathmandu/jamalShops';
import { lakeViews } from '../kathmandu/oldTown';
import { avenueLocation } from '../kathmandu/avenue';
it('connects the Jamal stop to Rosie and provides ten distinct playable tables', () => {
  expect(avenueLocation(lakeViews[5])).toMatch(/Rosie/);
  for (const game of ['pool', 'snooker']) expect(tables.filter((t) => t.game === game)).toHaveLength(5);
  for (const t of tables) {
    const p = approach(t);
    expect(openFloor(p.x, p.z)).toBe(true);
    expect(nearTable(p.x, p.z)).toBe(t);
    expect(openFloor(t.x, t.z)).toBe(false);
    for (let i = 0; i <= 100; i++) {
      expect(openFloor(0, entrance.z + ((p.z - entrance.z) * i) / 100)).toBe(true);
      expect(openFloor((p.x * i) / 100, p.z)).toBe(true);
    }
  }
});
it('builds finite geometry for the hall and the arched entry', () => {
  for (const data of [hall(), gateway()]) {
    expect(data.length % 33).toBe(0);
    expect(data.every(Number.isFinite)).toBe(true);
  }
});

it('keeps the approach to Jamal clear and only exits through the door', () => {
  expect(atExit(exit, entrance)).toBe(false);
  expect(atExit(exit, { x: 0, z: 0.1 })).toBe(true);
  expect(throughExit(exit, { x: 0, z: 0.1 })).toBe(false);
  expect(throughExit(exit, { x: 0, z: 1.35 })).toBe(true);
  expect(throughExit(exit, { x: 1.45, z: 1.35 })).toBe(false);
  for (let z = doorView.z; z < 1.45; z += 0.1) expect(openFloor(0, z)).toBe(true);
  for (const q of [...guests, ...players]) expect(openFloor(q.x, q.z)).toBe(false);
  for (const data of Object.values(roomProps())) expect(data.every(Number.isFinite)).toBe(true);
});
it('frames the walker from behind without passing through the outer walls', () => {
  for (const p of [entrance, doorView, ...tables.map(approach)]) {
    const cam = cameraFor(p);
    expect(Math.hypot(cam.x - p.x, cam.z - p.z)).toBeGreaterThan(2.9);
    expect(cam.z).toBeLessThan(1.4);
    expect(Math.abs(cam.x)).toBeLessThan(8);
    expect(cam.y).toBeGreaterThan(2);
  }
});
it('separates the six throwing lanes from guests, cue groups and the walking route', () => {
  for (const side of [-1, 1]) expect(lanes.filter((t) => t.side === side)).toHaveLength(3);
  for (const t of lanes) {
    const p = dartView(t);
    expect(nearStation(p.x, p.z)).toBe(t);
    expect(openFloor(p.x, p.z)).toBe(true);
    expect(openFloor(t.x, t.z)).toBe(false);
    expect(openFloor(t.x + t.side, t.z)).toBe(false);
    for (let z = 0; z > t.z; z -= 0.1) expect(openFloor(t.side * 7.2, z)).toBe(true);
    for (const q of [...players, ...companions, ...guests])
      expect(Math.hypot(t.x - q.x, t.z - q.z)).toBeGreaterThan(1.85);
  }
  expect(throwers).toHaveLength(6);
  for (const q of [...companions, ...throwers]) expect(openFloor(q.x, q.z)).toBe(false);
  for (const { t } of players) {
    const n = 1 + companions.filter((c) => c.t === t).length;
    expect(n).toBeGreaterThanOrEqual(2);
    expect(n).toBeLessThanOrEqual(4);
  }
});
