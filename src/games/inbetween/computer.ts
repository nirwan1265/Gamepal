import {outcome,playable,actor,type Table} from './engine';
import {createFlashDeck,type FlashCard} from '../flash/engine';
export type Difficulty='easy'|'medium'|'hard';
export type Observation={posts:FlashCard[];boot:number;pot:number;doublePost:boolean};
export function observeInBetween(t:Table):Observation{return {posts:[...t.posts[actor(t)]],boot:t.boot,pot:t.pot,doublePost:t.doublePost};}
export function odds(o:Observation){
  const ids=new Set(o.posts.map(c=>c.id)),unknown=createFlashDeck().filter(c=>!ids.has(c.id));
  let inside=0,post=0;
  for(const c of unknown){const result=outcome(o.posts,c);if(result==='inside')inside++;if(result==='post')post++;}
  const win=inside/unknown.length,hit=post/unknown.length;
  return {win,post:hit,edge:(2*inside-unknown.length-(o.doublePost?post:0))/unknown.length};
}
export function chooseInBetweenWager(o:Observation,level:Difficulty,random=Math.random):number{
  if(!playable(o.posts)||o.pot<o.boot)return 0;
  if(level==='easy')return random()<.5?0:o.boot;
  const chance=odds(o);
  if(level==='medium')return chance.win<.48?0:Math.max(o.boot,Math.floor(o.pot*(chance.win>=.64?.25:.1)));
  if(chance.edge<=0)return 0;
  // Conservative sizing relative to the pot, penalizing the double-post loss.
  const fraction=Math.min(.5,chance.edge/(2*(1+(o.doublePost?3*chance.post:0))));
  return Math.min(o.pot,Math.max(o.boot,Math.floor(o.pot*fraction)));
}
