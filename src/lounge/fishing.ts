// Times are absolute so a saved session keeps running outside the pier.
export const fishing={preset:'chautari-pier-v2',cost:5,session:300000,cooldown:5000,flight:180,hook:1300,duration:60000,recovery:420};
export type Point={x:number;y:number};
export const rest:Point={x:.5,y:.92};
export type RodAction='start'|'reel'|'finish'|Point;
export type Cast={
  start:number;seed:number;silver:number;gold:number;
  line?:Point & {time:number;value:number;spot?:number;species?:number;returned?:number;paid?:number};
};
export const earnings=(r:Cast)=>5*r.silver+25*r.gold;
export const remaining=(r:Cast,now:number)=>Math.max(0,r.start+fishing.session-now);
export function cooldown(r:Cast,now:number){
  return r.line?Math.max(0,r.line.time+fishing.cooldown-now):0;
}
export function targets(r:Cast){
  let seed=r.seed;
  const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const spots=[];
  for(let start=r.start+350;start<r.start+fishing.session;start+=2120+Math.floor(next()*1140)){
    const rare=next()<.14;
    spots.push({species:speciesFor(rare?3:0,seed),start,end:start+(rare?1000:3000),value:rare?25:5,
      x:.09+.82*next(),y:.16+.56*next(),radius:rare?.071:.092,luck:next()});
  }
  return spots;
}
export function aimPoint(dx:number,dy:number):Point{
  return {x:Math.min(.96,Math.max(.04,rest.x+dx*1.65)),y:Math.max(.07,rest.y+dy*1.65)};
}
export function hooked(r:Cast,now:number){
  const line=r.line;
  if(!line||line.returned!==undefined||!line.value)return false;
  const age=now-line.time-fishing.flight;
  return age>=0 && age<fishing.hook && remaining(r,now)>0;
}
export function rodMove(r:Cast,action:Point|'reel',now:number):Cast{
  if(now<r.start||!remaining(r,now))return r;
  if(action==='reel'){
    const line=r.line;
    if(!line||line.returned!==undefined||now<line.time+fishing.flight)return r;
    const paid=hooked(r,now)?line.value:0;
    return {...r,silver:r.silver+Number(paid===5),gold:r.gold+Number(paid===25),
      line:{...line,returned:now,paid}};
  }
  if(cooldown(r,now)||!(action.x>=0&&action.x<=1&&action.y>=0&&action.y<=1))return r;
  const landing=now+fishing.flight;
  const spot=targets(r).find(t=>t.start<=now&&landing<t.end&&
    Math.hypot((t.x-action.x)*2,t.y-action.y)<t.radius*(.75+.25*t.luck));
  return {...r,line:{...action,time:now,value:spot?.value??0,spot:spot?.start,species:spot?.species}};
}

export const fishTypes=[
  {name:'Silver carp',points:1,color:'#ADF3EE',speed:.145,size:1},
  {name:'Striped barb',points:3,color:'#FF9949',speed:.224,size:.92},
  {name:'River catfish',points:5,color:'#DCABFF',speed:.33,size:1.08},
  {name:'Golden carp',points:10,color:'#FFDF36',speed:.49,size:.91},
] as const;
export function school(seed:number){
  const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  return Array.from({length:78},(_,id)=>{
    const roll=next(),kind=roll<.036?3:roll<.2?2:roll<.52?1:0;
    return {id,kind,species:speciesFor(kind,seed),start:(id-5)*.81,dir:next()<.5?-1:1,phase:next()*6.28,
      speed:fishTypes[kind].speed*(.88+next()*.24),lane:.21+next()*.58};
  });
}
export function spearRound(seed:number,start:number){
  return {start,school:school(seed),taken:new Set<number>(),points:0,
    strike:null as null|{x:number;y:number;time:number;points:number;species?:number}};
}
export type Round=ReturnType<typeof spearRound>;
export function swimming(r:Round,now:number){
  const t=(now-r.start)/1000;
  return r.school.flatMap(f=>{
    const age=t-f.start,u=age*f.speed;
    if(age<0||u>1.2||r.taken.has(f.id))return [];
    const a=u*15+f.phase;
    const y=f.lane+.105*Math.sin(a)+.037*Math.sin(a*2.6);
    return [{...f,x:f.dir>0?u-.1:1.1-u,y,slope:1.575*Math.cos(a)+1.443*Math.cos(a*2.6)}];
  });
}
export function thrust(r:Round,now:number,x:number,y:number,width:number,height:number){
  if(now<r.start||now-r.start>=fishing.duration||r.strike&&now-r.strike.time<fishing.recovery)return;
  let nearest=Infinity,hit;
  for(const f of swimming(r,now)){
    const d=Math.hypot((x-f.x)*width,(y-f.y)*height);
    if(d<nearest && d<=Math.max(26,Math.min(46,height*.114))*fishTypes[f.kind].size){
      hit=f;nearest=d;
    }
  }
  const points=hit?fishTypes[hit.kind].points:0;
  if(hit)r.taken.add(hit.id);
  r.points+=points;
  r.strike={x,y,points,time:now,species:hit?.species};
  return hit?.species;
}

// Stable IDs within each scoring tier. Keep the seeded spawn sequence independent of the art.
export const varieties = [
  ['Silver carp','Snow trout','Glass perch','Pearl danio'],
  ['Striped barb','Rosy barb','Tiger loach','Copper gourami'],
  ['River catfish','Blue mahseer','Spotted snakehead','Violet eel'],
  ['Golden carp','Sunburst koi','Crown barb','Golden mahseer'],
] as const;
export const fishNames = varieties.flat();
function speciesFor(tier:number,seed:number) {
  return tier*4+((seed>>>12)&3);
}
export type CatchBook = Record<number,number>;
export function addFish(book:CatchBook={},id:number):CatchBook {
  if(!Number.isInteger(id)||!fishNames[id])return book;
  return {...book,[id]:(book[id]??0)+1};
}
