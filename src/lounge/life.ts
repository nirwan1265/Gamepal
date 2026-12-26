import { highlands, highlandBlock, isHighland } from './highlands';
import { rentalStand } from './rentals';
import { road } from './east';
import { pier } from './pier';
export const places = {
  'Dandi Biyo': {x:-16.5,z:2},
  'Guchha': {x:-27,z:2},
  'Chungi': {x:-38,z:2},
  'Fishing pier':pier,
  'Bus bridge':{x:59,z:road.z},
  'Falls bridge': {x:59,z:8.9},
  'Chiya Pasal': {x:-12,z:14},
  'Cycle rental':rentalStand,
  'Bus stop': {x:-24,z:16},
  'Linge ping': {x:13,z:15},
  'Bishnu Baba': {x:-4.48,z:3.71},
  'Suspension bridge': {x:0,z:28},
  'Clothing': {x:12.3,z:1},
  'Jewellery': {x:19.4,z:1},
  'Sports shop': {x:26.5,z:1},
  ...highlands,
} as const;
export type Place=keyof typeof places;
export const placeNames=Object.keys(places) as Place[];
export const stores:Place[]=['Clothing','Jewellery','Sports shop'];
export const gestures=['Namaste','Wave','Dance','Laugh','Sit','Clap','Group selfie'] as const;
export type Gesture=typeof gestures[number] | 'Picnic' | 'Salute' | 'Swing' | 'Tea';
export type Action={name:Gesture; id:number};
export type Point={x:number;z:number};
export const river={near:24,far:32,width:2.6};
export function bridgeHeight(z:number){
  if(z<river.near || z>river.far)return 0;
  return -.32*Math.sin(Math.PI*(z-river.near)/(river.far-river.near));
}
export function blocked(x:number,z:number,margin:number){
  if(z>=46)return highlandBlock(x,z,margin);
  if([23,30,-23,-30].some(center=>Math.abs(x-center)<2.7+margin && Math.abs(z-35)<1.85+margin))return true;
  for(const name of stores){
    const p=places[name];
    if(Math.abs(x-p.x)<3+margin && Math.abs(z-p.z)<1.6+margin)return true;
  }
  return Math.abs(x-rentalStand.x)<3.25+margin && Math.abs(z-rentalStand.z)<1.1+margin ||
    Math.abs(x+12)<3+margin && Math.abs(z-14)<1.15+margin ||
    Math.abs(x+24)<2.2+margin && Math.abs(z-15.6)<.65+margin ||
    Math.abs(Math.abs(x-13)-1.6)<.25+margin && Math.abs(z-15)<1.3+margin;
}
export function arrival(place:Place){
  const p=places[place];
  if(isHighland(place))return {x:p.x,z:p.z-4.8,angle:Math.PI};
  if(place==='Bus stop')return {x:p.x+2.9,z:p.z+1,angle:Math.PI};
  if(place==='Cycle rental')return {x:rentalStand.x,z:10.2,angle:Math.PI-.47};
  if(place==='Fishing pier')return {x:pier.x,z:21.9,angle:Math.PI};
  if(place==='Bus bridge')return {x:51,z:road.z+2,angle:-1.37};
  if(place==='Falls bridge')return {x:51,z:8.9,angle:-Math.PI/2};
  if(place==='Suspension bridge')return {x:0,z:20,angle:Math.PI};
  if(place==='Chiya Pasal')return {x:-12,z:17,angle:0};
  if(place==='Bishnu Baba')return {x:-3.7,z:7,angle:0};
  return {x:p.x,z:p.z+5,angle:0};
}
export function nearby(p:Point){
  let best:Place|undefined, distance=Infinity;
  for(const name of placeNames){
    const d=Math.hypot(p.x-places[name].x,p.z-places[name].z);
    if(d<distance && d<(name==='Bus stop'?6.4:name==='Bus bridge'?9:name==='Falls bridge'?8.2:5.35)){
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
  const approach=clamp01(time/9);
  const depart=clamp01((time-20)/22);
  return {x:-24-48*(1-approach)**2+(road.end+24)*depart**2*(2-depart),z:road.z,visible:depart<1,time,open:time>=9 && time<20};
}
export function patrol(clock:number){
  const t=clock%66;
  const progress=clamp01(Math.min(t-4,62-t)/24);
  return {x:-48.1+32.35*progress,z:10.7+4.9*progress,yaw:t<4?2.54:t<33?1.49:t<38?.45:-1.65,
    stride:progress>0 && progress<1?.67*Math.sin(clock*7):0};
}
export function swingAt(clock:number){
  const angle=.58*Math.sin(clock*2);
  return {x:13,y:4.6-4*Math.cos(angle),z:15+4*Math.sin(angle)};
}

// Advance the timetable independently so waiting never skips the stop or speeds up passengers.
export const initialTraffic={time:0,rate:1,waiting:0,honk:false};
export function driveBus(state:typeof initialTraffic,elapsed:number,people:readonly Point[]){
  const dt=Math.min(.25,Math.max(0,elapsed));
  const bus=busAt(state.time);
  let gap=Infinity;
  if(bus.visible&&!bus.open){
    for(const person of people){
      const ahead=person.x-bus.x;
      if(ahead>=3.4 && Math.abs(person.z-bus.z)<1.72)
        gap=Math.min(gap,ahead-4.65);
    }
  }
  // Leave space in front of the bumper, even on the slowest rendered frames.
  const rate=Math.min(1,state.rate+dt*1.7,Math.max(.18,gap/4));
  const step=dt*rate;
  const next=busAt(state.time+step);
  if((state.waiting>0 && gap<.55) || gap<=0 || next.x-bus.x>=gap){
    const waiting=state.waiting+dt;
    const pulse=(t:number)=>Math.floor((t-.32)/3.6);
    return {time:state.time,rate:0,waiting,honk:pulse(waiting)>pulse(state.waiting)};
  }
  return {time:state.time+step,rate,waiting:0,honk:false};
}
