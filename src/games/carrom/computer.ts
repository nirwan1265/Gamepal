import { segmentDistance } from './board';
import { canPlace, directShotBlock, launch, ownKind, POCKETS, radius, resting, settle, strikerPosition, team, type Match } from './engine';
import { CarromSimulation } from './physics';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type Shot = { offset:number; angle:number; power:number };
type Candidate = Shot & { score:number };

function candidates(g:Match):Candidate[] {
  const kind=ownKind(team(g)), eligible=g.discs.some(d=>d.kind===kind && d.pocketed);
  const targets=g.discs.filter(d=>!d.pocketed && (d.kind===kind || d.kind==='queen' && eligible));
  const result:Candidate[]=[];
  for(let i=0;i<=12;i++) {
    const offset=i/12, origin=strikerPosition(g,offset);
    if(!canPlace(g,...origin)) continue;
    for(const target of targets) for(const pocket of POCKETS) {
      const distance=Math.hypot(pocket[0]-target.x,pocket[1]-target.y);
      if(distance<1)continue;
      const ux=(pocket[0]-target.x)/distance,uy=(pocket[1]-target.y)/distance;
      const ghost:[number,number]=[target.x-ux*42,target.y-uy*42];
      const dx=ghost[0]-origin[0],dy=ghost[1]-origin[1],travel=Math.hypot(dx,dy);
      const alignment=(dx*ux+dy*uy)/travel;
      if(alignment<.3 || ghost.some(v=>v<44 || v>956))continue;
      const angle=Math.atan2(dy,dx);
      if(directShotBlock(g,offset,angle))continue;
      const obstruction=g.discs.filter(d=>!d.pocketed && d.id!==target.id).reduce((n,d)=>n+
        (segmentDistance([d.x,d.y],origin,ghost)<radius(d)+24 ? 1 : 0)+
        (segmentDistance([d.x,d.y],[target.x,target.y],pocket as [number,number])<radius(d)+18 ? 1 : 0),0);
      // Friction estimate plus collision/cut losses. Actual results use Planck.
      const power=Math.max(.12,Math.min(.9,(Math.sqrt(2*170*(travel+distance/(alignment*alignment)))-180)/1620+.09));
      const remaining=g.discs.filter(d=>d.kind===kind && !d.pocketed).length;
      const queenPriority=target.kind==='queen' ? (remaining<=2 ? 30 : 6) : 0;
      const premature=target.kind===kind && remaining===1 && g.queen!=='covered' ? 100 : 0;
      result.push({offset,angle,power,score:alignment*25-obstruction*35-(distance+travel)/100+queenPriority-premature});
    }
    // Bank toward a reflected target across each cushion (striker centre bounds).
    for(const target of targets) for(const wall of [44,956]) for(const vertical of [true,false]) {
      const angle=Math.atan2((vertical?target.y:2*wall-target.y)-origin[1],(vertical?2*wall-target.x:target.x)-origin[0]);
      if(!directShotBlock(g,offset,angle))result.push({offset,angle,power:.7,score:-50});
    }
    for(let j=0;j<24;j++) {
      const angle=j*Math.PI/12;
      if(!directShotBlock(g,offset,angle)) result.push({offset,angle,power:.55,score:-100});
    }
  }
  return result.sort((a,b)=>b.score-a.score);
}

export function simulateShot(g:Match,shot:Shot):Match {
  const physics=new CarromSimulation(launch(g,shot.offset,shot.angle,shot.power));
  for(let i=0;i<200;i++) {
    const discs=physics.advance(.1);
    if(resting(discs))return settle(g,discs);
  }
  throw new Error('Shot did not settle within the simulation limit.');
}
function value(before:Match,after:Match):number {
  const side=team(before),kind=ownKind(side);
  if(after.winner!==undefined)return after.winner===side ? 10000 : -10000;
  const count=(g:Match,k:string)=>g.discs.filter(d=>d.kind===k && d.pocketed).length;
  return (count(after,kind)-count(before,kind))*100-
    (count(after,ownKind(1-side))-count(before,ownKind(1-side)))*80-
    (after.due[side]-before.due[side])*100+
    (after.queen==='covered' && before.queen!=='covered' && after.queenTeam===side ? 90 : 0)+
    (after.queen==='pending' && before.queen!=='pending' ? 25 : 0)+
    (after.current===before.current ? 10 : 0);
}

/** Public board only. Pause between bounded Hard trials lets the UI breathe and
 * supports navigation cancellation. No manipulation of actual shot outcomes. */
export async function chooseShot(g:Match,difficulty:Difficulty,random=Math.random,pause:()=>Promise<void>=async()=>{},cancelled=()=>false):Promise<Shot> {
  if(g.winner!==undefined)throw new Error('Board already finished.');
  const options=candidates(g);
  if(!options.length)throw new Error('No clear legal striker placement. End this practice board or retry.');
  if(difficulty==='easy') {
    const base=options[Math.floor(random()*Math.min(30,options.length))];
    const rough={...base,angle:base.angle+(random()-.5)*.24,power:Math.max(.12,Math.min(1,base.power+(random()-.5)*.3))};
    return directShotBlock(g,rough.offset,rough.angle) ? base : rough;
  }
  if(difficulty==='medium')return options[0];
  // Diversify offsets and aim; reserve trials for banks and alternative power.
  const distinct:Candidate[]=[];
  for(const option of options.filter(o=>o.score>-50)) {
    if(distinct.every(o=>Math.abs(o.offset-option.offset)>.12 || Math.abs(o.angle-option.angle)>.12))distinct.push(option);
    if(distinct.length===6)break;
  }
  if(!distinct.length)distinct.push(options[0]);
  const banks=options.filter(o=>o.score===-50);
  const trials:Shot[]=[...distinct,...distinct.slice(0,3).map(o=>({...o,power:Math.min(1,o.power+.18)}))];
  for(let i=0;i<3 && banks.length;i++)trials.push(banks[Math.floor(random()*banks.length)]);
  let best:Shot=options[0],bestValue=-Infinity;
  for(const shot of trials) {
    await pause();
    if(cancelled())throw new Error('Computer search cancelled.');
    const score=value(g,simulateShot(g,shot));
    if(score>bestValue){bestValue=score;best=shot;}
  }
  return best;
}
