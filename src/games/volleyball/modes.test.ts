import { expect, it } from 'vitest';
import {
  court,
  start,
  type Match,
  press,
  step,
  beginSpike,
  releaseSpike,
  contactHeight,
  timeTo,
  ghostHidden,
  setLanding,
} from './engine';
import { drills, drawCup, nextRound, stage } from './modes';

function run(g: Match, until: () => boolean, seconds = 6) {
  for (let i = 0; i < seconds / court.step && !until(); i++) step(g, 0);
  expect(until(), g.phase + ' ' + g.hit + ' ' + g.reason).toBe(true);
}
function practice(drill: (typeof drills)[number], seed = 123) {
  return start(seed, undefined, 3, { format: 'Training', drill });
}
function attack(spike: Match['spike'], seed = 123) {
  const g = practice('Spike', seed);
  g.spike = spike;
  run(g, () => timeTo(g, contactHeight(g)) <= court.air / 2);
  press(g, 'jump');
  run(g, () => timeTo(g, contactHeight(g)) <= 0);
  beginSpike(g);
  releaseSpike(g);
  expect(g.shot).toBe(spike);
  return g;
}
it.each([8, 16] as const)('draws unique seeded pairings through the final of a %i team cup', (size) => {
  let c = drawCup(size, 31);
  expect(new Set(c.field).size).toBe(size);
  expect(c).toEqual(drawCup(size, 31));
  expect(nextRound(c, false).field).not.toContain('Blue');
  while (c.field.length > 2) {
    const next = nextRound(c, true);
    expect(next.field.length).toBe(c.field.length / 2);
    next.field.forEach((t, i) => expect(c.field.slice(i * 2, i * 2 + 2)).toContain(t));
    c = next;
  }
  expect(stage(c)).toBe('Final');
  expect(nextRound(c, true).field).toEqual(['Blue']);
});
it.each([5, 10, 15, 25] as const)('plays until exactly %i points', (points) => {
  const g = start(123, undefined, 2, { points });
  g.score[1] = points - 2;
  function fault() {
    press(g, 'jump');
    press(g, 'spike');
  }
  fault();
  expect(g.phase).toBe('point');
  run(g, () => g.phase === 'serve');
  g.server = 0;
  fault();
  expect(g.phase).toBe('over');
  expect(g.score[1]).toBe(points);
});
it('hides a ghost serve briefly without drifting off target', () => {
  const g = practice('Serve');
  g.options.ghost = true;
  press(g, 'pass');
  expect(ghostHidden(g)).toBe(false);
  run(g, () => ghostHidden(g));
  run(g, () => !ghostHidden(g));
  expect(g.phase).toBe('live');
  run(g, () => g.phase === 'point');
  expect(g.ball.x).toBeCloseTo(g.aim);
  expect(g.success).toBe(1);
});
it('caps energy without spending it on a power and resets it for a new match', () => {
  const g = practice('Spike');
  g.energy = 95;
  g.spike = 'Fire';
  run(g, () => timeTo(g, contactHeight(g)) <= court.air / 2);
  press(g, 'jump');
  run(g, () => timeTo(g, contactHeight(g)) <= 0);
  beginSpike(g);
  releaseSpike(g);
  expect(g.energy).toBe(100);
  expect(g.shot).toBe('Fire');
  run(g, () => g.reps === 1 && g.phase === 'live');
  expect(g.energy).toBe(100);
  expect(start().energy).toBe(0);
});
it('covers behind a hitter rotating to the net and calls for the pass', () => {
  const g = start(123, undefined, 3);
  press(g, 'pass');
  g.players[0].x = -1.6;
  g.players[0].z = -1;
  run(g, () => g.flight > 0.35);
  expect(g.players[2].z).toBeGreaterThan(0);
  run(g, () => !!g.call);
  expect(g.call?.message).toBe('Mine!');
  run(g, () => g.call?.message === 'Set!');
});
it('cycles unlimited reps without scoring a match', () => {
  const g = practice('Serve');
  for (let i = 0; i < 12; i++) {
    press(g, 'pass');
    run(g, () => g.phase === 'serve');
  }
  expect(g.success).toBe(12);
  expect(g.score).toEqual([0, 0]);
});
it('feeds a second touch and credits a successful set', () => {
  const g = practice('Set');
  press(g, 'pass');
  run(g, () => g.phase === 'point');
  expect(g.energy).toBe(8);
  expect(g.success).toBe(1);
  run(g, () => g.phase === 'live');
  expect(g.hit).toBe('Bump');
});
it('gives the blocker an attack to meet and credits a successful block', () => {
  const g = practice('Block');
  run(g, () => timeTo(g, contactHeight(g)) < 0.31);
  press(g, 'jump');
  run(g, () => g.phase === 'point');
  expect(g.hit).toBe('Block');
  expect(g.energy).toBe(25);
  expect(g.success).toBe(1);
});
it('deflects a peak block and returns a less precise block straight down its lane', () => {
  function block(airborne: number) {
    const g = practice('Block');
    g.hit = 'Spike';
    g.last = 4;
    g.touches = 0;
    g.side = 0;
    g.receiver = 0;
    g.flight = 0.3;
    Object.assign(g.ball, { x: 0.5, y: 2.83, z: 0.25, vz: 0, vx: -4, vy: -1 });
    g.players[0].airborne = airborne;
    step(g, 0);
    expect(g.hit).toBe('Block');
    return g.ball.vz;
  }
  expect(block(0.46)).not.toBe(0);
  expect(block(0.7)).toBe(0);
});
it('swerves twice before Tornado lands at a seeded spot after 1.5 seconds', () => {
  const g = attack('Tornado');
  const target = setLanding(g);
  expect(g.energy).toBe(20);
  expect(setLanding(attack('Tornado', 1234)).x).not.toBeCloseTo(target.x);
  run(g, () => g.flight >= 0.375);
  const bend = g.ball.z - target.z * 0.25;
  run(g, () => g.flight >= 1.125);
  expect((g.ball.z - target.z * 0.75) * bend).toBeLessThan(-2);
  run(g, () => g.phase === 'point');
  expect(g.flight).toBeCloseTo(1.5);
  expect(g.ball.z).toBeCloseTo(target.z);
  expect(g.success).toBe(1);
});
it('drops two Meteors and scores only the real one', () => {
  const g = attack('Meteor');
  run(g, () => !!g.decoy);
  const target = g.ball.x;
  expect(g.decoy!.x).not.toBeCloseTo(target);
  run(g, () => g.phase === 'point');
  expect(g.ball.x).toBe(target);
  expect(g.success).toBe(1);
});
it('varies reaction speed with difficulty', () => {
  const delays = (['Easy', 'Medium', 'Hard'] as const).map((difficulty) => {
    const g = start(55, undefined, 3, { difficulty });
    press(g, 'pass');
    return g.reaction;
  });
  expect(delays[0]).toBeGreaterThan(delays[1]);
  expect(delays[1]).toBeGreaterThan(delays[2]);
});
