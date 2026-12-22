import type { MarriageCard } from '../games/marriage/deck';

export type Pickup = { label: string; seat?: number; ids: string[] };
export type PickupSource = {
  card?: MarriageCard;
  seat?: number;
  angle?: number;
  width?: number;
  height?: number;
  // A trick back represents four cards. A stock back covers the remaining pile.
  covers?: number;
};
export type Origin = { x: number; y: number };
export type PickupCard = Origin & PickupSource & { width: number; height: number };
export type PickupGroup = { label: string; cards: PickupCard[] };

export function pickupLayout(packets: Pickup[], visible: PickupCard[], origins: Origin[]): PickupGroup[] {
  const left = packets.map(p => new Set(p.ids));
  const table: PickupCard[] = [];
  const groups = packets.map(() => [] as PickupCard[]);
  // A face on the felt takes precedence over the seat that won or played it.
  // For example, Joker stores pairs by seat but displays them scattered together.
  for (const item of visible) {
    if (!item.card) continue;
    const id = item.card.id;
    const owner = left.findIndex(ids => ids.delete(id));
    if (owner < 0) continue;
    (item.seat === undefined ? table : groups[owner]).push(item);
  }
  for (const item of visible) {
    if (item.card) continue;
    const owner = packets.findIndex(p => p.seat === item.seat);
    if (owner < 0 || !left[owner].size) continue;
    groups[owner].unshift(item);
    const ids = left[owner];
    for (const id of [...ids].slice(0, item.covers ?? 1)) ids.delete(id);
  }

  const result: PickupGroup[] = [];
  packets.forEach(({ label, seat }, i) => {
    const cards = groups[i];
    const n = Math.min(3, left[i].size);
    // Unexposed cards have no printed face. Keep these as a small closed fan.
    for (let j = 0; j < n; j++) {
      const fan = j - (n - 1) / 2;
      const width = seat === undefined ? 36 : 18;
      cards.unshift({ ...origins[i], x: origins[i].x + fan * 6, width, height: width * 1.4, angle: fan * 11 });
    }
    if (seat === undefined) table.unshift(...cards);
    else if (cards.length) result.push({ label, cards });
  });
  if (table.length) result.unshift({ label: 'Table', cards: table });
  return result;
}
