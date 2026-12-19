import { baseline, type Ratings } from '../../arcade/training';
// Doubles on a court with lateral (x), height (y) and depth (z) axes. Fixed steps and a seeded opponent keep replays independent of rendering.
export const court = {
  id: 'gamepal-volleyball-v2',
  points: 5,
  line: 8.5,
  depth: 3,
  net: 2.22,
  radius: 0.265,
  gravity: 10.4,
  speed: 5.9,
  jump: 1.43,
  air: 0.92,
  step: 1 / 120,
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
  diving: number;
  z: number;
  vz: number;
  diveZ: number;
  direction: number;
  pose: Hit | 'Ready';
  swing: number;
  intent: Action | null;
  buffer: number;
};
export type Match = {
  players: Athlete[];
  phase: Phase;
  elapsed: number;
  time: number;
  score: [number, number];
  server: Side;
  ball: { x: number; y: number; vx: number; vy: number; z: number; vz: number; az: number };
  ratings: Ratings;
  aimZ: number;
  aiming: null | { x: number; z: number; held: number; released: boolean };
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
  contacts: number;
  point: Side | null;
};
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const sign = (s: Side) => (s === 0 ? 1 : -1);
const opposite = (s: Side): Side => (s === 0 ? 1 : 0);
const team = (i: number): Side => (i < 2 ? 0 : 1);
const { radius, gravity, air, net, line, speed } = court;
function random(g: Match) {
  g.seed = (Math.imul(g.seed, 1664525) + 1013904223) >>> 0;
  return g.seed / 4294967296;
}
function lineup(server: Side) {
  return [server === 0 ? -9.21 : -5.8, -1.7, server === 1 ? 9.21 : 5.8, 1.7].map(
    (x): Athlete => ({
      x,
      y: 0,
      vx: 0,
      stride: 0,
      airborne: 0,
      diving: 0,
      z: 0,
      vz: 0,
      diveZ: 0,
      direction: sign(x < 0 ? 0 : 1),
      pose: 'Ready',
      swing: 0,
      intent: null,
      buffer: 0,
    }),
  );
}
function held(server: Side) {
  return { x: -8.63 * sign(server), y: 1.45, vx: 0, vy: 0, z: 0, vz: 0, az: 0 };
}
export function start(seed = 1, ratings: Ratings = baseline): Match {
  return {
    ratings: { ...ratings },
    aimZ: 0,
    aiming: null,
    players: lineup(0),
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
    receiver: 2,
    target: 6,
    flight: 0,
    seed,
    reaction: 0,
    error: 0,
    reason: '',
    contacts: 0,
    point: null,
  };
}
function phase(g: Match, p: Phase) {
  g.phase = p;
  g.elapsed = 0;
}
function point(g: Match, winner: Side, reason: string) {
  g.aiming = null;
  g.score[winner]++;
  g.point = winner;
  g.reason = reason;
  g.server = winner;
  phase(g, g.score[winner] >= court.points ? 'over' : 'point');
}
function reset(g: Match) {
  const s = g.server;
  g.players = lineup(s);
  g.ball = held(s);
  g.touches = 0;
  g.last = -1;
  g.point = null;
  g.side = s;
  g.reason = '';
  g.aimZ = s ? (random(g) - 0.5) * 4.6 : 0;
  g.aim = s ? 3.5 + random(g) * 4.4 : 6;
  phase(g, 'serve');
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
    (jump ? 1.09 - 0.07 * bonus(g, 'jump', g.server * 2) : 1.52) +
    Math.max(0, 5.6 - g.aim) * (jump ? 0.116 : 0.052);
  const az = jump ? 0 : g.aimZ * (1.15 + 1.3 * bonus(g, 'serving', g.server * 2));
  return { x, y, ...lateral(0, g.aimZ, duration, az), ...velocity(x, y, target, duration), duration, target };
}
export function sample(b: Match['ball'], t: number) {
  return {
    z: b.z + b.vz * t + (b.az * t * t) / 2,
    x: b.x + b.vx * t,
    y: b.y + b.vy * t - (gravity * t * t) / 2,
  };
}
export function timeTo(g: Match, y: number) {
  const { vy, y: h } = g.ball;
  return (vy + Math.sqrt(Math.max(0, vy * vy + 2 * gravity * (h - y)))) / gravity;
}
export function contactHeight(g: Match) {
  return g.touches === 2 ? 3.42 : g.touches === 1 ? 2.18 : 1.27;
}
export function intercept(g: Match) {
  return g.ball.x + g.ball.vx * Math.max(0, timeTo(g, contactHeight(g)));
}
export function interceptZ(g: Match) {
  return sample(g.ball, Math.max(0, timeTo(g, contactHeight(g)))).z;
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
) {
  g.aiming = null;
  const p = g.players[id],
    s = team(id);
  p.pose = hit;
  p.swing = 0.39;
  p.intent = null;
  g.contacts++;
  g.last = id;
  g.hit = hit;
  g.target = target;
  g.flight = 0;
  g.side = passTo === undefined ? opposite(s) : s;
  g.touches = passTo === undefined ? 0 : g.touches + 1;
  Object.assign(
    g.ball,
    lateral(g.ball.z, targetZ, duration, az),
    velocity(g.ball.x, g.ball.y, target, duration),
  );
  const short = Math.abs(intercept(g)) < 3.35;
  g.receiver = passTo ?? g.side * 2 + Number(short);
  // Seed the opponent’s reaction delay and error for this touch.
  g.reaction = 0.13 + random(g) * 0.22;
  g.error = (random(g) - 0.5) * (g.touches ? 0.42 : 0.98);
  // Defenders sometimes commit early to a short or deep attack and need to recover.
  if (!g.touches && (hit === 'Spike' || hit === 'Block' || hit === 'Jump serve')) {
    if (random(g) < (hit === 'Jump serve' ? 0.16 : 0.55)) g.reaction += 0.48;
  }
  phase(g, 'live');
}
function serve(g: Match, jump: boolean) {
  const { x, y, duration, target, az } = servePath(g, jump);
  Object.assign(g.ball, { x, y });
  launch(g, g.server * 2, jump ? 'Jump serve' : 'Float', target, duration, undefined, g.aimZ, az);
}
function jump(p: Athlete) {
  if (p.airborne <= 0 && p.diving <= 0) p.airborne = air;
}
function toss(g: Match) {
  phase(g, 'toss');
  jump(g.players[g.server * 2]);
  g.ball.vy = 6.68;
}
export function aimServe(g: Match, delta: number, depth = 0) {
  if (g.phase === 'serve' && !g.server) g.aimZ = clamp(g.aimZ + depth, -2.72, 2.72);
  if (g.phase === 'serve' && !g.server) g.aim = clamp(g.aim + delta, 2.8, 8.24);
}
export function beginSpike(g: Match) {
  if (g.phase !== 'live') {
    press(g, 'spike');
    return;
  }
  const p = g.players[0];
  if (g.side === 1 || g.last === 0 || p.diving || (g.aiming && !g.aiming.released)) return;
  press(g, 'spike');
  g.aiming = { held: 0, released: false, x: clamp(-p.x, 0.47, 8.23), z: p.z };
}
export function releaseSpike(g: Match, cancel = false) {
  const a = g.aiming;
  if (!a || a.released) return;
  if (cancel) {
    g.aiming = null;
    if (g.players[0].intent === 'spike') g.players[0].intent = null;
  } else a.released = true;
}
export function press(g: Match, action: Action, move: Move = 0, depth = 0) {
  const p = g.players[0];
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
  if (g.phase !== 'live' || p.diving > 0) return;
  if (action === 'jump') {
    jump(p);
    return;
  }
  if (action === 'pass') g.aiming = null;
  if (action === 'dive') {
    if (p.airborne > 0) return;
    p.diving = 0.66;
    const explicit = !!(move || depth);
    const dx = explicit ? move : intercept(g) - p.x,
      dz = explicit ? depth : interceptZ(g) - p.z;
    const length = Math.hypot(dx, dz) || 1;
    p.direction = dx / length;
    p.diveZ = dz / length;
  }
  if (action === 'spike') {
    jump(p);
    g.aiming = null;
  }
  p.intent = action;
  p.buffer = action === 'spike' ? 0.77 : action === 'dive' ? 0.52 : 0.48;
}

