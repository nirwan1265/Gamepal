import {marriageRanks,type MarriageCard as Card} from './deck';
import {DUBLI_TO_SEE,DUBLI_TO_WIN,getMaalRole,isDubli,validateFinalGroup,validateOpeningGroup} from './rules';
import {availableStockCount,canDeclareMarriage,marriageMaalReady,usesFinalGroups,type MarriageAction,type Round} from './engine';
export type Difficulty='easy'|'medium'|'hard';
// No other hands, stock identities, or hidden maal enter the decision function.
export type Observation={hand:Card[];openingCount:number;hasSeenMaal:boolean;hasDrawn:boolean;maal?:Card;topDiscard?:Card;stockCount:number;canRevealMaal:boolean;canDeclare:boolean;dubliCount?:number};
export function observeMarriage(g:Round):Observation{
  const p=g.players[g.currentPlayer];
  const stockCount=availableStockCount(g);
  return {hand:[...p.hand],openingCount:p.openingGroups.length,hasSeenMaal:usesFinalGroups(p),hasDrawn:g.hasDrawn,maal:p.hasSeenMaal?g.maalCard:undefined,topDiscard:g.discardPile.at(-1),stockCount,
    canRevealMaal:!p.hasDiscarded && marriageMaalReady(p) && (!!g.maalCard||stockCount>0),
    canDeclare:g.hasDrawn && canDeclareMarriage(p),dubliCount:p.dubli ? p.dublis?.length ?? 0 : undefined};
}
type Candidate={cards:Card[];mask:number;wilds:number};
function candidates(o:Observation):Candidate[]{
  const result:Candidate[]=[];
  for(let i=0;i<o.hand.length;i++)for(let j=i+1;j<o.hand.length;j++)for(let k=j+1;k<o.hand.length;k++){
    const cards=[o.hand[i],o.hand[j],o.hand[k]];
    const valid=o.maal?validateFinalGroup(cards,o.maal):validateOpeningGroup(cards);
    if(valid.valid)result.push({cards,mask:(1<<i)|(1<<j)|(1<<k),wilds:o.maal?cards.filter(c=>getMaalRole(c,o.maal!)).length:0});
  }
  return result.sort((a,b)=>a.wilds-b.wilds);
}
function potential(card:Card,hand:Card[],o:Observation):number{
  if(o.maal&&getMaalRole(card,o.maal))return 20;
  let result=0;
  for(const other of hand){
    if(other.id===card.id)continue;
    if(other.rank===card.rank)result+=other.suit===card.suit?2:o.hasSeenMaal?2:0;
    if(other.suit===card.suit){
      const a=marriageRanks.indexOf(card.rank),b=marriageRanks.indexOf(other.rank);
      const distance=Math.min(Math.abs(a-b),a===0?Math.abs(13-b):99,b===0?Math.abs(13-a):99);
      if(distance===1)result+=3;if(distance===2)result+=1;
    }
  }
  return result;
}
export function planGroups(o:Observation,level:Difficulty):Candidate[]{
  const groups=candidates(o),limit=o.hasSeenMaal?Math.floor(o.hand.length/3):3-o.openingCount;
  let best:Candidate[]=[],mask=0;
  for(const group of groups)if(!(group.mask&mask)&&best.length<limit){best.push(group);mask|=group.mask;}
  if(level!=='hard'||best.length===limit)return best;
  let nodes=0;
  function search(start:number,used:number,chosen:Candidate[]){
    if(++nodes>3000||best.length===limit)return;
    if(chosen.length>best.length)best=[...chosen];
    for(let i=start;i<groups.length;i++)if(!(groups[i].mask&used)){
      search(i+1,used|groups[i].mask,[...chosen,groups[i]]);
      if(nodes>3000||best.length===limit)return;
    }
  }
  search(0,0,[]);return best;
}
export function chooseMarriageAction(o:Observation,level:Difficulty,random=Math.random):MarriageAction{
  if(o.canDeclare)return {type:'win'};
  if(o.canRevealMaal)return {type:'see-maal'};
  if (o.dubliCount !== undefined || (!o.hasSeenMaal && o.openingCount === 0)) {
    const loose = [...o.hand];
    const pairs: Card[][] = [];
    for (const card of o.hand) {
      const index = loose.findIndex(other => isDubli([card, other]));
      if (index < 0 || !loose.includes(card)) continue;
      pairs.push([card, loose[index]]);
      loose.splice(index, 1);
      loose.splice(loose.indexOf(card), 1);
    }
    if (o.dubliCount === undefined && pairs.length >= DUBLI_TO_SEE) return { type: 'toggle-dubli' };
    if (o.dubliCount !== undefined) {
      if (pairs.length && o.dubliCount < DUBLI_TO_WIN) return { type: 'group', ids: pairs[0].map(card => card.id) };
      if (!o.hasDrawn) return { type: 'draw', source: o.topDiscard &&
        (!o.stockCount || o.hand.some(card => isDubli([card, o.topDiscard!]))) ? 'discard' : 'stock' };
      const card = o.hand.find(card => !o.maal || !getMaalRole(card, o.maal)) ?? o.hand[0];
      return { type: 'discard', id: card.id };
    }
  }
  const groups=planGroups(o,level);
  if(groups.length&&(!o.hasDrawn||o.hand.length>3)){const group=level==='easy'?groups[Math.floor(random()*groups.length)]:groups[0];return {type:'group',ids:group.cards.map(c=>c.id)};}
  if(!o.hasDrawn){
    if(!o.stockCount&&o.topDiscard)return {type:'draw',source:'discard'};
    if(!o.topDiscard)return {type:'draw',source:'stock'};
    if(level==='easy')return {type:'draw',source:random()<0.2?'discard':'stock'};
    const next={...o,hand:[...o.hand,o.topDiscard]};
    const improves=planGroups(next,level).length>groups.length;
    return {type:'draw',source:improves||(level==='hard'&&potential(o.topDiscard,next.hand,o)>=5)?'discard':'stock'};
  }
  const protectedIds=new Set(groups.flatMap(g=>g.cards.map(c=>c.id)));
  const spare=o.hand.filter(c=>!protectedIds.has(c.id));
  const choices=spare.length?spare:o.hand;
  if(level==='easy'&&random()<0.35)return {type:'discard',id:choices[Math.floor(random()*choices.length)].id};
  const selected=choices.reduce((a,b)=>potential(b,o.hand,o)<potential(a,o.hand,o)?b:a);
  return {type:'discard',id:selected.id};
}
