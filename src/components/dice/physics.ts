// Positions in screen points, time in seconds. The game samples the result
// independently. Only the visual spin is steered toward that landing side.
export type Point = { x: number; y: number };
export type Shake = Point & { vx: number; vy: number; speed: number };
type Vector = [number, number, number];
export type Axes = [Vector, Vector, Vector];
export type Pose = Point & { height: number; axes: Axes; impact: number };
export type Launch = (result: number) => Toss;
export type Toss = {
  values: number[];
  cup?: Point;
  frames: Pose[];
  duration: number;
  size: number;
  width: number;
  height: number;
  reduced: boolean;
};
export const HZ = 120;
export const HOLD_MS = 330;
export const upright: Axes = [[1,0,0], [0,1,0], [0,0,1]];
const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x));

export function shake(previous: Shake, point: Point, elapsedMs: number): Shake {
  // Keep some energy through a change of direction, without accumulating
  // unbounded speed from tiny intervals between pointer events.
  const rate = 1000 / Math.max(8, elapsedMs);
  const vx = (point.x - previous.x) * rate;
  const vy = (point.y - previous.y) * rate;
  const speed = Math.min(2300, Math.max(Math.hypot(vx, vy), previous.speed * Math.exp(-elapsedMs / 210)));
  return { ...point, vx, vy, speed };
}

// Rodrigues rotation of the three local axes about a world-space axis.
function turn(axes: Axes, x: number, y: number, z: number, angle: number): Axes {
  const norm = Math.hypot(x, y, z);
  if (!norm) return axes;
  x /= norm; y /= norm; z /= norm;
  const c = Math.cos(angle), s = Math.sin(angle);
  return axes.map(([a,b,d]) => {
    const projection = (a*x + b*y + d*z) * (1-c);
    return [
      a*c + (y*d-z*b)*s + x*projection,
      b*c + (z*a-x*d)*s + y*projection,
      d*c + (x*b-y*a)*s + z*projection,
    ];
  }) as Axes;
}

function top(axes: Axes) {
  return axes.reduce((best, axis, i) => Math.abs(axis[2]) > Math.abs(axes[best][2]) ? i : best, 0);
}

// Rotate the pip layout onto the landing face. Opposing faces always sum to 7.
export function labels(axes: Axes, result: number) {
  const up = top(axes);
  const values = [1, 2, 3];
  const index = Math.min(result, 7-result) - 1;
  [values[index], values[up]] = [values[up], values[index]];
  // An axis swap must be paired with a sign flip to preserve handedness.
  const flip = axes[up][2] < 0 ? result <= 3 : result > 3;
  if (flip) values[up] = 7 - values[up];
  const other = (up + 1) % 3;
  if (flip !== (up !== index)) values[other] = 7 - values[other];
  return values;
}

export type Chamber = Point & { vx: number; vy: number; axes: Axes; spin: number; values: number[] };
export const dieSize = (width: number, height: number) => Math.min(64, width / 7, height / 6);
export const cupWidth = 2.9;
export const cupHeight = 3.8;
export const cupOffset = .34;

export function readyDie(face: number): Chamber {
  return { x: 0, y: 0, vx: 0, vy: 0, spin: 0, axes: upright, values: labels(upright, face) };
}

// Integrate in the cup's moving frame. Positions are in die widths. Acceleration
// drives the mass toward the opposite wall, which kicks it back into a tumble.
export function rattle(before: Chamber, dx: number, dy: number, elapsed: number): Chamber {
  let { x, y, vx, vy, axes, spin } = before;
  const steps = Math.max(1, Math.ceil(Math.min(.06, elapsed) * HZ));
  const dt = 1 / HZ;
  vx = clamp(vx - dx * 25, -14, 14);
  vy = clamp(vy - dy * 25, -22, 22);
  spin = clamp(spin - dy * 14 + dx * 8, -23, 23);
  for (let i = 0; i < steps; i++) {
    vx += (-40*x - 5*vx)*dt;
    vy += (12 - 24*y - 4*vy)*dt;
    x += vx*dt;
    y += vy*dt;
    if (Math.abs(x) > .26) {
      x = clamp(x, -.26, .26);
      spin += vx*.3;
      vx *= -.52;
    }
    if (Math.abs(y) > .54) {
      y = clamp(y, -.54, .54);
      spin -= vy*.4;
      vy *= -.57;
    }
    spin *= Math.exp(-3*dt);
    axes = turn(axes, 1, .35, -.24, spin*dt);
  }
  return { x, y, vx, vy, axes, spin, values: before.values };
}

