import { advance, aim, swing as strike, shootingLine, marbleCenter, chungiX, biyoSpin, onTarget, challenges, flick, makeRound, period, ringRadius, tossHeight, tap, type Challenge, type Round } from './challenges';
import { places, type Point } from './life';
import { villageMesh, type V, type VillageMesh } from './mesh';

export const lanePlayers=challenges.length*3;
const colors=['#FFF6BD','#FF5252','#19B9FB','#9D5DF9','#FFAF25','#38D899','#EB428A'];
function ring(m:VillageMesh,x:number,z:number,r:number,color:string){
  const at=(i:number,d:number):V=>[x+d*Math.sin(i*Math.PI/24),.022,z+d*Math.cos(i*Math.PI/24)];
  for(let i=0;i<48;i++)m.quad(at(i,r),at(i+1,r),at(i+1,r+.034),at(i,r+.034),color);
}
export function laneGround(m:VillageMesh){
  for(const game of challenges){
    const {x,z}=places[game];
    m.box(x,-.046,z,9.6,.055,6.48,'#B67C49','#D49F68');
    for(let i=0;i<20;i++){
      m.box(x-4.56+i*.48,.008,z+3,.27,.008,.05,'#FFF2CB');
      m.box(x-4.56+i*.48,.008,z-3,.27,.008,.05,'#FFF2CB');
    }
    if(game==='Guchha'){
      ring(m,x+marbleCenter,z,ringRadius,'#FFFDF1');
      m.box(x+marbleCenter-shootingLine,.014,z,.045,.01,1.1,'#FFFDF1');
    }
    if(game==='Dandi Biyo'){
      for(let j=0;j<=6;j++)m.box(x-2.5+j,.012,z+.53,.052,.01,.39,'#FFFDF1');
      m.box(x+.9,.012,z, .07,.01,2.6,'#E35639');
    }
    if(game==='Chungi')ring(m,x,z,.94,'#FFFDF1');
    // Bamboo bunting behind the play area.
    for(const s of [-1,1])m.box(x+4.35*s,0,z-3.01,.08,3.5,.08,'#805A30');
    for(let i=0;i<18;i++){
      const at=(j:number):V=>[x-4.35+j*8.7/18,3.46-.64*Math.sin(j*Math.PI/18),z-3];
      const [a,b,c]=at(i+.5);
      m.branch(at(i),at(i+1),.015,.015,'#613B26');
      m.tri(at(i),at(i+.9),[a,b-.38,c+.065],colors[i%7]);
    }
  }
}

function demo(game:Challenge,time:number){
  const r=makeRound(game);
  if(game==='Guchha'){
    aim(r,Math.sin(Math.floor(time/3.8)*2)*.51,1,1.36);
    flick(r);advance(r,time%3.8);
  }else{
    if(game==='Chungi')tap(r);else strike(r,.8,.45);
    if(game==='Chungi'){r.score=3;advance(r,time%period(r));}
    else {
      const t=time%3.45,hit=Math.floor(time/3.45)%2?period(r)-.09:period(r);
      advance(r,Math.min(t,hit));
      if(t>=hit){strike(r,.8);advance(r,t-hit);}
    }
  }
  return r;
}
export type LaneActor=Point & {yaw:number;kick:number;arm:number;cheer:number;low:boolean;slot:number};
export function laneActors(game:Challenge,r?:Round):LaneActor[]{
  const {x,z}=places[game],slot=challenges.indexOf(game)*3;
  const touch=r?.phase==='play'?Math.max(0,1-r.age/.24,1-Math.abs(period(r)-r.age)/.19):0;
  const swing=r?.phase==='flight'||r?.phase==='done'?Math.max(0,1-r.age/.42):0;
  const actor=(i:number,dx:number,dz:number,yaw:number,kick=0,arm=0,low=false):LaneActor=>
    ({slot:slot+i,x:x+dx,z:z+dz,yaw,kick,arm,low,cheer:i>0&&r?.phase==='done'&&r.score>0?.95:0});
  if(game==='Dandi Biyo')return [
    actor(0,-3.21,.21,Math.PI/2,0,.28+.72*swing),
    actor(1,.9,-.36,-1.15,0,r?.caught && r.age>.72?1:.24),actor(2,2.63,-1.7,-.88)];
  if(game==='Guchha')return [actor(0,-3.7,0,Math.PI/2,0,swing,true),actor(1,1.72,-2,0,0,0,true),actor(2,1.72,2,Math.PI,0,0,true)];
  return [actor(0,(r?.playerX??0)-.21,0,.24,touch),actor(1,-2.35,-.93,1.09),actor(2,2.35,-.95,-1.14)];
}

