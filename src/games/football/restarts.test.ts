import { expect, it } from 'vitest';
import { press, release, rules, setHoldTime, start, step, type Match } from './engine';
import { formations, type Formation } from './formations';
import { corners, inBox } from './restarts';
import { choosePass } from './tactics';
import pitch from './pitch.json';

function corner(formation: Formation = '2-2-2', direction = 1, wing = 1) {
  const g = start(12, 'Normal', undefined, formation);
  g.phase = 'play';
  g.last = direction === 1 ? 7 : 0;
  g.owner = -1;
  Object.assign(g.ball, { x: direction * (rules.half - 0.04), vx: direction * 12, z: wing * 8 });
  step(g);
  expect(g.phase).toBe('corner');
  return g;
}
// This delivery draws a late jump, leaving the receiver a first touch.
function missedChallenge() {
  const g = corner();
  g.seed = 1972;
  return g;
}
function advance(g: Match, seconds: number) {
  for (let i = 0; i < Math.ceil(seconds / rules.step); i++) step(g);
}
it.each(formations)('allocates six runners on both ends for %s', (formation) => {
  for (const wing of [-1, 1]) {
    const g = corner(formation, 1, wing);
    const [inside, edge, cover] = corners[formation].attack;
    const home = g.players.slice(1, 7);
    expect(g.corner?.targets).toHaveLength(inside);
    expect(home.filter((p) => inBox(1, p))).toHaveLength(inside);
    expect(home.filter((p) => p.run.x > 0 && !inBox(1, p.run))).toHaveLength(edge);
    expect(home.filter((p) => p.x < 0)).toHaveLength(cover);
    const marked = g.players.filter((p) => p.side && p.mark >= 0).map((p) => p.mark);
    // Every box runner has one marker. In 1-3-2 the spare edge runner also has one.
    expect(marked).toEqual(expect.arrayContaining(g.corner!.targets));
    expect(new Set(marked).size).toBe(marked.length);
    expect(marked).toHaveLength(inside + edge - 1);
    expect(g.selected).toBe(g.owner);
    const defending = corner(formation, -1, wing);
    const field = defending.players.slice(1, 7);
    const [guards, line, counter] = corners[formation].defend;
    expect(field.filter((p) => p.x < pitch.boxDepth - rules.half)).toHaveLength(guards);
    expect(field.filter((p) => p.x === pitch.boxDepth - rules.half)).toHaveLength(line);
    expect(field.filter((p) => p.x > 0)).toHaveLength(counter);
    expect(field.filter((p) => p.mark >= 0)).toHaveLength(3);
    advance(defending, rules.freeKickDelay + 0.1);
    expect(defending.flight?.kind).toBe('lob');
  }
});
it.each([
  [0, 0, 'Header'],
  [0, 0.7, 'Volley'],
  [1, 0, 'Diving header'],
  [-1, 0, 'Bicycle kick'],
] as const)('turns a corner with aim %i and hold %f into a %s', (x, hold, kind) => {
  const g = missedChallenge();
  press(g, 'lob', x, 0);
  setHoldTime(g, hold);
  release(g, 'lob');
  const flight = g.flight!;
  const target = g.target;
  advance(g, flight.duration - 0.32);
  press(g, 'shoot');
  release(g, 'shoot');
  expect(g.attempt?.kind).toBe(kind);
  advance(g, 0.33);
  expect(g.finish?.kind).toBe(kind);
  expect(g.last).toBe(target);
  expect(g.flight?.kind).toBe('shot');
  expect(g.flight?.startY).toBeCloseTo(rules.radius + flight.rise!);
});
it('does not finish an unreachable cross or turn a touchline exit into a corner', () => {
  const g = missedChallenge();
  press(g, 'lob');
  release(g, 'lob');
  advance(g, g.flight!.duration - 0.25);
  press(g, 'shoot');
  g.players[g.target].z = 12;
  advance(g, 0.27);
  expect(g.finish).toBeNull();
  Object.assign(g.ball, { x: 0, z: rules.width - 0.01, vz: 20 });
  step(g);
  expect(g.phase).toBe('throwIn');
  expect(g.corner).toBeNull();
});
it('gives a penalty for a foul inside the box and keeps the keeper on the line', () => {
  const g = start();
  g.phase = 'play';
  g.owner = g.last = 13;
  g.decision = 10;
  const p = g.players[g.selected],
    q = g.players[13];
  Object.assign(p, { x: -35, z: 0 });
  Object.assign(q, { x: -33.77, z: 0, yaw: Math.PI / 2 });
  g.ball.x = -34.2;
  press(g, 'lob');
  step(g);
  expect(g.phase).toBe('penalty');
  expect(g.ball.x).toBe(pitch.spotDistance - rules.half);
  expect(p.bench).toBeNull();
  expect(p.fouls).toBe(1);
  expect(g.players[0].x).toBeCloseTo(-rules.half + 0.52);
  expect(g.players.filter((r) => !r.bench && !r.keeper && inBox(0, r))).toEqual([q]);
  advance(g, rules.freeKickDelay + 0.05);
  expect(g.flight?.kind).toBe('shot');
});
it('waits for the human penalty and accepts a charged shot only', () => {
  const g = start();
  g.phase = 'play';
  g.decision = 10;
  const p = g.players[9],
    q = g.players[g.owner];
  Object.assign(q, { x: 34, z: 0, yaw: Math.PI / 2 });
  Object.assign(p, { x: 32.77, z: 0, yaw: Math.PI / 2, challengeTime: 0.2, sliding: true });
  g.ball.x = 34.75;
  step(g);
  expect(g.phase).toBe('penalty');
  press(g, 'pass');
  release(g, 'pass');
  advance(g, 2);
  expect(g.phase).toBe('penalty');
  press(g, 'shoot');
  setHoldTime(g, 0.94);
  release(g, 'shoot', 0, false, 1);
  expect(g.flight?.kind).toBe('shot');
  expect(g.flight?.end.z).toBeGreaterThan(0);
});
it('keeps a pressured forward on the ball while support arrives and recycles as a last resort', () => {
  const g = start();
  const p = g.players[13],
    outlet = g.players[8];
  for (const q of g.players) if (q.side && q !== p && q !== outlet) q.frozen = 1;
  Object.assign(p, { x: -13, z: 0 });
  Object.assign(g.players[2], { x: -15, z: 0 });
  Object.assign(outlet, { x: 6, z: 0 });
  expect(choosePass(g, p)).toBeUndefined();
  g.possession = 2;
  expect(choosePass(g, p)?.id).toBe(outlet.id);
  Object.assign(g.players[11], { frozen: 0, x: -13, z: 9 });
  expect(choosePass(g, p)?.id).toBe(11);
});
it('turns keepers toward a ball played wide', () => {
  const g = start();
  g.phase = 'play';
  g.last = 6;
  g.owner = -1;
  Object.assign(g.ball, { x: 28, z: -20 });
  advance(g, 0.3);
  const k = g.players[7];
  expect(Math.cos(k.yaw)).toBeLessThan(-0.6);
  expect(Math.sin(k.yaw)).toBeLessThan(0);
});
it('turns a stretching fingertip save over the end line into a corner', () => {
  const g = start();
  g.phase = 'play';
  g.owner = -1;
  g.last = 6;
  g.ball.x = 32;
  g.flight = {
    start: { x: 32, z: 0 },
    end: { x: rules.half, z: 3.4 },
    kind: 'shot',
    shot: 'Normal',
    duration: 0.5,
    age: 0,
    curve: 0,
    lift: 0.4,
    rise: 0,
    fooled: false,
    reaction: 0.14,
  };
  advance(g, 1);
  expect(g.phase).toBe('corner');
  expect(g.corner?.wing).toBe(1);
  expect(g.selected).toBe(g.owner);
});
it('allows a first-time finish from a live cross away from the corner flag', () => {
  const g = start();
  g.phase = 'play';
  const winger = g.players[g.owner],
    striker = g.players[5];
  Object.assign(winger, { x: 30, z: 15 });
  Object.assign(striker, { x: 34, z: 1 });
  Object.assign(g.ball, { x: 30, z: 14.5 });
  press(g, 'lob', 0.28, -1);
  release(g, 'lob');
  expect(g.target).toBe(striker.id);
  const cross = g.flight!;
  advance(g, cross.duration - 0.28);
  press(g, 'shoot');
  advance(g, 0.29);
  expect(g.finish?.kind).toBe('Header');
  expect(g.flight?.kind).toBe('shot');
});

