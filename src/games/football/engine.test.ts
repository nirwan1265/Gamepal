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
  it('assists passes only to other outfield teammates even when aiming at the opposition', () => {
    const g = start();
    for (const p of g.players)
      for (const lob of [true, false])
        for (const x of [-1, 0, 1])
          for (const z of [-1, 0, 1]) {
            const id = passTarget(g, p, x, z, lob);
            expect(id).not.toBe(p.id);
            expect(g.players[id]).toMatchObject({ side: p.side, keeper: false });
          }
  });
  it('switches control to the chosen wing and lofts a lob over defenders', () => {
    const g = start();
    press(g, 'pass', 0, -1);
    const id = g.target;
    expect(g.players[id].z).toBeLessThan(0);
    expect(g.selected).toBe(id);
    advance(g, 70);
    expect(g.owner).toBe(id);
    press(g, 'lob', 1, 0);
    const f = g.flight!;
    expect(f.kind).toBe('lob');
    expect(trajectory(f, f.duration / 2).y).toBeGreaterThan(2.5);
  });
  it('lets the keeper save and clear even with an opponent crowding the goal', () => {
    const g = start();
    g.phase = 'play';
    g.owner = -1;
    g.last = 13;
    g.ball.x = -18.5;
    step(g);
    expect(g.owner).toBe(0);
    expect(g.message).toBe('Save!');
    g.players[13].x = -17.9;
    g.players[13].z = 0;
    press(g, 'lob');
    step(g);
    expect(g.owner).toBe(-1);
    expect(g.target).toBeGreaterThan(0);
    expect(g.target).toBeLessThan(7);
    expect(g.flight?.kind).toBe('lob');
  });
  it('switches, presses and wins possession with a timed slide', () => {
    const g = start();
    g.phase = 'play';
    g.owner = g.last = 13;
    expect(attacking(g)).toBe(false);
    press(g, 'pass');
    expect(g.selected).not.toBe(6);
    press(g, 'lob');
    expect(g.pressure).toBe(true);
    const p = g.players[g.selected];
    Object.assign(g.players[13], { x: p.x + 0.95, z: p.z });
    g.ball.x = p.x + 0.2;
    g.ball.z = p.z;
    press(g, 'shoot');
    expect(p.slide).toBeGreaterThan(0);
    step(g);
    expect(g.owner).toBe(p.id);
    expect(p.slide).toBe(0);
    expect(g.pressure).toBe(false);
  });
  it('cancels an interrupted charge and gives a held shot extra speed', () => {
    const g = start(42, 'Fire');
    press(g, 'shoot');
    release(g, 'shoot', 1, true);
    expect(g.flight).toBeNull();
    expect(g.cooldown).toBe(0);
    expect(strike('Normal', 65).flight!.duration).toBeLessThan(strike('Normal').flight!.duration);
  });
  it('keeps normal shots available while powers recharge and gives every power a distinct effect', () => {
    const normal = strike('Normal').flight!;
    for (const name of Object.keys(shots) as Shot[]) {
      const g = strike(name),
        f = g.flight!;
      expect(f.shot).toBe(name);
      expect(power(g)).toBe('Normal');
      expect(g.cooldown).toBe(name === 'Normal' ? 0 : rules.recharge);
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
  it('keeps wide and high shots in play and rebounds off the side boards', () => {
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
    expect(g.ball.vz).toBeLessThan(0);
  });
  it('hands kickoff to the conceding side, pauses the clock and restarts automatically', () => {
    const g = loose();
    step(g);
    expect(g.phase).toBe('goal');
    const clock = g.remaining;
    advance(g, 200);
    expect(g.remaining).toBe(clock);
    expect(g.kickoff).toBe(1);
    expect(g.owner).toBe(13);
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
    tied.ball.x = 19.7;
    step(tied);
    expect(tied.phase).toBe('play');
    advance(tied, 10);
    expect(tied.phase).toBe('over');
    expect(tied.score).toEqual([1, 0]);
  });
  it('replays a complete seeded match deterministically', () => {
    function play() {
      const g = start(42, 'Banana');
      press(g, 'pass');
      for (let j = 0; j < 120 * 180 && g.phase !== 'over'; j++) {
        if (g.owner === g.selected && g.owner > 0 && g.ball.x > 10) {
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
