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

// Pick a short dribbling lane for the computer carrier. Cut in near the
// end line and escape sideways or backwards if the defence shuts the lane.
function driveTarget(g: Match, p: Player) {
  const d = p.side ? -1 : 1;
  const shielding = p.role === 'attacker' && clearance(g, p, p.side ? 0 : 1) < 3.4;
  const cutInside = p.x * d > half - 5 && Math.abs(p.z) > 4;
  let best = Infinity;
  let target: Point = { x: p.x, z: p.z };
  for (const [depth, across] of [
    [4, -clamp(p.z * 0.35, 3)],
    [3, -3],
    [3, 3],
    [0, -3],
    [0, 3],
    [-2, -2],
    [-2, 2],
  ]) {
    const spot = { x: p.x + d * depth, z: p.z + across };
    if (Math.abs(spot.x) > half - 1 || Math.abs(spot.z) > width - 1) continue;
    const room = clearance(g, spot, p.side ? 0 : 1);
    const crowd =
      Math.max(0, 2.8 - room) +
      Math.max(0, 1.7 - lane(g, p, spot)) +
      Math.max(0, 2 - clearance(g, spot, p.side, p.id));
    const cost =
      crowd * 5 -
      (shielding ? Math.min(6, room) * 1.3 : 0) +
      Math.abs(spot.z) * (cutInside ? 1.5 : 0.18) +
      (shielding ? -0.12 : cutInside ? 0.5 : -0.85) * depth;
    if (cost < best) {
      target = spot;
      best = cost;
    }
  }
  return target;
}

// Express depth in the team's attacking direction. Change the preferred side
// on a completed pass, never on every AI tick while a player holds the ball.
export function firstLook(g: Match, side: Team) {
  const formation = side ? '2-2-2' : g.formation;
  if (!side && g.tactic !== 'Balance') return g.tactic === 'Attack' ? 1 : -1;
  if (formation === '2-2-2') return g.buildUp % 2 === 0 ? 1 : -1;
  return formation === '3-2-1' ? -1 : 1;
}

// Move the lines together, leaving a passing option behind the ball in Balance.
// A defensive counter has one outlet, even with three forwards in the formation.
function supportLine(g: Match, p: Player, outlet: number) {
  const tactic = p.side ? 'Balance' : g.tactic;
  const x = (p.side ? -1 : 1) * g.ball.x;
  const back = p.role === 'defender',
    mid = p.role === 'midfielder';
  if (tactic === 'Defend') {
    if (p.id === outlet) return Math.max(5, x + 10);
    return Math.min(back ? -17 : -7, x * 0.62 - (back ? 20 : mid ? 9 : 5));
  }
  if (tactic === 'Attack') {
    return x * 0.72 + (back ? -2 : mid ? 10 : 22);
  }
  return x * 0.65 + (back ? -15 : mid ? 2 : 14);
}

function tacticAllowsRuns(g: Match, p: Player) {
  return p.side === 1 || g.tactic !== 'Defend';
}

function support(g: Match, p: Player, outlet: number, reserved: Point[]) {
  const d = p.side ? -1 : 1;
  const carrier = g.players[g.owner];
  const counter = p.id === outlet;
  const preferred = counter ? 1 : firstLook(g, p.side);
  const wingPlay = carrier && Math.abs(carrier.z) > 4 && tacticAllowsRuns(g, p);
  const nearWing = wingPlay && Math.sign(p.lane) === Math.sign(carrier.z);
  const checkShort = nearWing && p.role === 'midfielder';
  const diagonal = wingPlay && !nearWing && p.role === 'attacker';
  const runDepth = diagonal ? (p.side && g.opponentStyle === 'Counter' ? 10 : 6) : checkShort ? -4 : 0;
  const home = clamp(supportLine(g, p, outlet) + runDepth, half - 4);
  const centre = (diagonal ? p.lane * 0.45 : p.lane) * (g.ball.x * d > 20 ? 0.75 : 1) + g.ball.z * 0.24;
  let best = Infinity;
  // Search both sides of this player's slot. A clear lane in the preferred
  // direction wins, then the closest safe alternative. Reserve it for this run.
  for (const direction of [preferred, -preferred]) {
    for (const offset of [2, 5]) {
      const depth = home + direction * offset;
      if (Math.abs(depth) > half - 2) continue;
      for (const across of [0, -4, 4, -8, 8]) {
        const spot = { x: d * depth, z: centre + across };
        if (Math.abs(spot.z) > width - 1.5) continue;
        const room = clearance(g, spot, p.side ? 0 : 1);
        let spacing = clearance(g, spot, p.side, p.id);
        for (const taken of reserved) spacing = Math.min(spacing, dist(spot, taken));
        const path = carrier ? lane(g, carrier, spot) : 6;
        const crowd = Math.max(0, 3.4 - room) + Math.max(0, 5 - spacing) + Math.max(0, 1.35 - path);
        const cost =
          (crowd > 0 ? 100 + crowd * 10 : 0) +
          (direction === preferred ? 0 : 10) +
          dist(spot, p) * 0.45 +
          Math.abs(across) * 0.42 +
          offset * 0.45;
        if (cost < best) {
          best = cost;
          p.run = spot;
        }
      }
    }
  }
  reserved.push(p.run);
}

