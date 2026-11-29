import { describe, expect, it } from 'vitest';
import { handCardAnchor } from '../cardMotion';
import { callBreakTrickWinner, legalCallBreakCards } from './engine';
import { describeTrickMotion, trickCardAnchor, trickPileAnchor } from './presentation';
import { createCallBreakRound, playCallBreak } from './table';

describe('Call Break trick playback', () => {
  it('starts a dropped card’s flight at the release point and lands it in the trick', () => {
    let round = createCallBreakRound(['A', 'B', 'C', 'D'], 0, () => 0.49);
    for (let index = 0; index < 4; index++) round = playCallBreak(round, { type: 'bid', value: 2 });

    const card = legalCallBreakCards(round.players[round.current].hand, round.trick)[0];
    const after = playCallBreak(round, { type: 'play', id: card.id });
    const fromPoint = { x: 120, y: 165 };
    expect(describeTrickMotion(round, after, true, fromPoint).play.flights).toEqual([{
      from: handCardAnchor(card.id),
      fromPoint,
      to: trickCardAnchor(0),
      card,
    }]);
  });

  it('plays legal cards in order and collects every completed trick to its actual winner', () => {
    let round = createCallBreakRound(['A', 'B', 'C', 'D'], 0, () => 0.49);
    for (let index = 0; index < 4; index++) round = playCallBreak(round, { type: 'bid', value: 2 });

    for (let index = 0; index < 52; index++) {
      const card = legalCallBreakCards(round.players[round.current].hand, round.trick)[0];
      const after = playCallBreak(round, { type: 'play', id: card.id });
      const fromHand = index % 2 === 0;
      const motion = describeTrickMotion(round, after, fromHand);
      const slot = index % 4;
      expect(motion.play.flights).toEqual([{
        from: fromHand ? handCardAnchor(card.id) : 'hand',
        to: trickCardAnchor(slot),
        card,
      }]);
      const completed = slot === 3;
      if (completed) {
        const winner = callBreakTrickWinner(motion.cards);
        expect(winner).toBe(after.current);
        expect(motion.collect?.flights.map(flight => flight.to)).toEqual(Array(4).fill(trickPileAnchor(winner)));
        expect(motion.collect?.flights.map(flight => flight.card?.id)).toEqual(motion.cards.map(entry => entry.card.id));
      } else {
        expect(motion.collect).toBeUndefined();
      }
      round = after;
    }
    expect(round.history).toHaveLength(13);
    expect(round.result).toBeDefined();
  });
});
