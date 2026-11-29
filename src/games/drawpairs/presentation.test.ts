import { expect, it } from 'vitest';
import { handCardAnchor } from '../cardMotion';
import { createMarriageDeck } from '../marriage/deck';
import { deal, discard, draw } from './engine';
import { describeDrawPairsTransfer } from './presentation';

it.each(['dhumbal', 'jutpatti'] as const)('keeps %s stock draws face down and shows public discard draws', mode => {
  const game = deal(mode, 2, 1, () => 0.4);
  const drawn = game.stock.at(-1)!;
  const stock = describeDrawPairsTransfer(game, draw(game, 'stock'), { type: 'draw', source: 'stock' }, 'You', true);
  expect(stock?.flights).toEqual([{ from: 'stock', to: handCardAnchor(drawn.id), card: undefined }]);
  const publicDraw = describeDrawPairsTransfer(game, draw(game, 'pile'), { type: 'draw', source: 'pile' }, 'Computer', false);
  expect(publicDraw?.flights).toEqual([{ from: 'discard', to: 'hand', card: game.pile.at(-1) }]);
});

it('uses the engine pile order for every card in a same-rank discard', () => {
  const [first, second] = createMarriageDeck().filter(card => card.deck === 1 && card.rank === 'K');
  const game = deal('dhumbal', 2, 1, () => 0.4);
  game.hands[game.current] = [first, second];
  game.drawn = true;
  const ids = [second.id, first.id];
  const motion = describeDrawPairsTransfer(game, discard(game, ids), { type: 'discard', ids }, 'You', true);
  expect(motion?.flights.map(flight => ({ from: flight.from, to: flight.to, card: flight.card }))).toEqual([
    { from: handCardAnchor(first.id), to: 'discard', card: first },
    { from: handCardAnchor(second.id), to: 'discard', card: second },
  ]);
});
