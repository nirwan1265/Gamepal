import { hillside, highlands, pasture, pens } from './highlands';
import { villageMesh } from './mesh';

export type Breed='cow'|'goat'|'hen'|'horse'|'donkey'|'yak'|'grey'|'bay';
const coats:Record<Breed,string>={cow:'#FFEDD0',goat:'#EFDDAD',hen:'#DC6525',horse:'#B45D30',donkey:'#89786D',yak:'#3A2929',grey:'#CCC3B5',bay:'#64302A'};
const dark='#291E21', cream='#FFF1CC', red='#BF2923', gold='#FFBD37';
export function animalMesh(kind:Breed) {
  const m=villageMesh(true);
  const {box,branch,crown}=m;
  const coat=coats[kind],hen=kind==='hen',goat=kind==='goat',yak=kind==='yak',pack=kind==='donkey';
  if(hen){
    crown(0,.31,0,.27,coat);crown(0,.53,.19,.151,coat);
    branch([0,.49,.3],[0,.46,.45],.077,0,gold);
    for(let i=0;i<3;i++)crown(0,.64,.12+i*.067,.062,red);
    for(const s of [-1,1]){
      crown(.105*s,.565,.262,.027,dark);
      branch([0,.31,-.12],[s*.09,.62,-.39],.125,.02,'#24504C');
      branch([s*.081,.21,0],[s*.081,0,.03],.026,.019,gold);
    }
  }else{
    const cow=kind==='cow';
    const head=cow?1.42:yak?1.28:goat?1.55:1.83;
    branch([0,1.02,-.49],[0,1.02,.46],.35,.36,coat);
    crown(0,1.04,-.46,.39,coat);crown(0,1.05,.43,.4,coat);
    branch([0,1.1,.37],[0,head,.78],.324,.19,coat);
    crown(0,head,.8,.259,coat);
    branch([0,head,.84],[0,head-.19,1.15],.213,.146,coat);
    crown(0,head-.19,1.15,.151,goat?dark:'#67524B');
    branch([0,1.17,-.72],[0,goat?1.41:.41,-.95],.091,.057,goat?cream:dark);
    for(const s of [-1,1]){
      crown(s*.202,head+.045,.921,.05,dark);
      crown(s*.222,head+.063,.947,.018,cream);
      branch([s*.11,head+.09,.75],[s*.22,head+(pack?.53:.32),.69],.092,.018,coat);
      if(goat||yak||cow){
        branch([s*.15,head+.1,.85],[s*.45,head+.29,.68],.096,.059,cream);
        branch([s*.45,head+.29,.68],[s*.48,head+.55,.53],.06,.003,cream);
      }
      if(cow){
        crown(s*.27,1.09,-.27,.19,dark);
        crown(s*.32,.97,.31,.13,dark);
        crown(s*.2,head+.1,.78,.11,dark);
        crown(0,.69,-.32,.19,'#E09A80');
      }
      if(yak)for(let i=0;i<10;i++){
        const z=-.52+.12*i;
        branch([s*.27,1.13,z],[s*.35,.32+.08*Math.sin(i),z],.14,.04,i%2?dark:coat);
      }
    }
    if(goat||yak||cow){
      branch([0,1.13,.52],[0,1.24,.59],.32,.32,red);
      crown(0,.98,.82,.086,gold);
      if(goat)branch([0,1.37,1.11],[0,1.08,1.03],.095,0,dark);
      else if(yak)crown(0,1.3,.32,.49,coat);
    }else{
      branch([0,1.18,.27],[0,1.98,.69],.15,.093,dark);
      box(0,1.24,-.06,.78,.12,.76,red);
      box(0,1.35,-.07,.58,.074,.63,dark);
      for(const s of [-1,1]){
        box(s*.35,.88,-.06,.077,.42,.76,red);
        box(s*.35,.92,-.06,.083,.067,.77,gold);
        if(pack)box(s*.47,.77,-.09,.33,.57,.68,'#BE8444',cream);
        branch([s*.17,head-.14,1.11],[s*.22,1.55,.39],.022,.022,dark);
      }
    }
  }
  const legs=m.length;
  if(!hen)for(const s of [-1,1])for(const d of [-1,1]){
    const x=s*.2,z=d*.48;
    branch([x,1,z],[x,.43,z-.065],.142,.077,coat);
    branch([x,.46,z-.065],[x,.08,z],.077,.055,goat?dark:coat);
    box(x,0,z+.027,.147,.123,.207,dark);
  }
  const data=m.vertices();
  for(let i=legs;i<data.length;i+=11)data[i+10]=data[i]*data[i+2]>0?24:25;
  return data;
}

export function herds(clock:number){
  return [...pens,'Horse race' as const].flatMap(name=>{
    const stable=name==='Horse race';
    const {x,z}=highlands[name];
    const kind:Breed=stable?'horse':pasture[name];
    const size=kind==='goat'?.61:kind==='donkey'?.83:kind==='yak'?1.17:1;
    const hill=kind==='cow'||kind==='goat'||kind==='yak';
    return Array.from({length:hill?12:stable?3:kind==='hen'?9:5},(_,i)=>{
      const phase=i*2.4+clock*.52;
      const stride=Math.sin(clock*5+i);
      const a=stable?x+6+i*2:hill?x+(i%4-1.5)*3.75+Math.sin(phase):x+(i%3-1)*2.5+Math.sin(phase)*.8;
      const b=stable?z-2+.08*Math.cos(phase):hill?z+2+Math.floor(i/4)*3.95+Math.cos(phase):z+2+Math.floor(i/3)*2.3+Math.cos(phase);
      return {kind,x:a,z:b,y:hillside(a,b)+(kind==='hen'?.035*Math.abs(stride):0),size:size*(i%3===2?.79:1),
        yaw:stable?Math.PI+.09*Math.sin(phase):phase+Math.PI/2,stride:stable?0:stride*.16};
    });
  });
}
