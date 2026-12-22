import { createContext, useContext } from 'react';
import type { CardAnchor } from './CardTransfer';
import type { PickupSource } from './pickupLayout';

export const DeckStage = createContext<{
  gathering: boolean;
  measuring: boolean;
  targets: Map<number, CardAnchor>;
  sources: Map<CardAnchor, PickupSource>;
} | undefined>(undefined);

// Only register what is actually printed on the table. A hidden card never
// contributes its rank or suit, even if the game knows its identity.
export function usePickupRefs() {
  const stage = useContext(DeckStage);
  if (!stage?.measuring) return undefined;
  return (source: PickupSource) => {
    let previous: CardAnchor | undefined;
    return (node: CardAnchor | null) => {
      if (previous) stage.sources.delete(previous);
      if (node) stage.sources.set(node, source);
      previous = node ?? undefined;
    };
  };
}
