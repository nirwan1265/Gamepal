import { expect, it } from 'vitest';
import { indoorStep, type IndoorPose } from './indoor';

const spawn = (): IndoorPose => ({ x: 0, z: 0, angle: Math.PI / 2, tilt: 0.5, yaw: Math.PI, stride: 0 });

it('steers independently of a temporary look and follows again on release', () => {
  const p = spawn();
  indoorStep(p, 0, -1, 0.05, 4, () => true, true, true, 0.17);
  expect(p.angle).toBe(Math.PI / 2);
  expect(p.z).toBeCloseTo(-0.2);
  expect(p.x).toBeCloseTo(0);
  for (let i = 0; i < 20; i++) indoorStep(p, 0, 0, 0.05, 4, () => true, true, false, 0.17);
  expect(p.angle).toBeCloseTo(0);
  expect(p.tilt).toBeCloseTo(0.17);
});

it('keeps unlocked walking camera-relative', () => {
  const p = spawn();
  indoorStep(p, 0, -1, 0.05, 4, () => true, false, false, 0.17);
  expect(p.x).toBeCloseTo(-0.2);
  expect(p.angle).toBe(Math.PI / 2);
});

it('rides a bicycle by the shared physics, at a careful speed and never through a wall', () => {
  const p = spawn();
  p.bike = 'rani';
  for (let i = 0; i < 200; i++) indoorStep(p, 0, -1, 0.05, 4, (_, z) => z > -30, false, false, 0.17);
  expect(p.z).toBeGreaterThan(-30);
  expect(p.z).toBeLessThan(-28);
  expect(p.stride).toBe(0);
  expect(p.travel).toBeGreaterThan(27);
  expect(p.angle).toBeCloseTo(0);
  p.bike = undefined;
  indoorStep(p, 0, 0, 0.05, 4, () => true, false, false, 0.17);
  expect(p.ride).toBeUndefined();
});
