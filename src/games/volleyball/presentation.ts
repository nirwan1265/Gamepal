import type { Match } from './engine';

export function playerPose(g: Match, id: number) {
  const p = g.players[id];
  if (p.swing) return p.pose;
  if (p.intent === 'pass') return g.touches === 1 ? 'Set' : 'Bump';

  const attacking = p.airborne && g.touches === 2 && g.receiver === id;
  if (id === 0) {
    // Only releaseSpike starts a rally swing. A falling set never moves the hitting arm.
    if (g.aiming) return 'Windup';
    if (attacking || (p.airborne && g.last === id)) return 'Jump';
  } else if (p.intent === 'spike' || attacking) {
    return 'Spike';
  }
  return 'Ready';
}
