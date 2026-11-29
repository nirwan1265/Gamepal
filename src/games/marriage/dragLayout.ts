import type { DiscardSpot as Point } from './discardLayout';

export type Bounds = { x: number; y: number; w: number; h: number };
type Slot = { id: string; bounds: Bounds };
export type HandPlacement = { target: string; after: boolean };

export function contains(bounds: Bounds | undefined, point: Point): boolean {
  return !!bounds && point.x >= bounds.x && point.x <= bounds.x + bounds.w && point.y >= bounds.y && point.y <= bounds.y + bounds.h;
}

export function handPlacementAt(slots: Slot[], viewport: Bounds, point: Point): HandPlacement | undefined {
  const visible = slots.filter(({ bounds }) => bounds.y + Math.min(bounds.h, 70) > viewport.y && bounds.y < viewport.y + viewport.h);
  const distance = (slot: Slot) => Math.abs(slot.bounds.y + Math.min(slot.bounds.h, 70) / 2 - point.y);
  const row = visible.reduce<Slot | undefined>((nearest, slot) => !nearest || distance(slot) < distance(nearest) ? slot : nearest, undefined);
  if (!row) return;
  const center = ({ bounds }: Slot) => bounds.x + bounds.w / 2;
  const inRow = visible.filter(slot => Math.abs(slot.bounds.y - row.bounds.y) < 4);
  const next = inRow.find(slot => point.x < center(slot));
  return next ? { target: next.id, after: false } : { target: inRow[inRow.length - 1].id, after: true };
}

export function placeInHand(ids: string[], cardId: string, placement?: HandPlacement): string[] {
  if (placement?.target === cardId) return ids;
  const ordered = ids.filter(id => id !== cardId);
  const target = placement ? ordered.indexOf(placement.target) : -1;
  const index = target < 0 ? ordered.length : target + Number(placement?.after);
  ordered.splice(index, 0, cardId);
  return ordered;
}

export function edgeScroll(position: number, start: number, size: number): number {
  if (position < start - 18 || position > start + size + 18) return 0;
  const edge = Math.min(45, size / 3);
  const fromStart = position - start;
  const fromEnd = start + size - position;
  if (fromStart < edge) return -14 * Math.min(1, (edge - fromStart) / edge);
  if (fromEnd < edge) return 14 * Math.min(1, (edge - fromEnd) / edge);
  return 0;
}
