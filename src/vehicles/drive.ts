// The arcade physics behind every vehicle, in every world. A vehicle is a point that carries its
// own speed; the bike or car is drawn on top of it. Each small step:
//   1. gas, brake or coast along the way it faces,
//   2. turn, less when slow and less again near top speed,
//   3. grip takes away sideways sliding (a little at a time while drifting),
//   4. move, sliding along walls instead of stopping dead.
// Vehicles differ only in the numbers in specs.ts. Worlds say where the ground is open.
import type { Spec } from './specs';

type Spot = { x: number; z: number; yaw: number };
/** What the driver is doing. gas: 1 go, -1 brake then reverse. steer: 1 right, -1 left. */
export type Controls = { gas: number; steer: number; drift: boolean };
export type Ground = {
  open: (x: number, z: number) => boolean;
  /** Called after each small move, for worlds that track bridges. */
  moved?: (x: number, z: number) => void;
  /** Below 1 when climbing. */
  climb?: number;
};
export const parked = () => ({
  /** Speed over the ground, in metres a second. */
  vx: 0,
  vz: 0,
  steer: 0,
  /** -1 left, 1 right, 0 not drifting. Charge is how long the drift has built up. */
  drift: 0,
  charge: 0,
  boost: 0,
  hop: 0,
  wait: 0,
  /** For drawing: leaning right, nose down, how far the front wheel points left (radians), how
   *  squashed it is after landing (0 to 1), and the feeling of speed during a boost (0 to 1). */
  lean: 0,
  pitch: 0,
  wheel: 0,
  squash: 0,
  rush: 0,
  /** Seconds the player keeps looking around before the camera returns. */
  look: 0,
  x: NaN,
  z: NaN,
});
export type Drive = ReturnType<typeof parked>;

const step = 1 / 120,
  hopTime = 0.16,
  rider = 70,
  maxSlip = 0.62;
/** Drift for this long to earn each boost: blue, orange, purple. */
export const tiers = [
  { after: 0.6, boost: 0.6 },
  { after: 1.4, boost: 1.1 },
  { after: 2.4, boost: 1.7 },
];
export const tierOf = (d: Drive) => tiers.filter((t) => d.charge >= t.after).length;
export const speedOf = (d: Drive) => Math.hypot(d.vx, d.vz);
export const hopHeight = (d: Drive) => (d.hop > 0 ? 0.13 * Math.sin((Math.PI * d.hop) / hopTime) : 0);

const clamp = (v: number, lo = -1, hi = 1) => Math.max(lo, Math.min(hi, v));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

/** Stick or keys to controls: up is gas, down is brake, sideways steers. */
export const controls = (x: number, z: number, full: boolean, drift: boolean): Controls => ({
  gas: z < 0 ? clamp(-z * 1.6) * (full ? 1 : 0.8) : -clamp(z * 1.6),
  steer: clamp(x),
  drift,
});

/** Move a vehicle for one frame. Changes `p` (where it is) and `d` (how it is moving). */
export function drive(p: Spot, d: Drive, spec: Spec, c: Controls, dt: number, ground: Ground) {
  // A taxi ride or a jump on the map moved the player: start from rest there.
  if (Math.hypot(p.x - d.x, p.z - d.z) > 2.5) Object.assign(d, parked());
  // Small equal steps, so every frame rate handles the same and nothing skips through a wall.
  const n = Math.ceil(dt / step - 1e-6);
  for (let i = 0; i < n; i++) tick(p, d, spec, c, dt / n, ground);
  d.x = p.x;
  d.z = p.z;
}

