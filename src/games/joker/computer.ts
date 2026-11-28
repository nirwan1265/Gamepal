import {nextJokerPlayer,shuffleJokerCards} from './engine';
import {drawJokerCard,prepareJokerTurn,type Game} from './table';
// Deliberately accepts only a count: no card identities, including the Joker.
export function chooseJokerIndex(count:number,random=Math.random):number{
  if(!Number.isInteger(count)||count<1)throw Error('Need a nonempty target hand.');
  return Math.floor(random()*count);
}
export function playJokerComputer(g:Game,random=Math.random):Game{
  let ready=prepareJokerTurn(g,random);
  const target=nextJokerPlayer(ready.players,ready.current)!;
  ready={...ready,players:ready.players.map(p=>p.id===target?{...p,hand:shuffleJokerCards(p.hand,random)}:p)};
  const index=chooseJokerIndex(ready.players[target].hand.length,random);
  const next=drawJokerCard(ready,index);
  return {...next,players:next.players.map(p=>p.id===g.current?{...p,hand:shuffleJokerCards(p.hand,random)}:p)};
}
