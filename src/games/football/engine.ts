import type { Shot } from './shots';

// Gamepal's enclosed street pitch. +x attacks the right goal, +z comes toward the camera.
export const rules = {
  id: 'gamepal-football-v1',
  step: 1 / 120,
  seconds: 90,
  limit: 5,
  half: 20,
  width: 11,
  post: 3.65,
  bar: 2.6,
  radius: 0.36,
  recharge: 7,
} as const;
export type Action = 'lob' | 'sprint' | 'shoot' | 'pass';
export type Team = 0 | 1;
type Point = { x: number; z: number };
type Player = Point & {
  id: number;
  side: Team;
  keeper: boolean;
  vx: number;
  vz: number;
  yaw: number;
  stride: number;
  kick: number;
  slide: number;
  stun: number;
  frozen: number;
  dive: number;
};
type Flight = {
  kind: 'shot' | 'pass' | 'lob';
  shot: Shot;
  start: Point;
  end: Point;
  age: number;
  duration: number;
  lift: number;
  curve: number;
  fooled: boolean;
  reaction: number;
};
export type Match = {
  players: Player[];
  seed: number;
  time: number;
  remaining: number;
  phase: 'kickoff' | 'play' | 'goal' | 'over';
  delay: number;
  score: [number, number];
  kickoff: Team;
  ball: Point & { y: number; vx: number; vz: number; vy: number };
  flight: Flight | null;
  last: number;
  owner: number;
  target: number;
  selected: number;
  possession: number;
  sprint: boolean;
  stamina: number;
  exhausted: boolean;
  charging: boolean;
  charge: number;
  equipped: Shot;
  cooldown: number;
  tackle: number;
  pressure: boolean;
  locked: number;
  decision: number;
  pickup: number;
  message: string;
  notice: number;
  event: number;
  goals: number;
};
export const bindings: Record<string, Action> = { KeyW: 'lob', KeyS: 'pass', KeyA: 'sprint', KeyD: 'shoot' };
const { step: dt, half, width, post, radius } = rules;
const clamp = (x: number, limit: number) => Math.max(-limit, Math.min(limit, x));
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const dir = (s: Team) => (s === 0 ? 1 : -1);
const opposite = (s: Team): Team => (s === 0 ? 1 : 0);
const team = (id: number): Team => (id < 7 ? 0 : 1);
const tick = (n: number) => Math.max(0, n - dt);
function random(g: Match) {
  g.seed = (Math.imul(g.seed, 1664525) + 1013904223) >>> 0;
  return g.seed / 4294967296;
}
const formation = [
  [18.45, 0],
  [12.1, -4.5],
  [12.1, 4.5],
  [8.6, 1.65],
  [3.7, -7],
  [3.7, 7],
  [0.86, 0],
];
function lineup(side: Team) {
  return Array.from({ length: 14 }, (_, i): Player => {
    const role = i % 7,
      s = team(i),
      [x, z] = formation[role];
    return {
      id: i,
      side: s,
      keeper: role === 0,
      x: -dir(s) * (role === 6 && side !== s ? 5.65 : x),
      z: role === 6 && side !== s ? -2.7 : z,
      vx: 0,
      vz: 0,
      stride: 0,
      yaw: dir(s) * 1.12,
      kick: 0,
      slide: 0,
      stun: 0,
      frozen: 0,
      dive: 0,
    };
  });
}
export function start(seed = 1, equipped: Shot = 'Normal'): Match {
  return {
    players: lineup(0),
    seed,
    phase: 'kickoff',
    score: [0, 0],
    time: 0,
    remaining: rules.seconds,
    delay: 0,
    kickoff: 0,
    ball: { x: 0, y: radius, z: 0, vx: 0, vz: 0, vy: 0 },
    flight: null,
    last: 6,
    owner: 6,
    target: -1,
    selected: 6,
    possession: 0,
    sprint: false,
    stamina: 1,
    exhausted: false,
    charge: 0,
    charging: false,
    equipped,
    cooldown: 0,
    tackle: 0,
    pressure: false,
    locked: 0,
    decision: 0.7,
    pickup: 0,
    message: '',
    notice: 0,
    event: 0,
    goals: 0,
  };
}
function restart(g: Match) {
  const id = g.kickoff * 7 + 6;
  Object.assign(g, {
    phase: 'kickoff',
    players: lineup(g.kickoff),
    owner: id,
    last: id,
    target: -1,
    flight: null,
    selected: 6,
    possession: 0,
    notice: 0,
    charge: 0,
    charging: false,
    pressure: false,
    sprint: false,
    stamina: 1,
    exhausted: false,
    tackle: 0,
    locked: 0,
    delay: 1.2,
    decision: 0.6,
    pickup: 0,
  });
  Object.assign(g.ball, { x: 0, z: 0, y: radius, vx: 0, vz: 0, vy: 0 });
}
function notify(g: Match, message: string) {
  g.message = message;
  g.notice = 0.78;
  g.event++;
}
export function attacking(g: Match) {
  return team(g.owner < 0 ? g.last : g.owner) === 0;
}
export function power(g: Match): Shot {
  return g.cooldown > 0 ? 'Normal' : g.equipped;
}
function nearest(g: Match, s: Team, to: Point, skip = -1) {
  let best = Infinity,
    id = 7 * s + 6;
  for (const p of g.players) {
    if (p.keeper || p.side !== s || p.id === skip) continue;
    const d = dist(p, to) + (p.stun + p.frozen) * 6;
    if (d < best) {
      best = d;
      id = p.id;
    }
  }
  return id;
}
function control(g: Match, id: number) {
  g.flight = null;
  g.owner = g.last = id;
  g.target = -1;
  g.possession = 0;
  g.decision = 0.46 + random(g) * 0.44;
  g.charging = false;
  g.charge = 0;
  g.pressure = false;
  g.pickup = 0;
  const p = g.players[id];
  p.slide = 0;
  g.selected = p.side === 0 ? id : nearest(g, 0, p);
  g.locked = 0.45;
  g.ball.y = radius;
  g.ball.vx = g.ball.vz = g.ball.vy = 0;
}
function lane(g: Match, p: Player, end: Point) {
  const dx = end.x - p.x,
    dz = end.z - p.z,
    len = Math.max(0.1, dx * dx + dz * dz);
  let closest = 6;
  for (const q of g.players) {
    if (q.side === p.side || q.keeper || q.frozen) continue;
    const f = ((q.x - p.x) * dx + (q.z - p.z) * dz) / len;
    if (f > 0.06 && f < 1.05) closest = Math.min(closest, Math.hypot(p.x + f * dx - q.x, p.z + f * dz - q.z));
  }
  return closest;
}
export function passTarget(g: Match, p: Player, x: number, z: number, lob: boolean) {
  const size = Math.hypot(x, z),
    d = dir(p.side);
  let score = -Infinity,
    best = 7 * p.side + 1;
  for (const q of g.players) {
    if (q.side !== p.side || q.id === p.id || q.keeper || q.frozen || q.stun) continue;
    const dx = q.x - p.x,
      dz = q.z - p.z,
      len = Math.max(0.1, dist(p, q));
    const alignment = size > 0.1 ? (dx * x + dz * z) / size / len : (dx * d) / len;
    const space = lane(g, p, q);
    const value =
      alignment * (size > 0.1 ? 10 : 3) +
      Math.min(3, space) * (lob ? 0.18 : 1.2) -
      Math.abs(len - (lob ? 15 : 8)) * 0.23 +
      dx * d * 0.16 -
      Number(len < 2) * 5;
    if (value > score) {
      score = value;
      best = q.id;
    }
  }
  return best;
}
function kick(g: Match, p: Player, flight: Flight, target = -1) {
  g.owner = -1;
  g.last = p.id;
  g.flight = flight;
  g.target = target;
  g.pickup = 0.2;
  g.charge = 0;
  g.charging = false;
  p.kick = 0.32;
  p.yaw = Math.atan2(flight.end.x - p.x, flight.end.z - p.z);
  if (target > 0 && p.side === 0) g.selected = target;
  if (p.side === 1 && target > 0 && !g.locked) g.selected = nearest(g, 0, flight.end);
  g.event++;
}
function pass(g: Match, x: number, z: number, lob: boolean) {
  const p = g.players[g.owner],
    id = passTarget(g, p, x, z, lob),
    q = g.players[id];
  const distance = dist(p, q),
    duration = Math.min(1.4, 0.13 + distance / (lob ? 18 : 24));
  const ahead = lob ? 2.1 * dir(p.side) : 0;
  const end = {
    x: clamp(q.x + q.vx * duration * 0.5 + ahead, half - 1.6),
    z: clamp(q.z + q.vz * duration * 0.48, width - 0.8),
  };
  kick(
    g,
    p,
    {
      start: { x: g.ball.x, z: g.ball.z },
      end,
      age: 0,
      duration,
      kind: lob ? 'lob' : 'pass',
      shot: 'Normal',
      lift: lob ? 2.95 : 0.17,
      curve: 0,
      fooled: false,
      reaction: 0,
    },
    id,
  );
}
export function shotAim(g: Match, z: number) {
  const p = g.players[g.selected];
  return Math.abs(z) > 0.12 ? clamp(z, 1) * 3.04 : (p.z >= 0 ? -1 : 1) * 2.6;
}
// The aim guide and the moving ball share the same bend. Long-range error only applies on release.
export function shotCurve(shot: Shot, endZ: number, travel: number) {
  if (shot === 'Banana') return (endZ > 0 ? -1 : 1) * Math.min(4, travel * 0.32);
  return shot === 'Thunder' ? 1.25 : 0;
}
export function lateral(shot: Shot, start: number, end: number, curve: number, u: number) {
  return start + (end - start) * u + curve * Math.sin(Math.PI * u * (shot === 'Thunder' ? 2 : 1));
}
function shoot(g: Match, z: number) {
  const p = g.players[g.owner],
    s = p.side,
    d = dir(s),
    bot = s === 1;
  const shot = bot ? 'Normal' : power(g);
  const travel = half - g.ball.x * d;
  const error = Math.max(0, travel - 11) * 0.185 + (bot ? 0.8 : 0.19);
  const aim = bot ? (random(g) > 0.5 ? -1 : 1) * (1.5 + random(g) * 1.69) : shotAim(g, z);
  const end = { x: d * half, z: aim + (random(g) * 2 - 1) * error };
  const duration = Math.max(
    0.16,
    dist(g.ball, end) /
      ((bot ? 18 : 20 + Math.min(1, g.charge) * 5) *
        (shot === 'Fire' ? 1.5 : shot === 'Drop' ? 0.78 : shot === 'Thunder' ? 1.16 : 1)),
  );
  const curve = shotCurve(shot, end.z, travel);
  if (shot !== 'Normal') {
    g.cooldown = rules.recharge;
    if (shot === 'Frost') {
      const rivals = g.players.filter((q) => q.side === 1 && !q.keeper).sort((a, b) => dist(a, p) - dist(b, p));
      rivals[Math.floor(random(g) * 2)].frozen = 1;
    }
  }
  kick(g, p, {
    kind: 'shot',
    shot,
    start: { x: g.ball.x, z: g.ball.z },
    end,
    age: 0,
    duration,
    curve,
    lift: shot === 'Drop' ? 3.65 : shot === 'Shadow' ? 0 : shot === 'Thunder' ? 1.6 : 1.1,
    fooled: shot === 'Magic' && random(g) < 0.75,
    reaction: 0.08 + random(g) * 0.16 + (g.remaining <= 0 ? 0.19 : 0),
  });
  if (shot !== 'Normal') notify(g, shot + ' shot');
}

