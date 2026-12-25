import { expect, it } from 'vitest';
import { baseline } from '../../arcade/training';
import { bootContact, rollBall } from './dribble';
import { bindings, passTarget, press, release, rules, seatX, start, step } from './engine';

function run(control: number, sprint: boolean) {
  const g = start(42, 'Normal', { ...baseline, control });
  const p = g.players[g.owner];
  for (const q of g.players) if (q.side) q.frozen = 5;
  if (sprint) press(g, bindings.ShiftLeft);
  const gaps: number[] = [];
  for (let i = 0; i < 120; i++) {
    step(g, 1);
    if (i > 30) gaps.push(g.ball.x - p.x);
  }
  return { g, p, gaps };
}

it('takes longer, catchable sprint touches and tightens them at elite control', () => {
  const jog = run(50, false),
    sprint = run(50, true),
    elite = run(100, true);
  expect(jog.p.x).toBeLessThan(sprint.p.x);
  expect(Math.max(...jog.gaps)).toBeLessThan(1);
  expect(Math.max(...sprint.gaps)).toBeGreaterThan(1.3);
  expect(Math.min(...sprint.gaps)).toBeLessThan(1);
  expect(Math.max(...elite.gaps)).toBeLessThan(1);
  expect(elite.p.x).toBeCloseTo(sprint.p.x);
  for (const { g, p } of [jog, sprint, elite]) {
    for (let i = 0; i < 50; i++) step(g, 0, 1);
    expect(g.owner).toBe(p.id);
    expect(g.ball.z).toBeGreaterThan(p.z);
  }
});
it('rotates by travel and reverses with a rebound', () => {
  const q = [0, 0, 0, 1];
  rollBall(q, Math.PI * rules.radius, 0, rules.radius);
  expect(q[2]).toBeCloseTo(-1);
  rollBall(q, -Math.PI * rules.radius, 0, rules.radius);
  expect(q[3]).toBeCloseTo(1);
});
it('uses directional boot reach and rewards tackling skill', () => {
  const p = { x: 0, z: 0, yaw: Math.PI / 2 };
  expect(bootContact(p, { x: 1.76, z: 0 }, 1, 50)).toBe(false);
  expect(bootContact(p, { x: 1.76, z: 0 }, 1, 100)).toBe(true);
  expect(bootContact(p, { x: 0, z: 1 }, 1, 100)).toBe(false);
});
function defending() {
  const g = start();
  g.phase = 'play';
  g.owner = g.last = rules.teamSize + rules.striker;
  g.decision = 10;
  const p = g.players[g.selected],
    q = g.players[g.owner];
  Object.assign(p, { x: 0, z: 0 });
  Object.assign(q, { x: 1.23, z: 0, yaw: Math.PI / 2 });
  g.ball.x = 0.8;
  return { g, p, q };
}
it.each([1, 3, 5])('penalizes rear contact even on the ball after %i previous fouls', (previous) => {
  const { g, p, q } = defending();
  p.fouls = previous;
  press(g, bindings.KeyA);
  step(g);
  expect(g.owner).toBe(q.id);
  expect(p.out).toBe(previous > 1 ? 10 : 5);
  expect(p.fouls).toBe(previous + 1);
  expect(g.selected).not.toBe(p.id);
  expect(passTarget(g, g.players[0], 1, 0, false)).not.toBe(p.id);
  expect(g.phase).toBe('freeKick');
  const clock = g.remaining;
  const spot = { ...g.ball };
  expect(spot.x).toBeCloseTo(1.23, 1);
  expect(spot.z).toBeCloseTo(0, 1);
  expect(p.bench).toBe('leaving');
  for (let i = 0; i < 100; i++) step(g, 1);
  expect(g.ball).toEqual(spot);
  expect(g.remaining).toBe(clock);
  expect(p.z).toBeLessThan(-1);
  expect(p.z).toBeGreaterThan(rules.benchZ);
  for (let i = 0; i < 100 && !g.flight; i++) step(g);
  expect(g.phase).toBe('play');
  expect(g.flight?.start).toEqual({ x: spot.x, z: spot.z });
  expect(g.last).toBe(q.id);
  for (let i = 0; i < 80 && p.bench !== 'seated'; i++) step(g);
  expect(p.bench).toBe('seated');
  expect(p.x).toBeCloseTo(seatX(p.id));
  expect(p.z).toBeCloseTo(rules.benchZ);
  expect(p.out).toBe(previous > 1 ? 10 : 5);
  // Hold play away from the entry lane for the full suspension.
  q.frozen = 15;
  g.flight = null;
  g.owner = g.last = q.id;
  g.ball.x = q.x;
  g.ball.z = q.z;
  for (const r of g.players) if (!r.bench) r.frozen = 15;
  const ticks = p.out / rules.step;
  for (let i = 0; i < ticks - 1; i++) step(g);
  expect(p.bench).toBe('seated');
  step(g);
  expect(p.bench).toBe('returning');
  expect(p.out).toBe(0);
  for (let i = 0; i < 55; i++) step(g);
  expect(p.bench).toBeNull();
  expect(p.z).toBeGreaterThan(-rules.width);
  expect(p.z).toBeLessThan(-rules.width + 2);
});
it.each(['pass', 'lob', 'shoot'] as const)('waits for a manual %s on a blue free kick', (action) => {
  const g = start();
  g.phase = 'play';
  const red = g.players[rules.teamSize + rules.striker];
  const taker = g.players[g.owner];
  Object.assign(taker, { x: 5, z: 2, yaw: Math.PI / 2 });
  Object.assign(red, { fouls: 1, x: 3.77, z: 2, yaw: Math.PI / 2, challengeTime: 0.2 });
  Object.assign(g.ball, { x: 5.65, z: 2 });
  press(g, 'shoot');
  step(g);
  expect(g.phase).toBe('freeKick');
  expect(g.charging).toBe(false);
  expect(g.selected).toBe(taker.id);
  const spot = { x: g.ball.x, z: g.ball.z };
  expect(spot).toEqual({ x: 5, z: 2 });
  const clock = g.remaining;
  for (let i = 0; i < 350; i++) step(g, 1, -1);
  expect(g.phase).toBe('freeKick');
  expect(g.remaining).toBe(clock);
  expect(red.bench).toBe('seated');
  expect(red.x).toBeGreaterThan(0);
  expect(red.out).toBe(5);
  press(g, action, 1);
  if (action === 'shoot') {
    for (let i = 0; i < 30; i++) step(g, 0, 1);
    expect(g.charge).toBeGreaterThan(0);
    expect(g.ball).toMatchObject(spot);
    release(g, action, 1, true);
    expect(g.phase).toBe('freeKick');
    press(g, action);
  }
  release(g, action);
  expect(g.phase).toBe('play');
  expect(g.flight?.start).toEqual(spot);
  expect(g.flight?.kind).toBe(action === 'shoot' ? 'shot' : action);
  step(g);
  expect(g.remaining).toBeLessThan(clock);
});
it('penalizes body-first contact and preserves the timeout across a goal', () => {
  const { g, p, q } = defending();
  q.yaw = -Math.PI / 2;
  g.ball.z = 1.8;
  p.fouls = 1;
  press(g, bindings.KeyA);
  step(g);
  expect(g.message).toContain('Player first');
  expect(p.out).toBe(5);
  for (let i = 0; i < 70; i++) step(g);
  const before = { x: p.x, z: p.z, bench: p.bench };
  g.phase = 'goal';
  g.delay = rules.step;
  step(g);
  expect(g.players[p.id]).toMatchObject({ ...before, out: 5, fouls: 2 });
  expect(g.owner).not.toBe(p.id);
  expect(g.selected).not.toBe(p.id);
});
it('allows a missed slide with no contact and a brief recovery', () => {
  const { g, p, q } = defending();
  q.x = 12;
  g.ball.x = 11;
  press(g, bindings.ShiftLeft);
  expect(g.sprint).toBe(true);
  press(g, bindings.KeyA);
  for (let i = 0; i < rules.slideTime / rules.step + 4; i++) step(g);
  expect(p.challengeTime).toBe(0);
  expect(p.stun).toBeGreaterThan(0);
  expect(p.fouls).toBe(0);
});
it('lets a defender win an exposed sprint touch earlier than a close touch', () => {
  function intercept(control: number) {
    const g = start(1, 'Normal', { ...baseline, control });
    const runner = g.players[g.selected];
    const defender = g.players[rules.teamSize + rules.striker];
    Object.assign(defender, { x: 3.4, z: 0, yaw: -Math.PI / 2 });
    press(g, 'sprint');
    for (let i = 0; i < 55; i++) {
      step(g, 1);
      if (g.owner !== runner.id) return true;
    }
    return false;
  }
  expect(intercept(50)).toBe(true);
  expect(intercept(100)).toBe(false);
});

