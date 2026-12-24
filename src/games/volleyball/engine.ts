import { opponentPower } from '../opponentPowers';
import { blockPaths } from '../playerContact';
import { defaults, difficulties, type Options } from './modes';
import type { Spike } from './spikes';
import { diveTime, diveSpeed, digWindow } from './dive';
import { baseline, type Ratings } from '../../arcade/training';
// Doubles and trios on a court with lateral (x), height (y) and depth (z) axes. Fixed steps and a seeded opponent keep replays independent of rendering.
export const court = {
  id: 'gamepal-volleyball-v7',
  points: defaults.points,
  spikeLine: 1.74,
  rechargeSeconds: 20,
  topspin: 1.4,
  meteorTime: 1.05,
  landingTime: 0.26,
  line: 8.5,
  depth: 3,
  net: 2.22,
  radius: 0.265,
  gravity: 10.4,
  speed: 6.35,
  manualPace: 0.9,
  playerRing: 0.63,
  playerDiameter: 0.9,
  contactBraking: 85,
  setRing: 0.72,
  rallyPace: 1.09,
  passLead: 0.13,
  quickSetTime: 1.62,
  setTime: 2.02,
  fullSetHold: 1,
  contact: { bump: 1.38, set: 2.23, spike: 2.24 },
  reach: { bump: 0.74, set: 0.46, spike: 0.52 },
  jump: 1.43,
  air: 0.92,
  step: 1 / 120,
  freeze: 0.45,
  sink: 0.16,
  thunderAim: 1.5,
  thunderReveal: 0.8,
  shadowFeint: 1,
  powerAir: 1.5,
  burn: 2,
} as const;
export type Action = 'pass' | 'jump' | 'spike' | 'dive';
// Signed horizontal input, from full left (-1) to full right (+1).
export type Move = number;
type Side = 0 | 1;
type Hit = 'Float' | 'Jump serve' | 'Bump' | 'Set' | 'Spike' | 'Block' | 'Dig' | 'Return';
type Phase = 'serve' | 'toss' | 'live' | 'point' | 'over';
export type Athlete = {
  x: number;
  y: number;
  vx: number;
  stride: number;
  airborne: number;
  burn: number;
  diving: number;
  z: number;
  vz: number;
  diveZ: number;
  direction: number;
  pose: Hit | 'Ready';
  swing: number;
  intent: Action | null;
  buffer: number;
  passLead: number;
  // Keep the contact pose through the follow-through, even as the next player moves.
  impact: number;
  impactReach: number;
  landing: number;
};
export type TeamSize = 2 | 3;
export type Match = {
  remaining: number;
  options: Options;
  energy: number;
  cpuEnergy: number;
  impact: null | { time: number; x: number; y: number; z: number; perfect: boolean };
  netHit: null | { time: number; direction: number };
  pattern: null | { x: number; z: number; count: number };
  call: null | { id: number; message: string; until: number };
  ghost: boolean;
  reps: number;
  success: number;
  size: TeamSize;
  spike: Spike;
  // Snapshot the move at contact. Changing the default cannot change a shot in flight.
  shot: Spike;
  decoyZ: number;
  frozen: number | null;
  // No receiver is assigned until the ball reappears.
  pending:
    | { kind: 'Shadow'; until: number; x: number; z: number; fromX: number; fromZ: number; phase: number }
    | { kind: 'Thunder' | 'Meteor'; until: number; x: number; z: number }
    | null;
  decoy: { x: number; z: number; fooled: boolean } | null;
  players: Athlete[];
  phase: Phase;
  elapsed: number;
  time: number;
  score: [number, number];
  server: Side;
  ball: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    z: number;
    vz: number;
    az: number;
    fall?: number;
    wave?: { elapsed: number; duration: number; amplitude: number };
  };
  ratings: Ratings;
  aimZ: number;
  setCharge: null | { held: number; holding: boolean };
  aiming: null | { x: number; z: number; held: number; steered: boolean; preview?: Spike };
  aim: number;
  side: Side;
  touches: number;
  last: number;
  hit: Hit;
  receiver: number;
  target: number;
  flight: number;
  seed: number;
  reaction: number;
  error: number;
  reason: string;
  feedback: string;
  feedbackTime: number;
  contacts: number;
  point: Side | null;
};
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const sign = (s: Side) => (s === 0 ? 1 : -1);
const opposite = (s: Side): Side => (s === 0 ? 1 : 0);
const team = (g: Match, i: number): Side => (i < g.size ? 0 : 1);
const { radius, gravity, air, net, line, speed } = court;
function random(g: Match) {
  g.seed = (Math.imul(g.seed, 1664525) + 1013904223) >>> 0;
  return g.seed / 4294967296;
}
// Each contiguous team starts with its server, then a net player and optional deep defender.
const formation = {
  2: [
    { x: 5.95, z: 0 },
    { x: 1.56, z: 0 },
  ],
  3: [
    { x: 4.3, z: 1.45 },
    { x: 1.6, z: -0.45 },
    { x: 6.55, z: -1.18 },
  ],
};
function lineup(server: Side, size: TeamSize) {
  return Array.from({ length: 2 * size }, (_, i): Athlete => {
    const serving = i === server * size;
    const d = i < size ? 1 : -1;
    const position = formation[size][i % size];
    const distance = size === 2 ? (i % size ? 1.7 : 5.8) : position.x;
    return {
      x: -d * (serving ? 9.21 : distance),
      y: 0,
      vx: 0,
      stride: 0,
      airborne: 0,
      burn: 0,
      diving: 0,
      z: serving ? 0 : position.z,
      vz: 0,
      diveZ: 0,
      direction: d,
      pose: 'Ready',
      swing: 0,
      intent: null,
      buffer: 0,
      passLead: 0,
      impact: 0,
      impactReach: 0,
      landing: 0,
    };
  });
}
function held(server: Side) {
  return { x: -8.63 * sign(server), y: 1.45, vx: 0, vy: 0, z: 0, vz: 0, az: 0 };
}
export function start(
  seed = 1,
  ratings: Ratings = baseline,
  size: TeamSize = 2,
  options: Partial<Options> = {},
): Match {
  const g: Match = {
    remaining: 60 * (options.minutes ?? 0),
    options: { ...defaults, ...options },
    energy: 0,
    cpuEnergy: 0,
    impact: null,
    netHit: null,
    pattern: null,
    call: null,
    ghost: false,
    reps: 0,
    success: 0,
    size,
    spike: 'Normal',
    shot: 'Normal',
    decoyZ: 0,
    frozen: null,
    pending: null,
    decoy: null,
    ratings: { ...ratings },
    aimZ: 0,
    setCharge: null,
    aiming: null,
    players: lineup(0, size),
    phase: 'serve',
    elapsed: 0,
    time: 0,
    score: [0, 0],
    server: 0,
    ball: held(0),
    aim: 6,
    side: 0,
    touches: 0,
    last: -1,
    hit: 'Float',
    receiver: size,
    target: 6,
    flight: 0,
    seed,
    reaction: 0,
    error: 0,
    reason: '',
    feedback: '',
    feedbackTime: 0,
    contacts: 0,
    point: null,
  };
  if (practice(g)) feed(g);
  return g;
}
function practice(g: Match) {
  return g.options.format === 'Training';
}
// Each repetition starts from a playable ball. Reuse normal contact, timing and scoring physics.
function feed(g: Match) {
  const { drill } = g.options;
  const p = g.players[0];
  if (drill === 'Serve') return;
  if (drill === 'Block') {
    Object.assign(p, { x: -0.75, z: 0 });
    const attacker = g.size + 1;
    Object.assign(g.players[attacker], { x: 2.2, z: 0 });
    Object.assign(g.players[g.size], { x: 5 + court.reach.set, z: 0 });
    Object.assign(g.ball, { x: 5, y: court.contact.set, z: 0 });
    g.touches = 1;
    launch(g, g.size, 'Set', 1.3, court.setTime, attacker);
  } else if (drill === 'Spike') {
    Object.assign(p, { x: -2.6, z: 0 });
    Object.assign(g.ball, { x: -1.2, y: court.contact.set, z: 0 });
    g.players[1].x = -1.66;
    g.players[1].z = 0;
    g.touches = 1;
    launch(g, 1, 'Set', -2.6, court.setTime, 0);
  } else {
    Object.assign(p, { x: -3, z: 0 });
    Object.assign(g.ball, { x: -5, y: court.contact.bump, z: 0 });
    g.players[1].x = -5 - court.reach.bump;
    g.players[1].z = 0;
    const t = 1.59;
    const { vy } = velocity(-5, g.ball.y, 0, t);
    const arrival = (vy + Math.sqrt(vy * vy + 2 * gravity * (g.ball.y - court.contact.set))) / gravity;
    launch(g, 1, 'Bump', -5 + ((2 + court.reach.set) * t) / arrival, t, 0);
  }
}
function phase(g: Match, p: Phase) {
  g.phase = p;
  g.elapsed = 0;
}
function point(g: Match, winner: Side, reason: string) {
  g.setCharge = null;
  g.aiming = null;
  g.frozen = null;
  g.pending = null;
  g.decoy = null;
  g.call = null;
  if (practice(g)) {
    g.reps++;
    if (!winner) g.success++;
    g.point = winner;
    g.reason = reason;
    g.server = 0;
    phase(g, 'point');
    return;
  }
  g.score[winner]++;
  g.point = winner;
  g.reason = reason;
  g.server = winner;
  const timed = g.options.format === 'Quick Match' && !!g.options.minutes;
  const finished = timed ? g.remaining <= 0 && g.score[0] !== g.score[1] : g.score[winner] >= g.options.points;
  if (finished) g.point = g.score[0] > g.score[1] ? 0 : 1;
  if (finished) for (const p of g.players) p.burn = 0;
  phase(g, finished ? 'over' : 'point');
}
function reset(g: Match) {
  const s = g.server;
  g.players = lineup(s, g.size);
  g.shot = 'Normal';
  g.decoyZ = 0;
  g.ball = held(s);
  g.touches = 0;
  g.last = -1;
  g.point = null;
  g.side = s;
  g.reason = '';
  g.aimZ = s ? (random(g) - 0.5) * 4.6 : 0;
  g.aim = s ? 3.5 + random(g) * 4.4 : 6;
  g.ghost = false;
  g.feedbackTime = 0;
  phase(g, 'serve');
  if (practice(g)) feed(g);
}

