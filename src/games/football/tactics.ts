import type { Match, Player, Point, Team } from './engine';
import pitch from './pitch.json';

const { halfLength: half, halfWidth: width } = pitch;
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v));
export function lane(g: Match, p: Player, end: Point) {
  const dx = end.x - p.x,
    dz = end.z - p.z,
    len = Math.max(0.1, dx * dx + dz * dz);
  let closest = 6;
  for (const q of g.players) {
    if (q.bench || q.side === p.side || q.keeper || q.frozen) continue;
    const f = ((q.x - p.x) * dx + (q.z - p.z) * dz) / len;
    if (f > 0.06 && f < 1.05) closest = Math.min(closest, Math.hypot(p.x + f * dx - q.x, p.z + f * dz - q.z));
  }
  return closest;
}

function clearance(g: Match, point: Point, side: Team, skip = -1) {
  let gap = 10;
  for (const q of g.players) {
    if (q.side === side && q.id !== skip && !q.bench && !q.frozen) gap = Math.min(gap, dist(q, point));
  }
  return gap;
}

// Sample nearby passing lanes on a tactical clock, independently of the physics ticks.
function support(g: Match, p: Player, d: number, carrier: Player | undefined) {
  const b = g.ball,
    x = b.x * d;
  const back = p.role === 'defender',
    mid = p.role === 'midfielder';
  const showing = mid && (carrier?.role === 'defender' || carrier?.keeper);
  const breaking = !back && !mid && carrier?.role === 'midfielder';
  const depth = back
    ? Math.min(4, x - 13)
    : mid
      ? x + (showing ? 10 : x > 9 ? -8 : 4)
      : x + (breaking ? 16 : 12);
  const home = back
    ? Math.max(-half + 6, depth)
    : mid
      ? clamp(depth, half - 12)
      : Math.max(-3, Math.min(half - 5, depth));
  const centre = p.lane * (x > 16 ? 0.68 : 1) + b.z * (back ? 0.26 : 0.17);
  let best = -Infinity;
  for (const forward of [0, 4, -4])
    for (const across of [0, 5, -5]) {
      const spot = { x: d * clamp(home + forward, half - 4), z: clamp(centre + across, width - 2) };
      const room = clearance(g, spot, p.side ? 0 : 1);
      const spacing = clearance(g, spot, p.side, p.id);
      const path = carrier ? lane(g, carrier, spot) : 0;
      const value =
        Math.min(6, room) +
        Math.min(3, path) * (showing ? 1.6 : 0.9) -
        Math.max(0, 7 - spacing) * 2 -
        Math.max(0, 6 - dist(spot, b)) * 2 -
        (Math.abs(forward) + Math.abs(across)) * 0.28 -
        dist(spot, p) * 0.08 +
        (breaking ? forward * 0.21 : 0);
      if (value > best) {
        best = value;
        p.run = spot;
      }
    }
}

export function assignRuns(g: Match, side: Team, chaser: number) {
  const d = side ? -1 : 1,
    b = g.ball,
    carrier = g.players[g.owner];
  const attacking = g.players[g.last].side === side;
  const available = g.players.filter(
    (p) => p.side === side && !p.bench && !p.keeper && p.id !== chaser && p.id !== g.selected,
  );
  if (attacking) {
    for (const p of available) if (p !== carrier && p.id !== g.target) support(g, p, d, carrier);
    return;
  }
  // Pair markers with separate threats. Leave the carrier to the pressing player.
  const threats = g.players
    .filter((q) => q.side !== side && !q.bench && q.role === 'attacker' && q !== carrier)
    .sort((a, b) => d * (a.x - b.x));
  const backs = available.filter((p) => p.role === 'defender');
  for (const q of threats) {
    if (!backs.length) break;
    const cost = (p: Player) => dist(p, q) + 0.4 * Math.abs(p.lane - q.z);
    const marker = backs.reduce((a, b) => (cost(a) < cost(b) ? a : b));
    backs.splice(backs.indexOf(marker), 1);
    marker.run = {
      x: clamp(q.x - d * 1.8 + q.vx * 0.24, half - 2),
      z: clamp(q.z + q.vz * 0.24 + (b.z - q.z) * 0.085, width - 1),
    };
  }
  for (const p of available) {
    if (p.role === 'defender' && !backs.includes(p)) continue;
    const back = p.role === 'defender',
      mid = p.role === 'midfielder';
    const line = back ? Math.min(-10, b.x * d - 7) : mid ? b.x * d * 0.72 - 6 : b.x * d * 0.5 + 7;
    p.run = { x: d * clamp(line, half - 4), z: clamp(p.lane * 0.67 + b.z * 0.38, width - 2) };
  }
}

// A lead pass has to leave enough time for the runner to meet it. Average
// passers tend to overhit it. Training narrows both weight and lateral error.
export function throughTarget(p: Player, q: Player, lob: boolean, rating: number, noise: number) {
  const d = p.side ? -1 : 1;
  const lead = Math.min(lob ? 7 : 5.5, 1.6 + dist(p, q) * (lob ? 0.22 : 0.16));
  const error = (100 - rating) / 50;
  return {
    x: clamp(q.x + d * (lead + error * (1.65 + noise * 0.85)), half - 1.2),
    z: clamp(q.z + clamp(q.vz * 0.48, 2.6) + noise * error * 1.85, width - 1),
  };
}

export function choosePass(g: Match, p: Player) {
  const d = p.side ? -1 : 1,
    opponent = p.side ? 0 : 1;
  const pressure = clearance(g, p, opponent) < 3.4;
  const ahead = { x: p.x + 6 * d, z: p.z * 0.86 };
  const blocked = pressure || lane(g, p, ahead) < 2 || Math.abs(p.z) > width - 2;
  let best = -Infinity;
  let choice: { id: number; lob: boolean; through: boolean } | undefined;
  for (const q of g.players) {
    if (q.side !== p.side || q === p || q.bench || q.stun || q.frozen || q.challengeTime || q.keeper)
      continue;
    const gain = (q.x - p.x) * d,
      distance = dist(p, q);
    if (distance < 3 || distance > 38) continue;
    const forward = gain > 2;
    if (!forward && !blocked) continue;
    const run = throughTarget(p, q, false, 100, 0);
    const space = clearance(g, run, opponent);
    const through =
      forward &&
      q.role === 'attacker' &&
      p.role !== 'attacker' &&
      space > 4 &&
      (run.x - q.x) * d > 3 &&
      q.vx * d > -1;
    const room = through ? space : clearance(g, q, opponent);
    if (room < 2.1) continue;
    const path = lane(g, p, through ? run : q);
    const lob = path < 1.6 || distance > 24;
    if (lob && distance < 7) continue;
    const preferred =
      (p.role === 'defender' && q.role === 'midfielder') ||
      (p.role === 'midfielder' && q.role === 'attacker') ||
      (blocked && !forward && q.role === 'defender');
    const score =
      Number(preferred) * 5 +
      Number(through) * 2 +
      Math.min(6, room) +
      Math.min(3, path) +
      Math.min(14, Math.max(0, gain)) * 0.32 -
      distance * 0.17 -
      Number(lob) * 1.5;
    if (score > best) {
      best = score;
      choice = { id: q.id, lob, through };
    }
  }
  if (!blocked && (p.role === 'attacker' || best < 10)) return;
  return choice;
}