function movePlayer(g: Match, id: number, dir: number, dz: number, dt: number) {
  const p = g.players[id],
    side = team(id);
  const scale = (1 + 0.21 * bonus(g, 'speed', id)) / (p.diving ? 1 : Math.max(1, Math.hypot(dir, dz)));
  p.swing = Math.max(0, p.swing - dt);
  p.buffer = Math.max(0, p.buffer - dt);
  if (!p.buffer) p.intent = null;
  p.diving = Math.max(0, p.diving - dt);
  p.airborne = Math.max(0, p.airborne - dt);
  const progress = p.airborne / air;
  p.y = 4 * court.jump * (1 + 0.14 * bonus(g, 'jump', id)) * progress * (1 - progress);
  const slide = 9 * Math.max(0, (p.diving - 0.2) / 0.46);
  const v = scale * (p.diving ? p.direction * slide : dir * speed);
  const vz = scale * (p.diving ? p.diveZ * slide : dz * speed);
  p.vz += clamp(vz - p.vz, -dt * 54, dt * 54);
  const z = clamp(p.z + p.vz * dt, -court.depth, court.depth);
  p.vx += clamp(v - p.vx, -dt * 54, dt * 54);
  // Keep the near corners in the camera while still allowing a run behind the line.
  const limit = 9.21 - Math.max(0, z) * 0.28;
  const next = clamp((p.x + p.vx * dt) * sign(side), -limit, -0.47) * sign(side);
  p.stride += Math.hypot(next - p.x, z - p.z) * 3.7;
  p.z = z;
  p.x = next;
}
function cpu(g: Match, id: number) {
  const p = g.players[id],
    s = team(id),
    d = sign(s);
  let dest = (id % 2 ? -1.56 : -5.95) * d;
  let depth = 0;
  if (g.receiver === id && g.flight > g.reaction) {
    const t = timeTo(g, contactHeight(g));
    dest = intercept(g) + g.error;
    depth = interceptZ(g);
    if (g.touches === 2 && t < 0.45 && t > 0) {
      jump(p);
      p.intent = 'spike';
      p.buffer = 0.65;
    } else if (!g.touches && !p.diving && t < 0.15 && Math.hypot(p.x - dest, p.z - depth) > 1.22) {
      p.diving = 0.66;
      const len = Math.hypot(dest - p.x, depth - p.z);
      p.direction = (dest - p.x) / len;
      p.diveZ = (depth - p.z) / len;
      p.intent = 'dive';
      p.buffer = 0.52;
    } else if (g.touches < 2 && !p.diving && t < 0.19) {
      p.intent = 'pass';
      p.buffer = 0.24;
    }
  } else if (s === 1 && id === 3 && g.side === 0 && g.touches === 2 && g.error > 0.136) {
    dest = 0.71;
    depth = interceptZ(g);
    if (timeTo(g, 3.42) < 0.26) jump(p);
  } else if (s === 0 && ((g.side === 0 && g.touches === 2) || g.players[0].x > -2.45)) dest = -5.4;
  return [clamp((dest - p.x) * 5, -1, 1), clamp((depth - p.z) * 5, -1, 1)] as const;
}
// Compute a ballistic shot from the contact point, including clearance over the tape.
export function spikePath(g: Match) {
  const b = g.ball,
    p = g.players[0],
    a = g.aiming;
  const aimed = a && a.held >= 0.12;
  const target = aimed ? a.x : clamp(-p.x, 0.47, 8.23);
  const depth = aimed ? a.z : p.z;
  const range = Math.hypot(target - b.x, depth - b.z);
  const f = clamp(-b.x / (target - b.x), 0.02, 0.98);
  const clear = Math.sqrt(
    Math.max(0, (2 * (net + radius + 0.08 - b.y * (1 - f) - radius * f)) / (gravity * f * (1 - f))),
  );
  const duration = Math.max(
    Math.min(clear, 1.52),
    clamp(range / 11.5, 0.72, 1.34) * (1 - 0.18 * bonus(g, 'power')),
  );
  return {
    x: b.x,
    y: b.y,
    ...velocity(b.x, b.y, target, duration),
    ...lateral(b.z, depth, duration),
    duration,
    target,
    depth,
  };
}
function hitBall(g: Match, id: number, move: Move) {
  const p = g.players[id],
    s = team(id),
    d = sign(s),
    b = g.ball;
  const dist = Math.hypot(p.x - b.x, p.z - b.z);
  if (g.last === id || g.flight < 0.115) return;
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
    launch(g, id, 'Block', d * (1.7 + random(g) * 2), 0.65);
    return;
  }
  if (b.x * d > 0 || b.vy > 0 || !p.intent || p.swing > 0.23) return;
  const partner = id ^ 1;
  const strike =
    (!g.aiming || g.aiming.released || id !== 0) &&
    p.intent === 'spike' &&
    p.y > 0.32 &&
    dist < 1.35 &&
    b.y > p.y + 1.49 &&
    b.y < p.y + 2.59;
  const dig = p.intent === 'dive' && dist < 1.72 && b.y < 1.14;
  const pass =
    p.intent === 'pass' &&
    dist < 1.2 + 0.3 * bonus(g, 'receiving', id) &&
    b.y < (g.touches === 1 ? 2.38 : 1.86) + p.y + 0.21 * bonus(g, 'receiving', id);
  if (!strike && !dig && !pass) return;
  if (strike || g.touches === 2) {
    if (id === 0 && strike) {
      const path = spikePath(g);
      launch(g, id, 'Spike', path.target, path.duration, undefined, path.depth);
      return;
    }
    const aim = move;
    const deep = id === 0 ? (aim > 0 ? 8.18 : aim < 0 ? 2.24 : 5.4) : 2.4 + random(g) * 5.75;
    const range = Math.abs(b.x) + deep;
    const duration = strike ? clamp(range / 11.5, 0.72, 1.34) : 1.6;
    launch(
      g,
      id,
      strike ? 'Spike' : dig ? 'Dig' : 'Return',
      deep * d,
      duration,
      undefined,
      id === 0 ? p.z : (random(g) - 0.5) * 4.8,
    );
  } else {
    // Aim at the teammate's contact point, compensating for the rest of the descent.
    const height = g.touches === 0 ? 2.18 : 3.42;
    const dest = g.touches === 0 ? (partner % 2 ? -1.75 : -4.5) * d : -2.02 * d;
    const duration = g.touches === 0 ? 1.62 : 1.76;
    const { vy } = velocity(b.x, b.y, dest, duration);
    const arrival = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * gravity * (b.y - height)))) / gravity;
    launch(
      g,
      id,
      dig ? 'Dig' : g.touches === 0 ? 'Bump' : 'Set',
      b.x + ((dest - b.x) * duration) / arrival,
      duration,
      partner,
      b.z +
        (((g.touches === 0
          ? 0
          : clamp(g.players[partner].z, -2, 2) + g.error * (1 - bonus(g, 'receiving', id))) -
          b.z) *
          duration) /
          arrival,
    );
  }
}

