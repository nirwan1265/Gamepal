import { playerPose } from './presentation';
import { divePose, diveTime, diveSpeed, landing } from './dive';
import { describe, expect, it } from 'vitest';
import {
  beginSpike,
  releaseSpike,
  releaseSet,
  rallySpeed,
  spikePath,
  court,
  intercept,
  interceptZ,
  setLanding,
  contactHeight,
  spikeContact,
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
  g.players[0].x = x - (touches === 2 ? court.reach.spike : touches === 1 ? court.reach.set : court.reach.bump);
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
    g.players[0].x = -5.65;
    Object.assign(g.ball, { x: -5, y: 1.6, vy: -1 });
    press(g, 'pass');
    advance(g, 0.13);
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
  it('passes, gets a set back and mirrors a well-timed overhead spike across the net', () => {
    const g = incoming(-5, 1.72, -2);
    press(g, 'pass');
    advance(g, 0.15);
    expect([g.hit, g.receiver]).toEqual(['Bump', 1]);
    advance(g, 0.59, 1);
    for (let i = 0; i < 190 && g.touches === 1; i++) step(g, 0);
    expect([g.hit, g.last, g.touches, g.receiver]).toEqual(['Set', 1, 2, 0]);
    expect(setLanding(g).x).toBeCloseTo(-2.02);
    advance(g, timeTo(g, contactHeight(g)) - court.air / 2);
    press(g, 'jump');
    press(g, 'spike');
    advance(g, court.air / 2);
    expect(spikeContact(g)).toBe('clean');
    releaseSpike(g);
    expect(g.target).toBeCloseTo(2.02, 0);
    expect([g.hit, g.last, g.touches, g.side]).toEqual(['Spike', 0, 0, 1]);
    expect(g.ball.vy).toBeLessThan(0);
  });
  it.each([
    { size: 2, setter: 1, x: -1.75, runner: -3 },
    { size: 3, setter: 2, x: -4.5, runner: -3 },
    { size: 3, setter: 1, x: -1.75, runner: -8.5 },
  ] as const)(
    'marks the floor and allows a clean jump from it in $size-player teams from $x',
    ({ size, setter, x, runner }) => {
      const g = start(42, undefined, size);
      Object.assign(g, { phase: 'live', last: 0, receiver: setter, touches: 1, flight: 0.5, reaction: 0 });
      Object.assign(g.players[0], { x: runner, z: 1.8 });
      Object.assign(g.players[setter], { x, z: -1.6 });
      Object.assign(g.ball, { x: x + court.reach.set, y: 2.56, z: -1.6, vy: -2 });
      advance(g, 0.15);
      expect([g.hit, g.receiver]).toEqual(['Set', 0]);
      const peak = sample(g.ball, g.ball.vy / court.gravity);
      expect(peak.y).toBeGreaterThan(6.4);
      expect(timeTo(g, contactHeight(g))).toBeGreaterThan(1.55);
      const mark = setLanding(g);
      const miss = structuredClone(g);
      for (let i = 0; i < 240 && miss.phase === 'live'; i++) {
        const prediction = setLanding(miss);
        expect(prediction.x).toBeCloseTo(mark.x, 8);
        expect(prediction.z).toBeCloseTo(mark.z, 8);
        step(miss, 0);
      }
      expect(miss.reason).toBe('Grounded');
      expect(miss.ball.x).toBeCloseTo(mark.x, 8);
      expect(miss.ball.z).toBeCloseTo(mark.z, 8);

      advance(g, timeTo(g, contactHeight(g)) - court.air / 2);
      Object.assign(g.players[0], { x: mark.x, z: mark.z });
      press(g, 'jump');
      const jumpOnly = structuredClone(g);
      while (jumpOnly.players[0].airborne && jumpOnly.phase === 'live') {
        expect(playerPose(jumpOnly, 0)).toBe('Jump');
        step(jumpOnly, 0);
      }
      expect(jumpOnly.contacts).toBe(g.contacts);

      advance(g, 0.08);
      beginSpike(g);
      advance(g, court.air / 2 - 0.08);
      expect(spikeContact(g)).toBe('clean');
      expect(playerPose(g, 0)).toBe('Windup');
      const cancelled = structuredClone(g);
      releaseSpike(cancelled, true);
      expect(playerPose(cancelled, 0)).toBe('Jump');
      releaseSpike(g);
      expect(playerPose(g, 0)).toBe('Spike');
      expect(g.hit).toBe('Spike');
    },
  );
  it('keeps the hand contact point fixed through a diagonal set, aiming and a late descent', () => {
    const g = incoming(-1.6, 2.25, 7.8, 2);
    g.hit = 'Set';
    Object.assign(g.ball, { vx: -2, z: -1, vz: 1.6 });
    const t = timeTo(g, contactHeight(g));
    const target = sample(g.ball, t);
    const p = g.players[0];
    p.x = target.x - court.reach.spike;
    p.z = target.z;
    for (let i = 0; i < (t + 0.1) / court.step; i++) {
      if (i === Math.round((t - court.air / 2) / court.step)) {
        press(g, 'jump');
        beginSpike(g);
      }
      step(g, g.aiming ? 1 : 0, g.aiming ? -1 : 0);
      expect(intercept(g)).toBeCloseTo(target.x - court.reach.spike, 8);
      expect(interceptZ(g)).toBeCloseTo(target.z, 8);
    }
    expect(g.aiming!.held).toBeGreaterThan(0);
    expect(g.ball.y).toBeLessThan(contactHeight(g));
    expect(p.x).toBeCloseTo(target.x - court.reach.spike, 8);
    expect(p.z).toBeCloseTo(target.z, 8);
    releaseSpike(g);
    expect(g.hit).toBe('Spike');
    advance(g, 0.6);
    expect(g.reason).toBe('Net');
  });
  it('scales set height with real hold time and caps it at the full computer arc', () => {
    function peak(seconds: number) {
      const g = incoming(-2, court.contact.set, 6.5, 1);
      g.ball.vx = 0;
      const ticks = Math.ceil((seconds * rallySpeed(g)) / court.step);
      advance(g, 1.12 - ticks * court.step);
      press(g, 'pass');
      advance(g, ticks * court.step);
      if (seconds <= 1) releaseSet(g);
      advance(g, 0.18);
      expect(g.hit).toBe('Set');
      expect(g.setCharge).toBeNull();
      return sample(g.ball, g.ball.vy / court.gravity).y;
    }
    const tap = peak(0),
      medium = peak(0.5),
      full = peak(1);
    expect(tap).toBeLessThan(medium);
    expect(medium).toBeLessThan(full);
    expect(full).toBeGreaterThan(6.4);
    expect(peak(1.02)).toBeCloseTo(full);
  });
  it('cancels a held set without touching the ball', () => {
    const g = incoming(-2, 2.5, -2, 1);
    press(g, 'pass');
    releaseSet(g, true);
    advance(g, 0.2);
    expect(g.contacts).toBe(0);
    expect(g.setCharge).toBeNull();
  });
  it('uses the pass action to set after a partner’s first touch', () => {
    const g = incoming(-4.5, 2.5, -2, 1);
    press(g, 'pass');
    releaseSet(g);
    advance(g, 0.18);
    expect([g.hit, g.receiver, g.touches]).toEqual(['Set', 1, 2]);
    expect(sample(g.ball, g.ball.vy / court.gravity).y).toBeLessThan(5);
    advance(g, 1.21);
    expect(g.hit).toBe('Spike');
  });
  it.each([2, 3] as const)('gives opponents the same high set in teams of %i', (size) => {
    const g = start(42, undefined, size);
    press(g, 'pass');
    for (let i = 0; i < 600 && g.hit !== 'Set'; i++) step(g, 0);
    expect([g.hit, g.side]).toEqual(['Set', 1]);
    expect(sample(g.ball, g.ball.vy / court.gravity).y).toBeGreaterThan(6.4);
    advance(g, 1.75);
    expect(g.hit).toBe('Spike');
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
    const x = g.players[0].x;
    press(g, 'dive', 0, -1);
    for (let i = 0; i < 60; i++) step(g, 0, 1);
    expect(g.players[0].z).toBeLessThan(-2);
    expect(g.players[0].x).toBe(x);
  });
  it('blocks when jumping at the net and gives the other side the next touch', () => {
    const g = incoming(-0.7, 3.21, 0);
    g.players[0].x = -0.7;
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
  expect(Math.hypot(g.players[0].vx, g.players[0].vz)).toBeCloseTo(court.speed * court.manualPace);
  expect(g.ball.z).toBeCloseTo(sample(arc, 0.5).z);
});
it.each([70, 100, 150])('scales only manual running at %i percent', (speed) => {
  const g = start();
  press(g, 'pass');
  const normal = structuredClone(g);
  for (let i = 0; i < 40; i++) {
    step(g, 1, 0, speed);
    step(normal, 1);
  }
  expect(g.players[0].vx).toBeCloseTo((court.speed * court.manualPace * speed) / 100);
  expect(g.players.slice(1)).toEqual(normal.players.slice(1));
  expect(g.ball).toEqual(normal.ball);
});
it('takes small steps at half tilt and stops close to the release point on both axes', () => {
  const g = start();
  press(g, 'pass');
  for (let i = 0; i < 18; i++) step(g, 0.4, 0.3);
  const p = g.players[0];
  expect(Math.hypot(p.vx, p.vz)).toBeLessThan(court.speed * court.manualPace * 0.36);
  expect(p.vx / p.vz).toBeCloseTo(4 / 3);
  for (let i = 0; i < 24; i++) step(g, 1);
  const x = p.x;
  advance(g, 0.05);
  expect(p.vx).toBe(0);
  expect(p.x - x).toBeLessThan(0.11);
});
it('lets the player stand still and walk through the landing ring without being pulled', () => {
  const g = incoming(-4, 2.25, 7.8, 2);
  g.hit = 'Set';
  const mark = setLanding(g);
  const p = g.players[0];
  Object.assign(p, { x: mark.x - 0.65, z: mark.z + 0.3 });
  advance(g, 0.2);
  expect(p.x).toBe(mark.x - 0.65);
  advance(g, 0.35, 1);
  expect(p.x).toBeGreaterThan(mark.x + 0.8);
  expect(p.z).toBe(mark.z + 0.3);
});
it('can bump a descending set while standing on the yellow ring', () => {
  const g = incoming(-4, 2.25, 7.8, 2);
  g.hit = 'Set';
  const mark = setLanding(g);
  Object.assign(g.players[0], { x: mark.x, z: mark.z });
  advance(g, timeTo(g, court.contact.bump) - court.passLead);
  press(g, 'pass');
  advance(g, 0.18);
  expect(g.hit).toBe('Return');
  expect(g.shot).toBe('Normal');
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
  press(g, 'jump');
  beginSpike(g);
  for (let i = 0; i < 39; i++) step(g, 1, -0.5);
  const path = spikePath(g);
  expect(path.target).toBeGreaterThan(5);
  expect(path.depth).toBeLessThan(-1);
  expect(g.hit).not.toBe('Spike');
  releaseSpike(g);
  expect(g.hit).toBe('Spike');
  expect(g.target).toBeCloseTo(path.target);
  expect(sample(g.ball, path.duration).z).toBeCloseTo(path.depth, 1);
});
it('never freezes the ball or fires a late spike on a held or cancelled press', () => {
  for (const cancel of [true, false]) {
    const g = incoming(-2, 4.55, -1, 2);
    press(g, 'jump');
    beginSpike(g);
    advance(g, 0.25);
    if (cancel) releaseSpike(g, true);
    advance(g, 0.3);
    expect(playerPose(g, 0)).toBe(cancel ? 'Jump' : 'Windup');
    advance(g, 0.5);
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
    const receive = incoming(-4, 1.38, -4);
    receive.players[0].z = 0.88;
    receive.ratings.receiving = value;
    press(receive, 'pass');
    step(receive, 0);
    expect(receive.hit === 'Bump').toBe(value === 100);
    const block = incoming(-0.72, 3.24, -0.1);
    block.players[0].x = -0.72;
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

describe('timed contacts', () => {
  function passAt(touches: number, lead: number) {
    const h = touches === 1 ? court.contact.set : court.contact.bump;
    const g = incoming(
      -2,
      h + 5 * lead - (court.gravity * lead * lead) / 2,
      -5 + court.gravity * lead,
      touches,
    );
    g.ball.vx = 0;
    press(g, 'pass');
    releaseSet(g);
    for (let tick = 0; tick < 54 && !g.contacts; tick++) step(g, 0);
    expect(g.hit).toBe(touches === 2 ? 'Return' : touches === 1 ? 'Set' : 'Bump');
    return g;
  }
  it.each([0, 1])('rewards a timed pass on touch index %i and deflects late hits off the mesh', (touches) => {
    const early = passAt(touches, 0.35),
      timed = passAt(touches, 0.13),
      late = passAt(touches, -0.065);
    expect(early.ball.vy).toBeLessThan(timed.ball.vy * 0.6);
    expect(late.ball.vy).toBeLessThan(timed.ball.vy * 0.5);
    expect(late.ball.vx).toBeGreaterThan(timed.ball.vx);
    expect(timed.ball.y).toBeCloseTo(touches ? court.contact.set : court.contact.bump, 0);
    advance(late, 0.31);
    expect(late.ball.vx).toBeLessThan(0);
    expect(late.ball.x).toBeLessThan(0);
    expect(late.feedback).toBe('Off the net');
  });
  it('also grades the third touch when making a standing return', () => {
    const early = passAt(2, 0.35),
      timed = passAt(2, 0.13);
    expect(early.ball.vy).toBeLessThan(timed.ball.vy);
    expect(early.target).toBeLessThan(timed.target);
    expect(timed.shot).toBe('Normal');
    expect(timed.side).toBe(1);
  });
  it('requires takeoff before swinging and never buffers a tap for later contact', () => {
    const g = incoming(-2, 4.55, -1, 2);
    press(g, 'spike');
    expect(g.aiming).toBeNull();
    expect(g.players[0].airborne).toBe(0);
    press(g, 'jump');
    press(g, 'spike');
    advance(g, 0.04);
    releaseSpike(g);
    advance(g, 0.29);
    expect(g.contacts).toBe(0);
    expect(g.aiming).toBeNull();
  });
  it('gives a quick tap and a held spike identical placement and power at the same contact', () => {
    const tap = incoming(-2, 4.55, -1, 2);
    tap.energy = 100;
    tap.spike = 'Fire';
    press(tap, 'jump');
    const held = structuredClone(tap);
    beginSpike(held);
    advance(held, 0.325);
    advance(tap, 0.325);
    beginSpike(tap);
    releaseSpike(tap);
    releaseSpike(held);
    expect(tap.shot).toBe('Fire');
    expect(tap.ball).toEqual(held.ball);
    expect(tap.target).toBe(held.target);
  });
  function swing(height: number, phase = 0.5, lane = 0) {
    const g = incoming(-3, 6, -1, 2);
    g.energy = 100;
    g.spike = 'Fire';
    press(g, 'jump');
    beginSpike(g);
    advance(g, court.air * phase);
    const p = g.players[0];
    Object.assign(g.ball, { x: p.x + court.reach.spike, y: p.y + height, z: p.z + lane, vy: -4 });
    releaseSpike(g);
    return g;
  }
  it('swings freely away from the ball without stealing a touch', () => {
    for (const [side, last] of [
      [1, 0],
      [1, 2],
      [0, 0],
      [0, 1],
    ] as const) {
      const g = incoming(-2, 5, -1, 2);
      g.energy = 100;
      g.spike = 'Fire';
      g.side = side;
      g.last = last;
      g.players[0].x = -6;
      press(g, 'jump');
      advance(g, 0.3);
      beginSpike(g);
      expect(playerPose(g, 0)).toBe('Windup');
      const ball = { ...g.ball };
      releaseSpike(g);
      expect(playerPose(g, 0)).toBe('Spike');
      expect(g.contacts).toBe(0);
      expect(g.ball).toEqual(ball);
      expect(g.energy).toBe(100);
    }
  });
  it('switches the equipped power on above the contact line', () => {
    for (const height of [1.34, 1.85, 2.7, 2.94]) {
      const g = swing(height);
      expect(g.hit).toBe('Spike');
      expect(g.energy).toBe(height < court.spikeLine ? 100 : 0);
      expect(g.shot).toBe(height < court.spikeLine ? 'Normal' : 'Fire');
    }
  });
  it('only marks a perfect impact on a centred overhead hit and carries rising swings farther', () => {
    const clean = swing(2.24),
      early = swing(2.85),
      wide = swing(2.24, 0.5, 0.65);
    expect(clean.shot).toBe('Fire');
    for (const lane of [-0.3, 0.3]) {
      const side = swing(2.24, 0.5, lane);
      expect(side.hit).toBe('Spike');
      expect(side.shot).toBe('Fire');
      expect(side.impact?.perfect).toBe(false);
    }
    expect(swing(2.45).shot).toBe('Fire');
    expect(clean.impact?.perfect).toBe(true);
    expect(early.shot).toBe('Fire');
    expect(early.target).toBeGreaterThan(clean.target);
    expect(early.impact?.perfect).toBe(false);
    expect(wide.shot).toBe('Fire');
    expect(wide.ball.vz).toBeGreaterThan(0);
    const rising = swing(2.24, 0.36),
      falling = swing(2.24, 0.64);
    expect(rising.target).toBeGreaterThan(falling.target);
    expect(rising.ball.vy).toBeGreaterThan(falling.ball.vy);
    expect(swing(2.24, 0.5, 1.5).contacts).toBe(0);
    expect(swing(3.2).contacts).toBe(0);
    expect(swing(1.1).contacts).toBe(0);
  });
  it('sends a low swing into the net and shows the rebound during the point', () => {
    const g = swing(1.62, 0.62);
    expect(g.shot).toBe('Normal');
    expect(g.ball.vy).toBeLessThan(0);
    advance(g, 0.45);
    expect(g.reason).toBe('Net');
    expect(g.ball.x).toBeLessThan(0);
    expect(g.score).toEqual([0, 1]);
  });
});

describe('spike powers', () => {
  function attack(power: Match['spike'], seed = 1) {
    const g = incoming(-2, 4.55, -1, 2);
    g.seed = seed;
    g.energy = 100;
    g.spike = power;
    press(g, 'jump');
    beginSpike(g);
    for (let i = 0; i < 39; i++) step(g, 1, -0.5);
    const path = spikePath(g);
    releaseSpike(g);
    expect(g.hit).toBe('Spike');
    expect(g.shot).toBe(power);
    expect(g.ball.az).toBeCloseTo(path.az);
    if (g.pending) return { g, path };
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
  it('burns only the defender touching Fire, keeps their save, then restores movement after two seconds', () => {
    const { g } = attack('Fire');
    const receiver = g.receiver;
    const defender = g.players[receiver];
    defender.x = intercept(g);
    defender.z = interceptZ(g);
    g.reaction = g.error = 0;
    for (let i = 0; i < 180 && g.shot === 'Fire'; i++) step(g, 0);
    expect(g.last).toBe(receiver);
    expect(g.hit).toBe('Bump');
    expect(g.players.filter((p) => p.burn)).toEqual([defender]);
    expect(defender.burn).toBe(2);
    const { x, z } = defender;
    advance(g, 2 - court.step);
    expect(defender.burn).toBeGreaterThan(0);
    expect(defender).toMatchObject({ x, z, vx: 0, vz: 0 });
    step(g, 0);
    expect(defender.burn).toBe(0);
    advance(g, 0.1);
    expect(defender.x).not.toBe(x);
  });
  it('also burns a blocker without suspending them in midair', () => {
    const { g } = attack('Fire');
    const blocker = g.players[g.size + 1];
    Object.assign(blocker, { x: 0.8, z: 0, airborne: 0.55 });
    g.flight = 0.2;
    Object.assign(g.ball, { x: -0.12, y: 2.92, z: 0, vx: 6, vy: -1, vz: 0 });
    step(g, 0);
    expect(g.hit).toBe('Block');
    expect(blocker.burn).toBe(2);
    const x = blocker.x;
    advance(g, 0.6);
    expect(blocker).toMatchObject({ x, y: 0, airborne: 0 });
  });
  it('sends Shadow on a seeded zigzag to a random spot, then gives a 1.5 second arc', () => {
    const { g } = attack('Shadow');
    const { x, z, until } = g.pending!;
    expect(g.pending).toEqual(attack('Shadow').g.pending);
    expect(x).not.toBe(attack('Shadow', 1000).g.pending!.x);
    expect(until - court.sink).toBeLessThan(2);
    advance(g, 0.2);
    expect(g.ball.x).toBeLessThan(0);
    expect(g.ball.y).toBe(0);
    let backwards = 0;
    const lanes = [];
    for (let i = 0; i < 270 && g.pending; i++) {
      const before = g.ball.x;
      step(g, 0);
      if (g.ball.x < before) backwards++;
      lanes.push(g.ball.z);
      expect(Math.abs(g.ball.z)).toBeLessThanOrEqual(court.depth);
      expect(Math.abs(g.ball.x)).toBeLessThanOrEqual(court.line);
    }
    expect(backwards).toBeGreaterThan(3);
    expect(Math.max(...lanes) - Math.min(...lanes)).toBeGreaterThan(1.5);
    expect(g.pending).toBeNull();
    expect(g.ball.x).toBeCloseTo(x);
    expect(g.ball.z).toBeCloseTo(z);
    expect(timeTo(g, court.radius)).toBeCloseTo(1.5);
    expect(g.ball.vy).toBeGreaterThan(0);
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
    expect(timeTo(g, court.radius)).toBeCloseTo(1.5);
    expect(Math.abs(g.decoy!.x - x)).toBeGreaterThan(1.5);
    expect(g.receiver).toBeGreaterThanOrEqual(g.size);
    advance(g, 0.3, -1);
    expect(g.ball.x).toBe(x);
  });
  it.each(['Thunder', 'Shadow'] as const)(
    'scores just once after a full 1.5 seconds of unanswered %s',
    (power) => {
      const { g } = attack(power);
      for (let i = 0; i < 270 && g.pending; i++) step(g, 0);
      g.reaction = 10;
      advance(g, 1.5 - court.step);
      expect(g.phase).toBe('live');
      step(g, 0);
      expect(g.score).toEqual([1, 0]);
      expect(g.decoy).toBeNull();
    },
  );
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
      if (g.decoy) g.decoy.fooled = false;
      advance(g, 1.48);
      expect(g.decoy).toBeNull();
      expect(g.ball.fall).toBe(court.gravity);
      expect(g.last).toBeGreaterThanOrEqual(g.size);
      expect(g.shot).toBe('Normal');
      expect(g.pending).toBeNull();
    },
  );
  it.each(['Shadow', 'Thunder'] as const)(
    'lets a %s feint fool the defender without moving the ball',
    (power) => {
      const { g } = attack(power);
      for (let i = 0; i < 270 && g.pending; i++) step(g, 0);
      g.reaction = 0;
      g.decoy!.fooled = true;
      const alert = structuredClone(g);
      alert.decoy!.fooled = false;
      advance(g, 0.42);
      advance(alert, 0.42);
      expect(g.ball).toEqual(alert.ball);
      expect(g.players[g.receiver]).not.toEqual(alert.players[alert.receiver]);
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
    press(g, 'jump');
    beginSpike(g);
    advance(g, 0.325);
    g.energy = 100;
    g.aiming!.preview = 'Drop';
    expect(spikePath(g).target).toBeLessThan(2);
    releaseSpike(g, true);
    expect(g.energy).toBe(100);
    expect(g.spike).toBe('Normal');
    const next = start();
    next.spike = 'Fire';
    press(next, 'pass');
    expect(next.shot).toBe('Normal');
  });
});

it('finishes a timed match with the score leader even when they lose the final rally', () => {
  const g = incoming(-4, .05, -2);
  g.options.minutes = 3;
  g.remaining = .001;
  g.score = [4, 1];
  step(g, 0);
  expect(g.score).toEqual([4, 2]);
  expect(g.phase).toBe('over');
  expect(g.point).toBe(0);
});

it('allows a deciding rally when the last point ties a timed match', () => {
  const g = incoming(-4, .05, -2);
  g.options.minutes = 5;
  g.remaining = .001;
  g.score = [5, 4];
  step(g, 0);
  expect(g.score).toEqual([5, 5]);
  expect(g.phase).toBe('point');
});
