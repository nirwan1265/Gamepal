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

export function cardGridLayout(width: number, count: number, card: { width: number; height: number }, gap: number) {
  if (count === 0) return { height: 0, slots: [] };
  const capacity = width > 0 ? Math.max(1, Math.floor((width + gap) / (card.width + gap))) : count;
  const rows = Math.ceil(count / capacity);
  const columns = Math.ceil(count / rows);
  const slots = Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / columns);
    const inRow = Math.min(columns, count - row * columns);
    const rowWidth = inRow * (card.width + gap) - gap;
    return {
      x: Math.max(0, (width - rowWidth) / 2) + (index % columns) * (card.width + gap),
      y: row * (card.height + gap),
    };
  });
  return { height: rows * (card.height + gap) - gap, slots };
}

export function cardGridDropIndex(slots: readonly { x: number; y: number }[], source: number, dx: number, dy: number) {
  const start = slots[source];
  const distance = (slot: { x: number; y: number }) => Math.hypot(slot.x - start.x - dx, slot.y - start.y - dy);
  return slots.reduce((nearest, slot, index) => distance(slot) < distance(slots[nearest]) ? index : nearest, source);
}
