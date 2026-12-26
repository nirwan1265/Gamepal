import { tablePlayerCount } from './gatherings';
import { houseFront, houses } from './village';

type Point = { x: number; z: number };
type Ball = Point & { y: number };
export type Sport = 'football' | 'volleyball' | 'table-tennis';
export type Participant = Point & { yaw: number; stride: number; touch: number };
export type Rally = { players: Participant[]; ball: Ball };
export type Circle = Point & { sport: Sport; first: number; count: number };

let nextPlayer = tablePlayerCount;
export const circles: Circle[] = (['football','volleyball','table-tennis'] as const).map(sport => {
  const house = houses.find(h => h.game.slug === sport)!;
  const count = sport === 'football' ? 6 : sport === 'volleyball' ? 4 : 2;
  const first = nextPlayer;
  nextPlayer += count;
  return { sport, count, first, x: house.x - 2.55, z: houseFront(house) + 3.42 };
});
export const crowdSize = nextPlayer;
export const tennis = circles.find(c => c.sport === 'table-tennis')!;
export function atTennisTable(x:number,z:number) {
  return Math.abs(x-tennis.x)<1.58 && Math.abs(z-tennis.z)<1.02;
}

const tau = 2 * Math.PI;
const mix = (a:number,b:number,t:number) => a+(b-a)*t;
const ease = (t:number) => t*t*(3-2*t);
const between = (a:Point,b:Point,t:number) => ({x:mix(a.x,b.x,t),z:mix(a.z,b.z,t)});
const facing = (a:Point,b:Point) => Math.atan2(b.x-a.x,b.z-a.z);
function ring(count:number,radius:number):Participant[] {
  return Array.from({length:count},(_,i)=>{
    const a = (i+.2)*tau/count;
    return {x:radius*Math.sin(a),z:radius*Math.cos(a),yaw:a+Math.PI,stride:0,touch:0};
  });
}
function contact(p:Participant,forward:number,side=0):Point {
  return {x:p.x+forward*Math.sin(p.yaw)+side*Math.cos(p.yaw),
    z:p.z+forward*Math.cos(p.yaw)-side*Math.sin(p.yaw)};
}
// Anticipate each touch and follow through into the next pass.
function stroke(p:Participant,q:Participant,t:number) {
  p.touch = Math.max(0,1-t*3.4);
  q.touch = Math.max(0,(t-.75)*4);
}

function rondo(clock:number):Rally {
  const players=ring(5,2.05);
  const beat=clock/.93, step=Math.floor(beat), t=beat-step;
  const sequence=[0,2,4,1,3,0,3,1,4,2];
  const seat=(n:number)=>players[sequence[(n+sequence.length)%sequence.length]];
  const from=seat(step), to=seat(step+1);
  stroke(from,to,t);
  const ball=between(contact(from,.43,.12),contact(to,.43,.12),t);
  // The defender follows the previous touch, cutting across the passing lanes.
  const chase=between(seat(step-1),from,ease(t));
  const defender={x:chase.x*.53,z:chase.z*.53};
  players.push({...defender,yaw:facing(defender,ball),stride:Math.sin(clock*12)*.88,touch:0});
  return {players,ball:{...ball,y:.14+.05*Math.sin(t*Math.PI)}};
}

const volleyOrder=[0,2,1,3,2,0,3,1,0];
const volleyBeat=1.24, rallyTime=(volleyOrder.length-1)*volleyBeat;
function volleyball(clock:number):Rally {
  const players=ring(4,1.66);
  const time=clock%(rallyTime+4.8);
  if(time<rallyTime){
    const beat=time/volleyBeat, step=Math.floor(beat), t=beat-step;
    const from=players[volleyOrder[step]],to=players[volleyOrder[step+1]];
    stroke(from,to,t);
    return {players,ball:{...between(contact(from,.43),contact(to,.43),t),y:1.02+1.48*4*t*(1-t)}};
  }
  const t=time-rallyTime, from=players[0], runner=players[1];
  const start={...runner}, loose={x:2.86,z:.8};
  const pickup={x:loose.x+.17,z:loose.z+.14};
  const chase=Math.min(1,Math.max(0,(t-.72)/1.18));
  const back=Math.min(1,Math.max(0,(t-2.16)/1.42));
  Object.assign(runner,between(start,pickup,ease(chase)*(1-ease(back))));
  if(chase>0 && back<1){
    runner.yaw=facing(runner,back>0?start:loose);
    runner.stride=(chase<1||back>0)?Math.sin(t*12)*.88:0;
  }
  if(t<1.4){
    const u=t/1.4;
    from.touch=Math.max(0,1-u*3);runner.touch=.48*Math.sin(u*Math.PI);
    return {players,ball:{...between(contact(from,.43),loose,u),y:mix(1.02,.15,u)+1.24*4*u*(1-u)}};
  }
  if(t<1.98) return {players,ball:{...loose,y:.15+.29*Math.abs(Math.sin((t-1.4)/.58*tau))*(1-(t-1.4)/.58)}};
  if(t<3.68){
    const lift=Math.min(1,(t-1.98)/.28);
    runner.touch=lift*.8;
    return {players,ball:{...between(loose,contact(runner,.43),lift),y:mix(.15,1.02,lift)}};
  }
  const u=(t-3.68)/1.12;
  stroke(runner,from,u);
  return {players,ball:{...between(contact(runner,.43),contact(from,.43),u),y:1.02+1.05*4*u*(1-u)}};
}

export function paddlePosition(p:Participant):Ball {
  const point=contact(p,.33+.18*p.touch,.23);
  return {...point,y:.87+.19*p.touch};
}

function tableTennis(clock:number):Rally {
  const beat=clock/.88, step=Math.floor(beat),t=beat-step;
  const players=[-1,1].map((side,i)=>({x:side*1.92,z:.35*Math.sin(clock*2.3+i*1.7),
    yaw:-side*Math.PI/2,stride:.16*Math.sin(clock*5+i),touch:0}));
  const from=players[step%2],to=players[(step+1)%2];
  stroke(from,to,t);
  const a=paddlePosition(from),b=paddlePosition(to);
  const bounce=.74;
  const u=t<bounce?t/bounce:(t-bounce)/(1-bounce);
  const y=t<bounce?mix(a.y,.87,u)+.54*4*u*(1-u):mix(.87,b.y,u)+.13*4*u*(1-u);
  return {players,ball:{...between(a,b,t),y}};
}

// Local coordinates let the ball, players and equipment share the same origin.
export function rallyAt(sport:Sport,clock:number):Rally {
  if(sport==='football')return rondo(clock);
  if(sport==='volleyball')return volleyball(clock);
  return tableTennis(clock);
}