export function laneFrame(viewer:Point,time:number,round?:Round){
  const m=villageMesh(round?.game!=='Guchha');
  const actors:LaneActor[]=[];
  for(const game of challenges){
    const {x,z}=places[game];
    if((round && game!==round.game)||Math.hypot(viewer.x-x,viewer.z-z)>18)continue;
    const active=game===round?.game;
    const r=active?round:demo(game,time);
    const cast=laneActors(game,r);
    actors.push(...(active?cast.slice(1):cast));
    if(game==='Guchha'){
      for(const [i,b] of r.balls.entries()){
        if(Math.abs(b.x)>3||Math.abs(marbleCenter-b.z)>4.8)continue;
        const bx=x+marbleCenter-b.z,bz=z+b.x;
        m.crown(bx,.138,bz,.151,colors[i]);
        m.crown(bx-.048,.23,bz+.02,.043,'#FFFFFF');
        if(b.out)m.box(bx,.026,bz,.34,.015,.34,'#FFE737');
      }
      if(active && r.phase==='ready'){
        const a=r.angle;
        const pt=(d:number,w=0):V=>[x+marbleCenter-shootingLine+Math.cos(a)*d-w*Math.sin(a),.17,z+Math.sin(a)*d+w*Math.cos(a)];
        for(let i=1;i<20;i++)m.crown(...pt(i*.19),.032,'#FFF9D2');
        m.tri(pt(4.15),pt(3.8,-.105),pt(3.8,.105),'#FFF9D2');
        m.quad(pt(.16,-.04),pt(.16,.04),pt(.36+r.power*3.3,.04),pt(.36+r.power*3.3,-.04),'#F54141');
      }
    }else if(game==='Dandi Biyo'){
      if(active){
        const hit=r.range>0;
        const f=hit?Math.min(1,r.age/.24):0;
        const lift=hit?1:Math.min(1,r.age/.31);
        const grip:V=[x-3.52,.47+.56*lift,z+.43];
        const tip:V=[x-2.46-.57*lift+.63*Math.sin(Math.PI*f),.075+1.54*lift-.69*Math.sin(Math.PI*f),z+.095+.57*lift-.97*f];
        m.branch(grip,tip,.039,.058,'#BD7431');
        m.branch([grip[0]-.29,grip[1]-.24,z+.54],grip,.051,.047,'#512A23');
        for(let i=0;i<4;i++)m.crown(grip[0]-.03*i,grip[1]-.026*i,grip[2],.078,'#C17A52');
      }else{
        const lift=cast[0].arm;
        const grip:V=[x-3.18+.43*lift,.56+.51*lift,z-.02];
        m.branch(grip,[grip[0]+.79,grip[1]+lift-.5,z],.051,.031,'#603A21');
      }
      const progress=r.range?Math.min(r.age/1.35,r.caught?3.4/r.range:1):0;
      const bx=x-2.5+r.range*progress;
      const by=r.range?Math.max(.08,(1-progress)*(r.hitHeight+7*progress)):
        r.phase==='play'?tossHeight(r):.08;
      const spin=biyoSpin(r);
      const stick=(d:number):V=>[bx,by+d*Math.sin(spin),z+d*Math.cos(spin)];
      m.branch(stick(-.2),stick(0),.014,.07,'#FFCC40');
      m.branch(stick(0),stick(.2),.07,.014,'#D94025');
      m.box(bx,.02,z,.31,.008,.11,'#91643B');
    }else{
      const y=r.phase==='play'?tossHeight(r):.16;
      const bx=x+chungiX(r)+.17*(y-.46);
      const bz=z+.46;
      // A tight knot of cut inner-tube loops. Each strip curls back to the core.
      m.crown(bx,y,bz,.092,'#15151B');
      for(let i=0;i<30;i++){
        const a=i*2.4+r.age*3,h=1-2*(i+.5)/30,d=Math.sqrt(1-h*h);
        const pt=(t:number,side:number):V=>{
          const radius=(.2+.028*Math.cos(i*8))*Math.sin(Math.PI*t);
          const w=.031*Math.sin(2*Math.PI*t)+side*.012;
          return [bx+radius*d*Math.cos(a)-w*Math.sin(a),y+radius*h+.009*side,bz+radius*d*Math.sin(a)+w*Math.cos(a)];
        };
        for(let j=0;j<8;j++)m.quad(pt(j/8,-1),pt(j/8,1),pt((j+1)/8,1),pt((j+1)/8,-1),['#111117','#292831','#414044','#202027'][i%4]);
      }
      m.crown(bx,.031,bz,.12,'#805233');
      if(active)ring(m,x+r.landingX,bz,.29,onTarget(r)?'#FFDF45':'#FFFFFF');
    }
  }
  return {actors,data:m.vertices()};
}
