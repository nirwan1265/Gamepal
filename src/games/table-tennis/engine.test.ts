import { it, expect } from 'vitest';
import { start, press, step, sample, landing, rules, travel, type Match } from './engine';
function until(g: Match, p: () => boolean) {
  for (let i = 0; i < 600 && !p(); i++) step(g);
  expect(p()).toBe(true);
}
it('bounces on both halves for serves and clears the net', () => {
  const g = start();
  press(g, 'Drive');
  expect(sample(g, 0.5 * g.duration).y).toBeGreaterThan(rules.net);
  expect(landing(g).z).toBeCloseTo(-0.605);
  until(g, () => g.hitter === 1);
  expect(g.bounces).toBe(2);
});
it('clears the point signal between consecutive scores by the same player', () => {
  const g = start(83);
  for (let i = 1; i <= 2; i++) {
    press(g, 'Drive');
    until(g, () => g.phase === 'point');
    expect(g.point).toBe(1);
    expect(g.score[1]).toBe(i);
    until(g, () => g.phase === 'ready');
    expect(g.point).toBeNull();
    expect(g.reason).toBe('');
  }
});
it('mirrors left and right spin arcs and kicks', () => {
  const a = start(),
    b = start();
  press(a, 'Left');
  press(b, 'Right');
  for (const u of [0.24, 0.67, 0.92, 1])
    expect(sample(a, u * a.duration).x).toBeCloseTo(-sample(b, u * b.duration).x);
  expect(sample(a, 0.5 * a.duration).x).not.toBeCloseTo(a.to * 0.5);
});
it('buffers a smash, picks the correct stroke and allows aim depth changes', () => {
  const g = start(38);
  press(g, 'Drive');
  until(g, () => g.hitter === 1 && travel(g) > 0.71);
  g.players[0].x = g.to;
  press(g, 'Smash');
  while (g.phase === 'flight' && g.hitter === 1) step(g, 0, -1);
  expect(g.shot).toBe('Smash');
  expect(g.rally).toBe(3);
  expect(g.players[0].stroke).toBe(g.from < 0 ? 'Backhand' : 'Forehand');
  expect(g.duration).toBeLessThan(1);
  expect(g.depth).toBeLessThan(0.605);
});
it('rejects early swings and finishes reproducibly, rotating serve every two points', () => {
  function play() {
    const g = start(83);
    for (let i = 0; i < 120 * 90 && g.phase !== 'over'; i++) {
      if (g.phase === 'ready') press(g, 'Drive');
      if (g.phase === 'flight' && g.hitter === 1 && g.elapsed === 0) press(g, 'Drive');
      step(g);
    }
    return g;
  }
  const g = play();
  expect(g.phase).toBe('over');
  expect(g.score[1]).toBe(5);
  expect(g.server).toBe(Math.floor((g.score[0] + g.score[1]) / 2) % 2);
  step(g);
  press(g, 'Drive');
  expect(g).toEqual(play());
});
it('can beat the computer with well-timed returns and angled shots', () => {
  for (const seed of [1, 11, 35, 96]) {
    const g = start(seed);
    for (let i = 0; i < 155 / rules.step && g.phase !== 'over'; i++) {
      if (g.phase === 'ready' || (g.hitter === 1 && travel(g) > 0.78))
        press(g, g.rally % 3 === 0 ? 'Smash' : g.to < 0 ? 'Left' : 'Right');
      step(g, g.hitter === 1 ? (g.to - g.players[0].x) * 6 : 0);
    }
    expect(g.score[0]).toBe(5);
  }
});
