import {
  combos,
  direction,
  inputState,
  sample,
  windows,
  type Button,
  type Grab,
  type Grind,
  type Manual,
} from './controls';
import { airMoves, darkslide, handstand, meter, type AirMove } from './specials';
import { height, pitch, rails, court, miniRamp, rampZ, shift } from './park';

export const rules = {
  id: 'monkey-jam-v4',
  duration: 60,
  target: 2500,
  gravity: 15,
  maxSpeed: 13,
  grace: 0.11,
};
// Score, duration in seconds, deck rolls, half-turns and end-over-end flips.
export const tricks = {
  Kickflip: [150, 0.44, 1, 0, 0],
  Heelflip: [150, 0.44, -1, 0, 0],
  'Double Kickflip': [380, 0.62, 2, 0, 0],
  'Double Heelflip': [380, 0.62, -2, 0, 0],
  'Pop Shuvit': [120, 0.38, 0, 1, 0],
  'Tre Flip': [360, 0.63, 1, 2, 0],
  Impossible: [340, 0.6, 0, 0, 1],
  'Varial Kickflip': [260, 0.54, 1, 1, 0],
  'Varial Heelflip': [260, 0.54, -1, -1, 0],
  'Inward Heelflip': [310, 0.58, -1, 1, 0],
  Hardflip: [300, 0.58, 1, -1, 0],
} as const;
export type Trick = keyof typeof tricks;
const doubles: Partial<Record<Trick, Trick>> = {
  Kickflip: 'Double Kickflip',
  Heelflip: 'Double Heelflip',
  'Varial Kickflip': 'Tre Flip',
};
export function rider(x = 22 + shift.x, z = 3 + shift.z, contest = false) {
  return {
    x,
    z,
    y: height(x, z),
    yaw: Math.PI,
    speed: 0,
    vy: 0,
    mode: 'roll' as 'roll' | 'air' | 'rail' | 'manual' | 'bail',
    contest,
    remaining: rules.duration,
    elapsed: 0,
    specialMeter: 0,
    hot: false,
    idle: 0,
    stunt: null as AirMove | null,
    stuntAt: 0,
    darkUntil: -1,
    charge: 0,
    holding: false,
    grace: 0,
    rail: -1,
    input: inputState(),
    manual: null as Manual | typeof handstand.name | null,
    queued: null as Manual | null,
    queueUntil: 0,
    grind: null as Grind | typeof darkslide.name | null,
    grab: null as Grab | null,
    grabAt: 0,
    releasedGrab: null as Grab | null,
    releasedAt: -1,
    landedAt: -1,
    flipAt: 0,
    upgradeFrom: null as { roll: number; turn: number; time: number } | null,
    switchAt: -1,
    spinHold: 0,
    vert: false,
    revertUntil: -1,
    revertAt: -1,
    spin: 0,
    spinTarget: 0,
    flip: null as Trick | null,
    progress: 0,
    balance: 0,
    held: 0,
    locked: false,
    score: 0,
    base: 0,
    uses: {} as Record<string, number>,
    notice: 'Push forward to roll',
    until: 2,
    bank: 0,
  };
}
export type Rider = ReturnType<typeof rider>;
const clip = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
export const pending = (r: Rider) => Math.round(r.base) * Object.keys(r.uses).length;
function announce(r: Rider, text: string) {
  r.notice = text;
  r.until = r.elapsed + 1.35;
}
function add(r: Rider, name: string, points: number) {
  const count = r.uses[name] ?? 0;
  r.base += Math.round(points * Math.max(0.25, 1 - count * 0.25));
  r.uses[name] = count + 1;
  announce(r, name);
}
function settle(r: Rider, bail = false) {
  const value = pending(r);
  if (bail) {
    r.mode = 'bail';
    r.hot = false;
    r.specialMeter = 0;
    r.stunt = null;
    r.speed = 0;
    r.charge = 0;
    r.holding = false;
    resetInput(r);
    r.manual = null;
    r.grind = null;
    r.rail = -1;
    r.revertUntil = -1;
    r.held = 0;
    announce(r, 'Bail · combo lost');
  } else if (value) {
    r.score += value;
    r.specialMeter = Math.min(100, r.specialMeter + (100 * value) / meter.full);
    r.hot = r.hot || r.specialMeter >= 100;
    r.idle = 0;
    announce(r, 'Landed +' + value);
  }
  r.base = 0;
  r.uses = {};
  r.bank = 0;
  r.balance = 0;
}
function launch(r: Rider, vy: number, vert = false) {
  r.bank = 0;
  r.mode = 'air';
  r.vy = vy;
  r.held = 0;
  r.balance = 0;
  r.grace = 0;
  r.vert = vert;
  r.manual = null;
  r.grind = null;
  r.rail = -1;
  r.spinHold = 0;
  r.revertUntil = -1;
}
export function resetInput(r: Rider) {
  r.holding = false;
  r.charge = 0;
  r.input = inputState();
  r.darkUntil = -1;
  r.grab = null;
  r.releasedGrab = null;
  r.queued = null;
  r.spinHold = 0;
}
function pop(r: Rider) {
  if (r.mode !== 'air' || r.grace > 0) {
    const slope = pitch(r.x, r.z, r.yaw);
    launch(r, 5.1 + r.charge * 2 + Math.max(0, r.speed * Math.sin(slope)) * 0.65, r.mode === 'air' && r.vert);
    add(r, 'Ollie', 60);
  }
  r.holding = false;
  r.charge = 0;
}
function startManual(r: Rider, kind: NonNullable<Rider['manual']>) {
  if (r.mode === 'air' && kind !== handstand.name) {
    r.queued = kind;
    r.queueUntil = r.elapsed + windows.manual;
  } else if (r.mode === 'roll' && r.speed > 1) {
    r.mode = 'manual';
    r.manual = kind;
    r.held = 0;
    r.balance = 0;
    r.bank = 0;
    if (kind !== handstand.name) add(r, kind, 90);
  }
}

