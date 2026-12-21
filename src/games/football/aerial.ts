import type { Match, Player, Point } from './engine';

export type Finish = 'Header' | 'Diving header' | 'Volley' | 'Bicycle kick';
export type Attempt = { id: number; kind: Finish; contact: number; aim: number };
export const recovery: Record<Finish, number> = {
  Header: 0.34,
  'Diving header': 0.59,
  Volley: 0.32,
  'Bicycle kick': 0.73,
};

export function finishType(p: Player, b: Point & { y: number }): Finish | undefined {
  const dx = (b.x - p.x) * (p.side ? -1 : 1),
    gap = Math.hypot(dx, b.z - p.z);
  if (b.y < 0.46 || b.y > 3.22) return;
  if (dx < -0.48 && gap <= 1.48 && b.y >= 1.1 && b.y <= 2.4) return 'Bicycle kick';
  if (b.y >= 1.72) return gap <= 1.19 ? 'Header' : undefined;
  if (dx > 0.75 && gap > 1.03 && gap <= 2.12 && b.y >= 0.92) return 'Diving header';
  if (gap <= 1.29) return 'Volley';
}

// Estimate a contact window along the descending cross. The real ball and
// receiver must still meet on that frame. No teleport or guaranteed finish.
export function prepareFinish(g: Match, aim: number, radius: number) {
  const f = g.flight,
    p = g.players[g.target];
  if (!p || p.keeper || p.bench || f?.kind !== 'lob' || p.stun || p.frozen || g.attempt) return;
  const remaining = f.duration - f.age;
  if (remaining < 0 || remaining > 0.85) return;
  const kind =
    finishType(p, { ...f.end, y: radius + (f.rise ?? 0) }) ?? ((f.rise ?? 0) > 1.42 ? 'Header' : 'Volley');
  g.attempt = { id: p.id, kind, contact: g.time + remaining, aim };
}