it.each([0, 0.4, 1.03])('buffers Shoot at %f of a high cross, including the final drop', (fraction) => {
  const g = missedChallenge();
  press(g, 'lob');
  release(g, 'lob');
  const flight = g.flight!;
  expect(flight.duration).toBeGreaterThan(0.85);
  const receiver = g.target;
  advance(g, flight.duration * fraction);
  press(g, 'shoot');
  release(g, 'shoot');
  expect(g.attempt?.id).toBe(receiver);
  while (g.flight === flight && g.time < 3) {
    step(g);
    expect(g.owner).toBe(-1);
  }
  expect(g.last).toBe(receiver);
  expect(g.flight?.kind).toBe('shot');
  expect(g.finish?.kind).toBe('Header');
});
it('hits a low pass across goal without a settling touch', () => {
  const g = missedChallenge();
  press(g, 'pass');
  release(g, 'pass');
  const pass = g.flight!;
  press(g, 'shoot');
  release(g, 'shoot');
  while (g.flight === pass && g.time < 3) step(g);
  expect(g.flight?.kind).toBe('shot');
  expect(g.finish?.kind).toBe('First-time shot');
  expect(g.owner).toBe(-1);
});
it('still controls the cross when Shoot is not pressed', () => {
  const g = missedChallenge();
  press(g, 'lob');
  release(g, 'lob');
  const target = g.target;
  advance(g, g.flight!.duration + 0.3);
  expect(g.owner).toBe(target);
  expect(g.finish).toBeNull();
});

