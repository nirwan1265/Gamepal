import { describe, expect, it } from 'vitest';
import { createJokerDeck, removeRankPairs } from './engine';
import { createJokerGame, discardJokerPair, drawJokerCard, prepareJokerTurn, type Game } from './table';

const names = ['A','B','C','D'];

describe('Joker manual pairs', () => {
  it('leaves all human opening cards in hand and only sweeps computer pairs', () => {
    const solo = createJokerGame(names, () => .25, [0]);
    expect(solo.players[0].hand).toHaveLength(14);
    expect(solo.discardPile.every(pair => pair.seat !== 0)).toBe(true);
    expect(solo.players.slice(1).every(p => !removeRankPairs(p.hand).pairsRemoved)).toBe(true);
  });

  it('requires actual matching cards and keeps the last pair in hand until discarded', () => {
    const deck = createJokerDeck();
    const [a,b] = deck.filter(c => c.rank === 'A');
    const joker = deck.find(c => c.rank === 'JOKER')!;
    const game: Game = { current:0, privateReady:true, discardPile:[],
      players: names.map((name,id) => ({id,name,pairs:0,hand:[[a,joker],[b],[],[]][id]})) };
    const drawn = drawJokerCard(game,0,true);
    expect(drawn.pendingPair).toBe('draw');
    expect(drawn.players[0].hand).toEqual([a,joker,b]);
    expect(drawn.loserId).toBeUndefined();
    expect(drawn.discardPile).toHaveLength(0);
    expect(() => drawJokerCard(prepareJokerTurn(drawn),0,true)).toThrow();
    for (const ids of [[a.id,a.id],[a.id,joker.id],[a.id,'unknown'],[a.id]]) {
      expect(() => discardJokerPair(drawn,ids)).toThrow();
    }
    const done = discardJokerPair(drawn,[b.id,a.id]);
    expect(done.loserId).toBe(0);
    expect(done.discardPile).toEqual([{seat:0,cards:[b,a]}]);
  });

  it('finishes local games with all 26 pairs chosen by hand', () => {
    for (let seed = 1; seed <= 12; seed++) {
      let state = seed;
      const random = () => (state = state * 16807 % 2147483647) / 2147483647;
      let g = createJokerGame(names,random,[0,1,2,3]);
      expect(g.players.map(p=>p.hand.length)).toEqual([14,13,13,13]);
      expect(g.discardPile).toHaveLength(0);
      for (let step=0; step<2000 && g.loserId === undefined; step++) {
        if (g.pendingPair) {
          const pair = removeRankPairs(g.players[g.current].hand).pairs[0];
          g = discardJokerPair(g,pair.map(c => c.id));
        } else {
          expect(g.players.every(p => !removeRankPairs(p.hand).pairsRemoved)).toBe(true);
          g = drawJokerCard(prepareJokerTurn(g,random),0,true);
        }
      }
      expect(g.loserId).toBeDefined();
      expect(g.discardPile).toHaveLength(26);
      expect(new Set(g.discardPile.flatMap(d=>d.cards.map(c=>c.id))).size).toBe(52);
      expect(g.players[g.loserId!].hand.map(c=>c.rank)).toEqual(['JOKER']);
    }
  });
});