// Rating 50 retains base handling. Only the locally trained athlete receives bonuses.
function bonus(g: Match, key: keyof Ratings, id = 0) {
  return id === 0 ? (g.ratings[key] - 50) / 50 : 0;
}
function lateral(z: number, target: number, duration: number, az = 0) {
  return { z, vz: (target - z) / duration - 0.5 * az * duration, az };
}
function velocity(x: number, y: number, target: number, duration: number) {
  return { vx: (target - x) / duration, vy: (radius - y) / duration + (gravity * duration) / 2 };
}
export function servePath(g: Match, jump = false) {
  const x = g.server ? 8.63 : -8.63,
    y = jump ? 3.59 : 1.92;
  const target = g.aim * sign(g.server);
  // Short targets require more hang time to clear the tape.
  const duration =
    (jump ? 1.09 - 0.07 * bonus(g, 'jump', g.server * g.size) : 1.52) +
    Math.max(0, 5.6 - g.aim) * (jump ? 0.116 : 0.052);
  const az = jump ? 0 : g.aimZ * (1.15 + 1.3 * bonus(g, 'serving', g.server * g.size));
  return {
    x,
    y,
    wave: jump ? undefined : floatWave(duration),
    ...lateral(0, g.aimZ, duration, az),
    ...velocity(x, y, target, duration),
    duration,
    target,
  };
}
function floatWave(duration: number) {
  return { elapsed: 0, duration, amplitude: 0.17 };
}
function swerve(t: number, duration: number) {
  const u = clamp(t / duration, 0, 1);
  return Math.sin(2 * Math.PI * u);
}
export function ghostHidden(g: Match) {
  return g.phase === 'live' && g.ghost && g.flight > 0.32 && g.flight < 0.78;
}
export function sample(b: Match['ball'], t: number) {
  const w = b.wave;
  const curve = w ? w.amplitude * (swerve(w.elapsed + t, w.duration) - swerve(w.elapsed, w.duration)) : 0;
  return {
    z: b.z + b.vz * t + (b.az * t * t) / 2 + curve,
    x: b.x + b.vx * t,
    y: b.y + b.vy * t - ((b.fall ?? gravity) * t * t) / 2,
  };
}
export function timeTo(g: Match, y: number) {
  const { vy, y: h, fall = gravity } = g.ball;
  return (vy + Math.sqrt(Math.max(0, vy * vy + 2 * fall * (h - y)))) / fall;
}
export function contactHeight(g: Match) {
  return g.touches === 2
    ? court.jump + court.contact.spike
    : g.touches === 1
      ? court.contact.set
      : court.contact.bump;
}
function reach(g: Match) {
  return g.touches === 2 ? court.reach.spike : g.touches === 1 ? court.reach.set : court.reach.bump;
}
// Project the same flight used for floor contact, including depth and lateral drift.
export function setLanding(g: Match) {
  return sample(g.ball, Math.max(0, timeTo(g, radius)));
}