export function step(g: Match, move: Move, depth = 0) {
  depth = clamp(depth, -1, 1);
  move = clamp(move, -1, 1);
  const dt = court.step;
  if (g.phase === 'over') return;
  g.time += dt;
  g.elapsed += dt;
  if (g.phase === 'point') {
    if (g.elapsed > 1.45) reset(g);
    return;
  }
  if (g.phase === 'serve') {
    if (!g.server) aimServe(g, move * dt * 4.3, depth * dt * 4.3);
    else if (g.elapsed > 1.28) {
      if (random(g) > 0.72) toss(g);
      else serve(g, false);
    }
    return;
  }
  if (g.phase === 'toss') {
    movePlayer(g, g.server * 2, 0, 0, dt);
    g.ball.y += g.ball.vy * dt - (gravity * dt * dt) / 2;
    g.ball.vy -= gravity * dt;
    if (g.server && g.elapsed > 0.43) serve(g, true);
    else if (g.elapsed > 0.7) point(g, 1, 'Missed serve');
    return;
  }
  g.flight += dt;
  const a = g.aiming;
  if (a && !a.released) {
    a.held += dt;
    if (a.held >= 0.12) {
      a.x = clamp(a.x + move * dt * 18, 0.47, 8.23);
      a.z = clamp(a.z + depth * dt * 12, -2.75, 2.75);
    }
  }
  const lineUp = g.players[0].intent === 'spike';
  movePlayer(g, 0, lineUp ? 0 : move, lineUp ? 0 : depth, dt);
  if (g.players[0].intent !== 'spike') g.aiming = null;
  for (let i = 1; i < 4; i++) movePlayer(g, i, ...cpu(g, i), dt);
  const b = g.ball,
    old = b.x;
  Object.assign(b, sample(b, dt));
  b.vy -= gravity * dt;
  b.vz += b.az * dt;
  if (old * b.x <= 0 && Math.abs(old) > 0 && b.y < net + radius) {
    point(g, opposite(team(g.last)), 'Net');
    return;
  }
  if (b.y <= radius) {
    b.y = radius;
    const out = Math.abs(b.x) > line || Math.abs(b.z) > court.depth;
    point(g, out ? opposite(team(g.last)) : b.x < 0 ? 1 : 0, out ? 'Out' : 'Grounded');
    return;
  }
  // A human can cover either lane. The partner only commits to assigned balls.
  if (!g.side) hitBall(g, 0, move);
  if (g.receiver !== 0 && team(g.receiver) === g.side) hitBall(g, g.receiver, 0);
  if (g.side === 1 && g.receiver !== 3 && g.players[3].airborne) hitBall(g, 3, 0);
}
