import { expect, it } from 'vitest';
import { clearInput, press, release, rules, setShotTime, shotPlan, start, step, trajectory } from './engine';

function windUp(seconds: number) {
  const g = start(42);
  press(g, 'shoot');
  setShotTime(g, seconds);
  return g;
}

it('accelerates through the last quarter and resets after each second on a free kick without running the clock', () => {
  const g = start();
  g.phase = 'freeKick';
  press(g, 'shoot');
  for (const [ticks, percent] of [
    [108, 75],
    [6, 87.5],
    [6, 100],
    [1, 75 / 108],
    [107, 75],
    [12, 100],
  ]) {
    for (let i = 0; i < ticks; i++) step(g);
    expect(g.charge * 100).toBeCloseTo(percent);
  }
  expect(g.time).toBe(0);
  clearInput(g);
  release(g, 'shoot');
  expect(g.flight).toBeNull();
  expect(g.charge).toBe(0);
  press(g, 'shoot');
  step(g);
  expect(g.chargeTime).toBe(rules.step);
});

it('keeps sprinting through the wind-up and releases from the moving ball', () => {
  const g = start();
  for (const p of g.players) if (p.side) p.frozen = 3;
  press(g, 'sprint');
  for (let i = 0; i < 20; i++) step(g, 1);
  const p = g.players[g.owner],
    startX = p.x;
  press(g, 'shoot');
  for (let i = 1; i <= 96; i++) step(g, 1, 0, i / 96);
  expect(g.charge).toBe(1);
  expect(g.stamina).toBeLessThan(1);
  expect(p.x - startX).toBeGreaterThan(6);
  release(g, 'shoot', 1, false, -1);
  expect(g.flight?.start.x).toBe(g.ball.x);
  expect(g.flight?.end.z).toBeLessThan(0);
  expect(g.charge).toBe(0);
  expect(p.vx).toBeGreaterThan(7);
});

it('keeps a left curl aimed at goal even when steering turns the player', () => {
  const g = windUp(0);
  for (let i = 0; i < 25; i++) step(g, -1, -1);
  expect(Math.sin(g.players[g.owner].yaw)).toBeLessThan(0);
  release(g, 'shoot', -1, false, -1);
  expect(g.flight?.end.x).toBe(rules.half);
});

it('increases speed, curl and top-corner placement toward red', () => {
  const [tap, half, peak] = [0, 0.6, 1].map((seconds) => shotPlan(windUp(seconds), 1, 0));
  for (const [a, b] of [
    [tap, half],
    [half, peak],
  ]) {
    expect(b.duration).toBeLessThan(a.duration);
    expect(Math.abs(b.curve)).toBeGreaterThan(Math.abs(a.curve));
    expect(b.end.z).toBeGreaterThan(a.end.z);
    expect(trajectory(b, b.duration).y).toBeGreaterThan(trajectory(a, a.duration).y);
  }
  expect(peak.end.z).toBeGreaterThan(3);
  expect(peak.end.z + rules.radius).toBeLessThan(rules.post);
  const top = trajectory(peak, peak.duration).y;
  expect(top).toBeGreaterThan(2);
  expect(top + rules.radius).toBeLessThan(rules.bar);
});

it.each([-1, 1])('mirrors the loft and low shot for horizontal input %i', (x) => {
  const g = windUp(1);
  const seed = g.seed;
  const high = shotPlan(g, x, -1),
    low = shotPlan(g, x, 1);
  expect(g.seed).toBe(seed);
  expect(high.end.z * x).toBeGreaterThan(3);
  expect(low.end).toEqual(high.end);
  expect(trajectory(high, high.duration / 2).y).toBeGreaterThan(rules.bar);
  expect(trajectory(high, high.duration / 3).z * x).toBeLessThan(0);
  for (const t of [0, 0.2, 0.5, 0.8, 1]) expect(trajectory(low, low.duration * t).y).toBe(rules.radius);
  release(g, 'shoot', -1, false, x);
  for (const t of [0, 0.25, 0.5, 0.75, 1]) {
    expect(trajectory(g.flight!, high.duration * t)).toEqual(trajectory(high, high.duration * t));
  }
});

it('uses the facing side by default, allows a stick override and preserves backward strikes', () => {
  const g = windUp(1);
  g.shotYaw = Math.PI / 4;
  expect(shotPlan(g, 0, 0).end.z).toBeGreaterThan(0);
  expect(shotPlan(g, -1, 0).end.z).toBeLessThan(0);
  g.shotYaw = Math.PI * 0.75;
  expect(shotPlan(g, 0, 0).end.z).toBeLessThan(0);
  g.shotYaw = -Math.PI / 4;
  expect(shotPlan(g, 0, 0).end.x).toBeLessThan(0);
});

it('keeps finishing meaningful on longer, partially charged shots', () => {
  function miss(finishing: number) {
    const g = windUp(0.6);
    g.ratings.finishing = finishing;
    const plan = shotPlan(g, 1, 0);
    release(g, 'shoot', 0, false, 1);
    return Math.abs(g.flight!.end.z - plan.end.z);
  }
  expect(miss(100)).toBeLessThan(miss(50));
});

it('can beat a keeper with a well timed ground shot from outside the goal area', () => {
  const g = windUp(1);
  g.ball.x = rules.half - 10;
  g.players[g.owner].x = g.ball.x - 0.8;
  release(g, 'shoot', 1, false, 1);
  for (let i = 0; g.flight && i < 120; i++) step(g);
  expect(g.score).toEqual([1, 0]);
});

it('blocks a covered shot but lets a curl around the opposite shoulder through', () => {
  for (const side of [-1, 1]) {
    const g = windUp(0);
    const ticks = rules.chargeSeconds / rules.step;
    for (let i = 1; i <= ticks; i++) step(g);
    release(g, 'shoot', 1, false, side);
    for (let i = 0; i < 16; i++) step(g);
    if (side === -1) expect(g.owner).toBe(rules.teamSize + rules.striker);
    else expect(g.flight?.kind).toBe('shot');
  }
});

it('adds shot speed independently of aim and charge', () => {
  const g = windUp(0.7);
  const before = shotPlan(g, 1, 0);
  g.ratings.shotPower = 100;
  const after = shotPlan(g, 1, 0);
  expect(after.duration).toBeLessThan(before.duration);
  expect(after.end).toEqual(before.end);
});