// After a set passes spike height keep the original hand contact point.
// A net rebound starts a new flight, so never project past its start.
function interceptTime(g: Match) {
  const t = timeTo(g, contactHeight(g));
  return Math.max(g.touches === 2 ? -g.flight : 0, t);
}
// Position of the feet for contact in front of the body, separate from floor impact.
export function intercept(g: Match) {
  return g.ball.x + g.ball.vx * interceptTime(g) - sign(g.side) * reach(g);
}
export function interceptZ(g: Match) {
  return sample(g.ball, interceptTime(g)).z;
}
function defender(g: Match) {
  const x = intercept(g),
    z = interceptZ(g);
  const base = g.side * g.size;
  if (g.size === 2 && g.frozen === null) {
    // On a rotation the helper has already dropped behind the hitter.
    const [captain, helper] = g.players;
    if (!g.side && captain.x > -2.45 && helper.x < captain.x)
      return Number(Math.hypot(x - helper.x, z - helper.z) < Math.hypot(x - captain.x, z - captain.z));
    return base + Number(Math.abs(x) < 3.35);
  }
  // Blue's two helpers cover incoming shots. The human still gets first refusal at contact.
  let closest = Infinity,
    receiver = base;
  for (let i = Math.max(1, base); i < base + g.size; i++) {
    const p = g.players[i];
    const distance =
      Math.hypot(p.x - x, p.z - z) + (p.diving + (i === g.frozen ? court.freeze : 0)) * court.speed;
    if (distance < closest) {
      closest = distance;
      receiver = i;
    }
  }
  return receiver;
}
function launch(
  g: Match,
  id: number,
  hit: Hit,
  target: number,
  duration: number,
  passTo?: number,
  targetZ = 0,
  az = 0,
  power: Spike = 'Normal',
) {
  // A charged set belongs to the incoming pass. An airborne swing can span a teammate's touch.
  if (g.setCharge) g.players[0].intent = null;
  g.setCharge = null;
  if (id === 0) g.aiming = null;
  const p = g.players[id],
    s = team(g, id);
  // Resolve the save or block first. Its outgoing ball is independent of the burn.
  if (g.shot === 'Fire' && g.last !== id) {
    p.burn = court.burn;
    p.vx = p.vz = 0;
  }
  g.decoy = null;
  g.ghost = !id && g.options.ghost && (hit === 'Float' || hit === 'Jump serve');
  g.call = null;
  g.ball.wave = hit === 'Float' ? floatWave(duration) : undefined;
  g.ball.fall = gravity;
  if (hit === 'Spike') {
    const perfect = id === 0 && spikeContact(g) === 'clean';
    const { x, y, z } = g.ball;
    // At the tape the wrist finishes just above the cord. Avoid a huge lob
    // when a legal overhead hit starts only centimetres from the net.
    if (id === 0 && y - p.y >= court.spikeLine) g.ball.y = Math.max(y, net + radius + 0.12);
    g.impact = { time: g.time, x, y: g.ball.y, z, perfect };
    if (power === 'Tornado') {
      const shallow = Math.max(1.5, Math.abs(x) * 0.27);
      target = sign(s) * (shallow + random(g) * (7.5 - shallow));
      targetZ = (random(g) - 0.5) * 4.7;
      duration = court.powerAir;
      g.ball.wave = { elapsed: 0, duration, amplitude: targetZ >= 0 ? 1.75 : -1.75 };
    }
    if (
      !id &&
      power !== 'Shadow' &&
      power !== 'Tornado' &&
      power !== 'Thunder' &&
      y - p.y >= court.spikeLine
    ) {
      const prev = g.pattern;
      const same = prev && Math.hypot(target - prev.x, targetZ - prev.z) < 1.95;
      g.pattern = { x: target, z: targetZ, count: same ? Math.min(prev.count + 1, 4) : 1 };
    }
  }
  p.impact = g.ball.y - p.y;
  p.impactReach = (g.ball.x - p.x) * sign(s);
  p.pose = hit;
  p.swing = 0.39;
  p.intent = null;
  g.contacts++;
  g.last = id;
  g.hit = hit;
  g.shot = power;
  // The illusion shares height and forward speed, but separates into the opposite lane.
  g.decoyZ = g.shot === 'Magic' ? ((targetZ < 0 ? 2.7 : -2.7) - targetZ) / duration : 0;
  g.target = target;
  g.flight = 0;
  g.side = passTo === undefined ? opposite(s) : s;
  g.touches = passTo === undefined ? 0 : g.touches + 1;
  Object.assign(
    g.ball,
    lateral(g.ball.z, targetZ, duration, az),
    velocity(g.ball.x, g.ball.y, target, duration),
  );
  g.frozen = g.shot === 'Frost' ? opposite(s) * g.size + Math.floor(random(g) * g.size) : null;
  // A little extra downward acceleration gives a driven shot topspin while preserving the target.
  if (hit === 'Spike' && power !== 'Tornado' && g.ball.y - p.y >= court.spikeLine) {
    g.ball.fall = gravity + court.topspin;
    g.ball.vy += (court.topspin / 2) * duration;
  }
  if (g.shot === 'Shadow' || g.shot === 'Thunder' || g.shot === 'Meteor') {
    const shadow = g.shot === 'Shadow';
    g.pending = shadow
      ? {
          kind: 'Shadow',
          until: court.sink + 0.75 + random(g) * 1.2,
          fromX: g.ball.x,
          fromZ: g.ball.z,
          x: sign(s) * (0.85 + random(g) * (line - 1.7)),
          z: (random(g) * 2 - 1) * (court.depth - 0.4),
          phase: random(g) * 2 * Math.PI,
        }
      : g.shot === 'Meteor'
        ? { kind: 'Meteor', until: 0.45, x: target, z: targetZ }
        : { kind: 'Thunder', until: court.thunderAim, x: target, z: targetZ };
    g.ball.fall = gravity;
    g.receiver = -1;
    g.target = 0;
    Object.assign(g.ball, { vx: 0, vz: 0, az: 0, vy: shadow ? -g.ball.y / court.sink : 16 });
    phase(g, 'live');
    return;
  }
  assignReceiver(g, passTo);
  phase(g, 'live');
}

function assignReceiver(g: Match, passTo?: number) {
  g.receiver = passTo ?? defender(g);
  // Seed the opponent’s reaction delay and error for this touch.
  g.reaction = 0.13 + random(g) * 0.22;
  g.error = (random(g) - 0.5) * (g.touches ? 0.42 : 0.98);
  if (g.side === 1 && !practice(g)) {
    const plan = difficulties[g.options.difficulty];
    const familiar = g.hit === 'Spike' && (g.pattern?.count ?? 0) >= 2;
    g.reaction = Math.max(0.035, g.reaction + plan.delay - (familiar ? plan.anticipate * 0.18 : 0));
    if (!g.touches) g.error *= plan.error;
    if (g.ghost) g.reaction += 0.17;
  }
  if (!g.side && g.receiver > 0 && g.touches < 2)
    g.call = { id: g.receiver, message: g.touches ? 'Set!' : 'Mine!', until: g.time + 0.78 };
  // Defenders sometimes commit early to a short or deep attack and need to recover.
  const hit = g.hit;
  if (!g.touches && (hit === 'Spike' || hit === 'Block' || hit === 'Jump serve')) {
    if (random(g) < (hit === 'Jump serve' ? 0.16 : 0.55)) {
      // In assisted trios the two helpers recover sooner when caught out of position.
      g.reaction += g.size === 3 && g.side === 0 ? 0.22 : g.shot === 'Frost' ? 0.39 : 0.48;
    }
  }
}