it('carries a sprint touch down the old lane through a cut, especially at average control', () => {
  function cut(control: number) {
    const g = start(1, 'Normal', { ...baseline, control });
    for (const p of g.players) if (p.side) p.frozen = 5;
    const runner = g.players[g.owner];
    press(g, bindings.ShiftLeft);
    for (let i = 0; i < 50; i++) step(g, 1);
    const lead = g.ball.x - runner.x;
    for (let i = 0; i < 12; i++) step(g, 0, 1);
    return { lead, extra: g.ball.x - runner.x - lead, forward: g.ball.vx, sideways: runner.vz };
  }
  const normal = cut(50);
  expect(normal.lead).toBeGreaterThan(1.7);
  expect(normal.extra).toBeGreaterThan(0.1);
  expect(normal.forward).toBeGreaterThan(5);
  expect(normal.sideways).toBeGreaterThan(4);
  expect(cut(100).extra).toBeLessThan(normal.extra);
});

it('keeps the D tackle short and commits A feet first with more travel and recovery', () => {
  function miss(key: string, distance = 50) {
    const { g, p, q } = defending();
    g.ratings.slideDistance = distance;
    q.x = 14;
    g.ball.x = 13;
    press(g, bindings[key]);
    release(g, bindings[key]);
    const sliding = p.sliding;
    for (let i = 0; i < 45; i++) step(g, 0, 1);
    return { sliding, x: p.x, remaining: p.challengeTime, cooldown: g.tackle };
  }
  const poke = miss('KeyD'),
    slide = miss('KeyA');
  expect(miss('KeyA', 100).x).toBeGreaterThan(slide.x);
  expect(miss('KeyD', 100).x).toBe(poke.x);
  expect(poke.sliding).toBe(false);
  expect(poke.remaining).toBe(0);
  expect(slide.sliding).toBe(true);
  expect(slide.x).toBeGreaterThan(poke.x + 1.6);
  expect(slide.remaining).toBeGreaterThan(0);
  expect(slide.cooldown).toBeGreaterThan(poke.cooldown);
});