function tick(p: Spot, d: Drive, spec: Spec, c: Controls, h: number, ground: Ground) {
  d.steer += (c.steer - d.steer) * ease(11, h);
  if (c.gas < -0.02) d.boost = 0;
  let { fwd, side } = split(d, p.yaw);
  const before = fwd,
    boosting = d.boost > 0,
    limit = spec.top * (ground.climb ?? 1) * (boosting ? spec.boost : Math.max(0.15, c.gas));

  // 1. Along the way it faces.
  if (c.gas > 0.02 || boosting) {
    if (fwd < 0) fwd = Math.min(0, fwd + spec.brake * h);
    else if (fwd < limit) fwd = Math.min(limit, fwd + (boosting ? spec.accel * 2 + 4 : spec.accel) * (1 - 0.88 * (fwd / limit) ** 2) * h);
    else fwd = Math.max(limit, fwd - (spec.coast + 3) * h);
  } else if (c.gas < -0.02) {
    if (fwd > 0) {
      fwd = Math.max(0, fwd + spec.brake * c.gas * h);
      d.wait = 0.25; // a short stop before backing up
    } else if ((d.wait -= h) <= 0) fwd = Math.max(-spec.reverse, fwd - spec.accel * 0.5 * h);
  } else fwd -= Math.sign(fwd) * Math.min(Math.abs(fwd), (spec.coast + 0.12 * Math.abs(fwd)) * h);
  const pull = (fwd - before) / h;
  join(d, p.yaw, fwd, side);

  // Drifting starts with a small hop and stays on one side until the button is let go.
  const slowest = Math.max(3, spec.top * 0.35);
  if (!d.drift && c.drift && Math.abs(c.steer) > 0.25 && fwd > slowest) {
    d.drift = Math.sign(c.steer);
    d.hop = hopTime;
    d.charge = 0;
  } else if (d.drift && !c.drift) {
    d.boost = Math.max(d.boost, (tiers[tierOf(d) - 1]?.boost ?? 0) * spec.boostTime);
    d.drift = d.charge = 0;
  } else if (d.drift && fwd < slowest * 0.7) d.drift = d.charge = 0;

  // 2. Turn. Steering into a drift tightens it, steering away opens it up.
  const pace = Math.abs(fwd) / spec.top;
  let bite = Math.min(1, pace / 0.15) * (1 - 0.5 * clamp((pace - 0.3) / 0.7, 0));
  if (c.gas) bite = Math.max(bite, 0.3); // paddling around from a standstill
  const inward = d.steer * d.drift;
  const turn = d.drift ? d.drift * 0.85 * (1 + (inward > 0 ? 0.5 : 0.6) * inward) : d.steer * (fwd < -0.1 ? -1 : 1);
  const spin = -turn * spec.turn * bite;
  p.yaw += spin * h;
  if (d.drift) d.charge += h * spec.charge * (0.75 + 0.5 * Math.max(0, inward));

  // 3. Grip. Hard braking at speed uses up some of it, so the back steps out a little.
  ({ fwd, side } = split(d, p.yaw));
  const speed = Math.hypot(fwd, side);
  const grip = d.drift ? spec.slide : spec.grip * (1 - 0.55 * Math.max(0, -c.gas) * Math.min(1, pace));
  side *= Math.exp(-grip * h);
  if (d.drift) side = clamp(side, -Math.abs(fwd) * Math.tan(maxSlip), Math.abs(fwd) * Math.tan(maxSlip));
  // Most of the sideways speed turns into forward speed, so corners do not feel like brakes.
  const keep = speed > 0.01 ? 1 + (speed / Math.max(0.01, Math.hypot(fwd, side)) - 1) * (d.drift ? 0.92 : 0.6) : 1;
  join(d, p.yaw, fwd * keep, side);

  // 4. Move.
  travel(p, d, spec, h, ground);

  d.boost = Math.max(0, d.boost - h);
  if (d.hop > 0 && d.hop <= h) d.squash = 1; // the wheels touch down after the drift hop
  d.hop = Math.max(0, d.hop - h);
  d.lean += (0.6 * Math.tanh(((-spin * fwd) / 9.8) * spec.lean * 0.6) - d.lean) * ease(9, h);
  // The front wheel follows the steering, and points out of a drift (counter-steering).
  const slip = fwd > 1 ? Math.atan2(side, fwd) : 0;
  d.wheel += (clamp(d.drift ? -slip * 0.9 - d.steer * 0.12 : -d.steer * (0.42 - 0.24 * Math.min(1, pace)), -0.5, 0.5) - d.wheel) * ease(12, h);
  d.squash = Math.max(0, d.squash - 7 * h);
  d.rush += ((d.boost > 0 ? 1 : 0) - d.rush) * ease(d.boost > 0 ? 7 : 2.5, h);
  d.pitch += (clamp(-pull / 130, -0.1, 0.08) - d.pitch) * ease(8, h);
}

function split(d: Drive, yaw: number) {
  const s = Math.sin(yaw),
    c = Math.cos(yaw);
  return { fwd: d.vx * s + d.vz * c, side: d.vz * s - d.vx * c };
}
function join(d: Drive, yaw: number, fwd: number, side: number) {
  const s = Math.sin(yaw),
    c = Math.cos(yaw);
  d.vx = fwd * s - side * c;
  d.vz = fwd * c + side * s;
}