// Sample the same seeded path for the moving shadow and its fading wake.
export function shadowPosition(p: Extract<NonNullable<Match['pending']>, { kind: 'Shadow' }>, time: number) {
  const u = clamp((time - court.sink) / (p.until - court.sink), 0, 1);
  const envelope = Math.sin(Math.PI * u);
  const turn = u * Math.PI * 6 + p.phase;
  const x = p.fromX + (p.x - p.fromX) * u + envelope * (1.38 * Math.sin(turn) + 0.42 * Math.sin(turn * 2.7));
  const z =
    p.fromZ + (p.z - p.fromZ) * u + envelope * (1.92 * Math.cos(turn * 1.25) + 0.42 * Math.sin(turn * 3));
  return { x: clamp(x, -line, line), z: clamp(z, -court.depth, court.depth) };
}

function stepPending(g: Match, move: number, depth: number, dt: number) {
  const pending = g.pending;
  if (!pending) return;
  const b = g.ball;
  if (pending.kind === 'Shadow') {
    if (g.flight <= court.sink) b.y = Math.max(0, b.y + b.vy * dt);
    else Object.assign(b, shadowPosition(pending, g.flight), { y: 0 });
  } else {
    if (pending.kind === 'Thunder' && g.last === 0) {
      pending.x = clamp(pending.x + move * dt * 6, 0.47, 8.23);
      pending.z = clamp(pending.z + depth * dt * 5, -2.75, 2.75);
    }
    b.y += b.vy * dt;
  }
  if (g.flight + 1e-9 < pending.until) return;
  g.pending = null;
  g.flight = 0;
  g.target = pending.x;
  const { x, z } = pending;
  const t = pending.kind === 'Meteor' ? court.meteorTime : court.powerAir;
  if (pending.kind === 'Shadow') {
    Object.assign(b, { x, y: radius, z }, velocity(x, radius, x, t));
    // A fooled receiver chases the last bend, then recovers toward the real ball.
    const bend = shadowPosition(pending, court.sink + (pending.until - court.sink) * 0.63);
    g.decoy = { x: Math.sign(x) * clamp(Math.abs(bend.x), 0.5, line), z: bend.z, fooled: random(g) < 0.5 };
  } else {
    // A gentler acceleration lets the strike descend for the full window without rising first.
    const y = 5.1,
      vy = -1.2;
    Object.assign(b, { x, y, z, vy, fall: (2 * (y + vy * t - radius)) / (t * t) });
    g.decoy = {
      x: Math.sign(x) * (Math.abs(x) < line / 2 ? 5.8 + random(g) * 2.15 : 0.75 + random(g) * 1.95),
      z: (z > 0 ? -1 : 1) * (0.55 + 1.9 * random(g)),
      fooled: random(g) < 0.5,
    };
  }
  assignReceiver(g);
  if (pending.kind === 'Shadow') g.reaction += 0.13;
}
function serve(g: Match, jump: boolean) {
  const { x, y, duration, target, az } = servePath(g, jump);
  Object.assign(g.ball, { x, y });
  launch(g, g.server * g.size, jump ? 'Jump serve' : 'Float', target, duration, undefined, g.aimZ, az);
}
function jump(p: Athlete) {
  if (p.airborne <= 0 && p.diving <= 0) p.airborne = air;
}
function toss(g: Match) {
  phase(g, 'toss');
  jump(g.players[g.server * g.size]);
  g.ball.vy = 6.68;
}
export function aimServe(g: Match, delta: number, depth = 0) {
  if (g.phase === 'serve' && !g.server) g.aimZ = clamp(g.aimZ + depth, -2.72, 2.72);
  if (g.phase === 'serve' && !g.server) g.aim = clamp(g.aim + delta, 2.8, 8.24);
}
function advise(g: Match, message: string) {
  g.feedback = message;
  g.feedbackTime = 0.58;
}
export function beginSpike(g: Match): void {
  if (g.phase === 'toss') return press(g, 'spike');
  const p = g.players[0];
  if (g.phase !== 'live' || p.burn || p.diving || g.aiming || (p.swing && p.pose === 'Spike')) return;
  if (!p.airborne) {
    advise(g, 'Jump first');
    return;
  }
  g.setCharge = null;
  p.swing = 0;
  p.intent = 'spike';
  p.buffer = p.airborne;
  g.aiming = { held: 0, steered: false, x: clamp(-p.x, 0.47, 8.23), z: p.z };
}
export function releaseSpike(g: Match, cancel = false) {
  const a = g.aiming;
  if (!a) return;
  const p = g.players[0];
  p.intent = null;
  g.aiming = null;
  if (cancel || g.phase !== 'live' || !p.airborne) return;
  // Resolve exactly once, at release. A missed swing cannot catch a later ball.
  const quality = spikeContact(g);
  if (quality === 'miss') {
    p.swing = 0.39;
    p.pose = 'Spike';
    p.impact = court.contact.spike;
    p.impactReach = court.reach.spike;
    if (!g.side && g.last !== 0) advise(g, g.ball.y - p.y > 3.04 ? 'Too early' : 'Out of reach');
    return;
  }
  a.preview = undefined;
  const path = spikePath(g, a);
  launch(g, 0, 'Spike', path.target, path.duration, undefined, path.depth, path.az, path.power);
  if (path.power !== 'Normal') g.energy = 0;
  if (quality === 'low') advise(g, 'Too late');
  else if (quality === 'clean') advise(g, 'Perfect!');
}
function dive(p: Athlete, dx: number, dz: number) {
  const length = Math.hypot(dx, dz);
  p.direction = length ? dx / length : p.x < 0 ? 1 : -1;
  p.diveZ = length ? dz / length : 0;
  p.diving = diveTime;
  p.intent = 'dive';
  p.buffer = digWindow;
}
export function rallySpeed(g: Match) {
  return g.phase === 'live' &&
    !g.pending &&
    g.frozen === null &&
    g.shot !== 'Shadow' &&
    g.shot !== 'Thunder' &&
    g.shot !== 'Tornado' &&
    g.shot !== 'Meteor' &&
    !g.players.some((p) => p.diving || p.burn)
    ? court.rallyPace
    : 1;
}

export function releaseSet(g: Match, cancel = false) {
  if (!g.setCharge) return;
  const p = g.players[0];
  if (cancel) {
    g.setCharge = null;
    p.intent = null;
    p.buffer = 0;
    return;
  }
  g.setCharge.holding = false;
}

