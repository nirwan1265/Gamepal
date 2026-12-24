import {describe,it,expect} from 'vitest';
import {createMarriageDeck,type MarriageCard as Card} from './deck';
import {createRound,playMarriage,type Round} from './engine';
import {chooseMarriageAction,observeMarriage,planGroups,type Difficulty} from './computer';
const deck=createMarriageDeck();
const card=(rank:string,suit='clubs',copy=1)=>deck.find(c=>c.rank===rank&&c.suit===suit&&c.deck===copy)!;
function fixture(hand:Card[]):Round{
  const ids=new Set(hand.map(c=>c.id)),rest=deck.filter(c=>!ids.has(c.id));
  const g=createRound(['You','Computer']);g.players[0]={...g.players[0],hand,dealtCardIds:hand.map(c=>c.id)};
  g.players[1].hand=rest.splice(0,21);g.discardPile=[rest.pop()!];g.stock=rest;return g;
}
const levels:Difficulty[]=['easy','medium','hard'];
const readyHand=()=>['clubs','diamonds'].flatMap(suit=>['A','2','3','4','5','6','7','8','9'].map(rank=>card(rank,suit))).concat(['4','5','6'].map(rank=>card(rank,'hearts')));
describe('Marriage computers and shared turn engine',()=>{
  it('hides other hands, stock order and unqualified maal',()=>{
    const g = createRound(['A', 'B']);
    g.maalCard = g.stock.at(-1);
    const stock = [...g.stock.slice(21), ...g.players[1].hand].reverse();
    const changed = {
      ...g,
      stock,
      maalCard: stock.at(-1),
      players: g.players.map((p, i) => i ? { ...p, hand: g.stock.slice(0, 21) } : p),
    };
    expect(observeMarriage(g)).toEqual(observeMarriage(changed));
    expect(observeMarriage(g).maal).toBeUndefined();
    for(const level of levels)expect(chooseMarriageAction(observeMarriage(g),level,()=>0.5)).toEqual(chooseMarriageAction(observeMarriage(changed),level,()=>0.5));
  });
  for(const level of levels)it(`${level} opens, sees maal, finishes and settles a complete hand`,()=>{
    let g=fixture(readyHand());
    for(let n=0;n<12&&g.winnerId===undefined;n++){
      g=playMarriage(g,chooseMarriageAction(observeMarriage(g),level,()=>0.5),{randomIndex:()=>0,balances:[1000,1000],stake:2});
    }
    expect(g.winnerId).toBe(0);expect(g.players[0].openingGroups).toHaveLength(3);
    expect(g.players[0].finalGroups).toHaveLength(4);expect(g.players[0].hand).toHaveLength(0);
    expect(g.result!.reduce((sum,row)=>sum+row.change,0)).toBe(0);
    expect(g.result!.reduce((sum,row)=>sum+row.closingBalance,0)).toBe(2000);
    expect(()=>playMarriage(g,{type:'draw',source:'stock'})).toThrow('finished');
  });
  it('tracks opening tunnella bonuses and rejects duplicate IDs',()=>{
    let g=fixture([card('7','clubs',1),card('7','clubs',2),card('7','clubs',3),...readyHand().filter(c=>c.rank!=='7'||c.suit!=='clubs').slice(0,18)]);
    expect(()=>playMarriage(g,{type:'group',ids:[card('7').id,card('7').id,card('7').id]})).toThrow('distinct');
    const ids=g.players[0].hand.slice(0,3).map(c=>c.id);
    g=playMarriage(g,{type:'group',ids});expect(g.players[0].openingGroups[0].isInitialTunnella).toBe(true);
    g=playMarriage(g,{type:'draw',source:'stock'});
    const id=g.drawnCardId!;g=playMarriage(g,{type:'discard',id});expect(g.discardPile.at(-1)!.id).toBe(id);
  });
  it.each(['stock', 'discard'] as const)('completes three opening groups and sees maal after drawing from %s', source => {
    const opening = ['clubs', 'diamonds'].map(suit => ['A', '2', '3'].map(rank => card(rank, suit)));
    const drawnCard = card('2', 'hearts');
    const completing = [card('A', 'hearts'), drawnCard, card('3', 'hearts')];
    const fillers = ['clubs', 'diamonds', 'hearts', 'spades'].flatMap(suit => ['7', '9', 'J'].map(rank => card(rank, suit)));
    const spare = card('K', 'spades');
    let round = fixture([...opening.flat(), completing[0], completing[2], ...fillers, spare]);
    const stock = round.stock.filter(item => item.id !== drawnCard.id);
    round = source === 'stock'
      ? { ...round, stock: [drawnCard, ...stock] }
      : { ...round, stock, discardPile: [...round.discardPile, drawnCard] };
    for (const cards of opening) round = playMarriage(round, { type: 'group', ids: cards.map(item => item.id) });
    const drawn = playMarriage(round, { type: 'draw', source });
    expect(() => playMarriage(drawn, { type: 'see-maal' })).toThrow('three opening groups');
    for (const level of levels) {
      const group = chooseMarriageAction(observeMarriage(drawn), level, () => 0);
      expect(group).toMatchObject({ type: 'group', ids: expect.arrayContaining(completing.map(item => item.id)) });
      const grouped = playMarriage(drawn, group);
      expect(grouped.players[0].openingGroups).toHaveLength(3);
      expect(chooseMarriageAction(observeMarriage(grouped), level)).toEqual({ type: 'see-maal' });
      const revealed = playMarriage(grouped, { type: 'see-maal' }, { randomIndex: () => 0 });
      expect(revealed.players[0].hasSeenMaal).toBe(true);
      expect(revealed.players[0].hand).toEqual([...fillers, spare]);
      expect(revealed.drawnCardId).toBe(drawnCard.id);
      expect(() => playMarriage(revealed, { type: 'draw', source })).toThrow('Draw only once.');
      expect(playMarriage(revealed, { type: 'discard', id: spare.id }).currentPlayer).toBe(1);
    }
  });
  it('reserves a discard when staging an opening group after drawing', () => {
    const group = ['A', '2', '3'].map(rank => card(rank, 'hearts'));
    const before = fixture(group.slice(0, 2));
    const stock = [group[2], ...before.stock.filter(item => item.id !== group[2].id)];
    const drawn = playMarriage({ ...before, stock }, { type: 'draw', source: 'stock' });
    expect(() => playMarriage(drawn, { type: 'group', ids: group.map(item => item.id) })).toThrow('Leave one card loose');
  });
  it('allows discarding the exact pile card and keeps late tunnellas bonus-free',()=>{
    let g=createRound(['A','B']);g=playMarriage(g,{type:'draw',source:'discard'});
    const id=g.drawnCardId!;g=playMarriage(g,{type:'discard',id});expect(g.discardPile.at(-1)!.id).toBe(id);
    g=fixture([card('7'),card('7','clubs',2),card('7','clubs',3)]);g.players[0].hasDrawnOnce=true;
    g=playMarriage(g,{type:'group',ids:g.players[0].hand.map(c=>c.id)});expect(g.players[0].openingGroups[0].isInitialTunnella).toBe(false);
  });
  it('uses qualified maal for a dirty sequence',()=>{
    const g=fixture([card('4'),card('6'),card('A','spades')]);g.maalCard=card('A','hearts');g.players[0].hasSeenMaal=true;
    const action=chooseMarriageAction(observeMarriage(g),'hard');expect(action.type).toBe('group');
    expect(playMarriage(g,action).players[0].finalGroups[0].kind).toBe('dirty-sequence');
  });
  it('groups the completing draw and declares on the same turn', () => {
    const group = [card('4'), card('5'), card('6')];
    const discard = card('K', 'spades');
    const before = fixture([...group.slice(0, 2), discard]);
    before.players[0].hasSeenMaal = true;
    before.maalCard = card('A', 'hearts');
    const drawn = playMarriage({ ...before, stock: [group[2]] }, { type: 'draw', source: 'stock' });
    for (const level of levels) {
      const action = chooseMarriageAction(observeMarriage(drawn), level, () => 0);
      expect(action).toEqual({ type: 'group', ids: group.map(item => item.id) });
      const ready = playMarriage(drawn, action);
      expect(chooseMarriageAction(observeMarriage(ready), level)).toEqual({ type: 'win' });
    }
  });
  it('Hard finds more non-overlapping groups than greedy selection',()=>{
    // Greedy takes 2-3-4, preventing both A-2-3 and 4-5-6.
    const g=fixture(['2','3','4','A','5','6'].map(r=>card(r)));
    expect(planGroups(observeMarriage(g),'medium')).toHaveLength(1);
    expect(planGroups(observeMarriage(g),'hard')).toHaveLength(2);
  });
  for(const level of levels)it(`${level} preserves cards and legal phases over five-seat play`,()=>{
    let seed=5;const random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
    let g=createRound(['A','B','C','D','E'],random);
    for(let i=0;i<180&&g.winnerId===undefined;i++){
      const before=JSON.stringify(g);
      const action=chooseMarriageAction(observeMarriage(g),level,random);
      expect(JSON.stringify(g)).toBe(before);
      g=playMarriage(g,action,{randomIndex:()=>0});
      const all=[...g.stock,...g.discardPile,...g.players.flatMap(p=>[...p.hand,...p.openingGroups.flatMap(v=>v.cards),...p.finalGroups.flatMap(v=>v.cards),...(p.dublis??[]).flat()])];
      expect(all).toHaveLength(156);expect(new Set(all.map(c=>c.id)).size).toBe(156);
    }
  });
});
