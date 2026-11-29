import { useState } from 'react';

import { sortCardsBySuit, type OrderableCard } from '@/src/games/cardOrder';

export function useHandOrder<T extends OrderableCard>(seat?: number, cards: readonly T[] = []) {
  const [customOrders, setCustomOrders] = useState<Record<number, string[]>>({});
  const [arranging, setArranging] = useState(false);
  const [picked, setPicked] = useState<string>();
  const sorted = sortCardsBySuit(cards);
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

  function swap(first: string, second: string) {
    if (seat === undefined || first === second) return;
    const ids = ordered.map(card => card.id);
    const left = ids.indexOf(first);
    const right = ids.indexOf(second);
    if (left < 0 || right < 0) return;
    [ids[left], ids[right]] = [ids[right], ids[left]];
    setOrder(ids);
  }

  function arrange() {
    setPicked(undefined);
    setArranging(previous => !previous);
  }

  function choose(id: string) {
    if (!picked) {
      setPicked(id);
      return;
    }
    swap(picked, id);
    setPicked(undefined);
  }

  function close() {
    setArranging(false);
    setPicked(undefined);
  }

  function resetSuit() {
    if (seat === undefined) return;
    setCustomOrders(previous => {
      const next = { ...previous };
      delete next[seat];
      return next;
    });
    setPicked(undefined);
  }

  function resetDeal() {
    close();
    setCustomOrders({});
  }

  return { ordered, isCustom: custom !== undefined, arranging, picked, arrange, choose, close, resetSuit, resetDeal, setOrder };
}
