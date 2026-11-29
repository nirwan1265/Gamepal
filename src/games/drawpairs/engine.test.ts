import {it,expect} from 'vitest';
import {deal,draw,discard,declare,jutPairs,paired,total} from './engine';
import {createMarriageDeck} from '../marriage/deck';
import {turnInstruction,discardInstruction} from './instructions';
it('keeps Jutpatti instructions and errors separate from Dhumbal',()=>{for(const drawn of [false,true])expect(turnInstruction('jutpatti',drawn)).not.toMatch(/dhumbal|points|call/i);expect(discardInstruction('jutpatti')).toContain('exactly one');const g=draw(deal('jutpatti',2),'stock');expect(()=>discard(g,g.hands[0].slice(0,2).map(c=>c.id))).toThrow('Choose exactly one card');});
const cards=createMarriageDeck().filter(c=>c.deck===1);
it('deals a conserved unique deck for both six-seat games',()=>{for(const mode of ['dhumbal','jutpatti'] as const){const g=deal(mode,6);const all=[...g.hands.flat(),...g.stock,...g.pile,...(g.indicator?[g.indicator]:[])];expect(new Set(all.map(c=>c.id)).size).toBe(52);expect(g.hands.every(h=>h.length===5)).toBe(true);}});
it('enforces turn order, ownership and set discards without mutation',()=>{const g=deal('dhumbal',2);expect(()=>discard(g,[g.hands[0][0].id])).toThrow();const d=draw(g,'stock');expect(g.hands[0].length).toBe(5);expect(()=>draw(d,'stock')).toThrow();expect(()=>discard(d,['missing'])).toThrow();const next=discard(d,[d.hands[0][0].id]);expect(next.current).toBe(1);expect(next.drawn).toBe(false);});
it('scores caught ties and forbids calls after drawing',()=>{const g=deal('dhumbal',2);g.hands=[cards.filter(c=>c.rank==='A').slice(0,1),cards.filter(c=>c.rank==='A').slice(1,2)];const end=declare(g);expect(end.caught).toBe(0);expect(end.changes).toEqual([-25,25]);expect(()=>declare({...g,drawn:true})).toThrow();expect(total(cards.filter(c=>['J','Q','K'].includes(c.rank)).slice(0,3))).toBe(30);});
it('matches natural and wild pairs and only declares after drawing',()=>{const hand=cards.filter(c=>['A','2','3'].includes(c.rank)).slice(0,6);expect(paired(hand)).toBe(true);const g=deal('jutpatti',2);g.hands[0]=hand;g.wild='K';expect(()=>declare(g)).toThrow();expect(declare({...g,drawn:true}).winner).toBe(0);expect(paired([cards[0],cards[1],cards[2],cards[3],...cards.filter(c=>c.rank==='K').slice(0,2)],'K')).toBe(false);});
it('recycles stock while retaining the face-up top',()=>{const g=deal('jutpatti',2);g.pile=[...g.stock,...g.pile];g.stock=[];const top=g.pile.at(-1);const next=draw(g,'stock',()=>.5);expect(next.pile).toEqual([top]);expect(next.hands[0]).toHaveLength(6);});

it('records exactly three winning pairs, including wilds assigned to different ranks', () => {
  const [ace, otherAce] = cards.filter(card => card.rank === 'A');
  const [wild, otherWild] = cards.filter(card => card.rank === '4');
  const two = cards.find(card => card.rank === '2')!;
  const three = cards.find(card => card.rank === '3')!;
  const hand = [ace, wild, two, otherAce, otherWild, three];
  const game = deal('jutpatti', 2);
  const state = { ...game, wild: '4', drawn: true, hands: [hand, game.hands[1]] };
  const result = declare(state);
  expect(result.winningPairs).toEqual([[ace, otherAce], [two, wild], [three, otherWild]]);
  expect(new Set(result.winningPairs?.flat().map(card => card.id)).size).toBe(6);
  expect(result.changes).toEqual([1, 0]);
  expect(state.hands[0]).toEqual(hand);
});

it('pairs leftover wilds together and rejects hands without enough wilds', () => {
  const [ace, otherAce] = cards.filter(card => card.rank === 'A');
  const [two, otherTwo] = cards.filter(card => card.rank === '2');
  const [wild, otherWild] = cards.filter(card => card.rank === '4');
  expect(jutPairs([wild, two, ace, otherTwo, otherWild, otherAce], '4')).toEqual([
    [two, otherTwo], [ace, otherAce], [wild, otherWild],
  ]);
  const three = cards.find(card => card.rank === '3')!;
  const five = cards.find(card => card.rank === '5')!;
  expect(jutPairs([ace, otherAce, two, three, five, wild], '4')).toBeUndefined();
});
