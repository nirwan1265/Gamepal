import { describe, expect, it } from 'vitest';
import {
  beginSpike,
  releaseSpike,
  spikePath,
  court,
  intercept,
  press,
  sample,
  servePath,
  start,
  step,
  timeTo,
  type Match,
  type Move,
} from './engine';

function advance(g: Match, seconds: number, move: Move = 0) {
  for (let i = 0; i < Math.round(seconds / court.step); i++) step(g, move);
}
function incoming(x: number, y: number, vy: number, touches = 0) {
  const g = start();
  g.phase = 'live';
  g.last = touches ? 1 : 2;
  g.receiver = 0;
  g.side = 0;
  g.touches = touches;
  g.ball = { z: 0, vz: 0, az: 0, x, y, vx: -0.8, vy };
  g.flight = 0.5;
  g.players[0].x = x;
  return g;
}

describe('Gamepal volleyball', () => {
  it('aims on the back line and predicts the actual float serve, including both aim limits', () => {
    for (const dir of [-1, 0, 1] as const) {
      const g = start();
      advance(g, 2, dir);
      expect(g.players[0].x).toBeLessThan(-court.line);
      expect(g.aim).toBe([2.8, 6, 8.24][dir + 1]);
      const path = servePath(g);
      expect(sample(path, path.duration).x).toBeCloseTo(g.aim);
      expect(sample(path, path.duration).y).toBeCloseTo(court.radius);
      for (const shot of [path, servePath(g, true)])
        expect(sample(shot, -shot.x / shot.vx).y).toBeGreaterThan(court.net + court.radius);
      press(g, 'pass');
      advance(g, 0.5);
      const at = sample(path, 0.5);
      expect(g.ball.x).toBeCloseTo(at.x);
      expect(g.ball.y).toBeCloseTo(at.y);
    }
  });
  it('rewards a timed jump serve and forfeits exactly one point after a miss', () => {
    const g = start();
    press(g, 'jump');
    advance(g, 0.46);
    press(g, 'spike');
    expect(g.hit).toBe('Jump serve');
    expect(g.ball.vx).toBeGreaterThan(servePath(g).vx);
    for (const wait of [0.1, 0.86]) {
      const miss = start();
      press(miss, 'jump');
      advance(miss, wait);
      press(miss, 'spike');
      expect(miss.score).toEqual([0, 1]);
      advance(miss, 1.6);
      expect(miss.phase).toBe('serve');
      expect(miss.server).toBe(1);
    }
  });
  it('passes, gets a set back and mirrors a tapped spike across the net', () => {
    const dir = 1;
    const g = incoming(-5, 1.93, -2);
    press(g, 'pass');
    advance(g, 0.15);
    expect([g.hit, g.receiver]).toEqual(['Bump', 1]);
    advance(g, 0.51, 1);
    for (let i = 0; i < 190 && g.touches === 1; i++) step(g, 0);
    expect([g.hit, g.last, g.touches, g.receiver]).toEqual(['Set', 1, 2, 0]);
    expect(intercept(g)).toBeCloseTo(-2.02);
    advance(g, timeTo(g, 3.42) - 0.44);
    press(g, 'spike', dir);
    advance(g, 0.41, dir);
    expect(g.target).toBeCloseTo(2.02, 0);
    expect([g.hit, g.last, g.touches, g.side]).toEqual(['Spike', 0, 0, 1]);
    expect(g.ball.vy).toBeLessThan(0);
  });
  it('uses the pass action to set after a partner’s first touch', () => {
    const g = incoming(-4.5, 2.5, -2, 1);
    press(g, 'pass');
    advance(g, 0.18);
    expect([g.hit, g.receiver, g.touches]).toEqual(['Set', 1, 2]);
  });
  it('can dig beyond normal reach and cannot hit consecutive balls', () => {
    const g = incoming(-4, 1.28, -2);
    g.players[0].x = -6.1;
    press(g, 'dive', 1);
    advance(g, 0.15);
    expect(g.hit).toBe('Dig');
    expect(g.touches).toBe(1);
    advance(g, 1.08);
    press(g, 'pass');
    advance(g, 0.36);
    expect(g.last).toBe(1);
  });
  it('blocks when jumping at the net and gives the other side the next touch', () => {
    const g = incoming(-0.7, 3.21, 0);
    g.hit = 'Spike';
    g.target = -6;
    g.ball = { z: 0, vz: 0, az: 0, x: 3.1, y: 3.48, vx: -7, vy: 1 };
    press(g, 'jump');
    advance(g, 0.39);
    expect([g.hit, g.last, g.side, g.touches]).toEqual(['Block', 0, 1, 0]);
    expect(g.ball.vx).toBeGreaterThan(0);
  });
  it('awards net faults and out balls to the defender', () => {
    for (const out of [true, false]) {
      const g = incoming(-4, 0.4, -3);
      g.ball.x = out ? -9 : 0.003;
      advance(g, 0.1);
      expect(g.reason).toBe(out ? 'Out' : 'Net');
      expect(g.score).toEqual([1, 0]);
    }
  });
  it('plays reproducibly to five and stays finished until reset', () => {
    const run = () => {
      const g = start(58);
      for (let i = 0; i < 120 * 120 && g.phase !== 'over'; i++) {
        if (g.phase === 'serve' && !g.server) press(g, 'pass');
        step(g, 0);
      }
      return g;
    };
    const g = run();
    expect(g.phase).toBe('over');
    expect(Math.max(...g.score)).toBe(5);
    press(g, 'jump');
    advance(g, 3);
    expect(g).toEqual(run());
  });
});

