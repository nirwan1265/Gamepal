import { expect, it } from 'vitest';
import pitch from '../../games/football/pitch.json';
import { rules, start, press, shotTarget, setShotTime } from '../../games/football/engine';
import { follow, layout, magnification, openingCamera, projectX } from './camera';

it('keeps all four corners visible at kickoff and with Reduce Motion', () => {
  const g = start();
  const camera = openingCamera();
  for (const x of [-rules.half, rules.half]) {
    for (const z of [-rules.width, rules.width]) {
      Object.assign(g.ball, { x, z });
      for (const wide of [false, true]) {
        g.phase = wide ? 'play' : 'kickoff';
        const point = follow(camera, g, 1 / 30, wide);
        expect(point.left).toBeGreaterThan(0.015);
        expect(point.left).toBeLessThan(0.985);
        expect(point.top).toBeGreaterThan(0.2);
        expect(point.top).toBeLessThan(0.98);
        expect(Math.abs(camera.x) + Math.abs(camera.y)).toBe(0);
        expect(camera.zoom).toBe(1);
      }
    }
  }
});

it('tracks a long diagonal ball through a restart without exposing the edge of the artwork', () => {
  const g = start();
  g.phase = 'play';
  g.owner = -1;
  const camera = openingCamera();
  const field = layout(844, 390);
  for (let i = 0; i < 220; i++) {
    const t = Math.max(-1, Math.min(1, (i - 90) / 30));
    Object.assign(g.ball, { x: rules.half * t, z: rules.width * t });
    if (i === 150) g.phase = 'freeKick';
    const point = follow(camera, g, 1 / 30, false);
    expect(Math.abs(point.left - 0.5)).toBeLessThan(0.49);
    expect(Math.abs(point.top - 0.5)).toBeLessThan(0.49);
    expect(Math.abs(camera.x) + 0.5).toBeLessThanOrEqual(
      (field.width * camera.zoom) / magnification / 844 / 2 + 1e-8,
    );
    expect(Math.abs(camera.y) + 0.5).toBeLessThanOrEqual(camera.zoom / 2 + 1e-8);
    if (i === 59) {
      expect(camera.x).toBeLessThan(-0.25);
      expect(camera.y).toBeLessThan(-0.25);
    }
    if (i === 149) {
      expect(camera.x).toBeGreaterThan(0.25);
      expect(camera.y).toBeGreaterThan(0.25);
    }
  }
  expect(camera.zoom).toBeCloseTo(1);
  expect(camera.x).toBeCloseTo(0);
  expect(camera.y).toBeCloseTo(0);
});

it('frames the goal when aiming from midfield without changing the match', () => {
  const g = start();
  press(g, 'shoot');
  const before = structuredClone(g);
  const camera = openingCamera();
  for (let i = 0; i < 60; i++) follow(camera, g, 1 / 60, false);
  const point = follow(camera, g, 1 / 60, false);
  const goal =
    (projectX(rules.half, rules.post) * layout(1, 1).width * camera.zoom) / magnification - camera.x + 0.5;
  expect(point.left).toBeGreaterThan(0.1);
  expect(goal).toBeLessThan(0.95);
  expect(camera.zoom).toBeGreaterThan(1.5);
  expect(camera.zoom).toBeLessThan(magnification);
  expect(g).toEqual(before);
});

it('keeps the low corner above the controls and follows sideways clearances', () => {
  const g = start();
  press(g, 'shoot');
  setShotTime(g, 1);
  for (const yaw of [Math.PI / 2, 0, Math.PI]) {
    const camera = openingCamera();
    g.shotYaw = yaw;
    for (let i = 0; i < 90; i++) follow(camera, g, 1 / 60, false, 1);
    const end = shotTarget(g, 1);
    const top =
      0.5 + ((pitch.midfieldY + end.z * pitch.depthScale) / pitch.height - 0.5) * camera.zoom - camera.y;
    expect(top).toBeGreaterThan(0.08);
    expect(top).toBeLessThan(yaw === Math.PI / 2 ? 0.55 : 0.97);
  }
});
