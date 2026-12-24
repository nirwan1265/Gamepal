import { baseline } from '../../arcade/training';
import { describe, expect, it } from 'vitest';
import {
  clearInput,
  trajectory,
  passMarker,
  press,
  release,
  setHoldTime,
  rules,
  setFormation,
  setTactic,
  start,
  step,
  passTarget,
  type Match,
} from './engine';
import { formations } from './formations';
import { assignRuns, choosePass, closestBlocker, firstLook, openFinish, throughTarget } from './tactics';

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
    const p = g.players[g.owner], q = g.players[3];
    press(g, 'lob', q.x - p.x, q.z - p.z);
    setHoldTime(g, 1);
    release(g, 'lob');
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

describe('live team tactics', () => {
  it.each(formations)('moves %s up together and keeps one outlet when defending', (name) => {
    const g = start(1, 'Normal', undefined, name);
    Object.assign(g.players[3], { x: 0, z: 0 });
    possess(g, 3);
    const support = g.players.filter((p) => !p.side && !p.keeper && p.id !== g.owner);
    expect(g.tactic).toBe('Balance');
    assignRuns(g, 0, -1);
    const balanced = support.map((p) => p.run.x);
    g.ball.x = g.players[3].x = 12;
    assignRuns(g, 0, -1);
    support.forEach((p, i) => expect(p.run.x).toBeGreaterThan(balanced[i]));
    g.ball.x = g.players[3].x = 0;
    setTactic(g, 'Attack');
    assignRuns(g, 0, -1);
    support.forEach((p, i) => expect(p.run.x).toBeGreaterThan(balanced[i]));
    setTactic(g, 'Defend');
    assignRuns(g, 0, -1);
    expect(support.filter((p) => p.run.x > 0).map((p) => p.role)).toEqual(['attacker']);
  });

  it('alternates 2-2-2 on completions, keeping runs stable between passes and resetting on a turnover', () => {
    const g = start();
    for (const next of [-1, 1, -1]) {
      const p = g.players[g.owner], q = g.players[g.owner === 3 ? 5 : 3];
      press(g, 'pass', q.x - p.x, q.z - p.z);
      release(g, 'pass');
      const receiver = g.target;
      expect(receiver).toBeGreaterThan(0);
      expect(firstLook(g, 0)).toBe(-next);
      for (let i = 0; i < 300 && g.owner === -1; i++) step(g);
      expect(g.owner).toBe(receiver);
      expect(firstLook(g, 0)).toBe(next);
      for (let i = 0; i < 3; i++) assignRuns(g, 0, -1);
      expect(firstLook(g, 0)).toBe(next);
    }
    g.owner = -1;
    Object.assign(g.ball, { x: g.players[10].x, z: g.players[10].z });
    step(g);
    expect(g.owner).toBe(10);
    expect(firstLook(g, 1)).toBe(1);
  });

  it.each(['1-2-3', '1-3-2', '3-2-1'] as const)('keeps the %s preference across passes', (name) => {
    const g = start(1, 'Normal', undefined, name);
    for (const count of [0, 1, 2]) {
      g.buildUp = count;
      expect(firstLook(g, 0)).toBe(name === '3-2-1' ? -1 : 1);
    }
  });

  it('uses open space behind a midfielder when the preferred forward lanes are covered', () => {
    const g = start(1, 'Normal', undefined, '1-3-2');
    possess(g, 6);
    assignRuns(g, 0, -1);
    expect(g.players[3].run.x).toBeGreaterThan(2);
    for (let i = 0; i < 5; i++) Object.assign(g.players[8 + i], { x: 5.5, z: (i - 2) * 4 });
    assignRuns(g, 0, -1);
    expect(g.players[3].run.x).toBeLessThan(2);
  });

  it('lets the computer dribble out sideways when the forward lanes close', () => {
    const g = start();
    const carrier = g.players[10];
    Object.assign(carrier, { x: 0, z: 0 });
    possess(g, 10);
    for (const p of g.players.slice(1, 7)) p.x = -20;
    assignRuns(g, 1, -1);
    expect(carrier.run.x).toBeLessThan(0);
    for (let i = 0; i < 3; i++) Object.assign(g.players[1 + i], { x: -3, z: (i - 1) * 3 });
    assignRuns(g, 1, -1);
    expect(carrier.run.x).toBeGreaterThanOrEqual(0);
    expect(Math.abs(carrier.run.z)).toBeGreaterThan(1);
  });

  it('shields the goal from the closest midfielder and hands off when the only back presses', () => {
    const g = start(1, 'Normal', undefined, '1-3-2');
    possess(g, 12);
    Object.assign(g.players[10], { x: -30, z: 1 });
    assignRuns(g, 0, 4);
    expect(g.players[1].mark).toBe(10);
    expect(g.players[1].run.x).toBeLessThan(-30);
    expect(g.players[1].run.x).toBeGreaterThan(-32);
    assignRuns(g, 0, 1);
    expect(g.players[1].mark).toBe(-1);
    expect(g.players.filter((p) => p.mark === 10).map((p) => p.role)).toEqual(['midfielder']);
    possess(g, 6);
    setTactic(g, 'Attack');
    assignRuns(g, 0, -1);
    expect(g.players[1].mark).toBe(10);
    expect(g.players[6].mark).toBe(-1);
  });

  it('changes the plan during a pass without moving players or losing the receiver', () => {
    const g = start();
    const p = g.players[g.owner], q = g.players[3];
    press(g, 'lob', q.x - p.x, q.z - p.z);
    setHoldTime(g, 1);
    release(g, 'lob');
    step(g);
    const before = structuredClone(g);
    setTactic(g, 'Attack');
    expect(g.rethink).toBe(0);
    expect(g.flight).toEqual(before.flight);
    expect(g.target).toBe(before.target);
    expect(g.players).toEqual(before.players);
    expect(g.ball).toEqual(before.ball);
    step(g);
    expect(g.players[g.target].mark).toBe(-1);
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

it.each(['midfielder', 'attacker'] as const)('has a free %s shoot even with a passing option', (role) => {
  const { g, mid, runner } = midfield();
  mid.role = role;
  Object.assign(mid, { x: -rules.half + 15, z: 0 });
  Object.assign(runner, { x: -rules.half + 8, z: 6 });
  possess(g, mid.id);
  g.decision = 0;
  if (role === 'midfielder') expect(choosePass(g, mid)?.id).toBe(runner.id);
  step(g);
  expect(g.flight).toMatchObject({ kind: 'shot', end: { x: -rules.half } });
});

it('takes the uncovered corner or passes if both lanes are closed', () => {
  const { g, mid, runner } = midfield();
  Object.assign(mid, { x: -rules.half + 15, z: 0 });
  Object.assign(runner, { x: -rules.half + 8, z: 6 });
  possess(g, mid.id);
  g.players[0].z = 1;
  expect(openFinish(g, mid, rules.finishRange)).toBeLessThan(0);
  Object.assign(g.players[1], { x: -rules.half + 7, z: -1.8, frozen: 0 });
  expect(openFinish(g, mid, rules.finishRange)).toBeGreaterThan(0);
  Object.assign(g.players[2], { x: -rules.half + 7, z: 1.8, frozen: 0 });
  expect(openFinish(g, mid, rules.finishRange)).toBeUndefined();
  g.decision = 0;
  step(g);
  expect(g.flight?.kind).toBe('pass');
});

it('keeps control of the human carrier in front of an open goal', () => {
  const g = start();
  g.players[g.selected].x = rules.half - 9;
  possess(g, g.selected);
  g.decision = 0;
  step(g);
  expect(g.owner).toBe(g.selected);
  expect(g.flight).toBeNull();
});

it('sends one available opponent into the shot lane while others cover their marks', () => {
  const g = start();
  press(g, 'shoot');
  const closest = g.players[closestBlocker(g)];
  const next = g.players[12];
  closest.frozen = 2;
  expect(closestBlocker(g)).toBe(next.id);
  closest.frozen = 0;
  const ticks = rules.chargeSeconds / rules.step;
  for (let i = 1; i <= ticks; i++) step(g);
  expect(g.charge).toBeCloseTo(1);
  expect(closest.x).toBeGreaterThan(g.ball.x);
  expect(Math.abs(closest.z - g.ball.z)).toBeLessThan(0.8);
  const near = g.players.filter((p) => p.side && Math.hypot(p.x - g.ball.x, p.z - g.ball.z) < 4);
  expect(near.map((p) => p.id)).toEqual([closest.id]);
});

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

describe.each(['pass', 'lob'] as const)('%s gestures', (action) => {
  function setup(seconds = 0, rating = 50) {
    const g = start(185, 'Normal', { ...baseline, passing: rating });
    possess(g, 3);
    const q = g.players[5];
    q.x = 4;
    g.players[3].yaw = Math.PI / 2;
    for (const p of g.players) if (p.side) p.frozen = 5;
    press(g, action, q.x - g.ball.x, q.z - g.ball.z);
    setHoldTime(g, seconds);
    expect(g.flight).toBeNull();
    release(g, action);
    expect(g.target).toBe(q.id);
    return g;
  }
  it('taps to feet, holds to lead and caps the distance at full power', () => {
    const short = setup(0.1),
      medium = setup(0.5),
      full = setup(1);
    expect(short.flight?.through).toBeFalsy();
    expect(medium.flight?.through).toBe(true);
    expect(medium.flight!.end.x).toBeGreaterThan(short.flight!.end.x);
    expect(full.flight!.end.x).toBeGreaterThan(medium.flight!.end.x);
    expect(full.flight).toEqual(setup(2).flight);
    const f = full.flight!;
    expect(trajectory(f, f.duration / 2).y > 1.2).toBe(action === 'lob');
  });
  it('previews the through ball at release without changing the next kick', () => {
    const g = start(68);
    press(g, action);
    const seed = g.seed;
    setHoldTime(g, 0.5);
    const near = passMarker(g, 0, 0)!;
    setHoldTime(g, 1);
    const far = passMarker(g, 0, 0)!;
    expect(far.x).toBeGreaterThan(near.x);
    expect(g.seed).toBe(seed);
    release(g, action);
    expect(g.flight?.end).toEqual(far);
  });
  it('cancels a held kick without losing the ball', () => {
    const g = start();
    press(g, action);
    setHoldTime(g, 0.85);
    release(g, action, 0, true);
    expect(g.passHold).toBeNull();
    expect(g.owner).toBe(rules.striker);
    expect(g.flight).toBeNull();
  });
  it('runs on the original heading and gets the return only after receipt', () => {
    const g = setup();
    const first = g.flight;
    const runner = g.players[3],
      startX = runner.x,
      startZ = runner.z;
    press(g, action);
    release(g, action);
    expect(g.flight).toBe(first);
    expect(g.exchange?.destination).toEqual({ x: startX + rules.shortRun, z: startZ });
    for (let i = 0; i < 240 && g.last === 3; i++) step(g);
    expect(runner.x).toBeGreaterThan(startX);
    expect(g.last).toBe(5);
    expect(g.target).toBe(3);
    expect(g.flight?.kind).toBe(action);
    expect(g.exchange).toBeNull();
    for (let i = 0; i < 240 && g.owner < 0; i++) step(g);
    expect(g.owner).toBe(3);
  });
  it('holds the second tap for a longer run even beyond the first reception', () => {
    const g = setup();
    const x = g.players[3].x;
    press(g, action);
    for (let i = 0; i < 130; i++) step(g);
    expect(g.owner).toBe(5);
    expect(g.players[3].x).toBeGreaterThan(x + rules.shortRun);
    release(g, action);
    expect(g.flight?.end.x).toBeCloseTo(x + rules.longRun);
    expect(g.target).toBe(3);
  });
  it('abandons a one-two when the first pass is intercepted', () => {
    const g = setup();
    press(g, action);
    const defender = g.players[9];
    defender.frozen = 0;
    for (let i = 0; g.flight && i < 180; i++) {
      Object.assign(defender, { x: g.ball.x, z: g.ball.z });
      step(g);
    }
    expect(g.owner).toBe(9);
    release(g, action);
    expect(g.exchange).toBeNull();
    expect(g.flight).toBeNull();
  });
  it('plays a new pass on the first tick of receipt outside the double-tap window', () => {
    const g = setup();
    for (let i = 0; i < 33; i++) step(g);
    expect(g.owner).toBe(-1);
    press(g, action, -1, 0);
    release(g, action);
    expect(g.queuedPass?.receiver).toBe(5);
    for (let i = 0; i < 200 && g.last === 3; i++) step(g);
    expect(g.last).toBe(5);
    expect(g.flight?.kind).toBe(action);
    expect(g.owner).toBe(-1);
    expect(g.queuedPass).toBeUndefined();
  });
  it('drops a queued first-touch pass on interception', () => {
    const g = setup();
    press(g, action === 'pass' ? 'lob' : 'pass');
    release(g, action === 'pass' ? 'lob' : 'pass');
    const defender = g.players[9];
    defender.frozen = 0;
    for (let i = 0; i < 200 && g.owner < 0; i++) {
      Object.assign(defender, { x: g.ball.x, z: g.ball.z });
      step(g);
    }
    expect(g.owner).toBe(9);
    expect(g.queuedPass).toBeUndefined();
    expect(g.flight).toBeNull();
  });
  it('skips one-twos for late, mixed and cancelled taps and protects back-passes', () => {
    const g = setup();
    press(g, action === 'lob' ? 'pass' : 'lob');
    expect(g.exchange).toBeNull();
    const late = setup();
    for (let i = 0; i < 33; i++) step(late);
    press(late, action);
    expect(late.exchange).toBeNull();
    const paused = setup();
    press(paused, action);
    clearInput(paused);
    release(paused, action);
    expect(paused.exchange).toBeNull();
    const back = start();
    press(back, action, -1);
    setHoldTime(back, 1);
    release(back, action);
    expect(back.target).toBe(0);
    expect(back.flight?.through).toBeFalsy();
    expect(back.exchange).toBeNull();
  });
  it('reduces excess distance and sideways error with Passing training', () => {
    const novice = setup(1),
      elite = setup(1, 100);
    const ideal = throughTarget(elite.players[3], elite.players[5], action === 'lob', 100, 0, 1);
    expect(novice.flight!.end.x).toBeGreaterThan(ideal.x);
    expect(novice.flight!.end.z).not.toBe(ideal.z);
    expect(elite.flight!.end).toEqual(ideal);
    for (let i = 0; i < 240 && elite.owner < 0; i++) step(elite);
    expect(elite.owner).toBe(5);
  });
});

it('prioritizes direction and picks the nearest teammate in that direction', () => {
  const g = start();
  const p = g.players[g.owner], near = g.players[1], far = g.players[2];
  for (const other of g.players) if (other !== near && other !== far) other.frozen = 2;
  Object.assign(p, { x: 0, z: 0, yaw: Math.PI / 2 });
  Object.assign(near, { x: 8, z: 0 });
  Object.assign(far, { x: 29, z: 1 });
  expect(passTarget(g, p, 0, 0, false)).toBe(near.id);
  // Two teammates below the carrier, a little to either side. Both are beyond tap range.
  Object.assign(near, { x: -13, z: 14 });
  Object.assign(far, { x: 14, z: 14 });
  for (const lob of [false, true]) {
    expect(passTarget(g, p, 1, 0, lob)).toBe(far.id);
    expect(passTarget(g, p, -1, 0, lob)).toBe(near.id);
    expect(passTarget(g, p, 0, -1, lob)).toBe(near.id);
    far.x = 38;
    expect(passTarget(g, p, 1, 0, lob)).toBe(far.id);
    far.x = 14;
  }
});

it('concedes a throw-in in an empty lane when the pass crosses the sideline', () => {
  const g = start();
  g.phase = 'play';
  const p = g.players[g.owner];
  for (const q of g.players) if (q !== p && q.side === p.side) q.frozen = 3;
  p.z = g.ball.z = rules.width - 2;
  press(g, 'pass', 0, 1);
  setHoldTime(g, 0.5);
  const marker = passMarker(g, 0, 1);
  release(g, 'pass');
  expect(g.target).toBe(-1);
  expect(g.flight?.end).toEqual(marker);
  for (let tick = 0; tick < 60 && g.phase === 'play'; tick++) step(g);
  expect(g.phase).toBe('throwIn');
  expect(g.players[g.owner].side).toBe(1);
});

describe('team movement personalities', () => {
  it('sends the far attacker diagonally inside for a wide carrier', () => {
    const g = start();
    const carrier = g.players[3];
    const runner = g.players[5];
    carrier.z = -Math.sign(runner.lane) * 12;
    possess(g, carrier.id);
    assignRuns(g, 0, -1);
    const diagonal = { ...runner.run };
    carrier.z = 0;
    possess(g, carrier.id);
    assignRuns(g, 0, -1);
    expect(diagonal.x).toBeGreaterThan(runner.run.x);
    expect(Math.abs(diagonal.z)).toBeLessThan(Math.abs(runner.run.z));
  });

  it('keeps a closer covering player behind a high press', () => {
    for (const style of ['High press', 'Possession'] as const) {
      const g = start();
      g.opponentStyle = style;
      possess(g, 3);
      assignRuns(g, 1, 10);
      expect(g.players.some(p => p.side && !p.keeper && p.mark < 0 &&
        p.run.x === g.ball.x + (style === 'High press' ? 3 : 6) &&
        p.run.z === g.ball.z * 0.65)).toBe(true);
    }
  });
});
