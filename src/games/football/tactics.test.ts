import { describe, expect, it } from 'vitest';
import { baseline } from '../../arcade/training';
import { clearInput, press, rules, setFormation, start, step, trajectory, type Match } from './engine';
import { formations } from './formations';
import { assignRuns, choosePass, throughTarget } from './tactics';

function possess(g: Match, id: number) {
  g.phase = 'play';
  g.owner = g.last = id;
  if (!g.players[id].side) g.selected = id;
  const { x, z } = g.players[id];
  Object.assign(g.ball, { x, z });
}

describe('seven-a-side shape', () => {
  it.each(formations)('plays %s with six outfielders and a separate keeper through restarts', (name) => {
    const g = start();
    setFormation(g, name);
    const roles = () =>
      ['defender', 'midfielder', 'attacker']
        .map((role) => g.players.filter((p) => !p.side && p.role === role).length)
        .join('-');
    expect(roles()).toBe(name);
    expect(g.players[g.owner].role).toBe('attacker');
    expect(g.players.filter((p) => p.keeper)).toHaveLength(2);
    g.phase = 'play';
    g.owner = -1;
    Object.assign(g.ball, { x: rules.half - 0.05, vx: 20 });
    for (let i = 0; i < 195; i++) step(g);
    expect(g.phase).toBe('kickoff');
    expect(roles()).toBe(name);
  });
  it('switches roles without moving a player or cancelling a live pass', () => {
    const g = start();
    press(g, 'lob');
    for (let i = 0; i < 12; i++) step(g);
    const before = structuredClone(g);
    setFormation(g, '1-2-3');
    expect(g.players.map(({ x, z }) => [x, z])).toEqual(before.players.map(({ x, z }) => [x, z]));
    expect(g.players.filter((p) => p.side)).toEqual(before.players.filter((p) => p.side));
    expect(g.flight).toEqual(before.flight);
    expect(g.ball).toEqual(before.ball);
    expect(g.target).toBe(before.target);
    expect(g.players[4].role).toBe('attacker');
  });
  it('marks distinct attackers goal-side and sends midfield support towards a deep defender', () => {
    const g = start();
    possess(g, 1);
    assignRuns(g, 0, -1);
    for (const p of g.players.filter((p) => !p.side && p.role === 'midfielder')) {
      expect(p.run.x).toBeGreaterThan(g.ball.x);
      expect(p.run.x).toBeLessThan(g.ball.x + 15);
    }
    assignRuns(g, 1, 10);
    const markers = g.players.filter((p) => p.side && p.role === 'defender');
    for (const p of g.players.filter((p) => !p.side && p.role === 'attacker')) {
      expect(markers.some((q) => q.run.x > p.x && Math.abs(q.run.z - p.z) < 2)).toBe(true);
    }
    possess(g, 3);
    assignRuns(g, 0, -1);
    expect(g.players[5].run.x).toBeGreaterThan(g.ball.x + 10);
    expect(g.players[6].run.x).toBeGreaterThan(g.ball.x + 10);
  });
});

function midfield() {
  const g = start();
  const mid = g.players[10],
    runner = g.players[12];
  for (const p of g.players) if (!p.keeper && p !== mid && p !== runner) p.frozen = 5;
  Object.assign(mid, { x: 6, z: 0 });
  Object.assign(runner, { x: -10, z: 0 });
  possess(g, mid.id);
  return { g, mid, runner };
}

it('sends a runner through on the ground and chips over a blocked lane', () => {
  for (const blocked of [false, true]) {
    const { g, mid, runner } = midfield();
    if (blocked) Object.assign(g.players[1], { x: -2, z: 0, frozen: 0 });
    expect(choosePass(g, mid)).toEqual({ id: runner.id, lob: blocked, through: true });
    g.decision = 0;
    step(g);
    expect(g.flight).toMatchObject({ kind: blocked ? 'lob' : 'pass', through: true });
    expect(g.flight!.end.x).toBeLessThan(runner.x);
  }
});
it('recycles to a defender when there is no forward option', () => {
  const { g, mid, runner } = midfield();
  Object.assign(g.players[1], { x: 4, z: 0, frozen: 0 });
  Object.assign(g.players[8], { x: 17, z: 7, frozen: 0 });
  runner.bench = 'seated';
  expect(choosePass(g, mid)).toEqual({ id: 8, lob: false, through: false });
});
it('presses with a defender when a heavy touch exposes the ball', () => {
  const g = start();
  possess(g, 6);
  g.possession = 1;
  const back = g.players[8];
  Object.assign(back, { x: g.ball.x + 2.3, z: 0 });
  g.ball.x += 1.1;
  step(g);
  expect(back.challengeTime + back.followThrough).toBeGreaterThan(0);
});

describe.each(['pass', 'lob'] as const)('double-tap %s', (action) => {
  function setup(rating = 50) {
    const g = start(185, 'Normal', { ...baseline, passing: rating });
    possess(g, 3);
    const q = g.players[5];
    q.x = 4;
    for (const p of g.players) if (p.side) p.frozen = 5;
    press(g, action, q.x - g.ball.x, q.z - g.ball.z);
    expect(g.target).toBe(q.id);
    return g;
  }
  it('starts on the first tap and extends the same flight without a height jump', () => {
    const g = setup();
    const short = g.flight!.end.x;
    for (let i = 0; i < 15; i++) step(g);
    expect(g.flight?.through).toBeFalsy();
    press(g, action);
    const f = g.flight!;
    expect(f.through).toBe(true);
    expect(f.end.x).toBeGreaterThan(short + 2);
    expect(trajectory(f, 0)).toEqual({ x: g.ball.x, y: g.ball.y, z: g.ball.z });
    expect(trajectory(f, f.duration / 2).y > 1.2).toBe(action === 'lob');
    const sent = structuredClone(f);
    press(g, action);
    expect(g.flight).toEqual(sent);
  });
  it('ignores late, mixed and cancelled taps and protects back-passes', () => {
    const g = setup();
    press(g, action === 'lob' ? 'pass' : 'lob');
    expect(g.flight?.through).toBeFalsy();
    for (let i = 0; i < 33; i++) step(g);
    press(g, action);
    expect(g.flight?.through).toBeFalsy();
    const paused = setup();
    clearInput(paused);
    press(paused, action);
    expect(paused.flight?.through).toBeFalsy();
    const back = start();
    press(back, action, -1);
    press(back, action, -1);
    expect(back.target).toBe(0);
    expect(back.flight?.through).toBeFalsy();
  });
  it('reduces excess distance and sideways error with Passing training', () => {
    const novice = setup(),
      elite = setup(100);
    const ideal = throughTarget(elite.players[3], elite.players[5], action === 'lob', 100, 0);
    press(novice, action);
    press(elite, action);
    expect(novice.flight!.end.x).toBeGreaterThan(ideal.x);
    expect(novice.flight!.end.z).not.toBe(ideal.z);
    expect(elite.flight!.end).toEqual(ideal);
    for (let i = 0; i < 180 && elite.owner < 0; i++) step(elite);
    expect(elite.owner).toBe(5);
  });
});
