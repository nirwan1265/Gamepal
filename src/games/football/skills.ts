import type { Match, Player, Point } from './engine';
import pitch from './pitch.json';

export const skillNames = {
  stepOver: 'Stepover',
  feint: 'Body feint',
  nutmeg: 'Nutmeg',
  roll: 'Ball roll',
} as const;
export type Skill = keyof typeof skillNames;
export type Footwork = {
  kind: Exclude<Skill, 'nutmeg'>;
  age: number;
  duration: number;
  forward: Point;
  side: number;
  marker: number;
};
const durations = { stepOver: 0.68, feint: 0.56, roll: 0.62 };

function heading(p: Player, x: number, z: number) {
  const n = Math.hypot(x, z);
  return n > 0.1 ? { x: x / n, z: z / n } : { x: Math.sin(p.yaw), z: Math.cos(p.yaw) };
}

// Commit only the first standing defender in the dribbler's lane. Existing
// challenges still run their course, and the covering player stays live.
export function beginMove(g: Match, p: Player, kind: Footwork['kind'], x: number, z: number): Footwork {
  const forward = heading(p, x, z);
  let marker = -1,
    best = 4.15,
    offset = 0;
  for (const q of g.players) {
    if (q.side === p.side || q.keeper || q.bench || q.stun || q.frozen || q.challengeTime || q.followThrough)
      continue;
    const dx = q.x - p.x,
      dz = q.z - p.z;
    const along = forward.x * dx + forward.z * dz;
    const across = forward.z * dx - forward.x * dz;
    const cost = along + Math.abs(across) * 0.65;
    if (along < 0.55 || Math.abs(across) > 1.5 || cost >= best) continue;
    marker = q.id;
    best = cost;
    offset = across;
  }
  // Exit away from pressure, with a bias toward the inside at the boards.
  const side = Math.abs(offset) > 0.14 ? -Math.sign(offset) : 1;
  const nearWall =
    Math.abs(p.z - side * forward.x * 2.6) > pitch.halfWidth - 0.6 ||
    Math.abs(p.x + side * forward.z * 2.6) > pitch.halfLength - 0.6;
  return { kind, age: 0, duration: durations[kind], forward, side: nearWall ? -side : side, marker };
}

export function smooth(start: number, end: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

// Local +x is the player's right. The plant, change of weight and exit
// share a clock with the boot and shoulder animation.
export function footwork(m: Footwork) {
  const t = m.age / m.duration;
  const roll = m.kind === 'roll';
  const sell = m.kind === 'feint';
  const cut = smooth(roll ? 0.09 : sell ? 0.2 : 0.28, roll ? 0.43 : 0.47, t);
  const exit = smooth(0.48, 0.82, t);
  const plant = Math.sin(Math.PI * Math.min(1, t / (sell ? 0.38 : 0.46)));
  const lateral = (roll ? 5.4 : 6.6) * cut * (1 - exit) - (sell ? 2.1 : 0.65) * plant;
  const drive = 0.7 + 2.1 * cut + 5.4 * exit;
  const across = (roll ? 0.92 : 0.72) * cut * (1 - exit) - (roll ? 0.23 : 0.06) * plant;
  const ahead = 0.58 + 0.31 * exit;
  return { lateral, drive, across, ahead, plant, cut, exit };
}

export function moveVector(m: Footwork, forward: number, lateral: number) {
  return {
    x: forward * m.forward.x + lateral * m.side * m.forward.z,
    z: forward * m.forward.z - lateral * m.side * m.forward.x,
  };
}

export function touchSkill(m: Footwork, p: Player, b: Match['ball'], dt: number) {
  const { ahead, across } = footwork(m);
  const aim = moveVector(m, ahead, across);
  // Cushion an incoming sprint touch without snapping the ball to the boot.
  const dx = p.x + aim.x - b.x,
    dz = p.z + aim.z - b.z;
  const gain = Math.min(23, 10 / Math.max(0.01, Math.hypot(dx, dz)));
  b.vx = p.vx + dx * gain;
  b.vz = p.vz + dz * gain;
  b.x += b.vx * dt;
  b.z += b.vz * dt;
}

// A nutmeg is a low pass to a real runner behind a nearby marker. Check
// the line again at contact so a closed gap or a tackle can stop it.
export function nutmegLane(g: Match, p: Player, x: number, z: number) {
  const dir = heading(p, x, z);
  let best = -Infinity;
  let choice: { receiver: number; marker: number } | undefined;
  for (const q of g.players) {
    if (q.side !== p.side || p === q || q.bench || q.stun || q.frozen || q.challengeTime) continue;
    const dx = q.x - g.ball.x,
      dz = q.z - g.ball.z,
      len = Math.hypot(dx, dz);
    const dot = (dir.x * dx + dir.z * dz) / len;
    if (len < 2 || dot < 0.65) continue;
    for (const r of g.players) {
      if (r.side === p.side || r.keeper || r.bench || r.challengeTime || r.stun || r.frozen) continue;
      const rx = r.x - g.ball.x,
        rz = r.z - g.ball.z;
      const along = (rx * dx + rz * dz) / len;
      const gap = Math.abs(rx * dz - rz * dx) / len;
      if (along < 0.25 || along > Math.min(4.5, len - 1) || gap > 0.52) continue;
      const score = dot * 6 - gap * 2 - along * 0.24 - len * 0.035;
      if (score > best) {
        choice = { receiver: q.id, marker: r.id };
        best = score;
      }
    }
  }
  return choice;
}
