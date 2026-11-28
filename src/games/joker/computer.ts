import {nextJokerPlayer,shuffleJokerCards} from './engine';
import {drawJokerCard,prepareJokerTurn,type Game} from './table';
export type Difficulty='easy'|'medium'|'hard';
// Deliberately accepts only a count: no card identities, including the Joker.
export function chooseJokerIndex(count:number,level:Difficulty,random=Math.random):number{
  if(!Number.isInteger(count)||count<1)throw Error('Need a nonempty target hand.');
  return level==='easy'?(random()<.5?0:count-1):Math.floor(random()*count);
}
export function playJokerComputer(g:Game,level:Difficulty,random=Math.random):Game{
  let ready=prepareJokerTurn(g,random);
  const target=nextJokerPlayer(ready.players,ready.current)!;
  if(level==='hard')ready={...ready,players:ready.players.map(p=>p.id===target?{...p,hand:shuffleJokerCards(p.hand,random)}:p)};
  const index=chooseJokerIndex(ready.players[target].hand.length,level,random);
  const next=drawJokerCard(ready,index);
  if(level==='easy')return next;
  return {...next,players:next.players.map(p=>p.id===g.current?{...p,hand:shuffleJokerCards(p.hand,random)}:p)};
}
