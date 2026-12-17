import {describe,it,expect} from 'vitest';
import {createFlashRound,playFlash,sideShowOpponent} from './table';
import {chooseFlashAction,observeFlash,type Difficulty} from './computer';
import {createFlashDeck} from './engine';
function seeded(){let seed=71;return ()=>((seed=seed*16807%2147483647)-1)/2147483646;}
describe('Flash solo',()=>{
  it('switches to seen on the first peek while each other card stays concealed', () => {
    const round = createFlashRound(['A', 'B'], 10);
    const [first, second] = round.players[0].hand;
    const peeked = playFlash(round, { type: 'see', id: first.id }, 'a23-high');
    expect(peeked.players[0]).toMatchObject({ status: 'seen', revealed: [first.id] });
    expect(peeked.currentPlayer).toBe(0);
    expect(peeked.pot).toBe(round.pot);
    expect(() => playFlash(peeked, { type: 'bet', amount: 10 }, 'a23-high')).toThrow('20');
    expect(() => playFlash(peeked, { type: 'see', id: round.players[1].hand[0].id }, 'a23-high')).toThrow('your cards');
    expect(playFlash(peeked, { type: 'see', id: second.id }, 'a23-high').players[0].revealed).toEqual([first.id, second.id]);
  });

  it.each([true, false])('charges the minimum seen wager once and resumes after a side show (accepted: %s)', accepted => {
    const rule = 'a23-high';
    const round = createFlashRound(['A', 'B', 'C'], 10);
    const deck = createFlashDeck();
    round.players[0].hand = deck.filter(card => card.suit === 'clubs').slice(0, 3);
    round.players[1].hand = deck.filter(card => card.suit === 'hearts').slice(0, 3);
    const aSeen = playFlash(round, { type: 'see' }, rule);
    expect(sideShowOpponent(aSeen)).toBeUndefined();
    const aBet = playFlash(aSeen, { type: 'bet', amount: 20 }, rule);
    expect(() => playFlash(aBet, { type: 'side-show' }, rule)).toThrow('seen');
    const bSeen = playFlash(aBet, { type: 'see', id: round.players[1].hand[0].id }, rule);
    expect(sideShowOpponent(bSeen)?.id).toBe(0);
    const asked = playFlash(bSeen, { type: 'side-show' }, rule);
    expect(asked.currentPlayer).toBe(0);
    expect(asked.pot - bSeen.pot).toBe(20);
    expect(asked.currentStake).toBe(bSeen.currentStake);
    expect(() => playFlash(asked, { type: 'fold' }, rule)).toThrow('Answer');
    const after = playFlash(asked, { type: 'answer-side-show', accept: accepted }, rule);
    expect(after.currentPlayer).toBe(2);
    expect(after.players[1].status).toBe(accepted ? 'folded' : 'seen');
    expect(after.sideShowResult).toEqual({ requester: 1, target: 0, loser: accepted ? 1 : undefined });
    expect(after.result).toBeUndefined();
    expect(after.pot).toBe(asked.pot);
    expect(after.players.reduce((sum, player) => sum + player.balance, after.pot)).toBe(0);
  });

  it('hides even the acting hand when blind and never reveals opponents',()=>{
    const g=createFlashRound(['A','B'],10),other={...g,players:g.players.map(p=>({...p,hand:[...p.hand].reverse()}))};
    other.players[0].hand=g.players[1].hand;other.players[1].hand=g.players[0].hand;
    expect(observeFlash(g,'a23-high')).toEqual(observeFlash(other,'a23-high'));
    for(const level of ['easy','medium','hard'] as Difficulty[])expect(chooseFlashAction(observeFlash(g,'a23-high'),level,seeded())).toEqual(chooseFlashAction(observeFlash(other,'a23-high'),level,seeded()));
    const seen=playFlash(g,{type:'see'},'a23-high');expect(observeFlash(seen,'a23-high').hand).toEqual(g.players[0].hand);
    expect(observeFlash(seen,'a23-high')).not.toHaveProperty('players');
  });
  it('validates seen rates, forbidden shows, and terminal actions',()=>{
    let g=createFlashRound(['A','B'],10);g=playFlash(g,{type:'see'},'a23-high');
    expect(()=>playFlash(g,{type:'bet',amount:10},'a23-high')).toThrow();
    expect(()=>playFlash(g,{type:'show'},'a23-high')).toThrow('blind');
    g=playFlash(g,{type:'bet',amount:40},'a23-high');expect(g.currentStake).toBe(20);expect(g.pot).toBe(60);
    g=playFlash(g,{type:'show'},'a23-high');expect(g.result).toHaveLength(2);
    expect(g.players.reduce((s,p)=>s+p.balance,0)).toBe(0);
    expect(()=>playFlash(g,{type:'fold'},'a23-high')).toThrow('finished');
  });
  it('keeps payer-loses-show-tie and carried ledgers',()=>{
    let g=createFlashRound(['A','B'],10,[30,-30]);const deck=createFlashDeck();
    g.players[0].hand=['2','5','9'].map(r=>deck.find(c=>c.rank===r&&c.suit==='clubs')!);
    g.players[1].hand=['2','5','9'].map(r=>deck.find(c=>c.rank===r&&c.suit==='hearts')!);
    g=playFlash(g,{type:'show'},'akq-high');expect(g.winnerId).toBe(1);expect(g.result![0].change).toBe(-20);expect(g.result![1].change).toBe(20);
  });
  for(const level of ['easy','medium','hard'] as Difficulty[])for(const count of [2,5,17])it(`${level} completes ${count}-seat deals legally`,()=>{
    const rng=seeded();let g=createFlashRound(Array.from({length:count},(_,i)=>`P${i}`),10,undefined,undefined,rng);
    for(let i=0;i<400&&!g.result;i++){
      const before=JSON.stringify(g);const a=chooseFlashAction(observeFlash(g,'akq-high'),level,rng);
      expect(JSON.stringify(g)).toBe(before);g=playFlash(g,a,'akq-high');
      expect(g.players.reduce((sum,p)=>sum+p.balance,0)+(g.result?0:g.pot)).toBe(0);
    }
    expect(g.result).toBeDefined();expect(g.result!.reduce((s,p)=>s+p.change,0)).toBe(0);
  });
  it('patience policy packs when a seen bot cannot show a blind player',()=>{
    let g=createFlashRound(['A','B'],10);g=playFlash(g,{type:'see'},'a23-high');g.turns=16;
    expect(chooseFlashAction(observeFlash(g,'a23-high'),'hard')).toEqual({type:'fold'});
  });
});