export function press(g: Match, action: Action, move: Move = 0, depth = 0) {
  const p = g.players[0];
  if (p.burn) return;
  if (g.phase === 'serve' && g.server === 0) {
    if (action === 'pass') serve(g, false);
    if (action === 'jump') toss(g);
    return;
  }
  if (g.phase === 'toss' && !g.server && action === 'spike') {
    if (g.elapsed >= 0.24 && g.elapsed <= 0.7) serve(g, true);
    else point(g, 1, 'Missed serve');
    return;
  }
  if (g.phase !== 'live' || (g.last === 0 && g.pending?.kind === 'Thunder') || p.diving > 0) return;
  if (action === 'jump') {
    jump(p);
    return;
  }
  if (action === 'spike') return beginSpike(g);
  if (action === 'pass') {
    if (g.side || g.last === 0 || p.intent === 'pass' || (g.flight < 0.04 && g.touches !== 1)) return;
    if (g.touches === 1) g.setCharge = { held: 0, holding: true };
    g.aiming = null;
    p.passLead = timeTo(g, (g.touches === 1 ? court.contact.set : court.contact.bump) + p.y);
  }
  if (action === 'dive') {
    if (p.airborne > 0) return;
    const explicit = !!(move || depth);
    const dx = explicit ? move : intercept(g) - p.x,
      dz = explicit ? depth : interceptZ(g) - p.z;
    g.setCharge = null;
    return dive(p, dx, dz);
  }
  p.intent = action;
  p.buffer = 0.42;
}

function prepareMove(g: Match, id: number, dir: number, dz: number, dt: number, pace = 1) {
  const p = g.players[id];
  if (id === g.frozen) {
    p.vx = p.vz = 0;
    return;
  }
  const scale = (1 + 0.21 * bonus(g, 'speed', id)) / (p.diving ? 1 : Math.max(1, Math.hypot(dir, dz)));
  p.swing = Math.max(0, p.swing - dt);
  p.buffer = Math.max(0, p.buffer - dt);
  if (!p.buffer) p.intent = null;
  p.diving = Math.max(0, p.diving - dt);
  p.landing = p.airborne > 0 && p.airborne <= dt ? court.landingTime : Math.max(0, p.landing - dt);
  p.airborne = Math.max(0, p.airborne - dt);
  const progress = p.airborne / air;
  p.y = 4 * court.jump * (1 + 0.14 * bonus(g, 'jump', id)) * progress * (1 - progress);
  const slide = diveSpeed(p.diving);
  const v = scale * (p.diving ? p.direction * slide : dir * speed * pace);
  const vz = scale * (p.diving ? p.diveZ * slide : dz * speed * pace);
  // Brake quickly when the thumb eases off, without shortening dives or changing bot motion.
  const running = id === 0 && !p.diving && !p.airborne && !p.intent;
  const accel = (current: number, target: number) =>
    !running ? 54 : current * (target - current) < 0 ? 138 : 44;
  const ax = dt * accel(p.vx, v);
  const az = dt * accel(p.vz, vz);
  p.vz += clamp(vz - p.vz, -az, az);
  p.vx += clamp(v - p.vx, -ax, ax);
  if (p.burn > 0) p.vx = p.vz = 0;
}

// Bound the proposed step before contact and again if a slide meets the sideline.
function courtBounds(p: Athlete, dt: number) {
  const d = p.x < 0 ? 1 : -1;
  p.vz = clamp(p.vz, (-court.depth - p.z) / dt, (court.depth - p.z) / dt);
  const limit = 9.21 - Math.max(0, p.z + p.vz * dt) * 0.28;
  const distance = Math.abs(p.x);
  // Brake before a diver's hands cross the net without pulling them backwards.
  const reach = p.diving && p.direction * d > 0 ? 1.4 * Math.abs(p.direction) : 0;
  const stop = Math.max(0.47, Math.min(distance, reach));
  p.vx = clamp(p.vx * d, (distance - limit) / dt, (distance - stop) / dt) * d;
}

function advancePlayers(g: Match, dt: number) {
  // The net separates the halves. Opposing blockers may approach it independently.
  for (const offset of [0, g.size]) {
    blockPaths(g.players, offset, g.size, court, dt, courtBounds);
  }
  for (const p of g.players) {
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    p.stride += Math.hypot(p.vx, p.vz) * dt * 3.7;
  }
}
// Pick the least covered of six lanes, excluding a player relocating into a gap.
function openSpace(g: Match, s: Side, ignore = -1) {
  let best = { x: 0, z: 0 },
    score = -1;
  for (const distance of [1.9, 4.5, 7.1])
    for (const z of [-1.65, 1.65]) {
      const x = -sign(s) * distance;
      let clearance = Infinity;
      for (let i = s * g.size; i < (s + 1) * g.size; i++) {
        if (i === ignore) continue;
        const p = g.players[i];
        clearance = Math.min(clearance, (x - p.x) ** 2 + (z - p.z) ** 2);
      }
      if (clearance > score) {
        score = clearance;
        best = { x, z };
      }
    }
  return best;
}
function cpu(g: Match, id: number) {
  const p = g.players[id],
    s = team(g, id),
    d = sign(s);
  const position = formation[g.size][id % g.size];
  let dest = -position.x * d;
  let depth = position.z;
  if (g.frozen === id || p.burn > 0) return [0, 0] as const;
  const plan = difficulties[g.options.difficulty];
  if (g.receiver === id && g.flight > g.reaction && !ghostHidden(g)) {
    const t = timeTo(g, contactHeight(g));
    dest = intercept(g) + g.error * 0.4;
    depth = interceptZ(g);
    if (g.decoy?.fooled && g.flight < (g.shot === 'Thunder' ? court.thunderReveal : court.shadowFeint)) {
      dest = g.decoy.x - d * court.reach.bump;
      depth = g.decoy.z;
    }
    if (g.shot === 'Magic' && t > 0.23) depth += g.decoyZ * (g.flight + t);
    // A mistimed set can peak below the tape even when the attacker is close.
    if (g.touches === 2 && t < 0.45 && t > 0 && sample(g.ball, t).y >= net + radius) {
      jump(p);
      p.intent = 'spike';
      p.buffer = 0.65;
    } else if (
      !g.touches &&
      !p.airborne &&
      !p.diving &&
      t < 0.15 &&
      Math.hypot(p.x - dest, p.z - depth) > 1.22
    ) {
      dive(p, dest - p.x, depth - p.z);
    } else if (g.touches < 2 && !p.diving && t < court.passLead && p.intent !== 'pass') {
      p.passLead = t;
      p.intent = 'pass';
      p.buffer = 0.24;
    }
  } else if (
    s === 1 &&
    id === g.size + 1 &&
    g.side === 0 &&
    g.touches === 2 &&
    g.error > (0.5 - plan.block) * 0.42
  ) {
    dest = 0.71;
    depth = interceptZ(g);
    if (timeTo(g, contactHeight(g)) < 0.26) jump(p);
  } else if (g.size === 3 && id % g.size === 1 && g.side === s && g.touches === 2) {
    // Clear the attack lane after a set.
    dest = -3.9 * d;
    depth = interceptZ(g) > 0 ? -1.7 : 1.7;
  } else if (g.size === 2 && g.side === s && g.touches === 2 && g.receiver !== id) {
    // Rotate behind the hitter through the other lane, not through their approach.
    dest = -5.4 * d;
    depth = interceptZ(g) > 0 ? -1.65 : 1.65;
  } else if (s === 0 && g.side === 1 && !practice(g)) {
    const human = g.players[0];
    if ((g.size === 3 && id === 2) || (g.size === 2 && human.x > -2.45)) {
      // Cover behind an approaching attacker and rotate across the open back lane.
      dest = -6.1;
      depth = human.z > 0 ? -1.65 : 1.65;
    } else if (g.size === 3 && id === 1 && human.x > -3.2) {
      dest = -3.8;
      depth = human.z > 0 ? -1.45 : 1.45;
    }
  } else if (s === 1 && g.side === 0 && g.pattern && g.pattern.count >= 2 && !practice(g)) {
    const read = plan.anticipate;
    if (Math.abs(g.pattern.x - position.x) < 2.7) {
      dest += (g.pattern.x + court.reach.bump - dest) * read;
      depth += (g.pattern.z - depth) * read;
    }
  }
  return [clamp((dest - p.x) * 5, -1, 1), clamp((depth - p.z) * 5, -1, 1)] as const;
}
export function spikeTarget(spike: Spike, x: number) {
  return spike === 'Drop' ? clamp(x, 0.72, 1.85) : clamp(x, 0.47, 8.23);
}
// Signed jump velocity matters even at the same contact height.
function rise(p: Athlete) {
  return p.airborne ? (2 * p.airborne) / air - 1 : 0;
}
export function spikeContact(g: Match) {
  const b = g.ball,
    p = g.players[0];
  const height = b.y - p.y;
  const offset = Math.hypot(b.x - p.x - court.reach.spike, b.z - p.z);
  if (
    g.side ||
    g.last === 0 ||
    g.pending ||
    p.burn ||
    !p.airborne ||
    p.y < 0.24 ||
    b.x >= 0 ||
    g.flight < 0.115 ||
    offset > 0.82 ||
    b.x < p.x - 0.1 ||
    height < 1.22 ||
    height > 3.04
  )
    return 'miss';
  if (height < court.spikeLine) return 'low';
  if (offset > 0.22) return 'wide';
  if (Math.abs(height - court.contact.spike) > 0.18 || Math.abs(rise(p)) > 0.35) return 'normal';
  return 'clean';
}
export function availableSpike(g: Match, aim = g.aiming): Spike {
  return g.energy >= 100 ? (aim?.preview ?? g.spike) : 'Normal';
}

