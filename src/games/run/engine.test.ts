import { it, expect } from 'vitest';
import { runner, input, step, actions, remaining, speed } from './engine';
import { length } from './route';
it('runs out, back, then out again with time to react in both directions', () => {
  const r = runner(77);
  r.phase = 'playing';
  const seen = new Set<string>();
  for (let frame = 0; frame < 50000 && r.turns < 3 && r.phase === 'playing'; frame++) {
    const t = remaining(r) / speed(r);
    if (t < 0.55) {
      seen.add(r.kind);
      const a = actions[r.kind];
      if (a === 'Dodge') {
        if (r.lane === r.blocked) input(r, r.lane > 0 ? 'Left' : 'Right');
      } else input(r, a);
    }
    step(r, 1 / 60);
    // 23 km/h off the line, and faster every second.
    if (frame === 0) expect(speed(r) * 3.6).toBeCloseTo(23, 1);
    if (frame === 60 * 30) expect(speed(r) * 3.6).toBeCloseTo(25.2, 1);
  }
  expect(r.total).toBeGreaterThanOrEqual(length * 3);
  expect(speed(r)).toBe(10);
  expect(seen.size).toBe(7);
});
it('requires sliding below the goat and dodging people even when airborne', () => {
  for (const kind of ['Goat', 'Shopper', 'Pottery'] as const) {
    const r = runner(11);
    r.phase = 'playing';
    r.kind = kind;
    r.at = 2;
    input(r, kind === 'Pottery' ? 'Slide' : 'Jump');
    for (let i = 0; i < 30; i++) step(r, 1 / 60);
    expect(r.phase).toBe('caught');
    for (let i = 0; i < 300; i++) step(r, 1 / 60);
    expect(r.phase).toBe('over');
  }
});
it('runs the chase off the steps before play begins', () => {
  const r = runner(5);
  r.phase = 'chase';
  for (let i = 0; i < 60 * 3.1; i++) step(r, 1 / 60);
  expect(r.phase).toBe('playing');
  expect(r.d).toBeGreaterThan(3);
  expect(r.d).toBeLessThan(r.at);
});

it('slides from mid-air, jumps from a slide, and changes lanes while airborne', () => {
  const r = runner(9);
  r.phase = 'playing';
  r.at = 1e9;
  input(r, 'Jump');
  for (let i = 0; i < 15; i++) step(r, 1 / 60);
  input(r, 'Right');
  expect(r.lane).toBe(1);
  input(r, 'Slide');
  expect(r.jump).toBe(0);
  expect(r.slide).toBe(1);
  expect(r.drop).toBeGreaterThan(0);
  input(r, 'Jump');
  expect(r.slide).toBe(0);
  expect(r.jump).toBe(1);
});
it('trips just in front of the obstacle', () => {
  const r = runner(11);
  r.phase = 'playing';
  r.kind = 'Shopper';
  r.blocked = r.lane;
  r.at = 2;
  for (let i = 0; i < 40; i++) step(r, 1 / 60);
  expect(r.phase).toBe('caught');
  expect(r.d).toBeCloseTo(2 - 1.7);
});
