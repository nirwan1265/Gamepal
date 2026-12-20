type Position = { x: number; z: number };
type Motion = Position & { vx: number; vz: number };

// A touch gives the ball a velocity. Between touches turf friction slows it
// until the runner catches up. Changing direction cannot teleport the ball.
export function dribble(p: Motion & { yaw: number }, b: Motion, dt: number, control: number, cut = 0) {
  const speed = Math.hypot(p.vx, p.vz);
  const dx = b.x - p.x,
    dz = b.z - p.z;
  const gap = Math.hypot(dx, dz);
  const running = Math.min(1, Math.max(0, (speed - 4.6) / 3.6));
  const loose = (100 - control) / 50;
  const foot = 0.75 + 0.09 * running * loose;
  const nx = speed > 0.6 ? p.vx / speed : Math.sin(p.yaw);
  const nz = speed > 0.6 ? p.vz / speed : Math.cos(p.yaw);
  const ahead = dx * nx + dz * nz;
  const closing = (b.vx - p.vx) * nx + (b.vz - p.vz) * nz;
  // During a sprint cut the ball continues along the old run. A sharp
  // reversal takes longer to recover than a shallow cut.
  if (cut > 0) {
    const roll = Math.exp(-dt * 2.1);
    b.vx *= roll;
    b.vz *= roll;
    b.x += b.vx * dt;
    b.z += b.vz * dt;
    return false;
  }
  let touch = false;
  const turning = speed > 0.6 && ahead < gap * 0.96;
  // Cushion a turn with the inside of the foot while within a stride.
  if (turning && gap < 2.3 + (control - 50) * 0.003) {
    b.vx = p.vx + (nx * foot - dx) * 11;
    b.vz = p.vz + (nz * foot - dz) * 11;
  } else if (gap <= foot && (closing <= 0 || ahead < 0.35)) {
    // Harder pushes and longer gaps between touches at full sprint.
    const push = (0.8 + loose * (1.35 + 7.4 * running)) * Math.min(1, speed / 3);
    const kick = speed + push + Math.max(0, foot - ahead) * 5;
    b.vx = nx * kick - (dx - nx * ahead) * 6;
    b.vz = nz * kick - (dz - nz * ahead) * 6;
    touch = speed > 1;
  }
  const braking =
    speed < 1 || (closing > 2.5 && speed < 5) || gap > foot + 0.12 + loose * (0.12 + 1.17 * running);
  const drag = Math.exp(-dt * (braking ? 22 : 3.1));
  b.vx *= drag;
  b.vz *= drag;
  b.x += b.vx * dt;
  b.z += b.vz * dt;
  return touch;
}

// A moving boot sweeps a narrow capsule in the committed slide direction.
// Reaching a player's centre with a wide proximity circle isn't a ball touch.
export function bootContact(
  p: Position & { yaw: number },
  ball: Position,
  extension: number,
  rating: number,
) {
  const dx = ball.x - p.x,
    dz = ball.z - p.z;
  const nx = Math.sin(p.yaw),
    nz = Math.cos(p.yaw);
  const reach = 0.55 + extension * (0.65 + (rating - 50) * 0.004);
  const along = Math.max(0, Math.min(reach, dx * nx + dz * nz));
  return Math.hypot(dx - nx * along, dz - nz * along) <= 0.49;
}

export function fromBehind(p: Position, victim: Position & { yaw: number }) {
  const dx = p.x - victim.x,
    dz = p.z - victim.z;
  return dx * Math.sin(victim.yaw) + dz * Math.cos(victim.yaw) < -0.55 * Math.hypot(dx, dz);
}

// Roll around the axis perpendicular to travel. Preserve orientation through turns.
export function rollBall(q: number[], dx: number, dz: number, radius: number) {
  const distance = Math.hypot(dx, dz);
  if (!distance) return;
  const half = distance / (2 * radius);
  const scale = Math.sin(half) / distance;
  const a = dz * scale,
    c = -dx * scale,
    w = Math.cos(half);
  const [x, y, z, r] = q;
  q[0] = w * x + a * r - c * y;
  q[1] = w * y + c * x - a * z;
  q[2] = w * z + c * r + a * y;
  q[3] = w * r - a * x - c * z;
}
