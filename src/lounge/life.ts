import { spawn, terraceView, stopZ, roadCenter, tunnelZ, clinic, teaHouse } from './foothills';
export const places = {
  'Dandi Biyo': {x:-46,z:18},
  'Guchha': {x:-35,z:18},
  'Chungi': {x:-24,z:18},
  'Mountain gate':spawn,
  'Terraces':terraceView,
  'Chiya Pasal':teaHouse,
  'Bus stop': {x:roadCenter+4.6,z:stopZ-3.6},
  'Bishnu Baba': {x:-11.38,z:15.61},
  // The two walk-in shops: special clothes and shoes, and bikes. See src/pasal.
  'Pahiran': {x:36,z:10},
  'Pangra Cycles': {x:49,z:10},
  'Health centre':clinic,
} as const;
export type Place=keyof typeof places;
export const placeNames=Object.keys(places) as Place[];
/** Half the width of each shop's front. */
export const storeHalf={'Pahiran':6.6,'Pangra Cycles':4.6};
export type StoreName=keyof typeof storeHalf;
export const stores=Object.keys(storeHalf) as StoreName[];
export const isStore=(name:string):name is StoreName=>Object.hasOwn(storeHalf,name);
export const gestures=['Namaste','Wave','Dance','Laugh','Sit','Clap','Group selfie'] as const;
export type Gesture=typeof gestures[number] | 'Picnic' | 'Salute' | 'Swing' | 'Tea';
export type Action={name:Gesture; id:number};
export type Point={x:number;z:number};
export function blocked(x:number,z:number,margin:number){
  const inside=(p:Point,w:number,d:number)=>Math.abs(x-p.x)<w+margin&&Math.abs(z-p.z)<d+margin;
  return stores.some(name=>inside(places[name],storeHalf[name],1.6)) ||
    inside(clinic,6,3) || inside(teaHouse,3,1.15) ||
    inside(places['Bus stop'],2.2,.65);
}
export function arrival(place:Place){
  const p=places[place];
  if(place==='Mountain gate')return {...spawn,angle:0};
  if(place==='Dandi Biyo')return {x:p.x-2.1,z:p.z+3.05,angle:-.35};
  if(place==='Guchha')return {x:p.x-2.9,z:p.z+2.95,angle:-.66};
  if(place==='Chungi')return {x:p.x-1,z:p.z+4.7,angle:-.17};
  if(place==='Terraces')return {...terraceView,angle:1.2};
  // The bike shop's other side has a house close behind the camera.
  if(place==='Pangra Cycles')return {x:p.x,z:p.z+4.6,angle:0};
  if(isStore(place))return {x:p.x,z:p.z-4.6,angle:Math.PI};
  if(place==='Bus stop')return {x:p.x-3.5,z:p.z+.45,angle:Math.PI+.6};
  if(place==='Bishnu Baba')return {x:p.x+.8,z:p.z+3.4,angle:0};
  if(place==='Health centre')return {x:p.x,z:p.z-5.1,angle:Math.PI};
  return {x:p.x,z:p.z+3.6,angle:0};
}
export function nearby(p:Point){
  let best:Place|undefined, distance=Infinity;
  for(const name of placeNames){
    const d=Math.hypot(p.x-places[name].x,p.z-places[name].z);
    if(d<distance && d<(name==='Bus stop'?6.4:5.35)){
      best=name;distance=d;
    }
  }
  return best;
}
export function weather(clock:number){
  const phase=clock%720;
  const night=Math.max(0,Math.min(1,(phase-600)/12,(720-phase)/12));
  const day=1-.84*night;
  const dusk=4*night*(1-night);
  const rain=Math.max(0,Math.min(1,(10-Math.abs(clock%83-43))/3));
  return {day,dusk,rain};
}
export const clamp01=(t:number)=>Math.max(0,Math.min(1,t));
export function busAt(clock:number){
  const time=clock%44;
  // A half circle brings the door alongside the stop before the return trip.
  const outbound=time>=20;
  const u=outbound?1-clamp01((time-20)/2):clamp01((time-9)/2);
  const a=u*Math.PI/2;
  const d=outbound?clamp01((time-22)/19):1-clamp01(time/9);
  const radius=4.7;
  const x=roadCenter+(outbound?1:-1)*(radius*Math.cos(a)-3.15*clamp01(d*4));
  const z=stopZ+radius*(1-Math.sin(a))+(tunnelZ+5-stopZ-radius)*d;
  const yaw=(outbound?-1:1)*(Math.PI/2-a);
  return {x,z,yaw,visible:time<41,time,open:time>=11&&time<20};
}
export function patrol(clock:number){
  const t=clock%44;
  const progress=clamp01(Math.min(t,44-t)/19);
  return {x:26.9+4.1*progress,z:30.4-15*progress,yaw:t<22?2.88:-.26,
    stride:progress>0 && progress<1?.67*Math.sin(clock*7):0};
}

// Advance the timetable independently so waiting never skips the stop or speeds up passengers.
export const initialTraffic={time:0,rate:1,waiting:0,honk:false};
export function driveBus(state:typeof initialTraffic,elapsed:number,people:readonly Point[]){
  const dt=Math.min(.25,Math.max(0,elapsed));
  const bus=busAt(state.time);
  let gap=Infinity;
  if(bus.visible&&!bus.open){
    for(const person of people){
      const dx=person.x-bus.x,dz=person.z-bus.z;
      const ahead=dx*Math.cos(bus.yaw)-dz*Math.sin(bus.yaw);
      if(ahead>=3.4 && Math.abs(dx*Math.sin(bus.yaw)+dz*Math.cos(bus.yaw))<1.72)
        gap=Math.min(gap,ahead-4.65);
    }
  }
  // Leave space in front of the bumper, even on the slowest rendered frames.
  const rate=Math.min(1,state.rate+dt*1.7,Math.max(.18,gap/4));
  const step=dt*rate;
  const next=busAt(state.time+step);
  if((state.waiting>0 && gap<.55) || gap<=0 || Math.hypot(next.x-bus.x,next.z-bus.z)>=gap){
    const waiting=state.waiting+dt;
    const pulse=(t:number)=>Math.floor((t-.32)/3.6);
    return {time:state.time,rate:0,waiting,honk:pulse(waiting)>pulse(state.waiting)};
  }
  return {time:state.time+step,rate,waiting:0,honk:false};
}