it('knocks the ball free with a tap on D without starting a slide', () => {
  const { g, p, q } = defending();
  q.yaw = -Math.PI / 2;
  press(g, bindings.KeyD);
  release(g, bindings.KeyD);
  step(g);
  expect(g.owner).toBe(-1);
  expect(p.sliding).toBe(false);
  expect(p.followThrough).toBeGreaterThan(0);
  expect(g.ball.vx).toBeGreaterThan(0);
  expect(p.out).toBe(0);
});

it('plants the standing foot on a front-on miss without fouling', () => {
  const { g, p, q } = defending();
  q.yaw = -Math.PI / 2;
  g.ball.z = 1.8;
  press(g, bindings.KeyD);
  expect(p.challengeTime).toBeGreaterThan(0);
  step(g);
  expect(p.fouls).toBe(0);
  expect(p.challengeTime).toBe(0);
  expect(g.owner).toBe(q.id);
});

it('forms a midfield-first wall and allows turning around a stationary free kick', () => {
  const g = start();
  g.phase = 'play';
  const red = g.players[rules.teamSize + rules.striker];
  const taker = g.players[g.owner];
  Object.assign(taker, { x: 25, z: 2, yaw: Math.PI / 2 });
  Object.assign(red, { x: 23.77, z: 2, yaw: Math.PI / 2, challengeTime: 0.2, sliding: true });
  Object.assign(g.ball, { x: 25.65, z: 2 });
  step(g);
  expect(g.wall?.map(w => g.players[w.id].role).sort()).toEqual(['attacker', 'midfielder', 'midfielder']);
  press(g, 'shoot');
  expect(g.charging).toBe(false);
  const spot = { x: g.ball.x, z: g.ball.z };
  for (let i = 0; i < 200; i++) step(g, -1, 0);
  expect(taker.x).toBeGreaterThan(spot.x);
  for (const w of g.wall!) expect(g.players[w.id]).toMatchObject(w.to);
  step(g, 0, 1);
  expect(taker.z).toBeLessThan(spot.z);
  expect(g.ball).toMatchObject(spot);
  press(g, 'shoot', 1);
  release(g, 'shoot');
  expect(g.flight?.end.x).toBe(rules.half);
  expect(g.wall).toBeUndefined();
});
