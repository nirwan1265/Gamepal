import type { Match, Player, Point, Team } from './engine';
import type { Formation } from './formations';
import type { Attempt } from './aerial';
import pitch from './pitch.json';

const { halfLength: half, halfWidth: width, boxDepth, boxHalfWidth, spotDistance } = pitch;

// Box, edge, cover. The corner taker returns to the last edge slot.
// On defence the last column is the high counterattacker.
export const corners = {
  '2-2-2': { attack: [3, 1, 2], defend: [4, 1, 1] },
  '1-3-2': { attack: [3, 2, 1], defend: [3, 2, 1] },
  '1-2-3': { attack: [4, 1, 1], defend: [3, 2, 1] },
  '3-2-1': { attack: [2, 1, 3], defend: [4, 1, 1] },
} as const satisfies Record<Formation, { attack: readonly number[]; defend: readonly number[] }>;

export function inBox(side: Team, point: Point) {
  return (side ? point.x : -point.x) >= half - boxDepth && Math.abs(point.z) <= boxHalfWidth;
}

function place(p: Player, x: number, z: number, ball: Point) {
  Object.assign(p, {
    x,
    z,
    run: { x, z },
    mark: -1,
    vx: 0,
    vz: 0,
    challengeTime: 0,
    followThrough: 0,
    stun: 0,
    kick: 0,
    frozen: 0,
    dive: 0,
    gloves: 0,
    yaw: Math.atan2(ball.x - x, ball.z - z),
  });
}

export function penaltyPositions(g: Match, taker: Player) {
  const d = taker.side ? -1 : 1;
  Object.assign(g.ball, { x: d * (half - spotDistance), z: 0 });
  const rows = [0, 0];
  for (const p of g.players) {
    if (p.bench) continue;
    if (p === taker) place(p, g.ball.x - d * 0.86, 0, g.ball);
    else if (p.keeper) place(p, (p.side ? 1 : -1) * (half - 0.52), 0, g.ball);
    else {
      const i = rows[p.side]++;
      place(
        p,
        d * (half - boxDepth - (p.side === taker.side ? 4 : 1.5)),
        (i % 2 ? 1 : -1) * (2 + 4 * Math.floor(i / 2)),
        g.ball,
      );
    }
  }
}

// Guard the near shoulder on central runs. Standing directly in the
// shooting lane would block every low finish before the striker can move.
export function cornerMark(p: Player, runner: Player, wing: number) {
  // Stay goal-side, with a shoulder in the incoming crossing lane.
  return { x: runner.x + (p.side ? 1 : -1) * 1.09, z: runner.z + wing * 0.79 };
}

export type Corner = {
  taker: number; targets: number[]; wing: number;
  challenge?: Attempt;
  timed?: boolean;
};

// Both sides keep their own formation. Leave suspended players in the dugout.
export function cornerPositions(g: Match, side: Team, wing: number): Corner {
  const d = side ? -1 : 1;
  const lineup = (s: Team) => corners[s ? '2-2-2' : g.formation];
  const [inside, edge] = lineup(side).attack;
  const [guards, line] = lineup(side ? 0 : 1).defend;
  const active = g.players.filter((p) => !p.bench);
  const attack = active.filter((p) => p.side === side && !p.keeper).reverse();
  const defend = active.filter((p) => p.side !== side && !p.keeper);
  const taker =
    attack.splice(Math.min(inside, attack.length - 1), 1)[0] ?? active.find((p) => p.side === side)!;
  Object.assign(g.ball, { x: d * (half - 0.32), z: wing * (width - 0.32) });
  for (const k of active.filter((p) => p.keeper)) place(k, (k.side ? 1 : -1) * (half - 1.3), 0, g.ball);
  place(taker, d * (half - 1.04), wing * (width - 0.42), g.ball);
  taker.run = { x: d * (half - boxDepth - 1.4), z: wing * 9 };
  const spots = [
    [7, 0],
    [5, 6],
    [6, -6],
    [9, 4],
  ];
  const targets: number[] = [];
  attack.forEach((p, i) => {
    if (i < inside) {
      const [depth, z] = spots[i];
      place(p, d * (half - depth), wing * z, g.ball);
      targets.push(p.id);
    } else if (i < inside + edge - 1) place(p, d * (half - boxDepth - 1.4), -wing * 6, g.ball);
    else {
      const slot = i - inside - edge + 1;
      place(p, -d * 1.6, (slot - (attack.length - inside - edge) / 2) * 9, g.ball);
    }
  });
  defend.forEach((p, i) => {
    const q = i < guards ? attack[i] : undefined;
    if (q && i < inside) {
      const spot = cornerMark(p, q, wing);
      place(p, spot.x, spot.z, g.ball);
      p.mark = q.id;
    } else if (i < guards) place(p, d * (half - 3.4), wing * [2.6, -2.6, 3, -3][i], g.ball);
    else if (i < guards + line) {
      place(p, d * (half - boxDepth), line === 1 ? 0 : (i === guards ? 6 : -6) * wing, g.ball);
      // If the attack overloads the box, the nearest line player picks up
      // the extra runner once the ball is delivered.
      const extra = attack[i];
      if (extra && i < inside) p.mark = extra.id;
      else if (i === guards + line - 1 && edge > 1 && attack[inside]) p.mark = attack[inside].id;
    } else place(p, -d * 6, wing * 4, g.ball);
  });
  return { taker: taker.id, targets, wing };
}

export function cornerTarget(g: Match, x: number, z: number) {
  const c = g.corner!;
  // The stick aims near, centre or far across the goalmouth.
  const players = c.targets.map((id) => g.players[id]);
  const aim = z * 6;
  return players.sort((a, b) => Math.abs(a.z - aim) - Math.abs(b.z - aim) || x * (b.x - a.x))[0];
}

// Offer a short outlet and a longer option even when the team was across
// the pitch. Keep nearby teammates in position and avoid occupied spots.
export function throwPositions(g: Match, taker: Player) {
  const b = g.ball;
  const wing = Math.sign(b.z);
  for (const p of g.players) {
    if (p.bench) continue;
    p.vx = p.vz = p.challengeTime = p.followThrough = p.kick = p.dive = p.gloves = 0;
    p.wallTime = p.throwTime = 0;
  }
  place(taker, b.x, b.z + wing * 0.12, b);
  const options = g.players
    .filter(p => p.side === taker.side && p !== taker && !p.keeper && !p.bench && !p.frozen && !p.stun)
    .sort((a, c) => Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(c.x - b.x, c.z - b.z));
  for (const [i, p] of options.slice(0, 2).entries()) {
    const range = i ? 17 : 8;
    if (Math.hypot(p.x - b.x, p.z - b.z) <= range && Math.abs(p.z) < width - 1) continue;
    for (let j = 0; j < 12; j++) {
      const angle = (j % 2 ? -1 : 1) * (0.85 - Math.floor(j / 2) * 0.15);
      const x = b.x + range * Math.sin(angle) * (taker.side ? -1 : 1);
      const z = b.z - wing * range * Math.cos(angle);
      if (Math.abs(x) > half - 1 || g.players.some(q =>
        q !== p && !q.bench && Math.hypot(x - q.x, z - q.z) < 1.8)) continue;
      place(p, x, z, b);
      break;
    }
  }
}
