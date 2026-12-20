import { describe, expect, it } from 'vitest';
import { court, press, start, step, type Athlete, type TeamSize } from './engine';

function rally(size: TeamSize = 2) {
  const g = start(42, undefined, size);
  // Leave the ball high and the receiver on the far court during the run.
  Object.assign(g, { phase: 'live', side: 1, receiver: size, last: 0, reaction: 10 });
  Object.assign(g.ball, { x: 5, y: 25, vy: 0 });
  Object.assign(g.players[0], { x: -4, z: 0 });
  Object.assign(g.players[1], { x: -2, z: 0, burn: 2 });
  return g;
}

const gap = (a: Athlete, b: Athlete) => Math.hypot(a.x - b.x, a.z - b.z);

describe('Volleyball player contact', () => {
  it.each([2, 3] as const)('stops a sprint on teams of %i without pushing or bouncing', (size) => {
    const g = rally(size);
    const [runner, blocker] = g.players;
    let lastX = runner.x;
    for (let tick = 0; tick < 90; tick++) {
      step(g, 1, 0, 150);
      expect(runner.x).toBeGreaterThanOrEqual(lastX - 1e-10);
      expect(gap(runner, blocker)).toBeGreaterThanOrEqual(court.playerDiameter - 1e-8);
      lastX = runner.x;
    }
    expect(gap(runner, blocker)).toBeCloseTo(court.playerDiameter, 6);
    expect(blocker).toMatchObject({ x: -2, z: 0 });
    const stride = runner.stride;
    for (let i = 0; i < 20; i++) step(g, 1);
    expect(runner.stride).toBeCloseTo(stride, 9);
    expect(runner.vx).toBeCloseTo(0);
    step(g, -1);
    expect(runner.x).toBeLessThan(lastX);
  });
  it('holds both computer players on their side when they meet head on', () => {
    const g = rally();
    const [, , deep, front] = g.players;
    // Swap their lanes so each wants to run through the other to return home.
    deep.x = 2;
    front.x = 5;
    for (let i = 0; i < 100; i++) step(g, 0);
    expect(front.x - deep.x).toBeCloseTo(court.playerDiameter, 6);
    expect(deep.vx).toBeCloseTo(0);
    expect(front.vx).toBeCloseTo(0);
  });
  it('slides around a planted player and runs past once the lane clears', () => {
    const g = rally();
    const [runner, blocker] = g.players;
    runner.x = blocker.x - court.playerDiameter;
    for (let i = 0; i < 60; i++) {
      step(g, 1, i < 36 ? 1 : 0);
      expect(gap(runner, blocker)).toBeGreaterThanOrEqual(court.playerDiameter - 1e-8);
    }
    expect(runner.z).toBeGreaterThan(court.playerDiameter);
    expect(runner.x).toBeGreaterThan(blocker.x);
    expect(blocker).toMatchObject({ x: -2, z: 0 });
  });
  it('handles a head-on meeting and lets both players leave', () => {
    const g = rally();
    const [a, b] = g.players;
    // The helper returns to formation as the human runs forward.
    a.x = -2.45;
    Object.assign(b, { burn: 0, x: -0.53 });
    g.side = 0;
    g.receiver = 0;
    for (let i = 0; i < 60; i++) {
      step(g, 1);
      expect(b.x - a.x).toBeGreaterThanOrEqual(court.playerDiameter - 1e-8);
    }
    expect(a.x).toBeGreaterThan(-2.45);
    expect(b.x).toBeLessThan(-0.53);
    expect(a.vx).toBeCloseTo(0);
    expect(b.vx).toBeCloseTo(0);
    const x = a.x,
      other = b.x;
    for (let i = 0; i < 30; i++) step(g, -1);
    expect(a.x).toBeLessThan(x);
    expect(b.x).toBeLessThan(other);
    expect(gap(a, b)).toBeGreaterThan(court.playerDiameter);
  });
  it('keeps a jumping or diving player from crossing a teammate, including after a point', () => {
    for (const action of ['jump', 'dive'] as const) {
      const g = rally();
      const [a, b] = g.players;
      a.x = -3.14;
      press(g, action, 1);
      for (let i = 0; i < 120; i++) {
        if (i === 18) g.phase = 'point';
        step(g, 1);
        expect(b.x - a.x).toBeGreaterThanOrEqual(court.playerDiameter - 1e-8);
      }
      expect(a.y).toBe(0);
      expect(a.diving).toBe(0);
    }
  });
  it('keeps a three-player queue clear of the net when the front player stops', () => {
    const g = rally(3);
    const [a, b, c] = g.players;
    // Both movers are heading into the same lane behind an immobilized player.
    Object.assign(g, { side: 0, receiver: 1, flight: 0.5, reaction: 0, error: 0 });
    Object.assign(g.ball, { x: -0.1, z: 0 });
    a.x = -2.35;
    Object.assign(b, { x: -1.4, burn: 0, vx: 5 });
    Object.assign(c, { x: -0.47, z: 0, burn: 2 });
    for (let i = 0; i < 60; i++) {
      step(g, 1);
      expect(gap(a, b)).toBeGreaterThanOrEqual(court.playerDiameter - 1e-8);
      expect(gap(b, c)).toBeGreaterThanOrEqual(court.playerDiameter - 1e-8);
      expect(c.x).toBe(-0.47);
    }
  });
  it('keeps a runner pinned against the sideline from squeezing through', () => {
    const g = rally();
    const [runner, blocker] = g.players;
    Object.assign(runner, { x: -4, z: court.depth });
    blocker.z = court.depth - 0.79;
    for (let i = 0; i < 150; i++) {
      step(g, 1, 1);
      expect(runner.z).toBeLessThanOrEqual(court.depth);
      expect(gap(runner, blocker)).toBeGreaterThanOrEqual(court.playerDiameter - 1e-7);
    }
  });
});