export function spikePath(g: Match, a = g.aiming) {
  const b = g.ball,
    p = g.players[0];
  const quality = spikeContact(g);
  const overhead = quality === 'clean' || quality === 'normal' || quality === 'wide';
  const power = overhead ? availableSpike(g, a) : 'Normal';
  const height = b.y - p.y;
  const lift = rise(p);
  const aim = a?.x ?? -p.x;
  const depth = clamp((a?.z ?? p.z) + (quality === 'wide' ? (b.z - p.z) * 1.1 : 0), -2.8, 2.8);
  let target = spikeTarget(power, aim);
  if (quality === 'low') target = Math.min(0.25, -b.x * 0.22);
  if (overhead && power !== 'Drop')
    target = spikeTarget(power, target + lift * 1.15 + (height - court.contact.spike) * 0.9);
  // Deep hits need a little space past the cord, even with a short aim.
  if (overhead) target = Math.max(target, -b.x * 0.17);
  const range = Math.hypot(target - b.x, depth - b.z);
  // Compute clearance at the actual crossing, after aim and jump momentum.
  const f = clamp(-b.x / (target - b.x), 0.001, 0.999);
  const y = overhead ? Math.max(b.y, net + radius + 0.12) : b.y;
  const clear = Math.sqrt(
    Math.max(0, (2 * (net + radius + 0.08 - y * (1 - f) - radius * f)) / (gravity * f * (1 - f))),
  );
  // Carry some of the jump's vertical speed into the outgoing arc. The flight
  // time fixes vertical velocity for the chosen landing spot under gravity.
  const arc = overhead ? 1 + 0.2 * lift : 1;
  let duration =
    clamp(range / 11.5, 0.72, 1.34) * (1 - 0.18 * bonus(g, 'power')) * (power === 'Fire' ? 0.73 : 1) * arc +
    (power === 'Banana' ? 0.1 : 0);
  if (overhead) duration = Math.max(duration, clear + 0.38 * Math.max(0, lift));
  if (quality === 'low') duration = clamp(0.46 + 0.17 * (height - 1.6) + 0.12 * lift, 0.32, 0.57);
  const fall = overhead ? gravity + court.topspin : gravity;
  const v = velocity(b.x, y, target, duration);
  return {
    power,
    x: b.x,
    y,
    ...v,
    fall,
    vy: v.vy + ((fall - gravity) * duration) / 2,
    // At mid-flight the curved shot bows up to two units toward the open lane.
    ...lateral(
      b.z,
      depth,
      duration,
      power === 'Banana' ? (b.z + depth > 0 ? 16 : -16) / (duration * duration) : 0,
    ),
    duration,
    target,
    depth,
  };
}
function hitBall(g: Match, id: number, move: Move) {
  const p = g.players[id],
    s = team(g, id),
    d = sign(s),
    b = g.ball;
  if (g.last === id || id === g.frozen || p.burn > 0 || g.flight < 0.115) return;
  if (
    !g.touches &&
    p.airborne &&
    p.y > 0.54 &&
    Math.abs(p.x) < 1.38 &&
    Math.abs(b.x) < 0.58 &&
    Math.abs(p.z - b.z) < 1.18 + 0.41 * bonus(g, 'blocking', id) &&
    b.y < 2.42 + p.y + 0.27 * bonus(g, 'blocking', id) &&
    b.y > net &&
    (g.hit === 'Spike' || g.hit === 'Return')
  ) {
    b.x = 0.61 * d;
    const timed = Math.abs(rise(p)) < 0.32;
    const distance = timed ? 1.3 + random(g) * 5.8 : clamp(Math.abs(g.players[g.last].x), 1.5, 7.9);
    const lane = timed ? (random(g) - 0.5) * 5.2 : b.z;
    launch(g, id, 'Block', d * distance, 0.58 + distance * 0.045, undefined, lane);
    if (!id) advise(g, timed ? 'Angle block!' : 'Block');
    return;
  }
  if (b.x * d > 0 || b.vy > 0 || !p.intent || p.swing > 0.23) return;
  const base = s * g.size;
  // On trios, send the first touch to the setter (or defender if the setter received).
  // Set back to the captain unless they set, in which case the net player attacks.
  const partner =
    g.size === 2 ? id ^ 1 : g.touches === 0 ? base + (id === base + 1 ? 2 : 1) : base + Number(id === base);
  const strike =
    id !== 0 &&
    p.intent === 'spike' &&
    p.y > 0.32 &&
    Math.hypot(p.x + d * court.reach.spike - b.x, p.z - b.z) < 0.82 &&
    b.y > p.y + 1.55 &&
    b.y < p.y + court.contact.spike;
  // Sweep a narrow reach along the extended arms instead of catching behind the diver.
  let dig = false;
  if (p.intent === 'dive' && b.y < 1.14) {
    const dx = b.x - p.x,
      dz = b.z - p.z;
    const along = clamp(dx * p.direction + dz * p.diveZ, 0, Math.min(1.22, (diveTime - p.diving) * 10));
    dig = Math.hypot(dx - along * p.direction, dz - along * p.diveZ) < 0.57;
  }
  const setting = g.touches === 1;
  const expected = setting ? court.contact.set : court.contact.bump;
  const contactX = p.x + d * (setting ? court.reach.set : court.reach.bump);
  const pass =
    p.intent === 'pass' &&
    Math.hypot(contactX - b.x, p.z - b.z) < 0.63 + 0.3 * bonus(g, 'receiving', id) &&
    b.y <= expected + p.y + 0.055 &&
    b.y > expected + p.y - 0.68;
  if (!strike && !dig && !pass) return;
  if (strike || (dig && g.touches === 2)) {
    const aimOpen = s === 1 && strike && !practice(g) && random(g) < difficulties[g.options.difficulty].aim;
    const open = aimOpen ? openSpace(g, 0) : null;
    const deep = open
      ? Math.abs(open.x)
      : id === 0
        ? move > 0
          ? 8.18
          : move < 0
            ? 2.24
            : 5.4
        : 2.4 + random(g) * 5.75;
    const level = g.options.difficulty;
    const special =
      strike &&
      s === 1 &&
      !practice(g) &&
      level !== 'Easy' &&
      g.cpuEnergy >= 100 &&
      b.y - p.y >= court.spikeLine;
    const shot = special ? opponentPower(level, random(g), 'volleyball') : 'Normal';
    const depth = open?.z ?? (id === 0 ? p.z : (random(g) - 0.5) * 4.8);
    const distance = shot === 'Drop' ? 1.65 : deep;
    const duration = strike
      ? clamp((Math.abs(b.x) + distance) / 11.5, 0.72, 1.34) * (shot === 'Fire' ? 0.79 : 1) +
        (shot === 'Banana' ? 0.1 : 0)
      : 1.6;
    const az = shot === 'Banana' ? (b.z + depth > 0 ? 16 : -16) / (duration * duration) : 0;
    launch(g, id, strike ? 'Spike' : 'Dig', distance * d, duration, undefined, depth, az, shot);
    if (shot !== 'Normal') g.cpuEnergy = 0;
    return;
  }

  // Lead is measured on the press. Reaching the ball low also costs lift,
  // even if the button was pressed at the right time from too far away.
  const low = Math.min(0, (b.y - expected - p.y) / Math.max(3, -b.vy));
  const error = dig ? 0 : (p.passLead - court.passLead + low) / (1 + bonus(g, 'receiving', id) * 0.22);
  const early = clamp((error - 0.045) / 0.21, 0, 1),
    late = clamp((-error - 0.04) / 0.145, 0, 1);
  const lift = 1 - 0.62 * early - 0.75 * late;
  const push = d * late * (7 + 0.26 * Math.abs(b.vx));
  const returning = g.touches === 2;
  if (!id && !dig)
    advise(
      g,
      early > 0.2
        ? 'Early · Soft'
        : late > 0.2
          ? 'Late · Forward'
          : returning
            ? 'Good return'
            : setting
              ? 'Good set'
              : 'Good bump',
    );

  // Give the human a reachable landing spot even when the setter is deep in
  // the court. Bots still approach the ball at the projected contact height.
  const humanSet = setting && partner === 0;
  const height = setting ? court.contact.spike + court.jump : court.contact.set;
  const runner = g.players[0];
  const approachingNet = humanSet && runner.vx > 0.7 && runner.x < -2.4;
  const attack = approachingNet
    ? clamp(-runner.x - 2.6, 1.8, 5.5)
    : g.size === 3 && partner === 0
      ? clamp(-g.players[0].x - 2, 2.02, 6.9)
      : 2.02;
  const dest =
    (returning
      ? move > 0
        ? 8.18
        : move < 0
          ? 2.24
          : 5.4
      : setting
        ? -attack + (humanSet ? 0 : court.reach.spike)
        : (partner % g.size === 1 ? -1.75 : -4.5) + court.reach.set) * d;
  const fraction = id === 0 && g.setCharge ? g.setCharge.held / court.fullSetHold : 1;
  const setTime = court.quickSetTime + (court.setTime - court.quickSetTime) * fraction;
  const duration = returning ? 1.6 : setting ? setTime : 1.59;
  const { vy } = velocity(b.x, b.y, dest, duration);
  const arrival =
    returning || humanSet
      ? duration
      : (vy + Math.sqrt(Math.max(0, vy * vy + 2 * gravity * (b.y - height)))) / gravity;
  const lane = returning
    ? p.z
    : setting
      ? clamp(g.players[partner].z + (approachingNet ? runner.vz * 0.24 : 0), -2, 2) +
        g.error * (1 - bonus(g, 'receiving', id))
      : 0;
  const upward = vy * lift;
  const flight = (upward + Math.sqrt(upward * upward + 2 * gravity * (b.y - radius))) / gravity;
  const forward = ((dest - b.x) / arrival) * (1 - 0.34 * early - late) + push;
  launch(
    g,
    id,
    returning ? 'Return' : dig ? 'Dig' : setting ? 'Set' : 'Bump',
    b.x + forward * flight,
    flight,
    returning ? undefined : partner,
    b.z + ((lane - b.z) * flight) / arrival,
  );
}

