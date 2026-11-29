export type Bounds = { x: number; y: number; w: number; h: number };

export function contains(bounds: Bounds | undefined, point: { x: number; y: number }): boolean {
  return !!bounds && point.x >= bounds.x && point.x <= bounds.x + bounds.w &&
    point.y >= bounds.y && point.y <= bounds.y + bounds.h;
}

export function cardAdvance(availableWidth: number, cardWidth: number, count: number, gap: number) {
  if (availableWidth <= 0 || count < 2) return cardWidth + gap;
  return Math.min(cardWidth + gap, Math.max(0, (availableWidth - cardWidth) / (count - 1)));
}

export type HandPlacement = { target: string; after: boolean };

export function placeInHand(ids: string[], cardId: string, placement?: HandPlacement): string[] {
  if (placement?.target === cardId) return ids;
  const ordered = ids.filter(id => id !== cardId);
  const target = placement ? ordered.indexOf(placement.target) : -1;
  const index = target < 0 ? ordered.length : target + Number(placement?.after);
  ordered.splice(index, 0, cardId);
  return ordered;
}

export function fanDropIndex(source: number, distance: number, advance: number, count: number) {
  if (advance <= 0) return source;
  return Math.min(count - 1, Math.max(0, source + Math.round(distance / advance)));
}
