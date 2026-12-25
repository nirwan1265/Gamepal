import { affect, available, frenzy, items, rechargeSeconds, modifyRun, throwItem, updateItems, type Item, type Status } from './frenzy';
import { opponentPower, type Level } from '../opponentPowers';
import { deflect, diveDuration, divePose, keeperContact, recoveryRun } from './keeping';
import {
  beginMove,
  footwork,
  moveVector,
  nutmegLane,
  skillNames,
  touchSkill,
  type Footwork,
  type Skill,
} from './skills';
import { cornerMark, cornerPositions, cornerTarget, inBox, penaltyPositions, throwPositions, type Corner } from './restarts';
import { finishType, prepareFinish, recovery, type Attempt } from './aerial';
import pitch from './pitch.json';
import { baseline, type Ratings } from '../../arcade/training';
import { bootContact, dribble, fromBehind, rollBall } from './dribble';
import { blockPaths } from '../playerContact';
import type { Shot } from './shots';
import { keeperLine, shape, teamSize, striker, type Formation, type Tactic, type Role } from './formations';
import {
  assignRuns,
  blockSpot,
  choosePass,
  closestBlocker,
  lane,
  markSpot,
  openFinish,
  throughTarget,
} from './tactics';

// Gamepal's enclosed street pitch. +x attacks the right goal, +z comes toward the camera.
export const rules = {
  id: 'gamepal-football-v24',
  headerFraction: 0.955,
  headerWindow: 0.42,
  teamSize,
  striker,
  doubleTap: 0.26,
  playerDiameter: 1.22,
  contactBraking: 85,
  step: 1 / 120,
  seconds: 90,
  limit: 5,
  half: pitch.halfLength,
  width: pitch.halfWidth,
  post: pitch.goalHalfWidth,
  bar: pitch.crossbar,
  radius: 0.29,
  slideTime: 0.6,
  pokeTime: 0.29,
  jog: 4.0,
  keeperRecoverySpeed: 9.8,
  skillRecovery: 1.15,
  wallRange: 22,
  wallDistance: 6,
  throwDelay: 1.1,
  throwHeight: 2.65,
  throwRecovery: 0.36,
  freeKickDelay: 1.55,
  celebration: 1.55,
  clearance: 3,
  benchZ: pitch.benchZ,
  firstFoul: 5,
  repeatFoul: 10,
  chargeSeconds: 1,
  shotRamp: 0.9,
  tapSeconds: 0.18,
  passSeconds: 1,
  shortRun: 3,
  longRun: 11,
  finishRange: 18,
  closeDownSpeed: 8.4,
} as const;
export type Action = Skill | 'lob' | 'sprint' | 'shoot' | 'pass';
export type Team = 0 | 1;
export type Point = { x: number; z: number };
export type Player = Point & {
  role: Role;
  lane: number;
  run: Point;
  mark: number;
  id: number;
  side: Team;
  keeper: boolean;
  vx: number;
  vz: number;
  yaw: number;
  stride: number;
  kick: number;
  wallTime?: number;
  throwTime?: number;
  challengeTime: number;
  sliding: boolean;
  followThrough: number;
  fouls: number;
  out: number;
  bench: 'leaving' | 'seated' | 'returning' | null;
  stun: number;
  immune: number;
  boost?: Status;
  affliction?: Status;
  frozen: number;
  dive: number;
  diveSide: number;
  diveHeight: number;
  gloves: number;
};
type Flight = {
  item?: Item;
  pierced?: number;
  meg?: { marker: number; cleared: boolean };
  through?: boolean;
  startY?: number;
  rise?: number;
  bendX?: number;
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
type PassKey = 'pass' | 'lob';
type Exchange = {
  kind: PassKey;
  runner: number;
  receiver: number;
  origin: Point;
  yaw: number;
  expires: number;
  destination?: Point;
};
export type Match = {
  frenzy: ReturnType<typeof frenzy>;
  opponentStyle: 'Possession' | 'Counter' | 'High press';
  formation: Formation;
  tactic: Tactic;
  buildUp: number;
  rethink: number;
  players: Player[];
  ratings: Ratings;
  roll: number[];
  seed: number;
  time: number;
  matchSeconds: number;
  remaining: number;
  corner: Corner | null;
  attempt: Attempt | null;
  finish: Attempt | null;
  phase: 'kickoff' | 'throwIn' | 'corner' | 'penalty' | 'freeKick' | 'play' | 'goal' | 'over';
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
  skill: Footwork | null;
  skillCooldown: number;
  sprint: boolean;
  stamina: number;
  exhausted: boolean;
  passHold: { kind: PassKey; seconds: number; x: number; z: number } | null;
  openPass?: boolean;
  exchange: Exchange | null;
  queuedPass?: { receiver: number; kind: PassKey; x: number; z: number; weight?: number };
  net?: { age: number; height: number; speed: number };
  wall?: { id: number; from: Point; to: Point }[];
  shotYaw: number;
  charging: boolean;
  charge: number;
  chargeTime: number;
  equipped: Shot;
  difficulty: Level;
  tackle: number;
  cut: number;
  locked: number;
  decision: number;
  pickup: number;
  message: string;
  notice: number;
  event: number;
  goals: number;
};
export const bindings: Record<string, Action> = {
  ShiftLeft: 'sprint',
  ShiftRight: 'sprint',
  KeyF: 'stepOver',
  KeyG: 'feint',
  KeyT: 'nutmeg',
  KeyR: 'roll',
  KeyS: 'pass',
  KeyA: 'lob',
  KeyD: 'shoot',
};
const { step: dt, half, width, post, radius } = rules;
const clamp = (x: number, limit: number) => Math.max(-limit, Math.min(limit, x));
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const dir = (s: Team) => (s === 0 ? 1 : -1);
const opposite = (s: Team): Team => (s === 0 ? 1 : 0);
const team = (id: number): Team => (id < teamSize ? 0 : 1);
const tick = (n: number) => Math.max(0, n - dt);
const nextSeed = (seed: number) => (Math.imul(seed, 1664525) + 1013904223) >>> 0;
function random(g: Match) {
  g.seed = nextSeed(g.seed);
  return g.seed / 4294967296;
}
function lineup(side: Team, formation: Formation) {
  const blue = shape(formation),
    red = shape('2-2-2');
  return Array.from({ length: 2 * teamSize }, (_, i): Player => {
    const slot = i % teamSize,
      s = team(i),
      { kickoff, lane, role } = (s ? red : blue)[slot],
      centre = slot === striker;
    return {
      id: i,
      side: s,
      role,
      lane,
      run: { x: 0, z: 0 },
      mark: -1,
      keeper: slot === 0,
      x: dir(s) * (centre ? (side === s ? -0.86 : -7.5) : kickoff),
      z: centre ? (side === s ? 0 : 3.7) : lane,
      vx: 0,
      vz: 0,
      stride: 0,
      yaw: dir(s) * (slot ? 1.12 : Math.PI / 2),
      kick: 0,
      challengeTime: 0,
      sliding: false,
      followThrough: 0,
      fouls: 0,
      out: 0,
      bench: null,
      stun: 0,
      frozen: 0, immune: 0,
      dive: 0,
      diveSide: 1,
      diveHeight: 0,
      gloves: 0,
    };
  });
}
export function start(
  seed = 1,
  equipped: Shot = 'Normal',
  ratings: Ratings = baseline,
  formation: Formation = '2-2-2',
): Match {
  return {
    formation,
    frenzy: frenzy(seed),
    opponentStyle: (['Counter', 'Possession', 'High press'] as const)[(seed >>> 0) % 3],
    tactic: 'Balance',
    buildUp: 0,
    rethink: 0,
    players: lineup(0, formation),
    ratings: { ...ratings },
    roll: [0, 0, 0, 1],
    seed,
    corner: null,
    attempt: null,
    finish: null,
    phase: 'kickoff',
    score: [0, 0],
    time: 0,
    matchSeconds: rules.seconds,
    remaining: rules.seconds,
    delay: 0,
    kickoff: 0,
    ball: { x: 0, y: radius, z: 0, vx: 0, vz: 0, vy: 0 },
    flight: null,
    last: striker,
    owner: striker,
    target: -1,
    selected: striker,
    possession: 0,
    skill: null,
    skillCooldown: 0,
    sprint: false,
    stamina: 1,
    exhausted: false,
    charge: 0,
    chargeTime: 0,
    passHold: null,
    openPass: false,
    exchange: null,
    shotYaw: 0,
    charging: false,
    equipped,
    difficulty: 'Medium',
    tackle: 0,
    cut: 0,
    locked: 0,
    decision: 0.7,
    pickup: 0,
    message: '',
    notice: 0,
    event: 0,
    goals: 0,
  };
}
export function setTactic(g: Match, tactic: Tactic) {
  g.tactic = tactic;
  g.rethink = 0;
}
export function setFormation(g: Match, name: Formation) {
  if (g.formation !== name) g.buildUp = 0;
  g.formation = name;
  const slots = lineup(g.kickoff, name);
  for (const p of g.players) {
    if (p.side) continue;
    const next = slots[p.id];
    p.role = next.role;
    p.lane = next.lane;
    if (g.phase === 'kickoff' && !p.bench && p.id !== g.owner) {
      p.x = next.x;
      p.z = next.z;
    }
  }
  if (g.phase === 'corner' && g.corner) {
    startCorner(g, team(g.owner), g.corner.wing);
    return;
  }
  g.rethink = 0;
}
function restart(g: Match) {
  g.frenzy.effects = [];
  const players = lineup(g.kickoff, g.formation);
  g.rethink = 0;
  for (const p of players) {
    p.immune = g.players[p.id].immune;
    p.fouls = g.players[p.id].fouls;
    if (g.players[p.id].bench) players[p.id] = g.players[p.id];
  }
  const starter = (s: Team) => {
    const first = s * teamSize;
    let id = first + striker;
    while (players[id].bench) id--;
    return id;
  };
  const id = starter(g.kickoff);
  if (!players[id].keeper) {
    players[id].x = -dir(g.kickoff) * 0.86;
    players[id].z = 0;
  }
  Object.assign(g, {
    corner: null,
    attempt: null,
    finish: null,
    phase: 'kickoff',
    buildUp: 0,
    players,
    owner: id,
    last: id,
    target: -1,
    flight: null,
    selected: starter(0),
    possession: 0,
    notice: 0,
    charge: 0,
    chargeTime: 0,
    passHold: null,
    openPass: false,
    exchange: null,
    shotYaw: 0,
    charging: false,
    cut: 0,
    skill: null,
    skillCooldown: 0,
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
  return g.frenzy.timers[0][2] > 0 ? 'Normal' : g.equipped;
}
function nearest(g: Match, s: Team, to: Point, skip = -1) {
  let best = Infinity,
    id = teamSize * s;
  for (const p of g.players) {
    if (p.bench || p.keeper || p.side !== s || p.id === skip) continue;
    const d = dist(p, to) + (p.stun + p.frozen) * 6;
    if (d < best) {
      best = d;
      id = p.id;
    }
  }
  return id;
}
function control(g: Match, id: number) {
  g.openPass = false;
  g.corner = null;
  g.attempt = null;
  g.skill = null;
  if (g.players[id].keeper && (team(g.last) === team(id) || !inBox(team(id), g.ball)))
    g.players[id].gloves = 0;
  g.buildUp =
    g.target === id && team(g.last) === team(id) && g.flight && g.flight.kind !== 'shot' ? g.buildUp + 1 : 0;
  g.flight = null;
  g.owner = g.last = id;
  g.target = -1;
  g.possession = 0;
  g.rethink = 0;
  g.decision = 0.32 + random(g) * 0.32;
  // Start winding up on receiving in shooting range. A challenge can interrupt the run.
  const receiver = g.players[id];
  if (receiver.side && !receiver.keeper && receiver.x < rules.finishRange - half && g.difficulty !== 'Easy')
    g.decision = g.difficulty === 'Hard' ? 0.88 + random(g) * 0.12 : 0.52 + random(g) * 0.38;
  if (g.exchange?.receiver !== id && g.queuedPass?.receiver !== id) stopKick(g);
  g.cut = 0;
  g.pickup = 0;
  const p = g.players[id];
  p.challengeTime = 0;
  g.selected = p.side === 0 ? id : nearest(g, 0, p);
  g.locked = 0.45;
  g.ball.y = radius;
  g.ball.vx = g.ball.vz = g.ball.vy = 0;
}
function aim(p: Player, x: number, z: number) {
  const length = Math.hypot(x, z);
  return length > 0.1 ? { x: x / length, z: z / length } : { x: Math.sin(p.yaw), z: Math.cos(p.yaw) };
}
function passRange(lob: boolean, weight: number) {
  return (lob ? 17 : 12) + weight * (lob ? 58 : 52);
}
export function passTarget(g: Match, p: Player, x: number, z: number, _lob: boolean) {
  const heading = aim(p, x, z);
  let best = -1;
  let bestSector = Infinity;
  let nearestDistance = Infinity;
  for (const q of g.players) {
    if (q === p || q.side !== p.side || q.bench || q.challengeTime || q.frozen || q.stun) continue;
    const distance = dist(p, q);
    const alignment = ((q.x - p.x) * heading.x + (q.z - p.z) * heading.z) / Math.max(distance, 0.01);
    if (q.keeper && (Math.hypot(x, z) < 0.1 || alignment < 0.93)) continue;
    // Group similar bearings so a tiny angle difference cannot skip a nearby teammate.
    const angle = Math.acos(Math.max(-1, Math.min(1, alignment)));
    const sector = Math.floor(angle / (Math.PI / 12));
    if (sector < bestSector || (sector === bestSector && distance < nearestDistance)) {
      bestSector = sector;
      nearestDistance = distance;
      best = q.id;
    }
  }
  return best;
}
function kick(g: Match, p: Player, flight: Flight, target = -1) {
  if (flight.kind === 'shot' && g.wall) {
    // Hold the line until the shot has travelled past it.
    for (const { id } of g.wall) g.players[id].wallTime = 0.3;
  }
  g.wall = undefined;
  if (g.phase !== 'corner') g.corner = null;
  g.attempt = null;
  g.phase = 'play';
  g.owner = -1;
  g.skill = null;
  g.last = p.id;
  if (p.keeper && g.ball.y > radius) flight.startY = g.ball.y;
  p.gloves = 0;
  g.flight = flight;
  g.openPass = target < 0 && flight.kind !== 'shot';
  if (p.keeper && !p.side && target < 0) g.selected = nearest(g, 0, flight.end);
  g.rethink = 0;
  g.target = target;
  g.pickup = 0.2;
  stopKick(g);
  p.kick = 0.32;
  p.yaw = Math.atan2(flight.end.x - p.x, flight.end.z - p.z);
  if (target >= 0 && p.side === 0) g.selected = target;
  if (p.side === 1 && target >= 0 && !g.locked) g.selected = nearest(g, 0, flight.end);
  if (g.corner && flight.kind === 'lob' && target >= 0 && (flight.rise ?? 0) >= 1.4) {
    const marker = g.players.find(q => q.mark === target && q.side !== p.side && !q.bench && !q.keeper);
    if (marker) {
      // A marker can jump early or late. A timed manual jump corrects that read.
      const error = (random(g) - 0.5) * 0.29;
      g.corner.challenge = { id: marker.id, kind: 'Header', contact: g.time + flight.duration * rules.headerFraction + error, aim: 0 };
      if (!marker.side) {
        g.selected = marker.id;
        g.locked = flight.duration;
      }
    }
  }
  g.event++;
}
type Pass = {
  lob: boolean;
  x?: number;
  z?: number;
  id?: number;
  through?: boolean;
  weight?: number;
  returnTo?: Point;
  meg?: number;
};
function pass(g: Match, { lob, x = 0, z = 0, id: receiver, through = false, weight, returnTo, meg }: Pass) {
  const p = g.players[g.owner],
    id = receiver ?? passTarget(g, p, x, z, lob),
    q = g.players[id];
  const direction = aim(p, x, z);
  const range = passRange(lob, weight ?? 0);
  const corner = g.phase === 'corner';
  const cross =
    lob && q && !q.keeper && (corner || (q.x * dir(p.side) > half - 20 && dist(q, p) > 5));
  const speed = lob ? 21 : through ? 28 : 32;
  let duration = 0.13 + (q ? dist(p, q) : range) / speed;
  let end: Point;
  if (!q) {
    end = { x: g.ball.x + direction.x * range, z: g.ball.z + direction.z * range };
  } else if (corner) {
    end = { x: q.x, z: q.z };
    through = false;
    if (lob) {
      // Bring the service behind the runner or lead them into the space ahead.
      end.x += aimSide(x) < 0 ? -0.93 : aimSide(x) > 0 ? 1.36 : 0;
      duration = Math.max(0.94, duration);
    }
  } else if (q.keeper || meg !== undefined) {
    end = { x: q.x, z: q.z };
    through = false;
  } else if (through) {
    const rating = p.side ? 50 : g.ratings.passing;
    end = returnTo ?? throughTarget(p, q, lob, rating, random(g) * 2 - 1, weight);
    // Give the runner time to turn and reach the lead pass.
    const meet = dist(q, end) / 7.8 + (rating - 70) * 0.003;
    duration = Math.max(0.16, 0.13 + dist(g.ball, end) / speed, meet);
    if (!p.side) notify(g, returnTo ? 'One-two!' : lob ? 'Lofted through ball' : 'Through ball');
  } else {
    end = {
      x: clamp(q.x + q.vx * duration * 0.5 + (lob ? 0.8 * dir(p.side) : 0), half - 1.6),
      z: clamp(q.z + q.vz * duration * 0.48, width - 0.8),
    };
  }
  kick(
    g,
    p,
    {
      start: { x: g.ball.x, z: g.ball.z },
      end,
      age: 0,
      duration,
      kind: lob ? 'lob' : 'pass',
      through,
      shot: 'Normal',
      lift: lob ? 2.95 : meg !== undefined ? 0 : 0.17,
      rise: cross ? (corner && x > 0.25 ? 0.94 : weight && weight > 0.15 ? 0.72 : 1.94) : 0,
      meg: meg !== undefined ? { marker: meg, cleared: false } : undefined,
      curve: 0,
      fooled: false,
      reaction: 0,
    },
    id,
  );
}

export function passPower(g: Match) {
  const seconds = g.passHold?.seconds ?? 0;
  const threshold = g.exchange?.destination ? 0 : rules.tapSeconds;
  return Math.max(0, Math.min(1, (seconds - threshold) / (rules.passSeconds - threshold)));
}

// Preview the same pass error without consuming randomness on every rendered frame.
export function passMarker(g: Match, x: number, z: number): Point | undefined {
  if (g.phase === 'throwIn' && attacking(g))
    return throwPlan(g, x, z, g.passHold?.kind === 'lob', passPower(g)).end;
  if (g.phase === 'corner' && !team(g.owner)) return cornerTarget(g, x, z);
  if (g.exchange?.destination) return g.exchange.destination;
  if (g.flight?.through && team(g.last) === 0) return g.flight.end;
  if (g.charging || g.owner !== g.selected || (!x && !z && !g.passHold)) return;
  if (g.phase !== 'play' && g.phase !== 'freeKick') return;
  const lob = g.passHold?.kind === 'lob';
  const p = g.players[g.owner];
  const weight = passPower(g);
  const q = g.players[passTarget(g, p, x, z, lob)];
  if (!q) {
    const direction = aim(p, x, z);
    return { x: g.ball.x + direction.x * passRange(lob, weight), z: g.ball.z + direction.z * passRange(lob, weight) };
  }
  if (q.keeper || !weight) return q;
  return throughTarget(p, q, lob, g.ratings.passing, nextSeed(g.seed) / 2147483648 - 1, weight);
}

function updateRun(g: Match) {
  const exchange = g.exchange;
  if (!exchange) return;
  const length = rules.shortRun + (rules.longRun - rules.shortRun) * passPower(g);
  exchange.destination = {
    x: clamp(exchange.origin.x + Math.sin(exchange.yaw) * length, half - 1.2),
    z: clamp(exchange.origin.z + Math.cos(exchange.yaw) * length, width - 1),
  };
}

function tryReturn(g: Match) {
  const e = g.exchange;
  if (!e?.destination || g.passHold || g.owner !== e.receiver) return;
  const runner = g.players[e.runner];
  if (runner.bench || runner.stun || runner.frozen) {
    stopKick(g);
    return;
  }
  pass(g, { lob: e.kind === 'lob', id: e.runner, through: true, returnTo: e.destination });
}

function stopKick(g: Match) {
  g.queuedPass = undefined;
  g.exchange = null;
  g.passHold = null;
  g.charging = false;
  g.chargeTime = g.charge = 0;
}

// The last quarter is deliberately short. A sample exactly on the peak is a full shot.
export function setShotTime(g: Match, seconds: number) {
  if (!g.charging) return;
  g.chargeTime = Math.max(0, seconds);
  g.charge = shotCharge(g.chargeTime);
}
function shotCharge(seconds: number) {
  const cycle = seconds / rules.chargeSeconds;
  const t = cycle > 0.5 && Math.abs(cycle - Math.round(cycle)) < 1e-8 ? 1 : cycle % 1;
  return t <= rules.shotRamp
    ? (0.75 * t) / rules.shotRamp
    : 0.75 + (0.25 * (t - rules.shotRamp)) / (1 - rules.shotRamp);
}

export function setHoldTime(g: Match, seconds: number) {
  if (g.charging) setShotTime(g, seconds);
  if (g.passHold) {
    g.passHold.seconds = seconds;
    if (g.exchange) updateRun(g);
  }
}

function aimSide(x: number) {
  return Math.abs(x) > 0.25 ? Math.sign(x) : 0;
}

export function shotDirection(x: number, z: number) {
  return {
    side: aimSide(x),
    height: z < -0.25 ? 'Loft' : z > 0.25 ? 'Ground' : 'Drive',
  };
}

// Facing sets the initial line. Assist forward shots toward the goal mouth.
// Facing away from goal still lets the player strike a clearance into the boards.
export function shotTarget(g: Match, x: number): Point {
  const p = g.players[g.selected],
    b = g.ball;
  const yaw = g.charging ? g.shotYaw : p.yaw;
  const dx = Math.sin(yaw),
    dz = Math.cos(yaw);
  if (dx < 0.1) {
    const toEnd = (half - Math.sign(dx) * b.x) / Math.abs(dx);
    const toSide = (width - Math.sign(dz) * b.z) / Math.abs(dz);
    const distance = Math.min(toEnd, toSide);
    return { x: b.x + dx * distance, z: b.z + dz * distance };
  }
  const facing = Math.abs(dz) > 0.12 ? Math.sign(dz) : p.z >= 0 ? -1 : 1;
  const side = aimSide(x) || facing;
  return { x: half, z: side * (post - 0.52) * (0.65 + 0.35 * g.charge) };
}

// The preview reads the same flight as the kick without consuming any random numbers.
export function shotPlan(g: Match, x: number, z: number, shot = power(g)): Flight {
  return strikeFlight(g, shotTarget(g, x), shot, g.charge, x, z);
}
// Level 50 preserves the original speeds. Orange always uses baseline.
function shotMultiplier(g: Match, side: Team) {
  return side ? 1 : 1 + (g.ratings.shotPower - 50) * 0.003;
}

function runMultiplier(g: Match, p: Player, sprint: boolean) {
  return p.side ? 1 : 1 + (g.ratings.pace - 50) * (sprint ? 0.025 / 8.4 : 0.0015);
}

function strikeFlight(
  g: Match,
  end: Point,
  shot: Shot,
  c: number,
  x: number,
  z: number,
  computer = false,
): Flight {
  const b = g.ball;
  const travel = dist(b, end);
  const { side, height } = shotDirection(x, z);
  const ground = shot === 'Shadow' || (height === 'Ground' && shot !== 'Drop');
  const loft = height === 'Loft';
  const speed =
    (20 + c * 16) * shotMultiplier(g, computer ? 1 : 0) * (shot === 'Fire' ? 1.5 : shot === 'Drop' ? 0.78 : shot === 'Thunder' ? 1.16 : 1);
  const bend = shot === 'Banana' ? 2.7 + c * 1.65 : shot === 'Thunder' ? 1.25 + c : 2.8 * c ** 1.6;
  // For clearances, rotate curl into the shooter's local left/right axis.
  const clearance = !computer && end.x !== half;
  const yaw = g.players[g.selected].yaw;
  const offset =
    -(side || Math.sign(end.z)) * Math.min((clearance || computer ? travel : half - b.x) * 0.32, bend);
  const curve = clearance ? offset * Math.sin(yaw) : offset;
  const bendX = clearance ? -offset * Math.cos(yaw) : 0;
  const lift = ground
    ? 0
    : shot === 'Drop'
      ? 3.65
      : loft
        ? 1.45 + c
        : shot === 'Thunder'
          ? 1.6
          : 0.55 + 0.5 * c;
  const baseRise = loft ? 1.2 : 0.36;
  const rise = ground ? 0 : baseRise + (rules.bar - radius - 0.46 - baseRise) * c;
  return {
    kind: 'shot',
    shot,
    start: { x: b.x, z: b.z },
    end,
    age: 0,
    duration: Math.max(0.16, travel / speed),
    curve,
    bendX,
    lift,
    rise,
    fooled: false,
    reaction: 0,
  };
}

function shoot(g: Match, { x = 0, z = 0, corner }: { x?: number; z?: number; corner?: number } = {}) {
  const p = g.players[g.owner];
  let flight: Flight;
  if (p.side === 1) {
    const level = g.difficulty;
    const shot =
      level === 'Easy' || g.frenzy.timers[1][2] > 0 ? 'Normal' : opponentPower(level, random(g), 'football');
    // Release by the first peak. A rushed finish uses the time actually available.
    const limit =
      level === 'Hard' ? 0.94 + random(g) * 0.06 : level === 'Medium' ? 0.63 + random(g) * 0.29 : 0;
    const charge = shotCharge(Math.min(g.possession, limit));
    const aim = corner ?? (random(g) > 0.5 ? -1 : 1) * (1.5 + random(g) * (post - 2));
    const error = (Math.max(0, half + g.ball.x - 11) * 0.185 + 0.8) * (1 - 0.8 * charge);
    const end = { x: -half, z: aim + (random(g) * 2 - 1) * error };
    flight = strikeFlight(g, end, shot, charge, 0, 0, true);
  } else {
    flight = shotPlan(g, x, z);
    const range = dist(g.ball, flight.end);
    const error =
      (0.19 + Math.max(0, range - 11) * 0.09) * (1 - (g.ratings.finishing - 50) * 0.012) * (1 - g.charge);
    if (flight.end.x === half) flight.end.z += (random(g) * 2 - 1) * error;
  }
  const { shot } = flight;
  if (shot !== 'Normal') {
    g.frenzy.timers[p.side][2] = rechargeSeconds[2];
    if (!p.side) g.equipped = 'Normal';
    if (shot === 'Frost') {
      const rivals = g.players
        .filter((q) => q.side !== p.side && !q.keeper && !q.bench)
        .sort((a, b) => dist(a, p) - dist(b, p));
      if (rivals.length) affect(rivals[Math.floor(random(g) * Math.min(2, rivals.length))], 'Frozen Pass', 1);
    }
  }
  flight.fooled = shot === 'Magic' && random(g) < 0.75;
  // Reading a curling ball takes longer than following a straight strike.
  flight.reaction =
    0.08 + random(g) * 0.16 + Math.min(0.14, Math.abs(flight.curve) * 0.05) + (g.remaining <= 0 ? 0.19 : 0);
  kick(g, p, flight);
  if (shot !== 'Normal') notify(g, shot + ' shot');
}

export function trajectory(f: Flight, t: number) {
  const u = Math.min(1, Math.max(0, t / f.duration));
  // Bend around the defender early, then straighten into the chosen corner.
  if (f.item === 'Tornado') {
    return {
      x: f.start.x + (f.end.x - f.start.x) * u,
      z: f.start.z + (f.end.z - f.start.z) * u + f.curve * Math.sin(4 * Math.PI * u) * Math.sin(Math.PI * u),
      y: radius + 4 * f.lift * u * (1 - u) + (f.rise ?? 0) * u,
    };
  }
  const bend = f.shot === 'Thunder' ? Math.sin(2 * Math.PI * u) : Math.sin(Math.PI * u) * (1 - u) * 1.72;
  return {
    x: f.start.x + (f.end.x - f.start.x) * u + (f.bendX ?? 0) * bend,
    z: f.start.z + (f.end.z - f.start.z) * u + f.curve * bend,
    y: radius + ((f.startY ?? radius) - radius) * (1 - u) + 4 * f.lift * u * (1 - u) + (f.rise ?? 0) * u,
  };
}
function steal(g: Match, p: Player, q: Player) {
  q.stun = 0.57;
  q.vx = q.vz = 0;
  q.challengeTime = 0;
  control(g, p.id);
  notify(g, p.side ? 'Intercepted' : 'Ball won!');
}
export function canUseSkill(g: Match) {
  const p = g.players[g.owner];
  return (
    (g.phase === 'play' || g.phase === 'kickoff') &&
    !!p &&
    p.id === g.selected &&
    !p.side &&
    !p.keeper &&
    !p.stun &&
    !p.frozen &&
    !p.bench &&
    !p.challengeTime &&
    !p.followThrough &&
    !g.charging &&
    !g.passHold &&
    !g.exchange?.destination &&
    !g.skillCooldown &&
    dist(p, g.ball) <= 2.1
  );
}

function useSkill(g: Match, kind: Skill, x: number, z: number) {
  if (!canUseSkill(g)) return;
  const p = g.players[g.owner];
  if (g.phase === 'kickoff') {
    g.phase = 'play';
    p.yaw = Math.PI / 2;
  }
  g.exchange = null;
  if (kind === 'nutmeg') {
    const lane = nutmegLane(g, p, x, z);
    pass(g, { lob: false, x, z, id: lane?.receiver, meg: lane?.marker });
    if (lane) g.skillCooldown = rules.skillRecovery;
    return;
  }
  g.cut = p.kick = 0;
  g.skill = beginMove(g, p, kind, x, z);
  g.skillCooldown = rules.skillRecovery;
  notify(g, skillNames[kind]);
}

export function useItem(g: Match, slot: number, side: Team = 0, x = 0, z = 0) {
  const state = g.frenzy;
  const item = state.slots[side][slot];
  if (!item || !available(g, side, item)) return false;
  const kind = items[item][1];
  const actor = g.players[side ? nearest(g, 1, g.ball) : g.selected];
  const carrier = g.players[g.owner];
  if (kind === 'Throw') {
    if (actor.bench || actor.keeper || actor.frozen || actor.stun) return false;
    throwItem(g, actor, item, x, z);
  } else {
    if (carrier.stun || carrier.challengeTime || (!side && (g.charging || g.passHold || g.skill))) return false;
    if (kind === 'Boost') {
      if (carrier.boost) return false;
      const duration = item === 'Magnet' ? 5 : 3;
      carrier.boost = { item, duration, left: duration };
      if (!side && item === 'Momo') {
        g.stamina = 1;
        g.exhausted = false;
      }
    } else if (kind === 'Pass') {
      const id = side ? choosePass(g, carrier)?.id : passTarget(g, carrier, x, z, item === 'Kite');
      if (id === undefined || id < 0) return false;
      pass(g, { id, lob: item === 'Kite', x, z });
      if (g.flight) {
        g.flight.item = item;
        if (item === 'Kite') g.flight.lift = 4.5;
      }
    } else {
      const end = { x: dir(side) * half, z: (Math.sign(z) || (carrier.z > 0 ? -1 : 1)) * (post - 0.8) };
      const shot = item === 'Fireball' ? 'Fire' : item === 'Illusion' ? 'Magic' : 'Thunder';
      const f = strikeFlight(g, end, shot, 0.87, x, 0, !!side);
      f.item = item;
      f.fooled = item === 'Illusion';
      f.reaction = 0.18;
      kick(g, carrier, f);
    }
  }
  state.timers[side][slot] = rechargeSeconds[slot];
  if (side) state.think = 1.5;
  notify(g, (side ? 'Orange · ' : '') + item);
  return true;
}

function computerItems(g: Match) {
  const state = g.frenzy;
  if (state.think > 0 || g.owner < 0 || g.difficulty === 'Easy' || g.possession < 0.22) return;
  state.think = g.difficulty === 'Hard' ? 0.32 : 0.72;
  const carrier = g.players[g.owner];
  const pressure = dist(carrier, g.players[nearest(g, 0, carrier)]);
  for (const [index, item] of state.slots[1].entries()) {
    if (!available(g, 1, item)) continue;
    const kind = items[item][1];
    if (kind === 'Shot' && (half + carrier.x > 21 || Math.abs(carrier.z) > 12)) continue;
    if (kind === 'Throw' && (carrier.x < -10 || g.possession < 0.35)) continue;
    if (kind === 'Pass' && (pressure > 6 || half + carrier.x < 14)) continue;
    if (kind === 'Boost' && carrier.boost) continue;
    if (useItem(g, index, 1)) break;
  }
}

export function press(g: Match, a: Action, x = 0, z = 0) {
  if (g.phase === 'over' || g.phase === 'goal' || (g.phase === 'kickoff' && g.kickoff === 1)) return;
  if (g.phase === 'freeKick') {
    if (!attacking(g) || a === 'sprint' || (g.wall && g.delay)) return;
    turnTaker(g, x, z);
  }
  if (g.phase === 'penalty' && (!attacking(g) || a !== 'shoot')) return;
  if ((g.phase === 'corner' || g.phase === 'throwIn') && (!attacking(g) || (a !== 'pass' && a !== 'lob'))) return;
  if (a === 'shoot' && g.corner?.challenge && g.flight && !attacking(g)) {
    const jump = g.corner.challenge;
    const contact = g.time + g.flight.duration * rules.headerFraction - g.flight.age;
    const remaining = contact - g.time;
    if (jump.id === g.selected && remaining >= -0.04 && remaining <= rules.headerWindow) {
      g.corner.timed = true;
      jump.contact = contact;
      jump.aim = z;
    }
    return;
  }
  if (a === 'shoot' && g.flight && g.target === g.selected && attacking(g)) {
    stopKick(g);
    prepareFinish(g, x, radius);
    return;
  }
  if (a === 'sprint') {
    g.sprint = true;
    return;
  }
  if (g.charging || g.passHold) return;
  if (g.exchange?.destination) return;
  if (a !== 'shoot' && a !== 'pass' && a !== 'lob') return useSkill(g, a, x, z);
  if ((a === 'pass' || a === 'lob') && g.owner < 0 && g.exchange?.kind === a && g.time <= g.exchange.expires) {
    g.passHold = { kind: a, seconds: 0, x, z };
    updateRun(g);
    return;
  }
  g.exchange = null;
  if (g.phase === 'kickoff') {
    g.phase = 'play';
    g.players[g.owner].yaw = Math.PI / 2;
  }
  if (g.owner >= 0 && team(g.owner) === 0) {
    if (a === 'shoot') {
      if (g.players[g.owner].keeper && g.phase !== 'freeKick') return;
      g.shotYaw = g.players[g.owner].yaw;
      g.charging = true;
    } else g.passHold = { kind: a, seconds: 0, x, z };
    return;
  }
  if (attacking(g)) {
    if (g.flight && g.target >= 0 && !g.attempt && (a === 'pass' || a === 'lob')) {
      g.queuedPass = { receiver: g.target, kind: a, x, z };
      g.passHold = { kind: a, seconds: 0, x, z };
    }
    return;
  }
  if (a === 'pass') {
    const next = nearest(g, 0, g.ball, g.selected);
    if (!g.players[next].keeper) g.selected = next;
    g.rethink = 0;
    g.locked = 1.8;
  } else if (!g.tackle) {
    const p = g.players[g.selected];
    if (p.stun || p.keeper || p.bench || p.frozen || p.challengeTime) return;
    if (a === 'shoot' && dist(p, g.ball) > 2.5) return;
    beginChallenge(g, p, g.ball, a === 'lob');
    g.locked = p.challengeTime;
    g.tackle = p.sliding ? 1.05 : 0.54;
  }
}
export function release(g: Match, a: Action, z = g.passHold?.z ?? 0, cancel = false, x = g.passHold?.x ?? 0) {
  if (g.passHold?.kind === a) {
    const weight = passPower(g);
    g.passHold = null;
    if (cancel) return stopKick(g);
    if (g.exchange) return tryReturn(g);
    if (g.queuedPass && g.owner < 0) {
      Object.assign(g.queuedPass, { x, z, weight });
      return;
    }
    const p = g.players[g.owner];
    if (g.phase === 'throwIn' && p && !p.side) return throwBall(g, x, z, a === 'lob', weight);
    if (g.phase === 'corner' && p && !p.side) {
      const q = cornerTarget(g, x, z);
      if (q) pass(g, { lob: a === 'lob', x, z, weight, id: q.id });
      else shoot(g);
      return;
    }
    if (!p || p.side || (g.phase !== 'play' && g.phase !== 'freeKick')) return;
    const yaw = p.yaw;
    pass(g, { x, z, lob: a === 'lob', through: weight > 0, weight });
    if (!weight && !p.keeper && g.target > 0) {
      g.exchange = {
        kind: a,
        runner: p.id,
        receiver: g.target,
        origin: { x: p.x, z: p.z },
        yaw,
        expires: g.time + rules.doubleTap,
      };
    }
    return;
  }
  if (a === 'sprint') g.sprint = false;
  if (a === 'shoot' && g.charging) {
    if (
      !cancel &&
      g.owner === g.selected &&
      (g.phase === 'play' || g.phase === 'freeKick' || g.phase === 'penalty')
    )
      shoot(g, { x, z });
    stopKick(g);
  }
}
export function clearInput(g: Match) {
  g.attempt = null;
  g.sprint = false;
  stopKick(g);
}
// The leading foot reaches full extension early, glides, then retracts.
export function tacklePose(p: Player) {
  const remaining = p.challengeTime || p.followThrough;
  if (!remaining) return 0;
  if (!p.sliding) return Math.sin((Math.PI * remaining) / rules.pokeTime);
  const t = Math.min(1, (rules.slideTime - remaining) / 0.13, remaining / 0.22);
  return t * t * (3 - 2 * t);
}

function beginChallenge(g: Match, p: Player, ball: Point, sliding: boolean) {
  p.yaw = Math.atan2(ball.x - p.x, ball.z - p.z);
  p.kick = 0;
  p.sliding = sliding;
  p.challengeTime = sliding ? rules.slideTime : rules.pokeTime;
  // Commit to the ball line. The slide carries approach speed onto the turf.
  const extra = p.side ? 0 : (g.ratings.slideDistance - 50) * 0.03;
  const launch = sliding ? 11.6 + extra + Math.min(2, Math.hypot(p.vx, p.vz) * 0.24) : 5.8;
  p.vx = launch * Math.sin(p.yaw);
  p.vz = launch * Math.cos(p.yaw);
}

function planRun(p: Player, x: number, z: number, speed: number) {
  if (p.frozen) {
    p.vx = p.vz = 0;
    return;
  }
  if (p.stun) speed = 0;
  if (p.challengeTime || p.followThrough) {
    const friction = p.sliding ? 18 : 23;
    const remaining = Math.max(0, Math.hypot(p.vx, p.vz) - friction * dt);
    p.vx = Math.sin(p.yaw) * remaining;
    p.vz = Math.cos(p.yaw) * remaining;
    return;
  }
  const curse = p.affliction?.item;
  if (curse === 'Slow' || curse === 'Blizzard') speed *= 0.45;
  if (curse === 'Reverse') { x = -x; z = -z; }
  if (p.boost?.item === 'Rocket') speed *= 2;
  if (p.boost?.item === 'Momo') speed *= 1.4;
  const scale = speed / Math.max(1, Math.hypot(x, z));
  const acceleration = curse === 'Ice' ? 4 : 48;
  p.vx += clamp(x * scale - p.vx, dt * acceleration);
  p.vz += clamp(z * scale - p.vz, dt * acceleration);
}

// Limit intended travel before resolving contacts so a wall cannot push a runner into another.
function constrain(p: Player, dt: number) {
  p.vx = (clamp(p.x + p.vx * dt, half - 0.52) - p.x) / dt;
  p.vz = (clamp(p.z + p.vz * dt, width - 0.38) - p.z) / dt;
}

function movePlayer(p: Player, runsForward: boolean) {
  p.x += p.vx * dt;
  p.z += p.vz * dt;
  const moving = Math.hypot(p.vx, p.vz);
  if (runsForward && p.kick <= 0.055 && !p.challengeTime && !p.followThrough && moving > 0.35) {
    const diff = Math.atan2(p.vx, p.vz) - p.yaw;
    p.yaw += clamp(Math.atan2(Math.sin(diff), Math.cos(diff)), dt * 13);
  }
  if (!p.challengeTime && !p.followThrough) p.stride += moving * dt * 3.8;
}
function lookAt(p: Player, point: Point) {
  const angle = Math.atan2(point.x - p.x, point.z - p.z) - p.yaw;
  p.yaw += clamp(Math.atan2(Math.sin(angle), Math.cos(angle)), dt * 13);
}
function recovering(g: Match, p: Player) {
  if (g.owner === p.id || g.target === p.id || p.dive) return false;
  if (g.flight?.kind === 'shot' && team(g.last) !== p.side && inBox(p.side, p) && dist(p, g.ball) < 9)
    return false;
  const dz = Math.max(0, Math.abs(p.z) - post);
  return Math.abs(p.x - dir(p.side) * keeperLine) > 0.75 || dz > 1.5;
}
function keeper(g: Match, p: Player) {
  const d = dir(p.side),
    f = g.flight;
  if (g.owner === p.id) {
    planRun(p, 0, 0, 0);
    return;
  }
  // Recover to the goal line at a sprint after releasing the ball or losing it.
  // Let a deliberate back-pass reach the keeper and still respond to nearby shots.
  const home = d * keeperLine;
  const cover = clamp(g.ball.z * 0.48, post - 0.88);
  if (recovering(g, p)) {
    const run = recoveryRun(g, p, home, cover, rules.playerDiameter);
    planRun(p, run.x, run.z, rules.keeperRecoverySpeed);
    return;
  }
  if (!p.dive || (f?.kind === 'shot' && (g.ball.x - p.x) * d > 0.75)) lookAt(p, g.ball);
  if (p.dive) {
    // Commit through contact, slide on the landing and regather before shuffling.
    const pose = divePose(p.dive);
    planRun(p, 0, p.diveSide, (1 - pose.land) * pose.reach * 5.65);
    return;
  }
  if (g.target === p.id && f) {
    planRun(p, (f.end.x - p.x) * 4, (f.end.z - p.z) * 4, 4.1);
    return;
  }
  let z = cover,
    speed = 4.1;
  if (f?.kind === 'shot' && p.side !== team(g.last)) {
    const left = f.duration - f.age;
    // A visible windup lets the home keeper react earlier to computer strikes.
    const read = p.side ? f.reaction : f.reaction * 0.48;
    if (f.age > read) {
      z = clamp(f.end.z * (f.fooled && left > 0.16 ? -1 : 1), post - 0.32);
      speed = p.side ? 6.65 : 7.5;
      const contactTime = f.duration * Math.min(1, Math.abs((p.x - f.start.x) / (f.end.x - f.start.x || d)));
      const contact = trajectory(f, contactTime);
      const gap = (f.fooled && left > 0.16 ? -contact.z : contact.z) - p.z;
      if (contactTime - f.age < 0.255 && Math.abs(gap) > 0.65 && f.end.x * d < p.x * d) {
        p.dive = diveDuration;
        p.diveSide = Math.sign(gap);
        p.diveHeight = Math.min(1, contact.y / rules.bar);
      }
    } else z = p.z;
  }
  planRun(p, (home - p.x) * 4, (z - p.z) * 4, speed);
}
function ai(g: Match, p: Player, chaser: number) {
  if (p.challengeTime || p.followThrough) {
    planRun(p, 0, 0, 0);
    return;
  }
  if (p.keeper) {
    keeper(g, p);
    return;
  }
  if (g.corner && g.flight) {
    // Stay with the assigned runner until first contact. The taker recovers.
    const spot = p.mark >= 0 ? cornerMark(p, g.players[p.mark], g.corner.wing) : p.run;
    if (p.mark >= 0 && p.id === g.corner.challenge?.id && g.flight.age > 0.2) {
      // Step across the runner only for a reachable service.
      const contact = trajectory(g.flight, g.flight.duration * rules.headerFraction);
      if (dist(p, contact) < 4) {
        spot.x += (contact.x - spot.x) * 0.6;
        spot.z += (contact.z - spot.z) * 0.6;
      }
    }
    planRun(p, (spot.x - p.x) * 4, (spot.z - p.z) * 4, p.id === g.corner.taker ? 8 : 5);
    if (p.id !== g.corner.taker && p.id !== g.attempt?.id) lookAt(p, g.ball);
    return;
  }
  const role = p.role;
  const b = g.ball;
  let x = 0,
    z = 0,
    speed = 4.55;
  if (p.id === g.owner) {
    const ahead = g.players[nearest(g, 0, p)];
    const gap = dist(ahead, p);
    const pressured = gap < 3.4;
    if (!p.frozen && !p.stun && g.decision <= 0) {
      const corner = openFinish(g, p, rules.finishRange);
      if (corner !== undefined) {
        shoot(g, { corner });
        return;
      }
      const range = dist(p, { x: -half, z: 0 });
      if (range < 11 || (range < 16 && pressured && lane(g, p, { x: -half, z: 0 }) > 1)) {
        shoot(g);
        return;
      }
      const option = choosePass(g, p);
      if (option) {
        pass(g, option);
        return;
      }
      g.decision = 0.24 + random(g) * 0.24;
    }
    x = p.run.x - p.x;
    z = p.run.z - p.z;
    speed = pressured ? 5.1 : 7.4;
  } else if (g.exchange?.destination && p.id === g.exchange.runner) {
    x = (g.exchange.destination.x - p.x) * 3;
    z = (g.exchange.destination.z - p.z) * 3;
    speed = 7.8;
  } else if (p.id === g.target && g.flight) {
    x = (g.flight.end.x - p.x) * 3;
    z = (g.flight.end.z - p.z) * 3;
    speed = g.flight.through ? 7.8 : 6.7;
  } else if (chaser === p.id) {
    if (g.charging && g.chargeTime <= rules.chargeSeconds + 0.6) {
      const spot = blockSpot(g, p);
      const dx = spot.x - p.x,
        dz = spot.z - p.z;
      if (Math.hypot(dx, dz) < 0.18) {
        p.yaw = Math.atan2(b.x - p.x, b.z - p.z);
        planRun(p, 0, 0, 0);
      } else planRun(p, dx * 2, dz * 2, rules.closeDownSpeed * runMultiplier(g, p, true));
      return;
    }
    // Close the lane ahead of a dribbler. The prediction is deliberately
    // short so a cut or a pass can still wrong-foot the defender.
    const carrier = g.players[g.owner];
    const looseTouch = carrier && dist(carrier, b) > 1.15;
    const highPress = p.side === 1 && g.opponentStyle === 'High press';
    const contain = carrier && !looseTouch && !highPress && dist(p, carrier) > 5;
    const lead = carrier && !looseTouch ? Math.min(0.48, dist(p, b) * 0.085) : 0;
    x = b.x + (carrier?.vx ?? 0) * lead - p.x;
    z = b.z + (carrier?.vz ?? 0) * lead - p.z;
    speed = role === 'defender' ? 7.15 : p.side === 1 ? 6.4 : 5.65;
    if (contain) {
      // Approach goal-side, showing the carrier towards the touchline.
      x += (p.side ? 1 : -1) * 1.6;
      z -= Math.sign(b.z) * 0.65;
    }
    if (looseTouch || highPress) speed = 7.7;
    // Poke a stalled ball out of a shoulder-to-shoulder jam.
    if (
      carrier &&
      (!carrier.keeper || !inBox(carrier.side, carrier)) &&
      !p.stun &&
      !p.frozen &&
      ((g.possession > 1.3 && Math.hypot(carrier.vx, carrier.vz) < 0.6) ||
        (role === 'defender' && g.possession > 0.35 && dist(carrier, b) > 0.9 && dist(p, carrier) > 1.65)) &&
      dist(p, b) < 1.9 &&
      !fromBehind(p, carrier)
    ) {
      beginChallenge(g, p, b, false);
    }
    // Occasionally commit to a long touch. A cut can beat this challenge.
    if (
      p.side &&
      carrier &&
      (!carrier.keeper || !inBox(carrier.side, carrier)) &&
      !p.challengeTime &&
      !p.stun &&
      !p.frozen &&
      dist(carrier, b) > 1.15 &&
      dist(p, b) < 2.5 &&
      !fromBehind(p, carrier) &&
      random(g) < dt * 2.4
    )
      beginChallenge(g, p, b, true);
  } else if (p.mark >= 0) {
    const spot = markSpot(p, g.players[p.mark]);
    x = (spot.x - p.x) * 2.4;
    z = (spot.z - p.z) * 2.4;
    speed = 8.35;
    if (Math.hypot(x, z) < 0.15) p.yaw = Math.atan2(b.x - p.x, b.z - p.z);
  } else {
    x = p.run.x - p.x;
    z = p.run.z - p.z;
    const tactic = p.side ? 'Balance' : g.tactic;
    const distance = Math.hypot(x, z);
    if (team(g.last) === p.side) {
      const push = tactic === 'Attack' || (tactic === 'Defend' && p.role === 'attacker' && p.run.x > 0);
      speed = push ? 7.9 : tactic === 'Defend' && x < 0 ? 6.8 : Math.min(5.6, 3.8 + distance * 0.09);
    } else speed = 6.3;
    if (Math.abs(x) + Math.abs(z) < 0.25) {
      x = z = 0;
      p.yaw = dir(p.side) * 1.16;
    }
  }
  planRun(p, x, z, speed * runMultiplier(g, p, speed >= 7));
}
function goal(g: Match, side: Team) {
  g.score[side]++;
  g.goals++;
  g.kickoff = opposite(side);
  g.corner = null;
  g.phase = (g.matchSeconds === rules.seconds && g.score[side] >= rules.limit) || g.remaining <= 0 ? 'over' : 'goal';
  g.delay = rules.celebration;
  g.flight = null;
  g.owner = -1;
  g.target = -1;
  g.notice = 0;
  g.net = { age: 0, height: g.ball.y, speed: Math.max(9, Math.min(40, Math.abs(g.ball.vx))) };
  g.ball.x = dir(side) * half;
  clearInput(g);
}
// A dribbler's heavy touch, an incoming pass and a shot all use the same gloves.
function saveBall(g: Match, p: Player) {
  const b = g.ball;
  const result = keeperContact(p, b);
  if (!result) return false;
  if (!p.dive) {
    p.gloves = 0.28;
    p.diveHeight = b.y / rules.bar;
  }
  if (result === 'catch') {
    control(g, p.id);
    b.y = p.diveHeight * rules.bar;
    notify(g, 'Save!');
  } else {
    deflect(p, b);
    stopKick(g);
    g.skill = null;
    g.flight = null;
    g.last = p.id;
    g.owner = g.target = -1;
    g.rethink = 0;
    g.corner = g.attempt = null;
    g.pickup = Math.max(0.26, p.dive);
    notify(g, 'Parried!');
  }
  return true;
}

function throughLegs(g: Match, p: Player, meg: NonNullable<Flight['meg']>) {
  if (meg.cleared) return true;
  const b = g.ball;
  const speed = Math.hypot(b.vx, b.vz);
  if (!speed || b.y > radius + 0.03) return false;
  const dx = p.x - b.x,
    dz = p.z - b.z;
  const gap = Math.abs(dx * b.vz - dz * b.vx) / speed;
  const along = (dx * b.vx + dz * b.vz) / speed;
  if (gap > 0.54 || along < -0.4) return false;
  if (along <= 0.08) {
    meg.cleared = true;
    notify(g, 'Nutmeg!');
  }
  return true;
}

function startThrow(g: Match, exitX: number) {
  const b = g.ball;
  const side = opposite(team(g.last));
  clearInput(g);
  g.finish = null;
  b.x = exitX;
  b.z = Math.sign(b.z) * width;
  const taker = g.players[nearest(g, side, b)];
  control(g, taker.id);
  g.phase = 'throwIn';
  g.tackle = g.buildUp = 0;
  g.delay = rules.throwDelay;
  b.y = rules.throwHeight;
  throwPositions(g, taker);
  clearSpot(g, taker);
  notify(g, 'Throw-in');
}

function throwPlan(g: Match, x: number, z: number, lob: boolean, weight: number) {
  const b = g.ball, p = g.players[g.owner];
  const wing = Math.sign(b.z);
  // Fold outward aim into the pitch. A neutral stick selects by range.
  const direction = aim(p, x, -wing * Math.max(0.12, Math.abs(z)));
  const range = lob ? 16 + 10 * weight : 8 + 9 * weight;
  let score = Infinity, id = -1;
  for (const q of g.players) {
    if (q === p || q.bench || q.side !== p.side || q.frozen || q.stun) continue;
    const gap = dist(q, b);
    if (gap > range + 6 || gap < 1 || (q.keeper && !x && !z)) continue;
    const dot = ((q.x - b.x) * direction.x + (q.z - b.z) * direction.z) / gap;
    const cost = Math.abs(gap - range) + (x || z ? 20 * (1 - dot) : 0);
    if (cost < score) {
      score = cost;
      id = q.id;
    }
  }
  const q = g.players[id];
  const end = q ? { x: q.x, z: q.z } : {
    x: clamp(b.x + range * direction.x, half - 1),
    z: b.z + range * direction.z,
  };
  return { id, end };
}

function throwBall(g: Match, x: number, z: number, lob: boolean, weight: number) {
  const p = g.players[g.owner], b = g.ball;
  const { id, end } = throwPlan(g, x, z, lob, weight);
  kick(g, p, {
    kind: lob ? 'lob' : 'pass', shot: 'Normal', start: { x: b.x, z: b.z },
    startY: b.y, end, age: 0, duration: 0.23 + dist(b, end) / (lob ? 17 : 20),
    lift: lob ? 1.85 : 0.55, curve: 0, fooled: false, reaction: 0,
  }, id);
  p.kick = 0;
  p.throwTime = rules.throwRecovery;
  p.x = clamp(p.x, half - 0.52);
  p.z = clamp(p.z, width - 0.38);
}

function startCorner(g: Match, side: Team, wing: number) {
  clearInput(g);
  g.finish = null;
  const setup = cornerPositions(g, side, wing);
  control(g, setup.taker);
  g.phase = 'corner';
  g.corner = setup;
  g.tackle = g.buildUp = 0;
  g.delay = rules.freeKickDelay;
  notify(g, 'Corner');
}

function clearCorner(g: Match) {
  const jump = g.corner?.challenge;
  if (!jump || !g.corner || !g.flight || g.ball.vy >= 0 || g.ball.y < 1.72 || g.ball.y > 3.22) return false;
  const p = g.players[jump.id];
  const timed = g.corner.timed;
  if (p.bench || p.stun || p.frozen || p.challengeTime || p.keeper ||
      Math.abs(g.time - jump.contact) > 0.045 || dist(p, g.ball) > (timed ? 1.24 : 0.82)) return false;
  const b = g.ball;
  const flank = Math.sign(jump.aim) || Math.sign(b.z) || -g.corner.wing;
  const end = { x: b.x + dir(p.side) * (timed ? 19 : 14), z: clamp(b.z + flank * 9, width - 1) };
  kick(g, p, {
    kind: 'lob', shot: 'Normal', start: { x: b.x, z: b.z }, startY: b.y,
    end, age: 0, duration: 1.08, lift: 1.35, curve: 0, fooled: false, reaction: 0,
  });
  p.kick = 0;
  g.finish = { ...jump, contact: g.time };
  g.locked = 0;
  if (!p.side) g.selected = nearest(g, 0, end);
  notify(g, 'Headed clear!');
  return true;
}

function finishCross(g: Match) {
  const a = g.attempt!,
    f = g.flight,
    b = g.ball,
    p = g.players[a.id];
  if (
    !f ||
    f.kind === 'shot' ||
    g.target !== p.id ||
    p.bench ||
    p.stun ||
    p.frozen ||
    p.challengeTime ||
    b.vy > 0
  )
    return false;
  // Take a reachable, descending ball before the normal first touch can trap it.
  // Respect the intended height on low deliveries as they pass head height.
  // A placed corner is aimed at a specific shoulder or foot. Reaching out
  // early would drive low volleys directly into the near-side marker.
  if (g.corner && f.kind === 'lob' && f.age < f.duration) return false;
  const low = b.y <= 0.46 && dist(p, b) <= 1.15;
  const kind = low ? 'First-time shot' : finishType(p, b);
  if (!kind || (f.age < f.duration && !low && kind !== a.kind)) return false;
  const side = aimSide(a.aim) || (p.z > 0 ? -1 : 1);
  const end = { x: dir(p.side) * half, z: side * (post - 0.8) };
  const speed = (kind === 'Header' ? 24 : kind === 'Diving header' ? 26 : 31) * shotMultiplier(g, p.side);
  kick(g, p, {
    kind: 'shot',
    shot: 'Normal',
    start: { x: b.x, z: b.z },
    startY: b.y,
    end,
    age: 0,
    duration: Math.max(0.15, dist(b, end) / speed),
    lift: 0.18,
    rise: 0.65,
    curve: 0,
    fooled: false,
    reaction: 0.1,
  });
  g.finish = { ...a, kind, contact: g.time };
  p.kick = kind === 'First-time shot' ? 0.18 : 0;
  p.stun = recovery[kind] * 0.8;
  notify(g, kind);
  return true;
}

function bypass(g: Match, p: Player) {
  const f = g.flight;
  if (!f || p.keeper || team(g.last) === p.side) return false;
  if (f.pierced === p.id) return true;
  if (f.item === 'Ghost Ball' && f.age / f.duration < 0.8) return true;
  if (f.pierced !== undefined) return false;
  if (f.item === 'Frozen Pass' && affect(p, f.item, 1.5)) f.pierced = p.id;
  if (f.item === 'Fireball') f.pierced = p.id;
  return f.pierced === p.id;
}

function moveBall(g: Match) {
  const { x: x0, z: z0 } = g.ball;
  const b = g.ball,
    f = g.flight;
  const dropping = f?.kind === 'lob' && f.rise && f.age >= f.duration;
  if (f && !dropping) {
    f.age += dt;
    const loc = trajectory(f, f.age);
    b.vx = (loc.x - b.x) / dt;
    b.vz = (loc.z - b.z) / dt;
    b.vy = (loc.y - b.y) / dt;
    Object.assign(b, loc);
  } else {
    if (f) f.age += dt;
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
  // At a corner use the boundary crossed first within this simulation step.
  if (Math.abs(b.z) >= width && Math.abs(z0) < width) {
    const fraction = (Math.sign(b.z) * width - z0) / (b.z - z0);
    const exitX = x0 + fraction * (b.x - x0);
    if (Math.abs(exitX) < half) return startThrow(g, exitX);
  }
  if (g.openPass && Math.abs(b.x) >= half && Math.abs(b.z) >= post) {
    const side = team(g.last) === 0 ? 1 : 0;
    const taker = g.players[nearest(g, side, b)];
    control(g, taker.id);
    b.x = clamp(b.x, half - 0.4);
    b.z = clamp(b.z, width - 0.4);
    taker.x = clamp(b.x - dir(side) * 0.8, half - 0.4);
    taker.z = b.z;
    taker.vx = taker.vz = 0;
    taker.yaw = Math.atan2(-b.x, -b.z);
    g.phase = 'freeKick';
    g.delay = rules.freeKickDelay;
    clearSpot(g, taker);
    notify(g, 'Ball out · kick-in');
    return;
  }
  if (Math.abs(b.x) >= half - 1e-6) {
    if (Math.abs(b.z) < post - radius * 0.5 && b.y <= rules.bar - radius * 0.5) {
      goal(g, b.x > 0 ? 0 : 1);
      return;
    }
    const attackSide = b.x > 0 ? 0 : 1;
    if (team(g.last) !== attackSide) {
      startCorner(g, attackSide, b.z >= 0 ? 1 : -1);
      return;
    }
    b.z = clamp(b.z, width - 0.01);
    b.x = clamp(b.x, half - 0.01);
    b.vx *= -0.68;
    g.flight = null;
    g.target = -1;
  }
  if (g.corner && clearCorner(g)) return;
  if (g.attempt && finishCross(g)) return;
  for (const p of g.players) {
    if (p.bench || p.challengeTime || p.frozen || p.stun || (p.id === g.last && g.pickup > 0)) continue;
    if (p.id === g.attempt?.id && f && f.age < f.duration) continue;
    // Let clearances leave the keeper's hands even when a forward is crowding the goal.
    if (
      f &&
      f.kind !== 'shot' &&
      f.meg?.marker !== p.id &&
      f.age < (g.players[g.last].keeper && inBox(team(g.last), f.start) ? 0.19 : 0.047)
    )
      continue;
    if (p.keeper && team(g.last) !== p.side && inBox(p.side, p) && inBox(p.side, b)) {
      if (saveBall(g, p)) return;
      continue;
    }
    if (dist(p, b) > (p.id === g.target ? 1.15 : 0.77) || b.y > (f?.kind === 'shot' ? 1.55 : 1.16)) continue;
    if (f?.meg?.marker === p.id && throughLegs(g, p, f.meg)) continue;
    if (f && f.kind !== 'shot' && p.side === team(g.last) && g.target >= 0 && p.id !== g.target) continue;
    if (f?.kind === 'shot' && (team(g.last) === p.side || f.shot === 'Shadow')) continue;
    if (bypass(g, p)) continue;
    const intercepted = p.side !== team(g.last);
    control(g, p.id);
    if (intercepted) notify(g, 'Intercepted');
    return;
  }
  if (f && f.age >= f.duration) {
    if (f.kind === 'lob' && f.rise && b.y > radius && g.flight) {
      if (!dropping) {
        b.vx *= 0.16;
        b.vz *= 0.16;
        b.vy = Math.max(-6, b.vy);
      }
      return;
    }
    g.flight = null;
    g.attempt = null;
    g.target = -1;
  }
}
// Give the taker a clear run-up without moving the ball off the contact spot.
// Search away from the ball first, then around it if a wall or player blocks the way.
function clearSpot(g: Match, taker: Player) {
  for (const p of g.players) {
    if (p.bench || p === taker || g.wall?.some(w => w.id === p.id)) continue;
    const occupied = (spot: Point) => g.wall?.some(w => dist(w.to, spot) < rules.playerDiameter);
    const gap = p.side === taker.side || p.keeper ? 1.6 : rules.clearance;
    if (!occupied(p) && dist(p, g.ball) >= gap && dist(p, taker) >= rules.playerDiameter) continue;
    const angle = Math.atan2(p.z - g.ball.z, p.x - g.ball.x);
    for (let i = 0; i < 96; i++) {
      const a = angle + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI) / 16;
      const r = gap + Math.floor(i / 32) * rules.playerDiameter;
      const x = g.ball.x + r * Math.cos(a),
        z = g.ball.z + r * Math.sin(a);
      if (Math.abs(x) > half - 0.52 || Math.abs(z) > width - 0.38) continue;
      if (occupied({ x, z }) || g.players.some((q) => q !== p && !q.bench && dist(q, { x, z }) < rules.playerDiameter)) continue;
      Object.assign(p, { x, z, yaw: Math.atan2(g.ball.x - x, g.ball.z - z) });
      break;
    }
  }
}

function foul(g: Match, p: Player, victim: Player, rear: boolean) {
  p.fouls++;
  if (p.fouls % 2 === 0) {
    p.out = p.fouls === 2 ? rules.firstFoul : rules.repeatFoul;
    p.bench = 'leaving';
  }
  for (const q of g.players) {
    if (q !== p && q.bench) continue;
    q.vx = q.vz = q.challengeTime = q.followThrough = q.stun = q.kick = q.dive = q.gloves = 0;
  }
  victim.frozen = 0;
  g.finish = null;
  const penalty = inBox(p.side, victim);
  clearInput(g);
  control(g, victim.id);
  g.buildUp = 0;
  g.phase = 'freeKick';
  g.delay = rules.freeKickDelay;
  g.tackle = 0;
  if (penalty) {
    g.phase = 'penalty';
    g.decision = 0;
    penaltyPositions(g, victim);
    notify(g, 'Penalty!');
    return;
  }
  g.ball.x = victim.x;
  g.ball.z = victim.z;
  const d = dir(victim.side);
  victim.x = clamp(g.ball.x - d * 0.82, half - 0.52);
  if (Math.abs(victim.x - g.ball.x) < 0.6) victim.z += victim.z > 0 ? -0.75 : 0.75;
  victim.yaw = Math.atan2(g.ball.x - victim.x, g.ball.z - victim.z);
  formWall(g, victim);
  clearSpot(g, victim);
  notify(g, rear ? 'Tackle from behind' : 'Player first');
}

function formWall(g: Match, taker: Player) {
  const b = g.ball;
  const dx = dir(taker.side) * half - b.x, dz = -b.z;
  const range = Math.hypot(dx, dz);
  if (range > rules.wallRange) return;
  const priority = (p: Player) => p.role === 'midfielder' ? 0 : p.role === 'attacker' ? 1 : 2;
  const center = { x: b.x + rules.wallDistance * dx / range, z: b.z + rules.wallDistance * dz / range };
  const lateral = (p: Player) => (p.z - center.z) * dx - (p.x - center.x) * dz;
  const line = g.players.filter(p => p.side !== taker.side && !p.keeper && !p.bench)
    .sort((a, b) => priority(a) - priority(b) || dist(a, center) - dist(b, center))
    .slice(0, 3).sort((a, b) => lateral(a) - lateral(b));
  if (!line.length) return;
  // Shift the whole line at acute angles so edge players never stack up.
  const spacing = rules.playerDiameter + 0.05;
  center.x = clamp(center.x, half - 0.52 - spacing * Math.abs(dz) / range);
  g.wall = line.map((p, i) => {
    const offset = (i - (line.length - 1) / 2) * spacing / range;
    const to = { x: center.x - offset * dz, z: center.z + offset * dx };
    return { id: p.id, from: { x: p.x, z: p.z }, to };
  });
}

function turnTaker(g: Match, x: number, z: number) {
  if (g.charging || Math.hypot(x, z) < 0.15) return;
  const p = g.players[g.owner];
  p.yaw = Math.atan2(x, z);
  p.x = clamp(g.ball.x - 0.82 * Math.sin(p.yaw), half - 0.52);
  p.z = clamp(g.ball.z - 0.82 * Math.cos(p.yaw), width - 0.38);
}

function freeKick(g: Match, x: number, z: number) {
  if (g.phase === 'freeKick' && attacking(g)) turnTaker(g, x, z);
  if (g.wall && g.delay) {
    const t = 1 - tick(g.delay) / rules.freeKickDelay;
    const ease = t * t * (3 - 2 * t);
    for (const { id, from, to } of g.wall) {
      const p = g.players[id];
      const nx = from.x + (to.x - from.x) * ease, nz = from.z + (to.z - from.z) * ease;
      p.vx = (nx - p.x) / dt;
      p.vz = (nz - p.z) / dt;
      p.stride += Math.min(8, Math.hypot(p.vx, p.vz)) * dt * 3.8;
      p.x = nx;
      p.z = nz;
      if (t > 0.9) {
        p.yaw = Math.atan2(g.ball.x - nx, g.ball.z - nz);
        if (t === 1) Object.assign(p, to, { vx: 0, vz: 0 });
      } else p.yaw = Math.atan2(p.vx, p.vz);
    }
  }
  g.delay = tick(g.delay);
  g.notice = tick(g.notice);
  if (attacking(g) || g.delay) return;
  if (g.phase === 'corner') {
    const q = cornerTarget(g, 0, (random(g) - 0.5) * 2);
    if (q) pass(g, { lob: true, id: q.id, weight: random(g) < 0.3 ? 0.55 : 0 });
    else shoot(g);
    return;
  }
  if (g.phase === 'penalty') {
    g.possession = 0.98;
    shoot(g);
    return;
  }
  if (g.wall) {
    g.possession = 0.95;
    shoot(g);
  } else if (g.ball.x < 12 - half) shoot(g);
  else {
    pass(g, { x: -1, lob: false });
    if (!g.flight) shoot(g);
  }
}

// Check the ball before body contact at each fixed step. A slide commits to
// one line, even when the carrier turns, passes or changes pace.
function challenge(g: Match, p: Player) {
  const b = g.ball;
  const owner = g.players[g.owner];
  const extension = tacklePose(p) * (p.sliding ? 1.24 : 0.9);
  const ballFirst =
    b.y <= 0.64 &&
    g.flight?.shot !== 'Shadow' &&
    owner?.side !== p.side &&
    bootContact(p, b, extension, p.side ? 50 : g.ratings.tackling);
  for (const q of g.players) {
    if (q.bench || q.side === p.side) continue;
    const gap = dist(p, q);
    const body = gap <= rules.playerDiameter + 0.04;
    if (!body && !(ballFirst && q === owner && gap < 1.85)) continue;
    const rear = fromBehind(p, q);
    if (!p.sliding && !rear && !ballFirst) {
      // Plant the standing foot on a miss instead of sliding through the carrier.
      p.challengeTime = p.vx = p.vz = 0;
      p.stun = 0.1;
      return;
    }
    if (rear || !ballFirst) {
      foul(g, p, q, rear);
      return;
    }
  }
  if (!ballFirst || bypass(g, p)) return;
  if (owner?.boost?.item === 'Giant' && !p.sliding) return;
  // Deflect a clean tackle into open play. Neither side owns the rebound.
  const nx = Math.sin(p.yaw),
    nz = Math.cos(p.yaw);
  const side = clamp((b.z - p.z) * nx - (b.x - p.x) * nz, 0.45);
  const impulse = p.sliding ? 11 : 6.5;
  b.vx = impulse * nx - 5 * side * nz;
  b.vz = impulse * nz + 5 * side * nx;
  b.vy = p.sliding ? 1.5 : 0.45;
  // Finish the motion without allowing a second hit on the rebound.
  p.followThrough = p.challengeTime;
  p.challengeTime = 0;
  p.stun = Math.max(0.17, p.followThrough);
  if (owner) owner.stun = 0.14;
  g.skill = null;
  g.corner = g.attempt = null;
  g.owner = g.target = -1;
  g.last = p.id;
  if (owner?.keeper && !owner.side) g.selected = nearest(g, 0, b);
  g.flight = null;
  g.pickup = 0.19;
  stopKick(g);
  g.cut = 0;
  notify(g, 'Ball loose!');
}

// Each outfielder has a fixed seat under the far stand. Off-field runners
// stay visible but cannot collide, take a pass or challenge for the ball.
export function seatX(id: number) {
  return -dir(team(id)) * (pitch.firstSeat + ((id % teamSize) - 1) * pitch.seatSpacing);
}

function runTo(p: Player, x: number, z: number) {
  const distance = Math.hypot(x - p.x, z - p.z);
  const speed = Math.min(p.bench === 'returning' ? 5 : 16, distance / dt);
  p.vx = ((x - p.x) * speed) / Math.max(distance, 1e-8);
  p.vz = ((z - p.z) * speed) / Math.max(distance, 1e-8);
  movePlayer(p, true);
  return distance <= speed * dt + 1e-8;
}

function updateDugouts(g: Match) {
  for (const p of g.players) {
    if (!p.bench) continue;
    const seat = seatX(p.id);
    if (p.bench === 'leaving') {
      if (runTo(p, seat, rules.benchZ)) {
        p.bench = 'seated';
        p.vx = p.vz = 0;
        p.yaw = dir(p.side) * 0.32;
      }
    } else if (p.bench === 'seated') {
      if (g.phase !== 'play') continue;
      p.out = tick(p.out);
      if (p.out < 1e-8) {
        p.out = 0;
        p.bench = 'returning';
      }
    } else if (g.phase === 'play') {
      // Enter at the closest clear lane, even if play has reached the bench.
      const z = -width + 0.4;
      for (let i = 0; i < 20; i++) {
        const x = seat + dir(p.side) * (i % 2 ? (i + 1) / 2 : -i / 2) * 1.6;
        if (
          Math.abs(x) > half - 0.52 ||
          g.players.some((q) => !q.bench && dist(q, { x, z }) < rules.playerDiameter)
        )
          continue;
        if (runTo(p, x, z)) {
          p.bench = null;
          p.vx = 0;
          p.vz = rules.jog;
          if (!p.side && !g.selected && g.owner !== 0) g.selected = p.id;
        }
        break;
      }
    }
  }
}

function carry(g: Match) {
  const p = g.players[g.owner],
    b = g.ball;
  const room =
    p.keeper && p.gloves
      ? Math.min(pitch.boxDepth - half - dir(p.side) * b.x, pitch.boxHalfWidth - Math.abs(b.z))
      : 0;
  if (p.keeper && p.gloves && (!inBox(p.side, p) || room <= 0.6)) {
    p.gloves = 0;
    b.vx = p.vx;
    b.vz = p.vz;
    b.vy = 0;
  }
  if (p.keeper && (p.side || p.gloves)) {
    // Lower a catch toward the boots before crossing the penalty-area line.
    if (p.gloves) {
      b.x += (p.x + Math.sin(p.yaw) * 0.54 - b.x) * dt * 22;
      b.z += (p.z + Math.cos(p.yaw) * 0.54 - b.z) * dt * 22;
      const hold = Math.min(1, (room - 0.6) / 1.6);
      b.y += (radius + (1.12 - radius) * hold - b.y) * dt * 15;
    } else {
      b.x = p.x + Math.sin(p.yaw) * 0.65;
      b.z = p.z + Math.cos(p.yaw) * 0.65;
      b.y = radius;
    }
    b.x = clamp(b.x, half - 0.1);
    if (p.side && !g.passHold && g.possession > 0.72)
      pass(g, { x: dir(p.side), z: random(g) * 1.6 - 0.8, lob: true });
    return;
  }
  if (g.skill) touchSkill(g.skill, p, b, dt);
  else if (dribble(p, b, dt, p.boost?.item === 'Magnet' ? 100 : p.side ? 50 : g.ratings.control, p.boost?.item === 'Magnet' ? 0 : g.cut)) p.kick = 0.055;
  b.x = clamp(b.x, half - 0.1);
  if (Math.abs(b.z) >= width) return startThrow(g, b.x);
  b.y = radius;
  const lead = dist(p, b);
  // A sudden stop or hard cut can leave a heavy touch out of reach.
  if (lead > 2.55 || (lead > 2.1 && Math.hypot(p.vx, p.vz) < 1)) {
    g.owner = -1;
    if (p.keeper) g.selected = nearest(g, 0, b);
    g.skill = null;
    stopKick(g);
    g.pickup = 0.08;
    return;
  }
  for (const q of g.players) {
    if (q.bench || q.challengeTime || q.side === p.side || q.stun || q.frozen) continue;
    if (q.keeper && inBox(q.side, q) && inBox(q.side, b)) {
      if (saveBall(g, q)) return;
      continue;
    }
    if (q.id === g.selected || (q.id === g.skill?.marker && g.skill.age < 0.34)) continue;
    // A long touch exposes the ball immediately, even on a new possession.
    const exposed = lead > 1.12;
    if (!exposed && g.possession < 0.76 + (g.charging ? 0.25 : 0)) continue;
    const reach = p.boost?.item === 'Giant' ? 0.47 : 0.8 + (exposed ? 0.18 : 0);
    if (dist(q, b) < reach) {
      steal(g, q, p);
      return;
    }
  }
}
// The back mesh is two pitch units behind the line. The disturbance
// travels out from the strike and loses amplitude with distance and time.
export function netStretch(net: NonNullable<Match['net']>, distance: number) {
  const t = net.age - (2 - radius) / net.speed - distance / 24;
  if (t <= 0) return 0;
  return (0.65 + net.speed / 32) * Math.sin(19 * t) * Math.exp(-4.8 * t - distance * 0.74);
}

function settleGoal(g: Match, net: NonNullable<Match['net']>) {
  net.age += dt;
  const t = net.age - (2 - radius) / net.speed;
  // Release the ball when the mesh springs back through its resting plane.
  const release = Math.PI / 19;
  let depth = 2 - radius;
  if (t < 0) depth = net.age * net.speed;
  else if (t < release) depth += netStretch(net, 0);
  else depth -= 1.1 * (1 - Math.exp(-4 * (t - release)));
  g.ball.x = Math.sign(g.ball.x) * (half + depth);
  g.ball.y = Math.max(radius, net.height - 7.5 * Math.max(0, t - 0.09) ** 2);
  if (net.age >= rules.celebration) g.net = undefined;
}

export function step(g: Match, x = 0, z = 0, heldSeconds?: number) {
  if (g.net) settleGoal(g, g.net);
  if (g.phase === 'over') return;
  if (g.charging || g.passHold) setHoldTime(g, heldSeconds ?? (g.passHold?.seconds ?? g.chargeTime) + dt);
  if (g.exchange && !g.exchange.destination && g.time > g.exchange.expires) g.exchange = null;
  if (g.phase === 'throwIn') {
    updateDugouts(g);
    const p = g.players[g.owner];
    const manual = attacking(g);
    const dx = manual ? x : dir(p.side) * 0.55;
    const dz = manual ? z : -Math.sign(g.ball.z);
    const lob = manual && g.passHold?.kind === 'lob';
    const { end } = throwPlan(g, dx, dz, lob, passPower(g));
    p.yaw = Math.atan2(end.x - p.x, end.z - p.z);
    g.delay = tick(g.delay);
    if (!manual && !g.delay) throwBall(g, dx, dz, false, 0);
    return;
  }
  if (g.phase === 'freeKick' || g.phase === 'corner' || g.phase === 'penalty') {
    updateDugouts(g);
    freeKick(g, x, z);
    return;
  }
  if (g.phase === 'goal') {
    g.delay -= dt;
    if (g.delay <= 0) {
      g.net = undefined;
      restart(g);
    }
    return;
  }
  if (g.phase === 'kickoff') {
    g.delay = tick(g.delay);
    if (g.kickoff === 0 && !x && !z && (!g.goals || g.delay > 0)) return;
    if (g.kickoff === 1 && g.delay > 0) return;
    g.phase = 'play';
  }
  g.time += dt;
  const previousOwner = g.owner;
  updateItems(g, dt);
  if (previousOwner >= 0 && g.owner < 0) stopKick(g);
  computerItems(g);
  if (!g.flight) g.attempt = null;
  if (g.finish && g.time - g.finish.contact > recovery[g.finish.kind]) g.finish = null;
  if (g.corner && !g.flight) g.corner = null;
  if (
    g.flight?.kind === 'lob' &&
    g.last >= teamSize &&
    g.flight.rise &&
    !g.attempt &&
    g.flight.duration - g.flight.age < 0.4
  )
    prepareFinish(g, 0, radius);

  g.remaining = Math.max(0, g.remaining - dt);
  if (!g.remaining && g.score[0] !== g.score[1]) {
    g.phase = 'over';
    stopKick(g);
    return;
  }
  updateDugouts(g);
  g.skillCooldown = tick(g.skillCooldown);
  if (g.skill) {
    g.skill.age += dt;
    if (g.skill.age >= g.skill.duration || g.owner !== g.selected) g.skill = null;
  }
  g.cut = tick(g.cut);
  g.tackle = tick(g.tackle);
  g.locked = tick(g.locked);
  g.pickup = tick(g.pickup);
  g.notice = tick(g.notice);
  g.decision -= dt;
  g.possession += dt;
  if (!g.locked && !attacking(g)) {
    const best = nearest(g, 0, g.ball);
    if (dist(g.players[best], g.ball) + 2 < dist(g.players[g.selected], g.ball)) g.selected = best;
  }
  const active = g.players[g.selected];
  const manual = !active.keeper || g.owner === active.id;
  const dash = manual && g.sprint && !g.exhausted && !!(x || z) && !active.challengeTime && !active.stun;
  const drain = 0.31 - (g.ratings.endurance - 50) * 0.0024;
  g.stamina = Math.max(0, Math.min(1, g.stamina + dt * (dash ? -drain / 2 : 0.22)));
  if (g.stamina <= 0) g.exhausted = true;
  else if (g.stamina > 0.3) g.exhausted = false;
  const loose = g.owner < 0 && !g.flight;
  const red = g.charging ? closestBlocker(g) : loose || attacking(g) ? nearest(g, 1, g.ball) : -1;
  const blue = loose || !attacking(g) ? nearest(g, 0, g.ball, g.selected) : -1;
  g.rethink -= dt;
  // Hand a runner off immediately if their marker switches to pressing or manual play.
  if (
    g.rethink <= 0 ||
    active.mark >= 0 ||
    (red >= 0 && g.players[red].mark >= 0) ||
    (blue >= 0 && g.players[blue].mark >= 0)
  ) {
    if (!g.corner) {
      assignRuns(g, 0, blue);
      assignRuns(g, 1, red);
    }
    g.rethink = 0.22;
  }
  for (const p of g.players) {
    if (p.bench) continue;
    if (p.challengeTime > 0 && p.challengeTime <= dt + 1e-8) {
      p.challengeTime = 0;
      p.stun = p.sliding ? 0.24 : 0.1;
    }
    p.challengeTime = tick(p.challengeTime);
    p.followThrough = tick(p.followThrough);
    p.stun = tick(p.stun);
    p.frozen = tick(p.frozen);
    p.kick = tick(p.kick);
    p.dive = tick(p.dive);
    if (p.id !== g.owner) p.gloves = tick(p.gloves);
    const skill = g.skill;
    if (p.throwTime) p.throwTime = tick(p.throwTime);
    if (p.wallTime || p.throwTime) {
      p.wallTime = tick(p.wallTime ?? 0);
      p.vx = p.vz = 0;
    } else if (skill && p === active) {
      const { drive, lateral } = footwork(skill);
      const velocity = moveVector(skill, drive, lateral);
      planRun(p, velocity.x, velocity.z, Math.hypot(drive, lateral));
    } else if (skill && skill.marker === p.id && skill.age < skill.duration * 0.93) {
      const wrongWay = moveVector(skill, -0.92, -1);
      planRun(p, wrongWay.x, wrongWay.z, skill.age < 0.27 ? 4.5 : 1.6);
    } else if (p === active && manual && p.id !== g.target && (x || z || !g.corner)) {
      if (dash && p.id === g.owner && !g.cut && p.boost?.item !== 'Magnet') {
        const speed = Math.hypot(p.vx, p.vz);
        const alignment = (x * p.vx + z * p.vz) / Math.max(0.001, speed * Math.hypot(x, z));
        if (speed > 6 && alignment < 0.86) {
          const loose = (100 - g.ratings.control) / 50;
          g.cut = (1 - alignment) * 0.115 * loose;
          // When a cut coincides with the next footfall, the last touch
          // sends the ball down the original lane before the hips turn.
          if (dist(p, g.ball) < 1.25 && loose > 0) {
            const push = Math.max(0, speed * 1.65 - Math.hypot(g.ball.vx, g.ball.vz)) * loose;
            g.ball.vx += (p.vx * push) / speed;
            g.ball.vz += (p.vz * push) / speed;
          }
        }
      }
      planRun(p, x, z, (dash ? 8.4 : rules.jog) * runMultiplier(g, p, dash));
    } else {
      const chaser = p.side ? red : blue;
      ai(g, p, chaser);
    }
  }
  for (const p of g.players) modifyRun(p);
  const activePlayers = g.players.some((p) => p.bench) ? g.players.filter((p) => !p.bench) : g.players;
  blockPaths(activePlayers, 0, activePlayers.length, rules, dt, constrain);
  for (const p of activePlayers) {
    const yaw = p.yaw;
    movePlayer(p, !p.keeper || g.owner === p.id || recovering(g, p));
    if (g.attempt?.id === p.id && g.attempt.contact - g.time < 0.32) {
      // Turn into the finish during the approach rather than snapping at contact.
      p.yaw = yaw;
      lookAt(p, { x: dir(p.side) * half, z: (aimSide(g.attempt.aim) || (p.z > 0 ? -1 : 1)) * (post - 0.8) });
    }
    if (p === active && g.skill) {
      const diff = Math.atan2(g.skill.forward.x, g.skill.forward.z) - yaw;
      p.yaw = yaw + clamp(Math.atan2(Math.sin(diff), Math.cos(diff)), dt * 14);
    }
  }
  for (const p of activePlayers) {
    if (p.challengeTime && !p.frozen) challenge(g, p);
    if (g.phase !== 'play') return;
  }
  const { x: oldX, z: oldZ } = g.ball;
  if (g.owner < 0) moveBall(g);
  else carry(g);
  if (g.phase !== 'play') return;
  if (g.exchange) {
    if (g.owner < 0 && !g.flight) stopKick(g);
    else tryReturn(g);
  }
  const next = g.queuedPass;
  if (next && !g.flight) {
    if (g.owner !== next.receiver) stopKick(g);
    else if (next.weight !== undefined) {
      pass(g, { x: next.x, z: next.z, lob: next.kind === 'lob', through: next.weight > 0, weight: next.weight });
    }
  }
  rollBall(g.roll, g.ball.x - oldX, g.ball.z - oldZ, radius);
}
