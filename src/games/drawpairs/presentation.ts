import { handCardAnchor, type CardMotion } from '../cardMotion';
import type { Action } from './computer';
import type { JutPair, Table } from './engine';

export function describeDrawPairsTransfer(before: Table, after: Table, action: Action, player: string, privateHand: boolean,
  fromPoint?: { x: number; y: number }): CardMotion | undefined {
  if (action.type === 'draw') {
    const fromStock = action.source === 'stock';
    const drawn = after.hands[before.current].at(-1)!;
    return {
      label: fromStock ? `${player} · drawing from stock` : `${player} · taking the top discard`,
      flights: [{
        from: fromStock ? 'stock' : 'discard',
        to: privateHand ? handCardAnchor(drawn.id) : 'hand',
        card: fromStock ? undefined : drawn,
        ...(fromPoint && { fromPoint }),
      }],
    };
  }
  if (action.type === 'discard') {
    const cards = after.pile.slice(before.pile.length);
    return {
      label: `${player} · discarding ${cards.length === 1 ? 'a card' : `${cards.length} cards`}`,
      flights: cards.map((card, index) => ({
        from: privateHand ? handCardAnchor(card.id) : 'hand', to: 'discard', card,
        ...(fromPoint && { fromPoint }),
        spreadX: (index - (cards.length - 1) / 2) * 6,
      })),
    };
  }
}

export function jutPairDetail(pair: JutPair, wild?: string): string | undefined {
  const count = pair.filter(card => card.rank === wild).length;
  if (count === 2) return `Two wild ${wild}s`;
  if (count === 1) return `Uses a wild ${wild}`;
}
