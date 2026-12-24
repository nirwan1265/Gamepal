import { describe, expect, it } from 'vitest';
import {
  attacking,
  clearInput,
  passTarget,
  power,
  press,
  release,
  rules,
  start,
  step,
  trajectory,
  type Match,
} from './engine';
import { shots, type Shot } from './shots';

const opponentStriker = rules.teamSize + rules.striker;

function tap(g: Match, action: 'pass' | 'lob', x = 0, z = 0) {
  press(g, action, x, z);
  release(g, action, z, false, x);
}

function advance(g: Match, ticks: number, x = 0, z = 0) {
  for (let i = 0; i < ticks; i++) step(g, x, z);
}

function strike(shot: Shot, charge = 0) {
  const g = start(42, shot);
  press(g, 'shoot');
  advance(g, charge);
  release(g, 'shoot', 1);
  return g;
}

function loose() {
  const g = start();
  g.owner = -1;
  g.phase = 'play';
  g.ball.x = rules.half - 0.05;
  g.ball.vx = 16;
  return g;
}

describe('street football', () => {
  it('adds half the old playing area while keeping the pitch longer than wide', () => {
    expect(4 * rules.half * rules.width).toBe(66 * 40 * 1.5);
    expect(rules.half).toBeGreaterThan(rules.width);
  });
  it.each([-1, 1])('scores inside the wider upper corner at end %i and rejects high or wide shots', (d) => {
    for (const [z, y, score] of [
      [rules.post - 0.3, rules.bar - 0.3, 1],
      [rules.post + 0.1, rules.bar - 0.3, 0],
      [rules.post - 0.3, rules.bar + 0.1, 0],
    ]) {
      const g = loose();
      Object.assign(g.ball, { x: d * g.ball.x, vx: d * g.ball.vx, z, y });
      step(g);
      expect(g.score[d > 0 ? 0 : 1]).toBe(score);
      expect(g.goals).toBe(score);
    }
  });
  it('awards a throw when the diagonal crosses the touchline just before the end line', () => {
    const g = loose();
    Object.assign(g.ball, { x: rules.half - 7.5, z: rules.width - 4, vx: 16, vz: 9 });
    advance(g, 24);
    expect(g.ball.x).toBeGreaterThan(33);
    expect(g.ball.z).toBeGreaterThan(20);
    advance(g, 75);
    expect(g.phase).toBe('throwIn');
    expect(g.ball.x).toBeCloseTo(rules.half - 7.5 + 4 * 16 / 9);
    expect(g.score).toEqual([0, 0]);
  });
  it('starts with six runners and a keeper apiece, waiting for the opening touch', () => {
    const g = start();
    for (const side of [0, 1]) {
      const team = g.players.filter((p) => p.side === side);
      expect(team).toHaveLength(7);
      expect(team.filter((p) => p.keeper)).toHaveLength(1);
    }
    advance(g, 120);
    expect(g.time).toBe(0);
    press(g, 'sprint');
    advance(g, 60, 1, -1);
    expect(g.stamina).toBeLessThan(1);
    expect(g.players[g.selected].x).toBeGreaterThan(0);
    expect(g.players[g.selected].z).toBeLessThan(0);
    clearInput(g);
    expect(g.sprint).toBe(false);
  });
  it.each([1, opponentStriker, rules.teamSize])(
    'brakes against player %i without shoving and lets the runner turn away',
    (id) => {
      const g = start();
      const runner = g.players[g.selected];
      const blocker = g.players[id];
      // Isolate the obstruction so a second defender cannot close the escape lane.
      for (const p of g.players) if (p !== runner) p.frozen = 3;
      Object.assign(blocker, { x: 2, z: 0, vx: -4 });
      press(g, 'sprint');
      advance(g, 60, 1);
      expect(blocker.x).toBe(2);
      expect(runner.x).toBeCloseTo(2 - rules.playerDiameter);
      const stopped = runner.x;
      advance(g, 30, 1);
      expect(runner.x).toBeCloseTo(stopped, 8);
      expect(runner.vx).toBeCloseTo(0);
      advance(g, 40, 0, 1);
      expect(runner.z).toBeGreaterThan(rules.playerDiameter);
      advance(g, 45, 1);
      expect(runner.x).toBeGreaterThan(blocker.x);
    },
  );
  it('keeps opposing runners apart during a head-on challenge', () => {
    const g = start();
    const striker = g.players[g.selected];
    const rival = g.players[opponentStriker];
    striker.yaw = Math.PI / 2;
    Object.assign(rival, { x: 2.5, z: 0 });
    // Jog to keep the ball protected until the runners meet.
    for (let i = 0; i < 75; i++) {
      step(g, 1);
      expect(Math.hypot(rival.x - striker.x, rival.z - striker.z)).toBeGreaterThanOrEqual(
        rules.playerDiameter - 1e-8,
      );
    }
    expect(rival.x - striker.x).toBeCloseTo(rules.playerDiameter);
    expect(rival.vx).toBeCloseTo(0);
    expect(striker.vx).toBeCloseTo(0);
  });
  it('assists passes only to teammates and keeps neutral passes outfield', () => {
    const g = start();
    for (const p of g.players)
      for (const lob of [true, false])
        for (const x of [-1, 0, 1])
          for (const z of [-1, 0, 1]) {
            const id = passTarget(g, p, x, z, lob);
            if (id < 0) continue;
            expect(id).not.toBe(p.id);
            expect(g.players[id].side).toBe(p.side);

          }
  });
  it.each(['pass', 'lob'] as const)('aims a %s back to keeper zero and allows a manual outlet', (action) => {
    const g = start();
    for (const p of g.players) if (!p.side && p.id !== g.owner && !p.keeper) p.z = 14;
    tap(g, action, -1, 0);
    expect(g.target).toBe(0);
    expect(g.selected).toBe(0);
    advance(g, Math.ceil(g.flight!.duration / rules.step));
    expect(g.owner).toBe(0);
    tap(g, 'pass', g.players[1].x - g.ball.x, g.players[1].z - g.ball.z);
    expect(g.target).toBeGreaterThan(0);
    expect(g.target).toBeLessThan(rules.teamSize);
    expect(g.flight?.kind).toBe('pass');
  });
  it('tracks an angled back-pass and waits for the player to clear it', () => {
    const g = start();
    const p = g.players[2],
      k = g.players[0];
    g.owner = g.selected = g.last = p.id;
    g.phase = 'play';
    Object.assign(g.ball, { x: p.x, z: p.z });
    k.z = -2;
    tap(g, 'pass', k.x - p.x, k.z - p.z);
    expect(g.target).toBe(0);
    advance(g, Math.ceil(g.flight!.duration / rules.step));
    expect(g.owner).toBe(0);
    advance(g, 150);
    expect(g.owner).toBe(0);
    tap(g, 'lob', 1);
    expect(g.flight?.kind).toBe('lob');
    expect(g.last).toBe(0);
  });
  it('switches control to the chosen wing and lofts a lob over defenders', () => {
    const g = start();
    const wing = g.players.find(p => !p.side && p.z < -1)!;
    tap(g, 'pass', wing.x - g.ball.x, wing.z - g.ball.z);
    const id = g.target;
    expect(g.players[id].z).toBeLessThan(0);
    expect(g.selected).toBe(id);
    advance(g, Math.ceil(g.flight!.duration / rules.step));
    expect(g.owner).toBe(id);
    tap(g, 'lob', 1, 0);
    const f = g.flight!;
    expect(f.kind).toBe('lob');
    expect(trajectory(f, f.duration / 2).y).toBeGreaterThan(2.5);
  });
  it('lets the keeper save and clear even with an opponent crowding the goal', () => {
    const g = start();
    g.phase = 'play';
    g.owner = -1;
    g.last = opponentStriker;
    g.ball.x = g.players[0].x;
    step(g);
    expect(g.owner).toBe(0);
    expect(g.message).toBe('Save!');
    g.players[opponentStriker].x = g.players[0].x + 1.3;
    g.players[opponentStriker].z = 0;
    tap(g, 'lob', g.players[1].x - g.ball.x, g.players[1].z - g.ball.z);
    step(g);
    expect(g.owner).toBe(-1);
    expect(g.target).toBeGreaterThan(0);
    expect(g.target).toBeLessThan(rules.teamSize);
    expect(g.flight?.kind).toBe('lob');
  });
  it('switches and knocks the ball loose with a timed slide', () => {
    const g = start();
    g.phase = 'play';
    g.owner = g.last = opponentStriker;
    expect(attacking(g)).toBe(false);
    tap(g, 'pass');
    expect(g.selected).not.toBe(rules.striker);
    const p = g.players[g.selected];
    Object.assign(g.players[opponentStriker], { x: p.x + 1.35, z: p.z });
    g.ball.x = p.x + 0.2;
    g.ball.z = p.z;
    tap(g, 'lob');
    expect(p.challengeTime).toBeGreaterThan(0);
    step(g);
    expect(g.owner).toBe(-1);
    expect(g.last).toBe(p.id);
    expect(g.ball.vx).toBeGreaterThan(0);
    expect(p.challengeTime).toBe(0);
    expect(p.followThrough).toBeGreaterThan(0);
  });
  it('cancels an interrupted charge and gives a held shot extra speed', () => {
    const g = start(42, 'Fire');
    press(g, 'shoot');
    release(g, 'shoot', 1, true);
    expect(g.flight).toBeNull();
    expect(g.frenzy.timers[0][2]).toBe(0);
    expect(strike('Normal', 65).flight!.duration).toBeLessThan(strike('Normal').flight!.duration);
  });
  it('keeps normal shots available while powers recharge and gives every power a distinct effect', () => {
    const normal = strike('Normal').flight!;
    for (const name of Object.keys(shots) as Shot[]) {
      const g = strike(name),
        f = g.flight!;
      expect(f.shot).toBe(name);
      expect(power(g)).toBe('Normal');
      expect(g.frenzy.timers[0][2]).toBe(name === 'Normal' ? 0 : 30);
      expect(trajectory(f, f.duration).z).toBeCloseTo(f.end.z);
      switch (name) {
        case 'Fire':
          expect(f.duration).toBeLessThan(normal.duration);
          break;
        case 'Banana':
          expect(Math.abs(f.curve)).toBeGreaterThan(2);
          break;
        case 'Magic':
          expect(f.fooled).toBe(true);
          break;
        case 'Frost':
          expect(g.players.filter((p) => p.frozen)).toMatchObject([{ side: 1, keeper: false, frozen: 1 }]);
          break;
        case 'Drop':
          expect(f.lift).toBeGreaterThan(normal.lift);
          break;
        case 'Shadow':
          expect(trajectory(f, f.duration * 0.5).y).toBe(rules.radius);
          break;
        case 'Thunder': {
          const offset = (t: number) => trajectory(f, t * f.duration).z - f.end.z * t;
          expect(offset(0.25) * offset(0.75)).toBeLessThan(0);
          break;
        }
      }
    }
  });
  it('keeps wide and high misses in play but awards throws at the sideline', () => {
    for (const change of [{ z: 7 }, { y: rules.bar + 1 }]) {
      const g = loose();
      Object.assign(g.ball, change);
      step(g);
      expect(g.ball.vx).toBeLessThan(0);
      expect(g.score).toEqual([0, 0]);
    }
    const g = loose();
    Object.assign(g.ball, { x: 0, z: rules.width - 0.04, vz: 12 });
    step(g);
    expect(g.phase).toBe('throwIn');
  });
  it('hands kickoff to the conceding side, pauses the clock and restarts automatically', () => {
    const g = loose();
    step(g);
    expect(g.phase).toBe('goal');
    const clock = g.remaining;
    advance(g, 200);
    expect(g.remaining).toBe(clock);
    expect(g.kickoff).toBe(1);
    expect(g.owner).toBe(opponentStriker);
    advance(g, 150);
    expect(g.phase).toBe('play');
  });
  it('finishes on the fifth goal, on time with a leader, or by golden goal', () => {
    const five = loose();
    five.score[0] = 4;
    step(five);
    expect(five.phase).toBe('over');
    expect(five.score).toEqual([5, 0]);
    const timed = loose();
    timed.score[1] = 1;
    timed.remaining = rules.step;
    step(timed);
    expect(timed.phase).toBe('over');
    expect(timed.score).toEqual([0, 1]);
    const tied = loose();
    tied.remaining = rules.step;
    tied.ball.x = rules.half - 0.3;
    step(tied);
    expect(tied.phase).toBe('play');
    advance(tied, 10);
    expect(tied.phase).toBe('over');
    expect(tied.score).toEqual([1, 0]);
  });
  it('replays a complete seeded match deterministically', () => {
    function play() {
      const g = start(42, 'Banana');
      tap(g, 'pass');
      for (let j = 0; j < 120 * 180 && g.phase !== 'over'; j++) {
        if ((g.phase === 'freeKick' && attacking(g)) || g.owner === 0) tap(g, 'pass', 1);
        if (g.phase === 'corner' && attacking(g)) tap(g, 'lob');
        if (g.owner === g.selected && g.owner > 0 && g.ball.x > rules.half - 10) {
          press(g, 'shoot');
          release(g, 'shoot', g.ball.z > 0 ? -1 : 1);
        }
        step(g, attacking(g) ? 1 : 0);
      }
      expect(g.phase).toBe('over');
      expect(g.score[0]).not.toBe(g.score[1]);
      return g;
    }
    expect(play()).toEqual(play());
  });
});

it.each([-1, 1])('stretches the net and rebounds into the goal at end %i', (side) => {
  const g = loose();
  g.ball.x *= side;
  g.ball.vx *= side;
  g.ball.y = 2;
  step(g);
  expect(g.net?.age).toBe(0);
  advance(g, 22);
  expect(side * g.ball.x).toBeGreaterThan(rules.half + 2);
  advance(g, 100);
  expect(side * g.ball.x).toBeLessThan(rules.half + 2);
  expect(g.ball.y).toBe(rules.radius);
  advance(g, 80);
  expect(g.net).toBeUndefined();
});
