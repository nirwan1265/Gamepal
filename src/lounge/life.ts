export const places = {
  'Chiya Pasal': {x:-12,z:14},
  'Bus stop': {x:-24,z:16},
  'Linge ping': {x:13,z:15},
  'Bishnu Baba': {x:-4.48,z:3.71},
  'Suspension bridge': {x:0,z:28},
  'Clothing': {x:-6,z:36},
  'Jewellery': {x:-14,z:36},
  'Sports shop': {x:7,z:36},
} as const;
export type Place=keyof typeof places;
export const placeNames=Object.keys(places) as Place[];
export const stores:Place[]=['Clothing','Jewellery','Sports shop'];
export const gestures=['Namaste','Wave','Dance','Laugh','Sit','Clap','Group selfie'] as const;
export type Gesture=typeof gestures[number] | 'Salute' | 'Swing' | 'Tea';
export type Action={name:Gesture; id:number};
export type Point={x:number;z:number};
export const river={near:24,far:32,width:2.6};
export function bridgeHeight(z:number){
  if(z<river.near || z>river.far)return 0;
  return -.32*Math.sin(Math.PI*(z-river.near)/(river.far-river.near));
}
export function blocked(x:number,z:number,margin:number){
  if([15,22,-21,-28].some(center=>Math.abs(x-center)<2.7+margin && Math.abs(z-35)<1.85+margin))return true;
  for(const name of stores){
    const p=places[name];
    if(Math.abs(x-p.x)<3+margin && Math.abs(z-p.z)<1.6+margin)return true;
  }
  return Math.abs(x+12)<3+margin && Math.abs(z-14)<1.15+margin ||
    Math.abs(x+24)<2.2+margin && Math.abs(z-15.6)<.65+margin ||
    Math.abs(Math.abs(x-13)-1.6)<.25+margin && Math.abs(z-15)<1.3+margin;
}
export function arrival(place:Place){
  const p=places[place];
  if(place==='Suspension bridge')return {x:0,z:20,angle:Math.PI};
  if(place==='Chiya Pasal')return {x:-12,z:17,angle:0};
  if(place==='Bishnu Baba')return {x:-3.7,z:7,angle:0};
  return {x:p.x,z:p.z+(place==='Bus stop'?6:5),angle:0};
}
export function nearby(p:Point){
  return placeNames.find(name=>Math.hypot(p.x-places[name].x,p.z-places[name].z)<(name==='Bus stop'?6.4:5.35));
}
export function weather(clock:number){
  const phase=clock*Math.PI/90;
  const sun=Math.sin(phase+1.26);
  const day=Math.max(0,Math.min(1,.48+sun*.82));
  const dusk=Math.max(0,1-Math.abs(sun)*2.6);
  const rain=Math.max(0,Math.min(1,(10-Math.abs(clock%83-43))/3));
  return {day,dusk,rain};
}
export const clamp01=(t:number)=>Math.max(0,Math.min(1,t));
export function busAt(clock:number){
  const time=clock%36;
  const approach=clamp01(time/9);
  const depart=clamp01((time-20)/12);
  return {x:-24-48*(1-approach)**2+93*depart**2,z:19.15,time,open:time>=9 && time<20};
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