function canCover(p: Player) {
  return !p.bench && !p.keeper && !p.stun && !p.frozen && !p.challengeTime && !p.followThrough;
}

// Stay between the runner and the centre of our goal. Lead a moving player
// slightly so they can't slip past just by sprinting between tactical updates.
export function markSpot(p: Player, q: Player) {
  const x = q.x + q.vx * 0.18,
    z = q.z + q.vz * 0.18;
  const dx = (p.side ? half : -half) - x;
  const stretch = Math.min(1, 1.75 / Math.max(0.01, Math.hypot(dx, z)));
  return { x: clamp(x + dx * stretch, half - 0.65), z: clamp(z * (1 - stretch), width - 0.65) };
}

export function assignRuns(g: Match, side: Team, chaser: number) {
  const d = side ? -1 : 1,
    b = g.ball;
  const attacking = g.players[g.last].side === side;
  const tactic = side ? 'Balance' : g.tactic;
  const available: Player[] = [];
  for (const p of g.players) {
    if (p.side !== side) continue;
    p.mark = -1;
    if (
      !canCover(p) ||
      p.id === chaser ||
      p.id === g.selected ||
      p.id === g.owner ||
      p.id === g.target || (g.exchange?.destination && g.exchange.runner === p.id)
    )
      continue;
    available.push(p);
  }
  const goal = { x: -d * half, z: 0 };
  const threats = g.players
    .filter(
      (q) =>
        q.side !== side &&
        !q.keeper &&
        !q.bench &&
        (attacking ? d * q.x <= 0 : tactic !== 'Defend' || d * q.x <= 0),
    )
    .sort((a, b) => dist(a, goal) - dist(b, goal));
  // Keep cover for the most advanced rival, whatever their listed position.
  // Use a stand-in if every back is pressing, suspended or under manual control.
  for (const q of threats) {
    if (!available.length) break;
    const backs = available.filter((p) => p.role === 'defender');
    if (!backs.length && q !== threats[0]) break;
    const midfield = available.filter((p) => p.role === 'midfielder');
    const candidates = backs.length ? backs : midfield.length ? midfield : available;
    const cost = (p: Player) => dist(p, q) + 0.12 * Math.abs(p.lane - q.z);
    const marker = candidates.reduce((a, b) => (cost(a) <= cost(b) ? a : b));
    marker.mark = q.id;
    marker.run = markSpot(marker, q);
    available.splice(available.indexOf(marker), 1);
    if (attacking) break;
  }
  let outlet = -1;
  if (tactic === 'Defend') {
    for (const p of g.players) {
      if (p.side === side && p.role === 'attacker' && canCover(p) && p.mark < 0) outlet = p.id;
    }
  }
  if (attacking) {
    const reserved: Point[] = [];
    const carrier = g.players[g.owner];
    if (carrier?.side === 1 && !carrier.keeper) {
      carrier.run = driveTarget(g, carrier);
      reserved.push(carrier.run);
    }
    for (const p of available) support(g, p, outlet, reserved);
    return;
  }
  // One spare teammate screens the inside outlet behind the pressing player.
  if (g.owner >= 0 && chaser >= 0 && available.length) {
    const depth = side && g.opponentStyle === 'High press' ? 3 : 6;
    const screen = { x: clamp(b.x - d * depth, half - 2), z: clamp(b.z * 0.65, width - 2) };
    const cover = available.reduce((a, c) => dist(a, screen) < dist(c, screen) ? a : c);
    cover.run = screen;
    available.splice(available.indexOf(cover), 1);
  }
  for (const p of available) {
    const back = p.role === 'defender',
      mid = p.role === 'midfielder';
    const line = back ? Math.min(-10, b.x * d - 7) : mid ? b.x * d * 0.72 - 6 : b.x * d * 0.5 + 7;
    const depth = tactic === 'Defend' ? supportLine(g, p, outlet) : line + (tactic === 'Attack' ? 4 : 0);
    p.run = { x: d * clamp(depth, half - 4), z: clamp(p.lane * 0.67 + b.z * 0.38, width - 2) };
  }
}

