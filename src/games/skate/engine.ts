import {
  combos,
  direction,
  inputState,
  sample,
  windows,
  type Button,
  type Manual,
} from './controls';
import {
  airSpecials,
  lipSpecial,
  manualSpecials,
  meter,
  railSpecials,
  type AirMove,
  type ManualSpecial,
  type RailSpecial,
} from './specials';
import {
  biggerFlip,
  flips,
  freestyle,
  lateFlips,
  plants,
  secondGrab,
  slides,
  stalls,
  takeoffFor,
  takeoffs,
  type Freestyle,
  type Grab,
  type Grind,
  type Lip,
  type Takeoff,
  type Trick,
} from './tricks';
import { height, pitch, rails, court, miniRamp, rampZ, shift } from './park';

export const rules = {
  id: 'monkey-jam-v5',
  duration: 60,
  target: 2500,
  gravity: 15,
  maxSpeed: 13,
  grace: 0.11,
};
export function rider(x = 22 + shift.x, z = 3 + shift.z, contest = false) {
  return {
    x,
    z,
    y: height(x, z),
    yaw: Math.PI,
    speed: 0,
    vy: 0,
    mode: 'roll' as 'roll' | 'air' | 'rail' | 'manual' | 'lip' | 'wall' | 'bail',
    contest,
    remaining: rules.duration,
    elapsed: 0,
    specialMeter: 0,
    hot: false,
    idle: 0,
    // The special in progress, the bigger ones Special can still turn it into, and the one it was.
    stunt: null as AirMove | null,
    stuntAt: 0,
    bigger: [] as readonly AirMove[],
    stuntFrom: null as AirMove | null,
    biggerAt: -1,
    // Half-turns already spun by finished specials in this jump.
    carried: 0,
    used: {} as Record<string, number>,
    charge: 0,
    holding: false,
    grace: 0,
    rail: -1,
    input: inputState(),
    manual: null as Manual | Freestyle | ManualSpecial | null,
    queued: null as Manual | null,
    queueUntil: 0,
    grind: null as Grind | RailSpecial | null,
    lip: null as Lip | typeof lipSpecial.name | null,
    lipY: 0,
    wantsLip: false,
    wobble: 1,
    moveAt: 0,
    takeoff: null as Takeoff | null,
    takeoffAt: -1,
    pivotAt: -1,
    grab: null as Grab | null,
    grabAt: 0,
    grabTap: -1,
    lastGrab: null as Grab | null,
    flips: 0,
    flipTap: -1,
    releasedGrab: null as Grab | null,
    releasedAt: -1,
    landedAt: -1,
    flipAt: 0,
    upgradeFrom: null as { roll: number; turn: number; end: number; time: number } | null,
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
    r.lip = null;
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
  r.lip = null;
  r.rail = -1;
  r.spinHold = 0;
  r.revertUntil = -1;
  r.flips = 0;
  r.carried = 0;
  r.lastGrab = null;
}
export function resetInput(r: Rider) {
  r.holding = false;
  r.charge = 0;
  r.input = inputState();
  r.wantsLip = false;
  r.grab = null;
  r.releasedGrab = null;
  r.queued = null;
  r.spinHold = 0;
}
function pop(r: Rider) {
  if (r.mode !== 'air' || r.grace > 0) {
    const slope = pitch(r.x, r.z, r.yaw);
    const kind: Takeoff =
      r.manual === 'Nose Manual' ? 'Nollie' : (takeoffFor[direction(r.input, r.elapsed)] ?? 'Ollie');
    const [lift, points] = takeoffs[kind];
    launch(r, 5.1 + lift + r.charge * 2 + Math.max(0, r.speed * Math.sin(slope)) * 0.65, r.mode === 'air' && r.vert);
    r.takeoff = kind;
    r.takeoffAt = r.elapsed;
    add(r, kind, points);
  }
  r.holding = false;
  r.charge = 0;
}
/** Start balancing: on two wheels, a rail or the edge of a bowl. */
function balanceOn(r: Rider, wobble = 1) {
  r.held = 0;
  r.moveAt = r.elapsed;
  r.balance *= 0.4;
  r.wobble = wobble;
}
function startManual(r: Rider, kind: Manual) {
  if (r.mode === 'air') {
    r.queued = kind;
    r.queueUntil = r.elapsed + windows.manual;
  } else if (r.mode === 'roll' && r.speed > 1) {
    r.mode = 'manual';
    r.manual = kind;
    r.balance = 0;
    r.bank = 0;
    balanceOn(r);
    add(r, kind, 90);
  }
}
export function setDirection(r: Rider, steer: number, push: number) {
  if (r.remaining <= 0 || r.mode === 'bail') return;
  const manual = sample(r.input, r.elapsed, steer, push);
  if (manual) startManual(r, manual);
}

// ---------------------------------------------------------------------------
// The edge of a bowl or ramp.
const climbing = (r: Rider) =>
  r.mode === 'roll' &&
  r.speed > 1.5 &&
  pitch(r.x, r.z, r.yaw) > 0.2 &&
  (r.y < -0.1 || miniRamp(r.x, r.z) > 0.2 || r.x > court.right - 5);
/** Riding up the side of a bowl, or in the air above it: the Manual button asks for a lip trick. */
export const canLip = (r: Rider) => !r.stunt && ((r.mode === 'air' && r.vert && r.locked) || climbing(r));
function stopOnLip(r: Rider) {
  releaseGrab(r);
  const turns = Math.round(Math.abs(r.spin) / Math.PI);
  if (turns) add(r, turns * 180 + '°', 180 * turns);
  r.mode = 'lip';
  r.wantsLip = false;
  r.spin = r.spinTarget = 0;
  r.vy = 0;
  r.y = r.lipY;
  r.lip = stalls[direction(r.input, r.elapsed)];
  r.balance = 0;
  balanceOn(r, 0.9);
  add(r, r.lip, 250);
}
function switchLip(r: Rider, next: Lip) {
  if (r.elapsed - r.moveAt < windows.rail || next === r.lip) return;
  r.lip = next;
  balanceOn(r, 1);
  add(r, next, 250);
}
/** Drop back into the bowl, or pop off the edge with a little height. */
function leaveLip(r: Rider, vy: number) {
  launch(r, vy, true);
  r.locked = true;
}

// ---------------------------------------------------------------------------
// The painted back wall.
function rideWall(r: Rider) {
  releaseGrab(r);
  r.mode = 'wall';
  r.held = 0;
  r.yaw = (Math.sign(Math.sin(r.yaw)) * Math.PI) / 2;
  r.z = court.back + 0.36;
  r.vy = clip(r.vy, 0.6, 2.4);
  r.spin = r.spinTarget = 0;
  add(r, 'Wallride', 300);
}
/** Turn away from the wall, to `out` radians off its line. */
function offWall(r: Rider, out: number, vy: number) {
  r.yaw = Math.atan2(Math.sign(Math.sin(r.yaw)) * Math.cos(out), Math.sin(out));
  launch(r, vy);
}
function wallie(r: Rider) {
  offWall(r, 0.6, 5.6);
  add(r, 'Wallie', 350);
}

export function canRevert(r: Rider) {
  return r.mode === 'roll' && r.elapsed <= r.revertUntil;
}
function switchGrind(r: Rider, kind: Grind) {
  // Pressing for the one you are already on moves to its neighbour.
  const neighbours: Partial<Record<string, Grind>> = { '50-50': '5-0', Boardslide: 'Lipslide', Lipslide: 'Boardslide' };
  const next = kind === r.grind ? (neighbours[kind] ?? '50-50') : kind;
  if (r.elapsed - r.switchAt < windows.rail) return;
  r.grind = next;
  r.wobble = 1;
  r.moveAt = r.elapsed;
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
  const next = biggerFlip[r.flip];
  if (!next) return;
  // Keep the turns made so far continuous and complete the extra one before touchdown.
  const [, , roll, turn, end] = flips[r.flip];
  const from = r.upgradeFrom ?? { roll: 0, turn: 0, end: 0 };
  const phase = flipPhase(r.progress, !!r.upgradeFrom);
  const now = (whole: number, before: number) => whole * phase + before * (1 - phase);
  r.upgradeFrom = {
    roll: now(roll, from.roll),
    turn: now(turn, from.turn),
    end: now(end, from.end),
    time: r.elapsed - r.flipAt,
  };
  r.progress = 0;
  r.flip = next;
  r.flipTap = r.elapsed;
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

// ---------------------------------------------------------------------------
// Specials: one button. See specials.ts.
const takesBigger = (r: Rider) => !!r.stunt && !!r.bigger.length && r.elapsed - r.biggerAt <= windows.special;
/** What Special would do right now. Undefined while the meter is filling. */
export function specialNow(r: Rider): { name: string; points: number } | undefined {
  if (!r.hot || r.remaining <= 0 || r.mode === 'bail') return;
  if (r.stunt) return takesBigger(r) ? r.bigger[0] : undefined;
  const aim = direction(r.input, r.elapsed);
  if (r.mode === 'rail') return railSpecials[aim];
  if (r.mode === 'manual') return manualSpecials[aim];
  if (r.mode === 'lip') return lipSpecial;
  return airSpecials[aim][0];
}
/** The same special keeps losing a quarter of its points, so mixing them pays. */
function addSpecial(r: Rider, { name, points }: { name: string; points: number }) {
  const before = r.used[name] ?? 0;
  r.used[name] = before + 1;
  add(r, name, points * Math.max(0.25, 1 - before * 0.25));
}
/** Upward speed that keeps the rider in the air until the move is finished. */
function lift(r: Rider) {
  if (!r.stunt) return r.vy;
  const left = r.stunt.duration - (r.elapsed - r.stuntAt) + 0.09;
  return Math.max(r.vy, (rules.gravity * left) / 2 - (r.y - height(r.x, r.z)) / left);
}
export function pressSpecial(r: Rider) {
  if (!specialNow(r)) return;
  const aim = direction(r.input, r.elapsed);
  if (r.stunt) {
    r.stuntFrom = r.stunt;
    [r.stunt, ...r.bigger] = r.bigger as [AirMove, ...AirMove[]];
    r.biggerAt = r.elapsed;
    announce(r, r.stunt.name);
    return;
  }
  if (r.mode === 'rail') {
    const move = railSpecials[aim];
    if (r.grind === move.name) return;
    r.grind = move.name;
    balanceOn(r, move.wobble);
    addSpecial(r, move);
    return;
  }
  if (r.mode === 'manual') {
    const move = manualSpecials[aim];
    if (r.manual === move.name) return;
    r.manual = move.name;
    balanceOn(r, move.wobble);
    addSpecial(r, move);
    return;
  }
  if (r.mode === 'lip') {
    if (r.lip === lipSpecial.name) return;
    r.lip = lipSpecial.name;
    balanceOn(r, lipSpecial.wobble);
    addSpecial(r, lipSpecial);
    return;
  }
  // Rolling, in the air or on the wall: go up as high as the trick needs.
  releaseGrab(r);
  r.releasedGrab = null;
  if (r.mode === 'wall') offWall(r, 0.6, 3);
  else if (r.mode === 'roll') launch(r, 0);
  r.flip = null;
  r.progress = 0;
  r.queued = null;
  r.wantsLip = false;
  r.holding = false;
  r.charge = 0;
  r.grace = 0;
  r.spinHold = 0;
  r.spinTarget = r.spin = Math.round(r.spin / Math.PI) * Math.PI;
  [r.stunt, ...r.bigger] = airSpecials[aim] as readonly [AirMove, ...AirMove[]];
  r.stuntFrom = null;
  r.stuntAt = r.biggerAt = r.elapsed;
  announce(r, r.stunt.name);
}

// ---------------------------------------------------------------------------
// The four buttons.
/** What Flip would do now: the second flip of a jump is a late one. */
export function nextFlip(r: Rider): Trick {
  const aim = direction(r.input, r.elapsed);
  return r.mode === 'air' && r.flips > 0 ? lateFlips[aim] : combos[aim][0];
}
/** Names for the pad and the hint above it: what each button does in this moment. */
export function choices(r: Rider) {
  const aim = direction(r.input, r.elapsed);
  const [, grab, grind] = combos[aim];
  if (r.mode === 'rail')
    return { pad: ['Grind', 'Flip', 'Slide', 'Jump'], tricks: [grind, slides[aim]] };
  if (r.mode === 'manual') return { pad: ['End', 'Flip', 'Trick', 'Jump'], tricks: [freestyle[aim]] };
  if (r.mode === 'lip') return { pad: ['Stall', 'Flip', 'Plant', 'Drop'], tricks: [stalls[aim], plants[aim]] };
  if (r.mode === 'wall') return { pad: ['Manual', 'Flip', 'Grab', 'Wallie'], tricks: [] };
  const top = canRevert(r) ? 'Revert' : canLip(r) ? 'Lip' : 'Manual';
  return { pad: [top, 'Flip', 'Grab', 'Jump'], tricks: r.holding || r.mode === 'air' ? [nextFlip(r), grab] : [] };
}
export function press(r: Rider, button: Button) {
  if (r.mode === 'bail' || r.remaining <= 0 || r.stunt) return;
  const aim = direction(r.input, r.elapsed);
  const [, grab, grind] = combos[aim];
  if (r.mode === 'wall') {
    if (button === 'Jump' || button === 'Flip') wallie(r);
    if (button !== 'Flip') return;
  }
  if (r.mode === 'lip') {
    if (button === 'Manual') switchLip(r, stalls[aim]);
    else if (button === 'Grab') switchLip(r, plants[aim]);
    else leaveLip(r, button === 'Flip' ? 6 : 1.4);
    if (button !== 'Flip') return;
  }
  if (button === 'Jump') {
    if (r.mode !== 'air' || r.grace > 0) r.holding = true;
    return;
  }
  if (r.mode === 'rail' && button !== 'Flip') {
    switchGrind(r, button === 'Manual' ? grind : slides[aim]);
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
    } else if (canLip(r)) {
      r.wantsLip = true;
      r.queued = null;
    } else if (r.queued && r.elapsed <= r.queueUntil) r.queued = null;
    else startManual(r, 'Manual');
    return;
  }
  if (button === 'Grab') {
    if (r.mode === 'manual') {
      const next = freestyle[aim];
      if (next === r.manual || r.elapsed - r.moveAt < windows.rail) return;
      r.manual = next;
      balanceOn(r, 1.1);
      add(r, next, 200);
    } else if (r.mode === 'air' && !r.flip && !r.grab) {
      const twice = r.lastGrab && r.elapsed - r.grabTap <= windows.doubleTap;
      const second = twice ? secondGrab[r.lastGrab as keyof typeof secondGrab] : undefined;
      r.releasedGrab = null;
      r.grab = second ?? grab;
      r.lastGrab = second ? null : grab;
      r.grabAt = r.grabTap = r.elapsed;
      announce(r, r.grab);
    }
    return;
  }
  if (r.mode === 'air' && r.vy < 0 && r.y - height(r.x, r.z) < 0.6) return;
  if (r.flip) {
    if (r.elapsed - r.flipTap <= windows.doubleTap) upgrade(r);
    return;
  }
  if (r.mode !== 'air') pop(r);
  releaseGrab(r);
  r.releasedGrab = null;
  r.upgradeFrom = null;
  r.flip = nextFlip(r);
  r.flips++;
  r.flipAt = r.flipTap = r.elapsed;
  r.input.flipDown = true;
  r.progress = 0;
  announce(r, r.flip);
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
function finishFlip(r: Rider) {
  if (!r.flip) return;
  add(r, r.flip, flips[r.flip][0]);
  r.flip = null;
  r.progress = 0;
}
function finishStunt(r: Rider) {
  if (!r.stunt) return;
  addSpecial(r, r.stunt);
  r.carried += r.stunt.spin?.[2] ?? 0;
  r.stunt = null;
  r.bigger = [];
}
function land(r: Rider, rail = false) {
  releaseGrab(r);
  r.releasedGrab = null;
  r.landedAt = r.elapsed;
  const turns = Math.round(Math.abs(r.spin) / Math.PI);
  const error = Math.abs(Math.sin(r.spin));
  // A trick that is all but finished counts.
  if (r.progress > 0.88) finishFlip(r);
  if (r.stunt && r.elapsed - r.stuntAt > r.stunt.duration * 0.85) finishStunt(r);
  const unfinished = r.stunt;
  r.stunt = null;
  // Landing backward: turn the rider and board round smoothly on the ground.
  const halves = Math.round(r.spin / Math.PI) + r.carried + (r.locked ? 1 : 0);
  if (halves % 2) r.pivotAt = r.elapsed;
  r.carried = 0;
  const failed = !!unfinished || !!r.flip || (!rail && error > Math.sin(Math.PI / 3));
  if (!failed && Math.abs(r.spin) > 2.4) add(r, turns * 180 + '°', 180 * turns);
  if (!r.vert && !rail && !failed && r.held > 0.4 && height(r.x, r.z) < -0.4) add(r, 'Acid Drop', 250);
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
  r.held += dt;
  if (r.mode === 'bail') {
    r.y = height(r.x, r.z);
    if (r.held > 0.82) r.mode = 'roll';
    return;
  }
  if (r.holding) r.charge = Math.min(1, r.charge + dt * 1.55);
  if (r.mode === 'manual' && r.speed < 0.6) {
    r.mode = 'roll';
    r.balance = 0;
    r.manual = null;
  }
  if (r.mode === 'rail' || r.mode === 'manual' || r.mode === 'lip') {
    const difficulty = r.wobble * (1 + 0.26 * Math.min(6, Object.values(r.uses).reduce((a, b) => a + b, 0)));
    const correction = r.mode === 'manual' ? push : steer;
    if (r.held > windows.rail)
      r.balance +=
        dt * ((r.balance * 0.88 + 0.46 * Math.sin(r.elapsed * 4) + 0.16) * difficulty + correction * 2.35);
    if (Math.abs(r.balance) >= 1) {
      settle(r, true);
      return;
    }
    r.base += dt * (r.mode === 'rail' ? 80 : r.mode === 'lip' ? 70 : 36);
    if (r.mode === 'lip') return;
  } else if (r.mode === 'roll') r.yaw -= steer * dt * 2.7;
  if (r.wantsLip && r.mode === 'roll') {
    // A little help to reach the edge once a lip trick is asked for.
    if (pitch(r.x, r.z, r.yaw) < 0.1) r.wantsLip = false;
    else r.speed = Math.max(r.speed, 4.8);
  }
  if (r.mode === 'wall') {
    alongWall(r, dt);
    return;
  }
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
      const flying = r.mode === 'air' && r.y < 4 && !r.stunt;
      if (flying && !r.flip && away > 0 && away < 0.55 && r.speed > 3.5 && r.y - height(r.x, r.z) > 0.2) {
        rideWall(r);
        return;
      }
      if (flying && away > 0.28) {
        // Pulling back on the stick plants a foot on the wall for a bigger push.
        const plant = direction(r.input, r.elapsed).includes('↓');
        r.vy = Math.max(plant ? 5 : 3.6, r.vy);
        add(r, plant ? 'Wall Plant' : 'Wall bounce', plant ? 600 : 450);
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
    if (r.stunt) r.vy = lift(r);
    r.vy -= rules.gravity * dt;
    r.y += r.vy * dt;
    // A quick direction tap selects a trick. Sustained left/right adds half turns.
    r.spinHold = !r.stunt && Math.abs(steer) > 0.42 ? r.spinHold + dt : 0;
    if (r.spinHold > 0.15 && r.spin === r.spinTarget && r.vy > -1.25) {
      r.spinTarget -= Math.sign(steer) * Math.PI;
    }
    r.spin += clip(r.spinTarget - r.spin, -dt * 9.5, dt * 9.5);
    if (r.stunt && r.elapsed - r.stuntAt >= r.stunt.duration) finishStunt(r);
    if (r.wantsLip && r.locked && !r.flip && !r.stunt && r.y - r.lipY < (r.vy > 0 ? 0.8 : 0.12)) {
      stopOnLip(r);
      return;
    }
    if (r.flip) {
      if (r.flip === 'Varial Kickflip' && r.input.flipDown && r.elapsed - r.flipAt >= 0.22) upgrade(r);
      const [, duration] = flips[r.flip];
      const start = r.upgradeFrom?.time ?? 0;
      r.progress = (r.elapsed - r.flipAt - start) / (duration - start);
      if (r.progress >= 1) finishFlip(r);
    }
    if (r.vy <= 0 && r.speed > 1 && !r.flip && !r.stunt) {
      const index = rails.findIndex(
        (q) => Math.abs(q.x - r.x) < 0.53 && r.z >= q.a && r.z <= q.b && Math.abs(r.y - floor - q.h) < 0.24,
      );
      if (index >= 0) {
        if (!land(r, true)) return;
        r.rail = index;
        r.grind = combos[direction(r.input, r.elapsed)][2];
        r.wobble = 1;
        r.moveAt = r.elapsed;
        r.switchAt = -1;
        r.x = rails[index].x;
        r.y = height(r.x, r.z) + rails[index].h;
        r.mode = 'rail';
        r.yaw = Math.cos(r.yaw) > 0 ? 0 : Math.PI;
        add(r, r.grind, 200);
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
    r.locked = vert && (push < 0.9 || r.wantsLip || r.x > court.right - 0.82);
    // A released push redirects momentum straight up off the coping.
    // Holding forward on a bowl still carries the rider over the lip.
    const pump = clip(r.speed - (r.x > court.right - 0.82 ? 6.5 : 8.5), 0, 3);
    const vy = r.locked ? Math.min(14.5, 1.06 * r.speed + pump * 1.25) : r.speed * Math.sin(slope);
    r.y = Math.max(r.y, floor);
    launch(r, Math.max(0, vy), vert);
    r.lipY = r.y;
    r.takeoff = null;
    r.grace = rules.grace;
    if (!r.locked) r.speed *= Math.cos(slope);
    add(r, vert ? 'Vert air' : 'Launch', 100);
  } else r.y = floor;
  if (r.mode === 'roll' && r.base) {
    r.bank += dt;
    if (r.bank > 0.28) settle(r);
  } else r.bank = 0;
}
/** Rolling along the back wall, slowly sinking. Jump leaves it with a wallie. */
function alongWall(r: Rider, dt: number) {
  r.vy -= rules.gravity * 0.34 * dt;
  r.y += r.vy * dt;
  r.speed = Math.max(0, r.speed - 1.1 * dt);
  r.x += Math.sin(r.yaw) * r.speed * dt;
  r.base += 90 * dt;
  const floor = height(r.x, r.z);
  const end = r.x <= court.left + 0.8 || r.x >= court.right - 0.8;
  if (r.y > floor && r.held < 1.7 && r.speed > 2 && !end) return;
  r.y = Math.max(r.y, floor);
  offWall(r, 0.35, 0);
}