export function cupCenter(width: number, height: number, point: Point) {
  const size = dieSize(width, height);
  const halfW = size*cupWidth/2 + 4, halfH = size*cupHeight/2 + 4;
  return { x: clamp(point.x, halfW, width-halfW), y: clamp(point.y, halfH, height-halfH) };
}

export function simulateThrow(width: number, height: number, release: Shake, reduced = false,
  held?: Chamber, result?: number): Toss {
  const size = dieSize(width, height);
  const cup = held && cupCenter(width, height, release);
  const radius = size * .94 + 6;
  let x = held && cup ? cup.x + held.x*size : clamp(release.x, radius, width - radius);
  let y = held && cup ? cup.y + (cupOffset + held.y)*size : clamp(release.y, radius, height - radius);
  const frames: Pose[] = [];
  if (reduced) {
    frames.push({ x, y, height: 0, axes: upright, impact: 0 });
    return { frames, width, height, size, reduced, values: labels(upright, result ?? 1), duration: HOLD_MS };
  }
  const power = clamp(release.speed / 2200, 0, 1);
  const speed = size * (6 + power * 29);
  const heading = Math.atan2(release.vy, release.vx);
  let vx = Math.cos(heading) * speed, vy = Math.sin(heading) * speed;
  let z = 0, vz = size * (4 + 7 * power);
  const gravity = size * 45;
  let axes = held?.axes ?? upright;
  const values = held?.values ?? labels(upright, 5);
  frames.push({ x, y, height: 0, axes, impact: 0 });
  let spin = 11 + 29 * power;
  const steps = Math.round(HZ * (.49 + power * .85));
  for (let i = 0; i < steps; i++) {
    let impact = 0;
    x += vx / HZ;
    y += vy / HZ;
    vz -= gravity / HZ;
    z += vz / HZ;
    if (x < radius || x > width - radius) {
      x = clamp(x, radius, width - radius);
      impact = Math.abs(vx);
      vx *= -.69;
      vy *= .94;
    }
    if (y < radius || y > height - radius) {
      y = clamp(y, radius, height - radius);
      impact = Math.max(impact, Math.abs(vy));
      vy *= -.69;
      vx *= .94;
    }
    if (z < 0) {
      z = 0;
      impact = Math.max(impact, -vz);
      vz = vz < -size ? -vz * .42 : 0;
    }
    // Air drag, then rolling friction. A wall strike redirects the tumble.
    const drag = Math.exp(-(z > 0 ? .95 : 4.2) / HZ);
    vx *= drag; vy *= drag;
    spin *= Math.exp(-(z > 0 ? .7 : 4) / HZ);
    const blend = held ? Math.min(1, i/(HZ*.1)) : 1;
    if (held) axes = turn(axes, 1, .35, -.24, held.spin*(1-blend)/HZ);
    axes = turn(axes, -vy, vx, size * 2, spin * blend / HZ);
    frames.push({ x, y, height: z, axes, impact: impact / size });
  }

  // Keep the same six textures attached throughout. Distribute the correction
  // across the tumble, leaving the first frames and release speed intact.
  if (result !== undefined) {
    const target = values.findIndex(v => v === result || 7-v === result);
    const [u,v,w] = axes[target];
    const side = values[target] === result ? 1 : -1;
    const tilt = Math.acos(clamp(w*side, -1, 1));
    const correction = tilt > Math.PI*.75 ? Math.PI : tilt > Math.PI*.25 ? Math.PI/2 : 0;
    if (correction) {
      const axisX = u === 0 && v === 0 ? 1 : v*side;
      for (let i = 1; i <= steps; i++) {
        const t = clamp((i/steps - .08)/.82, 0, 1);
        const angle = correction*t*t*(3-2*t);
        frames[i].axes = turn(frames[i].axes, axisX, -u*side, 0, angle);
      }
      axes = frames[steps].axes;
    }
  }

  // Rock onto the closest flat side with a small damped overshoot.
  const [a,b,c] = axes[top(axes)];
  const angle = Math.acos(Math.min(1, Math.abs(c)));
  const sign = Math.sign(c);
  const settle = Math.round(HZ * .19);
  for (let i = 1; i <= settle; i++) {
    const t = i / settle;
    const tilt = angle * (1 - (1-t)**2 * Math.cos(t * 5));
    x = clamp(x + vx * (1-t) / HZ, radius, width - radius);
    y = clamp(y + vy * (1-t) / HZ, radius, height - radius);
    frames.push({ x, y, height: z * (1-t), axes: turn(axes, b*sign, -a*sign, 0, tilt), impact: 0 });
  }
  return { frames, width, height, size, values, cup, reduced, duration: frames.length * 1000 / HZ + HOLD_MS };
}