function touchline(wing: number, last: number) {
  const g = start();
  g.phase = 'play';
  g.owner = -1;
  g.last = last;
  Object.assign(g.ball, { x: 3, z: wing * (rules.width - 0.04), vx: 6, vz: wing * 12 });
  step(g);
  expect(g.phase).toBe('throwIn');
  expect(g.ball.x).toBeCloseTo(3.02);
  expect(g.ball.z).toBe(wing * rules.width);
  expect(g.ball.y).toBe(rules.throwHeight);
  return g;
}

it.each([-1, 1])('waits for a manual overhead throw on wing %i', (wing) => {
  const g = touchline(wing, 7);
  const clock = g.remaining, taker = g.players[g.owner];
  expect(taker.side).toBe(0);
  expect(taker.keeper).toBe(false);
  expect(g.selected).toBe(taker.id);
  advance(g, 2);
  press(g, 'shoot');
  release(g, 'shoot');
  expect(g.remaining).toBe(clock);
  expect(g.phase).toBe('throwIn');
  press(g, 'lob');
  release(g, 'lob', 0, true);
  expect(g.phase).toBe('throwIn');
  press(g, 'pass');
  release(g, 'pass');
  expect(g.flight).toMatchObject({ kind: 'pass', startY: rules.throwHeight });
  expect(taker.throwTime).toBeGreaterThan(0);
  expect(taker.kick).toBe(0);
  const receiver = g.target;
  expect(receiver).toBeGreaterThan(0);
  for (let i = 0; i < 180 && g.owner < 0; i++) step(g);
  expect(g.owner).toBe(receiver);
  expect(g.phase).toBe('play');
});

it('lets the computer throw back in after the last touch by a yellow player', () => {
  const g = touchline(-1, 2);
  expect(g.players[g.owner].side).toBe(1);
  press(g, 'pass');
  release(g, 'pass');
  expect(g.phase).toBe('throwIn');
  advance(g, rules.throwDelay + 0.05);
  expect(g.phase).toBe('play');
  expect(g.flight?.startY).toBe(rules.throwHeight);
  expect(Math.abs(g.ball.z)).toBeLessThan(rules.width);
});

it('offers a longer, higher option with Lob', () => {
  const g = touchline(1, 12);
  press(g, 'lob');
  setHoldTime(g, 1);
  release(g, 'lob');
  expect(g.flight?.kind).toBe('lob');
  expect(g.flight!.end.z).toBeLessThan(rules.width);
  expect(g.flight!.lift).toBeGreaterThan(1);
});

it('lets a tight marker head an attacking corner away before the striker finishes', () => {
  const g = corner();
  press(g, 'lob');
  release(g, 'lob');
  const marker = g.corner!.challenge!.id;
  const delivery = g.flight!;
  press(g, 'shoot');
  advance(g, delivery.duration);
  expect(g.last).toBe(marker);
  expect(g.finish?.kind).toBe('Header');
  expect(g.flight!.end.x).toBeLessThan(g.flight!.start.x);
  expect(g.attempt).toBeNull();
  expect(g.corner).toBeNull();
});

it.each([-1, 1])('selects the marker and lets D clear a dropping corner from wing %i', wing => {
  const g = corner('2-2-2', -1, wing);
  g.seed = 1; // High service
  advance(g, rules.freeKickDelay + 0.1);
  const f = g.flight!;
  const mark = g.corner!.challenge!;
  expect(g.selected).toBe(mark.id);
  advance(g, f.duration - f.age - 0.26);
  press(g, 'shoot', 0, -wing);
  release(g, 'shoot');
  expect(g.corner?.timed).toBe(true);
  advance(g, 0.27);
  expect(g.last).toBe(mark.id);
  expect(g.finish?.kind).toBe('Header');
  expect(g.flight!.end.x).toBeGreaterThan(g.flight!.start.x);
  expect(Math.sign(g.flight!.end.z - g.flight!.start.z)).toBe(-wing);
});