export function setDirection(r: Rider, steer: number, push: number) {
  if (r.remaining <= 0 || r.mode === 'bail') return;
  const previous = r.input.motion;
  const manual = sample(r.input, r.elapsed, steer, push);
  if (r.hot && r.input.motion !== previous && r.input.motion === handstand.motion) {
    if (r.mode === 'roll' && canHandstand(r)) {
      startManual(r, handstand.name);
      return;
    }
    if (r.mode === 'air' && nearRail(r)) {
      r.darkUntil = r.elapsed + windows.special;
      return;
    }
  }
  if (manual) startManual(r, manual);
}
export function canRevert(r: Rider) {
  return r.mode === 'roll' && r.elapsed <= r.revertUntil;
}
function switchGrind(r: Rider, kind: Grind) {
  // Neutral cycles between a slide and a straight grind.
  const next = kind === r.grind ? (kind === '50-50' ? 'Boardslide' : '50-50') : kind;
  if (r.elapsed - r.switchAt < windows.rail) return;
  r.grind = next;
  add(r, next, 140);
  r.switchAt = r.elapsed;
}
// Allow the front foot to drive the first turn, then slow for the catch.
export function flipPhase(progress: number, upgraded: boolean) {
  const t = Math.max(0, Math.min(1, progress));
  return upgraded ? t * (1 + t * (1 - t)) : t * t * (3 - 2 * t);
}
function upgrade(r: Rider) {
  if (!r.flip) return;
  const next = doubles[r.flip];
  if (!next) return;
  // Keep the first rotation continuous and complete the extra turn before touchdown.
  const [, , roll, turn] = tricks[r.flip];
  const phase = flipPhase(r.progress, false);
  r.upgradeFrom = { roll: roll * phase, turn: turn * phase, time: r.elapsed - r.flipAt };
  r.progress = 0;
  r.flip = next;
  announce(r, next);
}
function releaseGrab(r: Rider) {
  if (!r.grab) return;
  const duration = r.elapsed - r.grabAt;
  if (duration >= 0.08) add(r, r.grab, 150 + Math.round(duration * 110));
  r.releasedGrab = r.grab;
  r.releasedAt = r.elapsed;
  r.grab = null;
}
function nearRail(r: Rider) {
  return r.speed > 1 && rails.some((q) => Math.abs(q.x - r.x) < 0.65 && r.z >= q.a - 2 && r.z <= q.b + 2);
}
function canHandstand(r: Rider) {
  return r.speed > 1 && Math.abs(pitch(r.x, r.z, r.yaw)) < 0.1;
}
function available(r: Rider, move: AirMove) {
  return r.mode === 'air' && (!move.vert || r.vert) && r.y - height(r.x, r.z) > move.height;
}
export function shortcut(r: Rider) {
  if (!r.hot || r.remaining <= 0 || r.stunt || r.flip || r.grab) return;
  if (r.mode === 'roll' && canHandstand(r)) return handstand;
  if (r.mode === 'air' && r.vy <= 0 && nearRail(r)) return darkslide;
  return airMoves.find((move) => available(r, move));
}
function beginStunt(r: Rider, move: AirMove) {
  r.stunt = move;
  r.stuntAt = r.elapsed;
  r.input.motion = '';
  r.spinHold = 0;
  r.holding = false;
  r.charge = 0;
  r.grace = 0;
  announce(r, move.name);
}
export function pressSpecial(r: Rider) {
  const move = shortcut(r);
  if (!move) return;
  if (move.name === handstand.name) startManual(r, move.name);
  else if (move.name === darkslide.name) r.darkUntil = r.elapsed + windows.special;
  else beginStunt(r, move);
}
export function press(r: Rider, button: Button) {
  if (r.mode === 'bail' || r.remaining <= 0 || r.stunt) return;
  if (r.hot && !r.flip && !r.grab && r.elapsed <= r.input.motionUntil) {
    const move = airMoves.find((m) => m.motion === r.input.motion && m.button === button);
    if (move && available(r, move)) {
      beginStunt(r, move);
      return;
    }
  }
  const [flip, grab, grind] = combos[direction(r.input, r.elapsed)];
  if (button === 'Jump') {
    if (r.mode !== 'air' || r.grace > 0) r.holding = true;
    return;
  }
  if (r.mode === 'rail' && (button === 'Manual' || button === 'Grab')) {
    switchGrind(r, grind);
    return;
  }
  if (button === 'Manual') {
    if (canRevert(r)) {
      r.revertAt = r.elapsed;
      r.revertUntil = -1;
      r.bank = -0.35;
      add(r, 'Revert', 120);
    } else if (r.mode === 'manual') {
      r.mode = 'roll';
      r.balance = 0;
      r.manual = null;
    } else if (r.queued && r.elapsed <= r.queueUntil) r.queued = null;
    else startManual(r, 'Manual');
    return;
  }
  if (button === 'Grab') {
    if (r.mode === 'air' && !r.flip && !r.grab) {
      r.releasedGrab = null;
      r.grab = grab;
      r.grabAt = r.elapsed;
      announce(r, grab);
    }
    return;
  }
  if (r.mode === 'air' && r.vy < 0 && r.y - height(r.x, r.z) < 0.6) return;
  if (r.flip) {
    if (r.elapsed - r.flipAt <= windows.doubleTap) upgrade(r);
    return;
  }
  if (r.mode !== 'air') pop(r);
  releaseGrab(r);
  r.releasedGrab = null;
  r.upgradeFrom = null;
  r.flip = flip;
  r.flipAt = r.elapsed;
  r.input.flipDown = true;
  r.progress = 0;
  announce(r, flip);
}
export function release(r: Rider, button: Button, cancel = false) {
  if (r.remaining <= 0 || r.mode === 'bail') return;
  if (button === 'Jump' && r.holding) {
    if (!cancel) pop(r);
    else {
      r.holding = false;
      r.charge = 0;
    }
  }
  if (button === 'Grab') {
    if (cancel) r.grab = null;
    else releaseGrab(r);
  }
  if (button === 'Flip') r.input.flipDown = false;
}
function land(r: Rider, rail = false) {
  releaseGrab(r);
  r.releasedGrab = null;
  r.landedAt = r.elapsed;
  const turns = Math.round(Math.abs(r.spin) / Math.PI);
  const error = Math.abs(Math.sin(r.spin));
  const unfinished = r.stunt && r.elapsed - r.stuntAt < r.stunt.duration;
  if (r.stunt && !unfinished) add(r, r.stunt.name, r.stunt.points);
  r.stunt = null;
  r.darkUntil = -1;
  const failed = !!unfinished || !!r.flip || (!rail && error > Math.sin(Math.PI / 3));
  if (!failed && Math.abs(r.spin) > 2.4) add(r, turns * 180 + '°', 180 * turns);
  if (r.vert && !rail && !failed) r.revertUntil = r.elapsed + windows.revert;
  r.vert = false;
  r.spin = r.spinTarget = 0;
  r.flip = null;
  r.progress = 0;
  r.locked = false;
  r.vy = 0;
  r.mode = 'roll';
  r.held = 0;
  if (failed) settle(r, true);
  else if (!rail && error > 0.68) {
    r.base = Math.round(r.base * 0.5);
    announce(r, 'Sketchy landing');
  }
  if (!failed && !rail && r.queued && r.elapsed <= r.queueUntil) startManual(r, r.queued);
  r.queued = null;
  return !failed;
}
export function advance(r: Rider, dt: number, steer: number, push: number) {
  setDirection(r, steer, push);
  const count = Math.ceil(dt * 120);
  for (let i = 0; i < count && r.remaining > 0; i++)
    step(r, dt / count, clip(steer, -1, 1), clip(push, -1, 1));
}
function step(r: Rider, dt: number, steer: number, push: number) {
  r.elapsed += dt;
  if (r.contest) {
    r.remaining = Math.max(0, r.remaining - dt);
    if (r.remaining < 1e-8) {
      r.remaining = 0;
      settle(r, r.mode === 'air');
      return;
    }
  }
  if (r.mode === 'roll' && !r.base && !r.holding) {
    r.idle += dt;
    if (r.idle > meter.grace) {
      r.specialMeter = Math.max(0, r.specialMeter - dt * meter.drain);
      if (!r.specialMeter) r.hot = false;
    }
  } else r.idle = 0;
  const previousHeld = r.held;
  r.held += dt;
  if (r.mode === 'bail') {
    r.y = height(r.x, r.z);
    if (r.held > 0.82) r.mode = 'roll';
    return;
  }
  if (r.holding) r.charge = Math.min(1, r.charge + dt * 1.55);
  if (r.mode === 'manual' && r.speed < 1) {
    r.mode = 'roll';
    r.balance = 0;
    r.manual = null;
  }
  if (r.mode === 'rail' || r.mode === 'manual') {
    const instability =
      r.grind === darkslide.name
        ? darkslide.instability
        : r.manual === handstand.name
          ? handstand.instability
          : 1;
    const difficulty = instability * (1 + 0.26 * Object.values(r.uses).reduce((a, b) => a + b, 0));
    const correction = r.mode === 'rail' ? steer : push;
    if (r.held > windows.rail)
      r.balance +=
        dt * ((r.balance * 0.88 + 0.46 * Math.sin(r.elapsed * 4) + 0.16) * difficulty + correction * 2.35);
    if (Math.abs(r.balance) >= 1) {
      settle(r, true);
      return;
    }
    // Balance through the inversion before the handstand can score.
    if (r.manual !== handstand.name || r.held >= handstand.duration) {
      if (r.manual === handstand.name && previousHeld < handstand.duration)
        add(r, handstand.name, handstand.points);
      r.base += dt * (r.mode === 'rail' ? 80 : 36);
    }
  } else if (r.mode === 'roll') r.yaw -= steer * dt * 2.7;
  const slope = r.mode === 'rail' || r.mode === 'air' ? 0 : pitch(r.x, r.z, r.yaw);
  if (r.mode !== 'air') {
    const accel = r.mode === 'roll' ? (push > 0 ? push * 7.6 : push * 13) : 0;
    const drag = r.mode === 'rail' ? 0.16 : 0.6 + 0.07 * r.speed;
    r.speed = clip(
      r.speed + dt * (accel - drag - rules.gravity * Math.sin(slope)),
      -rules.maxSpeed,
      rules.maxSpeed,
    );
    if (r.speed < 0) {
      if (slope > 0.09 && push >= 0) {
        r.yaw += Math.PI;
        r.speed = -r.speed;
      } else r.speed = 0;
    }
  }
  const speed = r.locked ? 0 : r.speed * (r.mode === 'air' ? 1 : Math.cos(slope));
  const x = r.x + Math.sin(r.yaw) * speed * dt,
    z = r.z + Math.cos(r.yaw) * speed * dt;
  // Preserve tangential speed on the painted rebound wall. Only the
  // component into the wall loses energy. The other fences remain soft.
  const hitSide = x <= court.left + 0.35 || x >= court.right - 0.35;
  const hitBack = z <= court.back + 0.35;
  if (hitSide || hitBack || z > court.front - 0.42) {
    if (hitSide) r.yaw = -r.yaw;
    if (hitBack) {
      const across = Math.sin(r.yaw),
        away = -0.86 * Math.cos(r.yaw);
      r.yaw = Math.atan2(across, away);
      r.speed *= Math.hypot(across, away);
      if (r.mode === 'air' && r.y < 4 && away > 0.28) {
        r.vy = Math.max(3.6, r.vy);
        add(r, 'Wall bounce', 450);
      } else announce(r, 'Wall rebound');
    } else if (z > court.front - 0.42) r.yaw = Math.PI - r.yaw;
    if (hitSide || !hitBack) r.speed *= 0.52;
  } else {
    r.x = x;
    r.z = z;
  }
  const floor = height(r.x, r.z);
  // Ground riders must clear a rail or approach it from above.
  const post = rails.find((q) => Math.abs(q.x - r.x) < 0.13 && r.z > q.a && r.z < q.b);
  if (post && (r.mode === 'roll' || r.mode === 'manual') && r.speed > 1.5) {
    // Rolling into a post never awards a grind.
    r.x = post.x + (r.x < post.x ? -0.29 : 0.29);
    r.y = height(r.x, r.z);
    r.speed *= 0.64;
    announce(r, 'Jump onto rails to grind');
    return;
  }
  if (r.mode === 'rail') {
    const rail = rails[r.rail];
    r.y = floor + rail.h;
    if (r.z < rail.a || r.z > rail.b || r.speed < 0.35) {
      launch(r, 0.45);
      r.grace = rules.grace;
    }
    return;
  }
  if (r.mode === 'air') {
    r.grace = Math.max(0, r.grace - dt);
    r.vy -= rules.gravity * dt;
    r.y += r.vy * dt;
    // A quick direction tap selects a trick. Sustained left/right adds half turns.
    r.spinHold = !r.stunt && Math.abs(steer) > 0.42 ? r.spinHold + dt : 0;
    if (r.spinHold > 0.15 && r.spin === r.spinTarget && r.vy > -1.25) {
      r.spinTarget -= Math.sign(steer) * Math.PI;
    }
    r.spin += clip(r.spinTarget - r.spin, -dt * 9.5, dt * 9.5);
    if (r.flip) {
      if (r.flip === 'Varial Kickflip' && r.input.flipDown && r.elapsed - r.flipAt >= 0.22) upgrade(r);
      const [points, duration] = tricks[r.flip];
      const start = r.upgradeFrom?.time ?? 0;
      r.progress = (r.elapsed - r.flipAt - start) / (duration - start);
      if (r.progress >= 1) {
        add(r, r.flip, points);
        r.flip = null;
        r.progress = 0;
      }
    }
    if (r.vy <= 0 && r.speed > 1 && !r.flip) {
      const index = rails.findIndex(
        (q) => Math.abs(q.x - r.x) < 0.53 && r.z >= q.a && r.z <= q.b && Math.abs(r.y - floor - q.h) < 0.24,
      );
      if (index >= 0) {
        const dark = r.hot && r.elapsed <= r.darkUntil;
        if (!land(r, true)) return;
        r.rail = index;
        r.grind = dark ? darkslide.name : combos[direction(r.input, r.elapsed)][2];
        r.switchAt = -1;
        r.x = rails[index].x;
        r.y = height(r.x, r.z) + rails[index].h;
        r.mode = 'rail';
        r.yaw = Math.cos(r.yaw) > 0 ? 0 : Math.PI;
        add(r, r.grind, dark ? darkslide.points : 200);
        return;
      }
    }
    if (r.y <= floor) {
      r.y = floor;
      if (r.locked) r.yaw += Math.PI;
      land(r);
    }
    return;
  }
  const after = pitch(r.x, r.z, r.yaw);
  // Only a climb from the flat bottom can lock into a vertical return.
  const onLip = (r.z - rampZ) * Math.cos(r.yaw) > 5 && miniRamp(r.x, r.z) > 1.9 && slope > 0.78;
  const vert =
    (onLip || (r.y < -0.15 && slope > 0.84 && floor > -0.43) || (r.x > court.right - 0.82 && slope > 0.76)) && r.speed > 4;
  if (vert || (slope > 0.14 && after < slope - 0.045 && r.speed > 3)) {
    r.locked = vert && (push < 0.9 || r.x > court.right - 0.82);
    // A released push redirects momentum straight up off the coping.
    // Holding forward on a bowl still carries the rider over the lip.
    const pump = clip(r.speed - (r.x > court.right - 0.82 ? 6.5 : 8.5), 0, 3);
    const vy = r.locked ? Math.min(14.5, 1.06 * r.speed + pump * 1.25) : r.speed * Math.sin(slope);
    r.y = Math.max(r.y, floor);
    launch(r, Math.max(0, vy), vert);
    r.grace = rules.grace;
    if (!r.locked) r.speed *= Math.cos(slope);
    add(r, vert ? 'Vert air' : 'Launch', 100);
  } else r.y = floor;
  if (r.mode === 'roll' && r.base) {
    r.bank += dt;
    if (r.bank > 0.28) settle(r);
  } else r.bank = 0;
}