export function step(
  g: Match,
  move: Move,
  depth = 0,
  runSpeed = 100,
  simulationRate: number = rallySpeed(g),
) {
  depth = clamp(depth, -1, 1);
  move = clamp(move, -1, 1);
  const dt = court.step;
  if (g.phase === 'over') return;
  // Use active play time even when a rally speeds up or a perfect hit slows down.
  if (g.options.format === 'Quick Match' && g.options.minutes && g.phase !== 'point')
    g.remaining = Math.max(0, g.remaining - dt / simulationRate);
  const increment = (100 * dt) / (simulationRate * court.rechargeSeconds);
  const recharge = (value: number) => (value + increment >= 100 - 1e-8 ? 100 : value + increment);
  g.cpuEnergy = recharge(g.cpuEnergy);
  g.energy = recharge(g.energy);
  g.feedbackTime = Math.max(0, g.feedbackTime - dt);
  for (const p of g.players) if (p.burn > 0) p.burn = p.burn <= dt + 1e-9 ? 0 : p.burn - dt;
  g.time += dt;
  g.elapsed += dt;
  if (g.phase === 'point') {
    // Let a failed attack fall back off the mesh during the score beat.
    if (g.reason === 'Net' && g.ball.y > radius) {
      Object.assign(g.ball, sample(g.ball, dt));
      g.ball.vy -= gravity * dt;
      g.ball.y = Math.max(radius, g.ball.y);
    }
    for (const [id, p] of g.players.entries()) {
      if (p.diving || p.airborne || p.landing || p.swing) prepareMove(g, id, 0, 0, dt);
      else p.vx = p.vz = 0;
    }
    advancePlayers(g, dt);
    if (g.elapsed > 1.14) reset(g);
    return;
  }
  if (g.phase === 'serve') {
    if (!g.server) aimServe(g, move * dt * 4.3, depth * dt * 4.3);
    else if (g.elapsed > 1.04) {
      if (random(g) > 0.72) toss(g);
      else serve(g, false);
    }
    return;
  }
  if (g.phase === 'toss') {
    prepareMove(g, g.server * g.size, 0, 0, dt);
    advancePlayers(g, dt);
    g.ball.y += g.ball.vy * dt - (gravity * dt * dt) / 2;
    g.ball.vy -= gravity * dt;
    if (g.server && g.elapsed > 0.43) serve(g, true);
    else if (g.elapsed > 0.7) point(g, 1, 'Missed serve');
    return;
  }
  g.flight += dt;
  const charge = g.setCharge;
  if (charge?.holding) {
    charge.held = Math.min(court.fullSetHold, charge.held + dt / rallySpeed(g));
    g.players[0].buffer = 0.42;
    // Readying the hands early is intentional on a sustained set. Late presses still lose lift.
    if (charge.held >= 0.15) g.players[0].passLead = Math.min(court.passLead, g.players[0].passLead);
  }
  if (g.frozen !== null && g.flight + 1e-9 >= court.freeze) g.frozen = null;
  const a = g.aiming;
  if (a) {
    a.held += dt;
    if (move || depth) a.steered = true;
    a.x = clamp(a.x + move * dt * 18, 0.47, 8.23);
    a.z = clamp(a.z + depth * dt * 12, -2.75, 2.75);
  }
  const human = g.players[0];
  const lineUp = human.intent === 'spike' || (g.last === 0 && g.pending?.kind === 'Thunder');
  // The mark is where the ball will land. A jump from there needs a short
  // approach to meet the ball earlier and in front of the hitting shoulder.
  const approaching = human.airborne > 0 && g.touches === 2 && g.receiver === 0 && !g.side;
  // A standing third touch needs the forearm position, not the overhead spike intercept.
  const bump = human.intent === 'pass' && g.touches === 2 && !human.airborne && !g.side;
  const lowBall = bump ? sample(g.ball, Math.max(0, timeTo(g, court.contact.bump))) : null;
  const dx = (lowBall ? lowBall.x - court.reach.bump : intercept(g)) - human.x,
    dz = (lowBall ? lowBall.z : interceptZ(g)) - human.z;
  const close = Math.hypot(dx, dz);
  const adjust = human.intent === 'pass' && !g.side && close < 1.2 + 0.3 * bonus(g, 'receiving');
  let correction = adjust ? 4 : 0;
  if (approaching && human.intent !== 'pass' && (lineUp || (!move && !depth))) {
    const mark = setLanding(g);
    const onMark = Math.hypot(mark.x - human.x, mark.z - human.z) < 0.77;
    if (close < 0.77 || (onMark && close < 1.65)) correction = 1.1;
  }
  // Use one response curve for both axes so small nudges keep their direction.
  const tilt = Math.min(1, Math.hypot(move, depth));
  const pace = court.manualPace * (clamp(runSpeed, 70, 150) / 100) * (0.36 + 0.64 * tilt);
  prepareMove(
    g,
    0,
    correction ? dx * correction : lineUp ? 0 : move,
    correction ? dz * correction : lineUp ? 0 : depth,
    dt,
    correction ? 1 : pace,
  );
  for (let i = 1; i < g.players.length; i++) prepareMove(g, i, ...cpu(g, i), dt);
  advancePlayers(g, dt);
  if (human.intent !== 'pass') g.setCharge = null;
  if (human.intent !== 'spike') g.aiming = null;
  else if (a && !a.steered) {
    // A neutral stick mirrors the hitter at contact, just like an instant tap.
    a.x = clamp(-human.x, 0.47, 8.23);
    a.z = human.z;
  }
  if (g.pending) return stepPending(g, move, depth, dt);
  const b = g.ball,
    old = b.x;
  // Stop exactly at the floor rather than advancing x and z a fraction
  // of a step beyond the predicted landing point.
  const fall = b.fall ?? gravity;
  const travel = b.y + b.vy * dt - (fall * dt * dt) / 2 <= radius ? clamp(timeTo(g, radius), 0, dt) : dt;
  const crossing = b.vx ? -old / b.vx : Infinity;
  const hitsNet = crossing > 0 && crossing <= travel && sample(b, crossing).y < net + radius;
  Object.assign(b, sample(b, travel));
  if (b.wave) b.wave.elapsed += travel;
  b.vy -= fall * travel;
  b.vz += b.az * travel;
  if (hitsNet) {
    g.netHit = { time: g.time, direction: Math.sign(b.vx) };
    b.wave = undefined;
    b.x = Math.sign(old) * 0.11;
    b.vx *= -0.24;
    b.vy = Math.min(0.8, b.vy * 0.25);
    b.vz *= 0.35;
    b.az = 0;
    g.flight = 0;
    if (practice(g)) point(g, 1, 'Net');
    else if (g.touches === 0) point(g, opposite(team(g, g.last)), 'Net');
    else {
      g.target = b.x + b.vx * timeTo(g, radius);
      g.reaction = 0.06;
      g.aiming = null;
      advise(g, 'Off the net');
    }
    return;
  }
  if (b.y <= radius + 1e-9) {
    b.y = radius;
    if (practice(g)) {
      const success =
        g.last === 0 &&
        ((g.options.drill === 'Serve' && (g.hit === 'Float' || g.hit === 'Jump serve')) ||
          (g.options.drill === 'Spike' && g.hit === 'Spike') ||
          (g.options.drill === 'Block' && g.hit === 'Block')) &&
        b.x > 0 &&
        b.x <= line &&
        Math.abs(b.z) <= court.depth;
      point(g, success ? 0 : 1, success ? 'In' : 'Miss');
      return;
    }
    const out = Math.abs(b.x) > line || Math.abs(b.z) > court.depth;
    point(g, out ? opposite(team(g, g.last)) : b.x < 0 ? 1 : 0, out ? 'Out' : 'Grounded');
    return;
  }
  // A human can cover either lane. The partner only commits to assigned balls.
  if (!g.side) hitBall(g, 0, move);
  if (practice(g)) {
    if (
      g.options.drill === 'Set' &&
      g.last === 0 &&
      g.hit === 'Set' &&
      g.flight > 0.15 &&
      b.vy <= 0 &&
      b.y >= court.jump + court.contact.spike &&
      b.x < 0
    )
      point(g, 0, 'Set');
    else if (g.options.drill === 'Block' && g.touches === 2 && g.side && g.receiver > 0)
      hitBall(g, g.receiver, 0);
    return;
  }
  if (g.receiver !== 0 && team(g, g.receiver) === g.side) hitBall(g, g.receiver, 0);
  const blocker = g.size + 1;
  if (g.side === 1 && g.receiver !== blocker && g.players[blocker].airborne) hitBall(g, blocker, 0);
}