function travel(p: Spot, d: Drive, spec: Spec, h: number, ground: Ground) {
  const go = (x: number, z: number) => {
    if (!ground.open(x, z)) return false;
    p.x = x;
    p.z = z;
    ground.moved?.(x, z);
    return true;
  };
  if ((!d.vx && !d.vz) || go(p.x + d.vx * h, p.z + d.vz * h)) return;

  // Hit something. Feel around to find which way it faces, then slide along it.
  let nx = 0,
    nz = 0;
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8,
      x = Math.sin(a),
      z = Math.cos(a);
    if (!ground.open(p.x + x * 0.35, p.z + z * 0.35)) {
      nx -= x;
      nz -= z;
    }
  }
  const speed = speedOf(d);
  let size = Math.hypot(nx, nz);
  if (size < 0.01) [nx, nz, size] = [-d.vx, -d.vz, speed];
  nx /= size;
  nz /= size;
  const into = -(d.vx * nx + d.vz * nz);
  if (into > 0) {
    // A graze costs almost nothing; straight on costs nearly all of it, with a small bounce.
    // Light bikes lose more and bounce more than heavy ones.
    const light = Math.sqrt(85 / (spec.kilos + rider));
    const keep = 1 - 0.3 * light * (into / speed);
    d.vx = (d.vx + nx * into) * keep + nx * into * 0.12 * light;
    d.vz = (d.vz + nz * into) * keep + nz * into * 0.12 * light;
    if (into > 3) d.drift = d.charge = d.boost = 0;
    // Swing the front along the wall so holding the gas does not pin you to it.
    if (into < speed * 0.8 && d.vx * Math.sin(p.yaw) + d.vz * Math.cos(p.yaw) > 0)
      p.yaw += wrap(Math.atan2(d.vx, d.vz) - p.yaw) * ease(5, h);
  }
  if (!go(p.x + d.vx * h, p.z + d.vz * h) && !go(p.x + d.vx * h, p.z) && !go(p.x, p.z + d.vz * h)) {
    d.vx *= 0.5;
    d.vz *= 0.5;
  }
}

/** For worlds with their own crowd rules: if people held it back, keep only the speed it really had. */
export function settle(p: { x: number; z: number }, from: { x: number; z: number }, d: Drive, dt: number) {
  const x = (p.x - from.x) / dt,
    z = (p.z - from.z) / dt;
  if (Math.hypot(x, z) < speedOf(d) * 0.85) Object.assign(d, { vx: x, vz: z });
  d.x = p.x;
  d.z = p.z;
}

/** Steer yourself to a spot and stop there. For taps on the ground, and computer drivers later. */
export function aim(p: Spot, d: Drive, spec: Spec, to: { x: number; z: number }): Controls {
  const away = Math.hypot(to.x - p.x, to.z - p.z),
    off = wrap(Math.atan2(to.x - p.x, to.z - p.z) - p.yaw);
  const want = Math.min(spec.top * 0.76, Math.sqrt(2 * spec.brake * 0.35 * away)) * Math.max(0.15, Math.cos(off));
  return { gas: speedOf(d) > want + 0.6 ? -0.7 : want / spec.top, steer: clamp(-off * 2.5), drift: false };
}

/** Speed for a guided ride with `left` metres to go: builds up, then brakes in time to stop. */
export function cruise(d: Drive, spec: Spec, left: number, dt: number) {
  const now = speedOf(d),
    want = Math.min(spec.top, Math.sqrt(2 * spec.brake * 0.4 * left) + 0.4);
  return now + clamp(want - now, -spec.brake * dt, spec.accel * dt);
}

/** Bring the camera round behind the vehicle, a little toward the way it is really moving. */
export function chase(view: { angle: number }, p: Spot, d: Drive, dt: number, dragging: boolean) {
  d.look = dragging ? 1.2 : Math.max(0, d.look - dt);
  if (d.look) return;
  const { fwd, side } = split(d, p.yaw);
  const slip = fwd > 1 ? Math.atan2(side, fwd) : 0;
  view.angle += wrap(p.yaw - slip * 0.45 - Math.PI - view.angle) * ease(5, dt);
}
