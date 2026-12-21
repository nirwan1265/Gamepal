import { expect, it } from 'vitest';
import { press, release, setHoldTime, rules, start, step } from './engine';
import { keeperLine } from './formations';
import { inBox } from './restarts';

function possession(caught: boolean) {
  const g = start();
  g.phase = 'play';
  g.owner = -1;
  g.last = caught ? rules.teamSize + rules.striker : 2;
  const k = g.players[0];
  Object.assign(g.ball, { x: k.x + 0.35, z: 0 });
  step(g);
  expect(g.owner).toBe(k.id);
  expect(g.selected).toBe(k.id);
  expect(!!k.gloves).toBe(caught);
  return { g, k };
}

it.each([true, false])('lets the keeper run out, distribute and sprint back (caught %s)', (caught) => {
  const { g, k } = possession(caught);
  press(g, 'sprint');
  for (let i = 0; i < 225; i++) {
    step(g, 1);
    if (!inBox(0, g.ball)) expect(g.ball.y).toBe(rules.radius);
  }
  expect(g.stamina).toBeLessThan(1);
  expect(g.owner).toBe(0);
  expect(inBox(0, k)).toBe(false);
  expect(k.gloves).toBe(0);
  expect(g.ball.x).toBeGreaterThan(k.x);
  release(g, 'sprint');
  const atKick = k.x;
  const kind = caught ? 'lob' : 'pass';
  press(g, kind, g.players[3].x - k.x, g.players[3].z - k.z);
  setHoldTime(g, 1);
  release(g, kind);
  expect(g.flight?.kind).toBe(kind);
  expect(g.selected).toBeGreaterThan(0);
  for (let i = 0; i < 65; i++) step(g, 1);
  expect(k.x).toBeLessThan(atKick - 1.4);
  expect(k.vx).toBeLessThan(-8);
  for (let i = 0; i < 220; i++) step(g, 1);
  expect(k.x).toBeCloseTo(keeperLine, 1);
});
it('leaves the box sideways and cannot pick up the dribble on re-entry', () => {
  const { g, k } = possession(true);
  for (let i = 0; i < 450; i++) step(g, 0, 1);
  expect(inBox(0, k)).toBe(false);
  expect(g.owner).toBe(0);
  for (let i = 0; i < 100; i++) step(g, 0, -1);
  expect(inBox(0, k)).toBe(true);
  expect(k.gloves).toBe(0);
  expect(g.ball.y).toBe(rules.radius);
});
it('loses an exposed touch outside the area and recovers without using hands', () => {
  const { g, k } = possession(false);
  k.x = -24;
  Object.assign(g.ball, { x: -22.6, z: 0 });
  const striker = g.players[rules.teamSize + rules.striker];
  Object.assign(striker, { x: -22.2, z: 0 });
  step(g);
  expect(g.owner).toBe(striker.id);
  expect(g.selected).not.toBe(0);
  for (let i = 0; i < 115; i++) step(g);
  expect(k.x).toBeLessThan(-25);
  expect(k.gloves).toBe(0);
});
it('runs around a stationary player on the direct route home', () => {
  const g = start();
  g.phase = 'play';
  const k = g.players[0],
    blocker = g.players[1];
  Object.assign(k, { x: -24, z: 0 });
  Object.assign(blocker, { x: -32, z: 0, frozen: 5 });
  for (let i = 0; i < 300; i++) {
    step(g);
    expect(Math.hypot(k.x - blocker.x, k.z - blocker.z)).toBeGreaterThanOrEqual(rules.playerDiameter - 1e-6);
  }
  expect(k.x).toBeCloseTo(keeperLine, 1);
});
