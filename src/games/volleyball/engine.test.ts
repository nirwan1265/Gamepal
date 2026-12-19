import { divePose, diveTime, diveSpeed, landing } from './dive';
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
  it('plays trios through point resets with two helpers setting up the human', () => {
    const g = start(42, undefined, 3);
    const helpers = new Set<number>();
    let sets = 0;
    for (let i = 0; i < 120 * 140 && g.phase !== 'over'; i++) {
      if (g.phase === 'serve' && !g.server) press(g, 'pass');
      const before = g.contacts;
      step(g, 0);
      if (g.contacts === before) continue;
      expect(g.players).toHaveLength(6);
      expect(g.last).toBeLessThan(6);
      expect(Math.floor(g.receiver / 3)).toBe(g.side);
      if (g.last === 1 || g.last === 2) helpers.add(g.last);
      if (g.hit === 'Set' && g.side === 0) {
        expect(g.receiver).toBe(0);
        sets++;
      }
    }
    expect(g.phase).toBe('over');
    expect(helpers.size).toBe(2);
    expect(sets).toBeGreaterThan(0);
  });
  it('lets the human take a trios reception and sends the pass to the setter', () => {
    const g = start(9, undefined, 3);
    Object.assign(g, { phase: 'live', last: 3, receiver: 2, flight: 0.5 });
    g.players[0].x = -5;
    Object.assign(g.ball, { x: -5, y: 1.6, vy: -1 });
    press(g, 'pass');
    step(g, 0);
    expect([g.hit, g.last, g.receiver]).toEqual(['Bump', 0, 1]);
    advance(g, 1.5);
    expect([g.hit, g.last, g.receiver]).toEqual(['Set', 1, 0]);
  });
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
  it('extends into a dive, loses speed after landing and recovers upright', () => {
    const flight = divePose(diveTime - 0.22);
    const floor = divePose(diveTime - landing);
    expect(flight.thigh).toBeGreaterThan(1);
    expect(flight.lean).toBeGreaterThan(1);
    expect(floor.drop).toBeGreaterThan(flight.drop);
    expect(diveSpeed(diveTime - 0.4)).toBeLessThan(diveSpeed(diveTime - landing));
    expect(diveSpeed(0)).toBe(0);
    expect(divePose(0).weight).toBeCloseTo(0);
  });
  it('misses behind the diver and completes the slide after the point', () => {
    const g = incoming(-4, 1, -2);
    g.players[0].x = -3;
    press(g, 'dive', 1);
    advance(g, 0.4);
    expect(g.phase).toBe('point');
    expect(g.players[0].x).toBeLessThanOrEqual(-1.4);
    advance(g, 0.5);
    expect(g.players[0].diving).toBe(0);
  });
  it('commits to the selected depth direction even if the stick reverses', () => {
    const g = incoming(-6, 5, 2);
    press(g, 'dive', 0, -1);
    for (let i = 0; i < 60; i++) step(g, 0, 1);
    expect(g.players[0].z).toBeLessThan(-2);
    expect(g.players[0].x).toBe(-6);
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

describe('spike powers', () => {
  function attack(power: Match['spike'], seed = 1) {
    const g = incoming(-2, 4.55, -1, 2);
    g.seed = seed;
    g.spike = power;
    beginSpike(g);
    for (let i = 0; i < 39; i++) step(g, 1, -0.5);
    const path = spikePath(g);
    releaseSpike(g);
    step(g, 0);
    expect(g.hit).toBe('Spike');
    expect(g.shot).toBe(power);
    expect(g.ball.az).toBeCloseTo(path.az);
    if (g.pending) return { g, path };
    // Contact advances one fixed step past the preview. Compare both landing marks.
    const landing = sample(g.ball, timeTo(g, court.radius));
    expect(landing.x).toBeCloseTo(path.target);
    expect(landing.z).toBeCloseTo(path.depth);
    expect(sample(g.ball, -g.ball.x / g.ball.vx).y).toBeGreaterThan(court.net + court.radius);
    return { g, path };
  }
  it('shortens Fire flight, bends Banana back to its mark and keeps Drop short', () => {
    const normal = attack('Normal');
    expect(attack('Fire').path.duration).toBeLessThan(normal.path.duration);
    const { g, path } = attack('Banana');
    expect(path.duration).toBeGreaterThan(normal.path.duration);
    expect(Math.abs(sample(g.ball, path.duration / 2).z - path.depth / 2)).toBeCloseTo(2, 1);
    expect(attack('Drop').path.target).toBeLessThan(2);
  });
  it('freezes just one randomly chosen defender and lets the other cover', () => {
    const selected = new Set<number>();
    for (const seed of [1, 1024, 2048, 3072]) {
      const { g } = attack('Frost', seed);
      const frozen = g.frozen!;
      selected.add(frozen);
      const other = frozen === 2 ? 3 : 2;
      g.players[frozen].x = g.players[other].x = 8;
      g.reaction = 0;
      advance(g, 0.25);
      expect(g.players[frozen].x).toBe(8);
      expect(g.players[other].x).toBeLessThan(8);
      advance(g, 0.22);
      expect(g.frozen).toBeNull();
    }
    expect(selected).toEqual(new Set([2, 3]));
  });
  it('sends Shadow under the net for a seeded delay then gives a one-second playable arc', () => {
    const { g, path } = attack('Shadow');
    const until = g.pending!.until;
    expect(until).toBe(attack('Shadow').g.pending!.until);
    expect(until).not.toBe(attack('Shadow', 1000).g.pending!.until);
    expect(until - court.sink).toBeLessThan(2);
    advance(g, 0.2);
    expect(g.ball.x).toBeLessThan(0);
    expect(g.ball.y).toBe(0);
    while (g.pending && g.flight < 2.2) step(g, 0);
    expect(g.pending).toBeNull();
    expect(g.ball.x).toBeCloseTo(path.target);
    expect(g.ball.z).toBeCloseTo(path.depth);
    expect(timeTo(g, court.radius)).toBeCloseTo(1);
    expect(g.ball.vy).toBeGreaterThan(0);
    g.reaction = 10;
    advance(g, 0.98);
    expect(g.phase).toBe('live');
    advance(g, 0.04);
    expect(g.score).toEqual([1, 0]);
  });
  it('keeps Thunder aim hidden from defenders for 1.5s then locks the landing spot', () => {
    const { g } = attack('Thunder');
    const other = attack('Thunder').g;
    for (let i = 0; i < 179; i++) {
      step(g, 1, 1);
      step(other, -1, -1);
    }
    expect(g.receiver).toBe(-1);
    expect(g.pending?.x).toBeGreaterThan(other.pending!.x);
    expect(g.pending?.z).toBeGreaterThan(other.pending!.z);
    expect(g.players.slice(g.size)).toEqual(other.players.slice(other.size));
    const { x, z } = g.pending!;
    step(g, 0);
    expect(g.pending).toBeNull();
    expect(g.ball).toMatchObject({ x, z, vx: 0, vz: 0 });
    expect(g.ball.vy).toBeLessThan(0);
    expect(g.receiver).toBeGreaterThanOrEqual(g.size);
    advance(g, 0.3, -1);
    expect(g.ball.x).toBe(x);
  });
  it.each(['Thunder', 'Shadow'] as const)(
    'allows defenders to save %s and ends the effect on contact',
    (power) => {
      const { g } = attack(power);
      for (let i = 0; g.pending && i < 270; i++) step(g, 0);
      const player = g.players[g.receiver];
      player.x = g.ball.x;
      player.z = g.ball.z;
      g.reaction = 0;
      g.error = 0;
      advance(g, 0.96);
      expect(g.last).toBeGreaterThanOrEqual(g.size);
      expect(g.shot).toBe('Normal');
      expect(g.pending).toBeNull();
    },
  );
  it('sends the Magic receiver after an illusion without changing the scoring ball', () => {
    const { g, path } = attack('Magic');
    const normal = attack('Normal').g;
    expect(g.ball).toEqual(normal.ball);
    expect(path.depth + path.duration * g.decoyZ).toBeCloseTo(2.7);
    g.spike = 'Fire';
    g.reaction = 0;
    advance(g, 0.15);
    expect(g.shot).toBe('Magic');
    expect(g.players[g.receiver].vz).toBeGreaterThan(0);
    advance(g, 1.6);
    expect(g.phase === 'point' || g.shot === 'Normal').toBe(true);
  });
  it('updates held aim previews and keeps a cancelled choice out of serves', () => {
    const g = incoming(-4, 4.55, -1, 2);
    beginSpike(g);
    g.aiming!.preview = 'Drop';
    expect(spikePath(g).target).toBeLessThan(2);
    releaseSpike(g, true);
    expect(g.spike).toBe('Normal');
    const next = start();
    next.spike = 'Fire';
    press(next, 'pass');
    expect(next.shot).toBe('Normal');
  });
});
