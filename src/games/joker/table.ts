import { dealJoker, nextJokerPlayer, removeRankPairs, shuffleJokerCards, type JokerCard, type JokerPair } from './engine';
export type Player={id:number;name:string;hand:JokerCard[];pairs:number};
export type JokerDraw = {
  index: number;
  card: JokerCard;
  pair?: JokerPair;
};
export type JokerDiscard = { seat: number; cards: JokerPair };
export type Game={players:Player[];discardPile:JokerDiscard[];current:number;privateReady:boolean;loserId?:number;message?:string;lastDraw?:JokerDraw};
function normalize(g:Game):Game{
  const live=g.players.filter(p=>p.hand.length);
  if(live.length===1)return {...g,loserId:live[0].id,privateReady:false};
  if(!g.players[g.current].hand.length)return {...g,current:nextJokerPlayer(g.players,g.current)!,privateReady:false};
  return g;
}
export function createJokerGame(names:string[],random=Math.random):Game{
  if(names.length!==4)throw Error('Joker needs exactly four players.');
  const dealt = dealJoker(random);
  const players = dealt.map((player, id) => ({ id, name: names[id], hand: player.hand, pairs: player.pairsRemoved }));
  const discardPile = dealt.flatMap((player, seat) => player.pairs.map(cards => ({ seat, cards })));
  return normalize({ players, discardPile, current: 0, privateReady: false });
}
export function prepareJokerTurn(g:Game,random=Math.random):Game{
  if(g.loserId!==undefined)throw Error('Round finished.');
  if(g.privateReady)return g;
  const target=nextJokerPlayer(g.players,g.current);
  if(target===undefined||target===g.current)throw Error('No opponent available.');
  return {...g,privateReady:true,players:g.players.map(p=>p.id===target?{...p,hand:shuffleJokerCards(p.hand,random)}:p)};
}
export function drawJokerCard(g:Game,index:number):Game{
  if(g.loserId!==undefined||!g.privateReady)throw Error('Begin an active turn before drawing.');
  const target=nextJokerPlayer(g.players,g.current);
  if(target===undefined||target===g.current)throw Error('No opponent available.');
  const source=g.players[target],p=g.players[g.current];
  if(!Number.isInteger(index)||index<0||index>=source.hand.length)throw Error('Choose an available face-down card.');
  const card = source.hand[index];
  const paired=removeRankPairs([...p.hand,card]);
  const removedPair = paired.pairs[0];
  const pair: JokerDraw['pair'] = removedPair && [removedPair[1], removedPair[0]];
  const discardPile = pair ? [...g.discardPile, { seat: p.id, cards: pair }] : g.discardPile;
  const players=g.players.map(v=>v.id===p.id?{...v,hand:paired.hand,pairs:v.pairs+paired.pairsRemoved}:v.id===target?{...v,hand:v.hand.filter((_,i)=>i!==index)}:v);
  return normalize({...g,players,discardPile,current:nextJokerPlayer(players,g.current)!,privateReady:false,lastDraw:{index,card,pair},message:paired.pairsRemoved?`${p.name} made and discarded a pair.`:`${p.name} drew a card.`});
}
