import { rules, type Match } from '../../games/football/engine';

// Send the longest runs first so later arrivals never run through a stationary teammate.
// This is a presentation pose only. Kickoff positions are ready from frame one.
export const entranceDuration = 4.25;
export function enteringPlayers(players: Match['players'], elapsed: number) {
  if (elapsed >= entranceDuration) return players;
  const visible: Match['players'] = [];
  const ranks = [0, 1].map((side) =>
    players
      .filter((p) => p.side === side)
      .sort((a, b) => Math.hypot(b.x, b.z + rules.width) - Math.hypot(a.x, a.z + rules.width)),
  );
  for (const p of players) {
    const t = elapsed - ranks[p.side].indexOf(p) * 0.31;
    if (t < 0) continue;
    const start = p.side ? 0.78 : -0.78;
    const dx = p.x - start,
      dz = p.z + rules.width;
    const distance = Math.hypot(dx, dz);
    // Two steps through the tunnel, then fan out across the turf.
    const duration = 0.22 + distance / 17.5;
    if (t >= duration) {
      visible.push(p);
      continue;
    }
    const progress = Math.max(0, (t - 0.22) / (duration - 0.22));
    const u = progress * (1.18 - 0.18 * progress);
    const settle = Math.max(0, 1 - (duration - t) / 0.22);
    const heading = Math.atan2(dx, dz) * Math.min(1, Math.max(0, (t - 0.14) / 0.2));
    visible.push({
      ...p,
      x: start + dx * u,
      z: -rules.width - Math.max(0, 0.22 - t) * 8 + dz * u,
      yaw: heading + (p.yaw - heading) * settle,
      vx: 0,
      vz: 6 * (1 - settle),
      stride: t * 19,
    });
  }
  return visible;
}
