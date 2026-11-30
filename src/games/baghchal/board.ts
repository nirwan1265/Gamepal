export const validPoint = (point: number) => Number.isInteger(point) && point >= 0 && point < 25;
export const coordinates = (point: number) => ({ row: Math.floor(point / 5), col: point % 5 });
export const pointName = (point: number) => `${'abcde'[point % 5]}${5 - Math.floor(point / 5)}`;
const GRID_INSET = 10;
const GRID_STEP = 20;

export function pointPercent(point: number) {
  const { row, col } = coordinates(point);
  return { x: GRID_INSET + col * GRID_STEP, y: GRID_INSET + row * GRID_STEP };
}

export function pointAt(x: number, y: number, width: number, height: number, reach: number): number | undefined {
  const col = Math.round((x * 100 / width - GRID_INSET) / GRID_STEP);
  const row = Math.round((y * 100 / height - GRID_INSET) / GRID_STEP);
  if (col < 0 || col > 4 || row < 0 || row > 4) return;
  const point = row * 5 + col;
  const center = pointPercent(point);
  if (Math.abs(x - center.x * width / 100) <= reach && Math.abs(y - center.y * height / 100) <= reach) return point;
}

export function connected(a: number, b: number): boolean {
  if (!validPoint(a) || !validPoint(b) || a === b) return false;
  const p = coordinates(a), q = coordinates(b);
  const dr = Math.abs(p.row - q.row), dc = Math.abs(p.col - q.col);
  return dr + dc === 1 || dr === 1 && dc === 1 && (p.row + p.col) % 2 === 0;
}

export const EDGES: [number, number][] = Array.from({ length: 25 }, (_, a) =>
  Array.from({ length: 25 }, (_, b) => b > a && connected(a, b) ? [[a, b] as [number, number]] : []).flat(),
).flat();

export function jumpMiddle(from: number, to: number): number | undefined {
  if (!validPoint(from) || !validPoint(to)) return undefined;
  const a = coordinates(from), b = coordinates(to);
  const dr = Math.abs(a.row - b.row), dc = Math.abs(a.col - b.col);
  if (!(dr === 2 && dc === 0 || dr === 0 && dc === 2 || dr === 2 && dc === 2)) return undefined;
  const middle = (from + to) / 2;
  return connected(from, middle) && connected(middle, to) ? middle : undefined;
}
