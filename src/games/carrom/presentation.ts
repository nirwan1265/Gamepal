import { POCKETS, type Disc } from './engine';

export const RELEASE_MS = 110;
export const DROP_MS = 260;
export const IMPACT_MS = 170;

export function drawnBackStriker(x: number, y: number, angle: number, power: number, elapsed = 0) {
  const pull = 44 * power * Math.max(0, 1 - elapsed / RELEASE_MS) ** 2;
  return { x: x - Math.cos(angle) * pull, y: y - Math.sin(angle) * pull };
}

export function pocketFall(disc: Disc, elapsed: number) {
  const pocket = POCKETS.reduce((closest, corner) => (
    Math.hypot(corner[0] - disc.x, corner[1] - disc.y) < Math.hypot(closest[0] - disc.x, closest[1] - disc.y) ? corner : closest
  ));
  const progress = Math.max(0, Math.min(1, elapsed / DROP_MS));
  const towardCenter = 1 - (1 - progress) ** 3;
  return {
    x: disc.x + (pocket[0] - disc.x) * towardCenter,
    y: disc.y + (pocket[1] - disc.y) * towardCenter,
    scale: 1 - progress ** 2 * 0.9,
    opacity: Math.min(1, (1 - progress) * 1.55),
  };
}
