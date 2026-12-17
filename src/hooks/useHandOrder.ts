import { useState } from 'react';

import { sortCardsBySuit, type OrderableCard } from '@/src/games/cardOrder';

export function useHandOrder<T extends OrderableCard>(seat?: number, cards: readonly T[] = [], keepDealOrder = false) {
  const [customOrders, setCustomOrders] = useState<Record<number, string[]>>({});
  const sorted = keepDealOrder ? cards : sortCardsBySuit(cards);
  const custom = seat === undefined ? undefined : customOrders[seat];
  const byId = new Map(sorted.map(card => [card.id, card]));
  const ordered = custom?.flatMap(id => {
    const card = byId.get(id);
    byId.delete(id);
    return card ? [card] : [];
  }) ?? [];
  ordered.push(...byId.values());

  function setOrder(ids: string[]) {
    if (seat !== undefined) setCustomOrders(previous => ({ ...previous, [seat]: ids }));
  }

  function resetSuit() {
    if (seat === undefined) return;
    setCustomOrders(previous => {
      const next = { ...previous };
      delete next[seat];
      return next;
    });
  }

  function resetDeal() {
    setCustomOrders({});
  }

  return { ordered, isCustom: custom !== undefined, resetSuit, resetDeal, setOrder };
}
