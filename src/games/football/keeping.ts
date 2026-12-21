import pitch from './pitch.json';
import type { Match, Player } from './engine';
import { smooth } from './skills';

export const diveDuration = 0.76;

// Push off, reach for the ball, then absorb the landing on the side
// before gathering the knees under the body. Collision follows the reach.
export function divePose(remaining: number) {
  const t = diveDuration - remaining;
  const reach = smooth(0.015, 0.21, t) * (1 - smooth(0.31, 0.52, t));
  const lean = smooth(0.025, 0.245, t) * (1 - smooth(0.47, diveDuration, t));
  const land = smooth(0.24, 0.47, t) * (1 - smooth(0.5, diveDuration, t));
  const crouch =
    smooth(0, 0.05, t) * (1 - smooth(0.05, 0.13, t)) +
    smooth(0.46, 0.59, t) * (1 - smooth(0.59, diveDuration, t));
  return { reach, lean, land, crouch };
}

export function keeperContact(p: Player, b: Match['ball']) {
  const lateral = b.z - p.z;
  const stretch = p.dive && lateral * p.diveSide > 0 ? divePose(p.dive).reach : 0;
  const across = 1.02 + 1.15 * stretch;
  const high = 2.26 + 0.56 * stretch * p.diveHeight;
  // A long arm to the side does not extend the keeper toward the shooter.
  if (b.y > high || ((p.x - b.x) / 0.94) ** 2 + (lateral / across) ** 2 > 1) return;
  if (!p.dive && Math.abs(lateral) <= 0.45 && b.y <= 1.98) return 'catch';
  return 'parry';
}

export function deflect(p: Player, b: Match['ball']) {
  const speed = Math.hypot(b.vx, b.vz, b.vy);
  const offset = b.z - p.z;
  const side = Math.abs(offset) > 0.08 ? Math.sign(offset) : p.dive ? p.diveSide : Math.sign(b.vz) || 1;
  const angle = Math.min(1, Math.abs(offset) * 0.64 + (p.dive ? 0.32 : 0));
  const rebound = Math.min(21, 5 + 0.46 * speed);
  // Wider contacts glance toward the touchline. High gloves tip the ball up.
  const fingertip =
    p.dive && speed > 15 && Math.abs(offset) > 1.4 && Math.abs(b.z) > pitch.goalHalfWidth - 1.05;
  b.vx = (p.side ? -1 : 1) * rebound * (fingertip ? -0.36 : 0.76 - angle * 0.42);
  b.vz = side * rebound * (0.62 + angle * 0.32);
  b.vy = Math.min(5.6, 1.05 + b.y * 1.24 + Math.abs(b.vy) * 0.17);
}

// Aim past the nearest shoulder when a player is directly on the route home.
// The regular player collision solver still handles the final movement.
export function recoveryRun(g: Match, p: Player, x: number, z: number, diameter: number) {
  const dx = x - p.x,
    dz = z - p.z;
  const range = Math.max(0.001, Math.hypot(dx, dz));
  const ux = dx / range,
    uz = dz / range;
  let nearest = Math.min(range, 3 * diameter),
    offset = 0;
  for (const other of g.players) {
    if (other === p || other.bench) continue;
    const rx = other.x - p.x,
      rz = other.z - p.z;
    const ahead = rx * ux + rz * uz;
    const across = rz * ux - rx * uz;
    if (ahead <= 0 || ahead >= nearest || Math.abs(across) >= diameter) continue;
    nearest = ahead;
    offset = (across > 0 ? -1 : 1) * (diameter * 1.18 - Math.abs(across));
  }
  return { x: ux * nearest - uz * offset, z: uz * nearest + ux * offset };
}
