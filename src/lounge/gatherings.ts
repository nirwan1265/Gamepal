import { facing, houseFront, houses } from './village';

export type Gathering = typeof gatherings[number];
export const boardColors = ['#d84c42','#368654','#f7bd38','#427ec1'];
const fourSeats = new Set(['ludo','call-break','twenty-nine','joker','carrom']);

let nextSeat = 0;
export const gatherings = houses.filter(h => h.game.kind !== 'Outdoor').map((h,index) => {
  const slug=h.game.slug;
  const count=fourSeats.has(slug)?4:h.game.kind==='Card'?3:2;
  const x=h.x-h.width*.36, z=houseFront(h)+facing(h)*2.75;
  const seats=Array.from({length:count},(_,i)=>{
    const angle=count===2?i*Math.PI:count===3?(.5+i*2/3)*Math.PI:(.25+i*.5)*Math.PI;
    const dx=Math.cos(angle), dz=Math.sin(angle);
    return {x:x+dx*1.05,z:z+dz*1.05,yaw:Math.atan2(-dx,-dz),model:nextSeat++};
  });
  return {slug,x,z,seats,standing:slug==='carrom',offset:index*1.73,card:h.game.kind==='Card'};
});

export const tablePlayerCount = nextSeat;

export function atGathering(x:number,z:number) {
  return gatherings.some(t=>Math.abs(x-t.x)<2 && Math.abs(z-t.z)<2 && (
    (Math.abs(x-t.x)<.99 && Math.abs(z-t.z)<.99) ||
    t.seats.some(s=>Math.hypot(x-s.x,z-s.z)<.79)
  ));
}

export function tableTurn(table:Gathering, clock:number) {
  const time=(clock+table.offset)/3.4, turn=Math.floor(time), phase=time-turn;
  const actor=turn%table.seats.length;
  const progress=Math.max(0,Math.min(1,(phase-.25)/.31));
  return {actor,turn,progress:progress*progress*(3-2*progress),
    reach:phase<.65?Math.sin(Math.PI*phase/.65):0,
    cheer:turn%5===4 && phase>.62?Math.sin(Math.PI*(phase-.62)/.38):0};
}