// A lead pass has to leave enough time for the runner to meet it. Average
// passers tend to overhit it. Training narrows both weight and lateral error.
export function throughTarget(
  p: Player,
  q: Player,
  lob: boolean,
  rating: number,
  noise: number,
  weight?: number,
) {
  const d = p.side ? -1 : 1;
  const lead =
    weight !== undefined
      ? 1 + weight * (lob ? 10 : 8)
      : Math.min(lob ? 7 : 5.5, 1.6 + dist(p, q) * (lob ? 0.22 : 0.16));
  const error = (100 - rating) / 50;
  return {
    x: clamp(q.x + d * (lead + error * (1.65 + noise * 0.85)), half - 1.2),
    z: clamp(q.z + clamp(q.vz * 0.48, 2.6) + noise * error * 1.85, width - 1),
  };
}

// An isolated keeper is a finishing chance. Check both posts before
// recycling possession, preferring the side farther from the keeper.
export function openFinish(g: Match, p: Player, range: number) {
  if (p.role !== 'attacker' && p.role !== 'midfielder') return;
  const goalX = p.side ? -half : half;
  const depth = Math.abs(goalX - p.x);
  if (Math.hypot(depth, p.z) > range || Math.abs(p.z) > depth + 3) return;
  const keeper = g.players.find((q) => q.keeper && q.side !== p.side);
  const far = ((keeper?.z ?? 0) >= 0 ? -1 : 1) * (pitch.goalHalfWidth - 1);
  for (const z of [far, -far]) {
    if (lane(g, p, { x: goalX, z }) > 1.05) return z;
  }
}

export function closestBlocker(g: Match) {
  let best = Infinity;
  let id = -1;
  for (const p of g.players) {
    if (!p.side || !canCover(p)) continue;
    const gap = dist(p, g.ball);
    if (gap < best) {
      best = gap;
      id = p.id;
    }
  }
  return id;
}

// Read the carrier's body, not the private aim input. Approach the line
// from the side when caught behind the shooter to avoid running into them.
export function blockSpot(g: Match, p: Player) {
  const b = g.ball,
    shooter = g.players[g.owner];
  const yaw = g.charging ? g.shotYaw : shooter.yaw;
  const forward = Math.sin(yaw) >= 0.1;
  const dx = forward ? half - b.x : Math.sin(yaw);
  const dz = forward ? -b.z : Math.cos(yaw);
  const length = Math.max(0.01, Math.hypot(dx, dz));
  const nx = dx / length,
    nz = dz / length;
  const rx = p.x - shooter.x,
    rz = p.z - shooter.z;
  const across = rz * nx - rx * nz;
  if (rx * nx + rz * nz < 0.6 && Math.abs(across) < 1.35) {
    const side = across >= 0 ? 1 : -1;
    return { x: b.x - nz * side * 1.8, z: b.z + nx * side * 1.8 };
  }
  // Leave a way around the block. The approach side decides which
  // shoulder of the shooting lane the defender covers.
  const reach = Math.min(3, Math.max(1.35, dist(p, b)), forward ? length * 0.7 + 0.5 : 3);
  const offset = clamp(across, 0.42);
  return { x: b.x + nx * reach - nz * offset, z: b.z + nz * reach + nx * offset };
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
    // Wait for support and prefer a square outlet over recycling deep.
    const recycle = p.role === 'attacker' && gain < -3;
    if (recycle && g.possession < 1.65) continue;
    const forward = gain > 2;
    const possessionStyle = p.side === 1 && g.opponentStyle === 'Possession';
    if (!forward && !blocked && !(possessionStyle && distance < 14 && gain >= -3)) continue;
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
      (possessionStyle && distance < 14 ? 2.5 : 0) +
      (p.side && g.opponentStyle === 'Counter' && forward ? Math.min(5, gain * 0.35) : 0) +
      Number(preferred) * 5 -
      Number(recycle) * 24 +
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