it('drives the serve target in depth, curves an angled float and runs diagonally at capped speed', () => {
  const g = start();
  advance(g, 0.1, 0);
  for (let i = 0; i < 60; i++) step(g, 0, -1);
  const arc = servePath(g);
  expect(arc.az).toBeLessThan(0);
  expect(sample(arc, arc.duration).z).toBeCloseTo(g.aimZ);
  press(g, 'pass');
  for (let i = 0; i < 60; i++) step(g, 1, 1);
  expect(g.players[0].z).toBeGreaterThan(1);
  expect(Math.hypot(g.players[0].vx, g.players[0].vz)).toBeCloseTo(court.speed);
  expect(g.ball.z).toBeCloseTo(sample(arc, 0.5).z);
});
it('checks depth for saves instead of catching across the court', () => {
  const g = incoming(-5, 1.43, -1);
  g.ball.z = 2.8;
  press(g, 'pass');
  advance(g, 0.45);
  expect(g.score[1]).toBe(1);
});
it('aims a held spike in two dimensions and releases along the dotted path', () => {
  const g = incoming(-2, 4.55, -1, 2);
  beginSpike(g);
  for (let i = 0; i < 39; i++) step(g, 1, -0.5);
  const path = spikePath(g);
  expect(path.target).toBeGreaterThan(5);
  expect(path.depth).toBeLessThan(-1);
  expect(g.hit).not.toBe('Spike');
  releaseSpike(g);
  step(g, 0);
  expect(g.hit).toBe('Spike');
  expect(g.target).toBeCloseTo(path.target);
  expect(sample(g.ball, path.duration).z).toBeCloseTo(path.depth, 1);
});
it('never freezes the ball or fires a late spike on a held or cancelled press', () => {
  for (const cancel of [true, false]) {
    const g = incoming(-2, 4.55, -1, 2);
    beginSpike(g);
    advance(g, 0.25);
    if (cancel) releaseSpike(g, true);
    advance(g, 0.8);
    releaseSpike(g);
    expect(g.score).toEqual([0, 1]);
    expect(g.aiming).toBeNull();
  }
});

it('makes all six training choices affect play and leaves opponents at baseline', () => {
  const standard = start(),
    trained = start();
  for (const stat of Object.keys(trained.ratings) as (keyof typeof trained.ratings)[])
    trained.ratings[stat] = 100;
  standard.aimZ = trained.aimZ = 2;
  expect(servePath(trained).az).toBeGreaterThan(servePath(standard).az);
  expect(servePath(trained, true).duration).toBeLessThan(servePath(standard, true).duration);
  trained.server = standard.server = 1;
  expect(servePath(trained, true)).toEqual(servePath(standard, true));
  for (const g of [standard, trained]) {
    g.server = 0;
    press(g, 'pass');
    press(g, 'jump');
    advance(g, 0.42, 1);
  }
  expect(trained.players[0].y).toBeGreaterThan(standard.players[0].y);
  expect(trained.players[0].x).toBeGreaterThan(standard.players[0].x);
  const shot = incoming(-5, 4, -2, 2);
  const ordinary = spikePath(shot);
  shot.ratings.power = 100;
  expect(spikePath(shot).duration).toBeLessThan(ordinary.duration);
  for (const value of [50, 100]) {
    const receive = incoming(-4, 1.53, -1);
    receive.players[0].z = 1.36;
    receive.ratings.receiving = value;
    press(receive, 'pass');
    advance(receive, 0.13);
    expect(receive.hit === 'Bump').toBe(value === 100);
    const block = incoming(-0.72, 3.24, -0.1);
    block.hit = 'Spike';
    block.ball.z = 1.4;
    block.ball.x = 2.1;
    block.ball.vx = -6;
    block.ratings.blocking = value;
    press(block, 'jump');
    advance(block, 0.34);
    expect(block.hit).toBe(value === 100 ? 'Block' : 'Spike');
  }
});
