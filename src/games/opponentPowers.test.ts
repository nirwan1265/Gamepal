import { it, expect } from 'vitest';
import * as football from './football/engine';
import * as volley from './volleyball/engine';
import { levels, type Level } from './opponentPowers';

function finish(level: Level, seed: number, time = 1, cooldown = 0) {
  const g = football.start(seed * 123456);
  Object.assign(g, {
    difficulty: level,
    phase: 'play',
    owner: 12,
    last: 12,
    decision: 0,
    possession: time,
  });
  for (const p of g.players) if (!p.keeper && p.id !== 12) p.x = 12;
  g.frenzy.timers[1][2] = cooldown;
  g.ball.x = g.players[12].x = 12 - football.rules.half;
  g.ball.z = g.players[12].z = 0;
  football.step(g);
  expect(g.flight?.kind).toBe('shot');
  return g;
}

it.each(levels)('uses independent power pools for %s opponents in both sports', (level) => {
  const shots = new Set<string>(),
    spikes = new Set<string>();
  for (let seed = 0; seed < 24; seed++) {
    const match = finish(level, seed);
    shots.add(match.flight!.shot);
    expect(match.frenzy.timers[0][2]).toBe(0);
    expect(match.frenzy.timers[1][2]).toBe(level === 'Easy' ? 0 : 30);
    if (match.flight!.shot === 'Frost') expect(match.players.find((p) => p.frozen)?.side).toBe(0);
    const g = volley.start(seed * 123456, undefined, 3, { difficulty: level });
    g.cpuEnergy = g.energy = 100;
    volley.press(g, 'pass');
    for (let i = 0; i < 1200 && g.hit !== 'Spike'; i++) volley.step(g, 0);
    expect(g.hit).toBe('Spike');
    expect(g.energy).toBe(100);
    expect(g.cpuEnergy).toBe(level === 'Easy' ? 100 : 0);
    spikes.add(g.shot);
    if (g.shot === 'Frost') expect(g.frozen).toBeLessThan(g.size);
    const x = g.pending?.x;
    for (let i = 0; i < 400 && g.pending; i++) volley.step(g, 1);
    expect(g.target).toBeLessThan(0);
    if (x !== undefined) expect(g.target).toBe(x);
    if (g.decoy) expect(g.decoy.x).toBeLessThan(0);
  }
  const expected =
    level === 'Easy'
      ? ['Normal']
      : level === 'Medium'
        ? ['Fire', 'Banana', 'Drop']
        : ['Frost', 'Magic', 'Shadow', 'Thunder'];
  expect(shots).toEqual(new Set(expected));
  expect(spikes).toEqual(new Set(level === 'Hard' ? [...expected, 'Meteor', 'Tornado'] : expected));
});
it('gives a longer computer windup more pace, height and bend even on cooldown', () => {
  const rushed = finish('Hard', 1, 0.1, 3).flight!,
    full = finish('Hard', 1, 1, 3).flight!;
  expect(full.shot).toBe('Normal');
  expect(full.duration).toBeLessThan(rushed.duration);
  expect(full.rise).toBeGreaterThan(rushed.rise!);
  expect(Math.abs(full.curve)).toBeGreaterThan(Math.abs(rushed.curve));
});
it('drains half as much stamina per sprint second at baseline', () => {
  const g = football.start();
  for (const p of g.players) if (p.side) p.frozen = 2;
  football.press(g, 'sprint');
  for (let i = 0; i < 120; i++) football.step(g, 1);
  expect(g.stamina).toBeCloseTo(1 - 0.31 / 2);
});
it.each([-1, 1])('commits the keeper to the ball side %i', (sign) => {
  const g = football.start();
  football.press(g, 'shoot');
  g.ball.x = football.rules.half - 12;
  football.release(g, 'shoot', 1, false, sign);
  g.flight!.reaction = 0.28;
  g.flight!.end.z = sign * (football.rules.post - 0.5);
  for (let i = 0; i < 100 && !g.players[7].dive; i++) football.step(g);
  expect(g.players[7].dive).toBeGreaterThan(0);
  expect(g.players[7].diveSide).toBe(sign);
});