export function trajectory(f: Flight, t: number) {
  const u = Math.min(1, Math.max(0, t / f.duration));
  return {
    x: f.start.x + (f.end.x - f.start.x) * u,
    z: lateral(f.shot, f.start.z, f.end.z, f.curve, u),
    y: radius + 4 * f.lift * u * (1 - u) + (f.kind === 'shot' && f.shot !== 'Shadow' ? 0.55 * u : 0),
  };
}
function steal(g: Match, p: Player, q: Player) {
  q.stun = 0.57;
  q.vx = q.vz = 0;
  q.slide = 0;
  control(g, p.id);
  notify(g, p.side ? 'Intercepted' : 'Ball won!');
}
export function press(g: Match, a: Action, x = 0, z = 0) {
  if (g.phase === 'over' || g.phase === 'goal' || (g.phase === 'kickoff' && g.kickoff === 1)) return;
  if (a === 'sprint') {
    g.sprint = true;
    return;
  }
  if (g.phase === 'kickoff') {
    g.phase = 'play';
    g.players[6].yaw = Math.PI / 2;
  }
  if (g.owner >= 0 && team(g.owner) === 0) {
    if (g.players[g.owner].keeper) {
      if (a === 'pass' || a === 'lob') pass(g, x, z, a === 'lob');
      return;
    }
    if (a === 'shoot') {
      g.charging = true;
      g.charge = 0;
    } else pass(g, x, z, a === 'lob');
    return;
  }
  if (attacking(g)) return;
  if (a === 'pass') {
    g.selected = nearest(g, 0, g.ball, g.selected);
    g.locked = 1.8;
  } else if (a === 'lob') g.pressure = true;
  else if (!g.tackle) {
    const p = g.players[g.selected];
    if (p.stun || p.keeper) return;
    const dx = g.ball.x - p.x,
      dz = g.ball.z - p.z;
    p.yaw = Math.atan2(dx, dz);
    p.slide = 0.31;
    g.tackle = 0.86;
  }
}
export function release(g: Match, a: Action, z = 0, cancel = false) {
  if (a === 'sprint') g.sprint = false;
  if (a === 'lob') g.pressure = false;
  if (a === 'shoot' && g.charging) {
    if (!cancel && g.owner === g.selected && g.phase === 'play') shoot(g, z);
    g.charging = false;
    g.charge = 0;
  }
}
export function clearInput(g: Match) {
  g.sprint = g.pressure = g.charging = false;
  g.charge = 0;
}
function run(p: Player, x: number, z: number, speed: number) {
  if (p.frozen) return;
  if (p.stun) speed = 0;
  if (p.slide) {
    x = Math.sin(p.yaw);
    z = Math.cos(p.yaw);
    speed = 9.3;
  }
  const scale = speed / Math.max(1, Math.hypot(x, z));
  p.vx += clamp(x * scale - p.vx, dt * 48);
  p.vz += clamp(z * scale - p.vz, dt * 48);
  p.x = clamp(p.x + p.vx * dt, half - 0.52);
  p.z = clamp(p.z + p.vz * dt, width - 0.38);
  const moving = Math.hypot(p.vx, p.vz);
  if (!p.kick && !p.slide && moving > 0.35) {
    const diff = Math.atan2(p.vx, p.vz) - p.yaw;
    p.yaw += clamp(Math.atan2(Math.sin(diff), Math.cos(diff)), dt * 13);
  }
  p.stride += moving * dt * 3.8;
}
function keeper(g: Match, p: Player) {
  const d = dir(p.side),
    f = g.flight;
  let z = clamp(g.ball.z * 0.48, post - 0.88),
    speed = 4.1;
  if (f?.kind === 'shot' && p.side !== team(g.last)) {
    const left = f.duration - f.age;
    if (f.age > f.reaction) {
      z = clamp(f.end.z * (f.fooled && left > 0.16 ? -1 : 1), post - 0.32);
      speed = p.side ? 6.65 : 5.65;
      if (left < 0.31 && Math.abs(z - p.z) > 0.68 && !p.dive) {
        p.dive = 0.46;
      }
    } else z = p.z;
  }
  const x = -d * (half - 1.3);
  run(p, (x - p.x) * 4, (z - p.z) * 4, speed);
  p.yaw = d * 1.07;
}
function ai(g: Match, p: Player, chaser: number) {
  if (p.keeper) {
    keeper(g, p);
    return;
  }
  const d = dir(p.side),
    role = p.id % 7,
    attacks = team(g.last) === p.side;
  const b = g.ball;
  let x = 0,
    z = 0,
    speed = 4.55;
  if (p.id === g.owner) {
    const ahead = g.players[nearest(g, 0, p)];
    const gap = dist(ahead, p);
    const pressured = gap < 2.65;
    if (g.decision <= 0) {
      if (p.x < -9 || (p.x < -5 && random(g) < 0.23 && lane(g, p, { x: -half, z: 0 }) > 1)) {
        shoot(g, 0);
        return;
      }
      if ((pressured || random(g) < 0.34) && p.x > -8) {
        pass(g, -1, 0, random(g) < 0.54);
        return;
      }
      g.decision = 0.44 + random(g) * 0.5;
    }
    x = -1;
    z = -p.z * 0.12 + Math.sin(g.time * 2.1) * 0.5;
    if (pressured) z += p.z > ahead.z ? 0.85 : -0.85;
    speed = 5.7;
  } else if (p.id === g.target && g.flight) {
    x = (g.flight.end.x - p.x) * 3;
    z = (g.flight.end.z - p.z) * 3;
    speed = 6.7;
  } else if (chaser === p.id) {
    x = b.x - p.x;
    z = b.z - p.z;
    speed = p.side === 1 ? 5.3 : 4.85;
  } else {
    // Two backs, a pivot, two wide runners and a striker shift as a unit.
    const [, laneZ] = formation[role];
    const line = attacks ? [0, -7, -7, 1, 8, 8, 12] : [0, -11, -11, -6, -2, -2, 4];
    const target = clamp(line[role] + b.x * d * 0.57, 17.4);
    x = target * d - p.x;
    z = clamp(laneZ + b.z * 0.24, 9.4) - p.z;
    if (Math.abs(x) + Math.abs(z) < 0.25) {
      x = z = 0;
      p.yaw = d * 1.16;
    }
  }
  run(p, x, z, speed);
}
function goal(g: Match, side: Team) {
  g.score[side]++;
  g.goals++;
  g.kickoff = opposite(side);
  g.phase = g.score[side] >= rules.limit || g.remaining <= 0 ? 'over' : 'goal';
  g.delay = 1.55;
  g.flight = null;
  g.owner = -1;
  g.target = -1;
  g.notice = 0;
  g.ball.x = dir(side) * (half + 0.8);
  clearInput(g);
}
function moveBall(g: Match) {
  const b = g.ball,
    f = g.flight;
  if (f) {
    f.age += dt;
    const loc = trajectory(f, f.age);
    b.vx = (loc.x - b.x) / dt;
    b.vz = (loc.z - b.z) / dt;
    b.vy = (loc.y - b.y) / dt;
    Object.assign(b, loc);
    if (f.age >= f.duration) {
      g.flight = null;
      g.target = -1;
    }
  } else {
    b.x += b.vx * dt;
    b.z += b.vz * dt;
    b.y += b.vy * dt;
    b.vy -= 15 * dt;
    if (b.y <= radius) {
      b.y = radius;
      b.vy = Math.max(0, -b.vy * 0.32);
      if (b.vy < 0.6) b.vy = 0;
    }
    b.vx *= 0.989;
    b.vz *= 0.989;
  }
  if (Math.abs(b.z) >= width) {
    b.z = clamp(b.z, width - 0.01);
    b.vz *= -0.78;
    g.flight = null;
    g.target = -1;
  }
  if (Math.abs(b.x) >= half - 1e-6) {
    if (Math.abs(b.z) < post - radius * 0.5 && b.y <= rules.bar - radius * 0.5) {
      goal(g, b.x > 0 ? 0 : 1);
      return;
    }
    b.x = clamp(b.x, half - 0.01);
    b.vx *= -0.68;
    g.flight = null;
    g.target = -1;
  }
  for (const p of g.players) {
    if (p.frozen || p.stun || (p.id === g.last && g.pickup > 0)) continue;
    // Let clearances leave the keeper's hands even when a forward is crowding the goal.
    if (f && f.age < (g.players[g.last].keeper ? 0.19 : 0.047)) continue;
    const save = p.keeper && team(g.last) !== p.side;
    const reach = save ? (p.dive ? 1.69 : 1.09) : p.id === g.target ? 1.15 : 0.77;
    if (dist(p, b) > reach || b.y > (save ? 2.35 : 1.16)) continue;
    if (f && f.kind !== 'shot' && p.side === team(g.last) && p.id !== g.target) continue;
    if (f?.kind === 'shot' && !save && (team(g.last) === p.side || f.shot === 'Shadow')) continue;
    const intercepted = p.side !== team(g.last);
    control(g, p.id);
    if (save) notify(g, 'Save!');
    else if (intercepted) notify(g, 'Intercepted');
    return;
  }
}
function carry(g: Match) {
  const p = g.players[g.owner],
    b = g.ball;
  b.x = clamp(p.x + 0.84 * Math.sin(p.yaw), half - 0.1);
  b.z = clamp(p.z + 0.84 * Math.cos(p.yaw), width - 0.1);
  b.y = radius + 0.075 * Math.abs(Math.sin(p.stride));
  if (p.keeper) {
    if (g.possession > 0.72) pass(g, dir(p.side), random(g) * 1.6 - 0.8, true);
    return;
  }
  for (const q of g.players) {
    if (q.side === p.side || q.stun || q.frozen) continue;
    if (q.keeper) {
      if (dist(q, b) < 1.1) {
        control(g, q.id);
        notify(g, 'Save!');
        return;
      }
      continue;
    }
    const manual = q.id === g.selected;
    // A clean first touch gives the receiver time to turn or make a one-touch pass.
    const grace = manual ? 0.53 : p.side === 0 ? (g.sprint && !g.exhausted ? 1.34 : 1.18) : 0.73;
    // Leave a short aiming window for the second thumb, even on a crowded kickoff.
    if (g.possession < grace + (g.charging ? 0.3 : 0) && !q.slide) continue;
    if (!q.slide && manual && !g.pressure) continue;
    const reach = manual ? 1.12 : q.side === 1 ? 1.08 : 0.94;
    if (dist(q, b) < (q.slide ? 1.58 : reach) || dist(p, q) < (q.slide ? 1.76 : reach * 0.81)) {
      steal(g, q, p);
      return;
    }
  }
}
export function step(g: Match, x = 0, z = 0) {
  if (g.phase === 'over') return;
  if (g.phase === 'goal') {
    g.delay -= dt;
    if (g.delay <= 0) restart(g);
    return;
  }
  if (g.phase === 'kickoff') {
    g.delay = tick(g.delay);
    if (g.kickoff === 0 && !x && !z && (!g.goals || g.delay > 0)) return;
    if (g.kickoff === 1 && g.delay > 0) return;
    g.phase = 'play';
  }
  g.time += dt;
  g.remaining = Math.max(0, g.remaining - dt);
  if (!g.remaining && g.score[0] !== g.score[1]) {
    g.phase = 'over';
    return;
  }
  g.tackle = tick(g.tackle);
  g.cooldown = tick(g.cooldown);
  g.locked = tick(g.locked);
  g.pickup = tick(g.pickup);
  g.notice = tick(g.notice);
  g.decision -= dt;
  g.possession += dt;
  if (g.charging) g.charge = Math.min(1, g.charge + dt * 1.45);
  if (!g.locked && !attacking(g)) {
    const best = nearest(g, 0, g.ball);
    if (dist(g.players[best], g.ball) + 2 < dist(g.players[g.selected], g.ball)) g.selected = best;
  }
  const active = g.players[g.selected];
  const dash = g.sprint && !g.exhausted && !!(x || z || g.pressure);
  g.stamina = Math.max(0, Math.min(1, g.stamina + dt * (dash ? -0.31 : 0.22)));
  if (g.stamina <= 0) g.exhausted = true;
  else if (g.stamina > 0.3) g.exhausted = false;
  const loose = g.owner < 0 && !g.flight;
  const red = loose || attacking(g) ? nearest(g, 1, g.ball) : -1;
  const blue = loose || !attacking(g) ? nearest(g, 0, g.ball, g.selected) : -1;
  for (const p of g.players) {
    p.slide = tick(p.slide);
    p.stun = tick(p.stun);
    p.frozen = tick(p.frozen);
    p.kick = tick(p.kick);
    p.dive = tick(p.dive);
    if (p === active && !p.keeper && p.id !== g.target) {
      if (g.pressure && !attacking(g)) {
        x = g.ball.x - p.x;
        z = g.ball.z - p.z;
      }
      // Stick depth steers the shot independently of the player's run.
      if (g.charging) z = 0;
      run(p, x, z, dash ? 8.4 : 6.15);
    } else {
      const chaser = p.side ? red : blue;
      ai(g, p, chaser);
    }
  }
  // Separate runners so a carrier can slip past a challenge without stacking bodies.
  for (const p of g.players)
    for (let i = p.id + 1; i < g.players.length; i++) {
      const q = g.players[i];
      if (p.slide || q.slide || p.keeper || q.keeper) continue;
      const dx = q.x - p.x,
        dz = q.z - p.z;
      if (Math.abs(dx) > 1.3 || Math.abs(dz) > 1.3) continue;
      const gap = Math.hypot(dx, dz) || 0.01;
      const push = (p.side === q.side ? 1.3 : 0.86) - gap;
      if (push <= 0) continue;
      const weight = p.frozen || p.id === g.owner ? 0 : q.frozen || q.id === g.owner ? 1 : 0.5;
      if (!p.frozen) {
        p.x = clamp(p.x - (weight * dx * push) / gap, half - 0.52);
        p.z = clamp(p.z - (weight * dz * push) / gap, width - 0.38);
      }
      if (!q.frozen) {
        q.x = clamp(q.x + ((1 - weight) * dx * push) / gap, half - 0.52);
        q.z = clamp(q.z + ((1 - weight) * dz * push) / gap, width - 0.38);
      }
    }
  if (g.owner < 0) moveBall(g);
  else carry(g);
}
