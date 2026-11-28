export type Kind = 'white' | 'black' | 'queen' | 'striker';
export type Disc = { id: string; kind: Kind; x: number; y: number; vx: number; vy: number; pocketed: boolean };
export type Match = { names: string[]; current: number; discs: Disc[]; queen: 'board' | 'pending' | 'covered'; queenTeam?: number; due: number[]; winner?: number; points?: number; message: string };
export const POCKETS = [[40,40],[960,40],[40,960],[960,960]];
export const radius = (d: Disc) => d.kind === 'striker' ? 24 : 18;
const mass = (d: Disc) => d.kind === 'striker' ? 2.8 : 1;
export const team = (g: Match) => g.current % 2;
export const ownKind = (side: number): Kind => side === 0 ? 'white' : 'black';
export function createCarrom(names: string[]): Match {
  if(names.length!==2 && names.length!==4) throw new Error('Choose two or four players.');
  const discs: Disc[]=[{id:'queen',kind:'queen',x:500,y:500,vx:0,vy:0,pocketed:false}];
  let index=0;
  for(const [count,r] of [[6,38],[12,76]]) for(let i=0;i<count;i++) {const a=i*Math.PI*2/count;discs.push({id:`man-${index}`,kind:index++%2===0?'white':'black',x:500+Math.cos(a)*r,y:500+Math.sin(a)*r,vx:0,vy:0,pocketed:false});}
  return {names:names.map((n,i)=>n.trim() || `Player ${i+1}`),current:0,discs,queen:'board',due:[0,0],message:'White breaks. Place the striker, aim, then pull the power bar.'};
}
export function strikerPosition(g: Match, offset: number): [number,number] {
  let x=180+640*Math.max(0,Math.min(1,offset)),y=850;
  const turns=g.names.length===2?g.current*2:g.current;
  for(let i=0;i<turns;i++) [x,y]=[1000-y,x];
  return [x,y];
}
export function canPlace(g: Match, x: number,y: number) {return g.discs.every(d=>d.pocketed || Math.hypot(d.x-x,d.y-y)>=radius(d)+25);}
export function launch(g: Match, offset: number, angle: number, power: number): Disc[] {
  if(g.winner!==undefined || !Number.isFinite(angle) || !Number.isFinite(power) || power<=0 || power>1) throw new Error('Choose power from 1–100%.');
  const [x,y]=strikerPosition(g,offset);
  if(!canPlace(g,x,y)) throw new Error('Striker overlaps a piece. Move it along your baseline.');
  return [...g.discs.map(d=>({...d})),{id:'striker',kind:'striker',x,y,vx:Math.cos(angle)*(180+power*1620),vy:Math.sin(angle)*(180+power*1620),pocketed:false}];
}
// Fixed 1/240-second steps avoid frame-rate-dependent collisions and tunnelling.
export function step(input: Disc[], dt=1/240): Disc[] {
  const ds=input.map(d=>({...d}));
  for(const d of ds) {
    if(d.pocketed) continue;
    d.x+=d.vx*dt;d.y+=d.vy*dt;
    if(POCKETS.some(([x,y])=>Math.hypot(d.x-x,d.y-y)<31)) {d.pocketed=true;d.vx=d.vy=0;continue;}
    const r=radius(d),low=20+r,high=980-r;
    if(d.x<low){d.x=low;d.vx=Math.abs(d.vx)*.85;}if(d.x>high){d.x=high;d.vx=-Math.abs(d.vx)*.85;}
    if(d.y<low){d.y=low;d.vy=Math.abs(d.vy)*.85;}if(d.y>high){d.y=high;d.vy=-Math.abs(d.vy)*.85;}
    const speed=Math.hypot(d.vx,d.vy),next=Math.max(0,speed-170*dt);
    if(speed){d.vx*=next/speed;d.vy*=next/speed;}
  }
  for(let i=0;i<ds.length;i++) for(let j=i+1;j<ds.length;j++) {
    const a=ds[i],b=ds[j];if(a.pocketed || b.pocketed) continue;
    const dx=b.x-a.x,dy=b.y-a.y,dist=Math.hypot(dx,dy),sum=radius(a)+radius(b);
    if(dist>=sum) continue;
    const nx=dist?dx/dist:1,ny=dist?dy/dist:0,ia=1/mass(a),ib=1/mass(b),overlap=sum-dist+.01;
    a.x-=nx*overlap*ia/(ia+ib);a.y-=ny*overlap*ia/(ia+ib);b.x+=nx*overlap*ib/(ia+ib);b.y+=ny*overlap*ib/(ia+ib);
    const relative=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
    if(relative<0){const impulse=-(1+.9)*relative/(ia+ib);a.vx-=impulse*ia*nx;a.vy-=impulse*ia*ny;b.vx+=impulse*ib*nx;b.vy+=impulse*ib*ny;}
  }
  return ds;
}
export const resting=(ds:Disc[])=>ds.every(d=>d.pocketed || Math.hypot(d.vx,d.vy)<2);
function respot(ds:Disc[],id:string) {
  const d=ds.find(p=>p.id===id)!;
  for(let ring=0;ring<22;ring++) for(let i=0;i<Math.max(1,ring*8);i++) {
    const a=i*Math.PI*2/Math.max(1,ring*8),x=500+ring*20*Math.cos(a),y=500+ring*20*Math.sin(a);
    if(ds.every(p=>p.id===id || p.pocketed || Math.hypot(p.x-x,p.y-y)>=radius(p)+radius(d)+1)){Object.assign(d,{x,y,vx:0,vy:0,pocketed:false});return;}
  }
  throw new Error('No free return position.');
}
export function settle(before:Match,after:Disc[]):Match {
  if(before.winner!==undefined) throw new Error('Board already finished.');
  const g:Match={...before,discs:after.filter(d=>d.kind!=='striker').map(d=>({...d,vx:0,vy:0})),due:[...before.due]};
  const side=team(g),kind=ownKind(side),opponent=ownKind(1-side);
  const fresh=g.discs.filter(d=>d.pocketed && !before.discs.find(p=>p.id===d.id)?.pocketed);
  const own=fresh.filter(d=>d.kind===kind),other=fresh.filter(d=>d.kind===opponent),queen=fresh.some(d=>d.kind==='queen');
  const foul=after.some(d=>d.kind==='striker' && d.pocketed);
  let repeat=own.length>0 && other.length===0, note='No own piece pocketed. Next player.';
  if(foul) {
    own.forEach(d=>respot(g.discs,d.id));g.due[side]++;
    if(queen || g.queen==='pending'){respot(g.discs,'queen');g.queen='board';g.queenTeam=undefined;}
    repeat=false;note='Striker foul: pocketed own pieces returned, plus one due. Turn ends.';
  }
  // Pay outstanding dues as soon as an own piece is available.
  while(g.due[side]>0) {const d=g.discs.find(d=>d.kind===kind && d.pocketed);if(!d)break;respot(g.discs,d.id);g.due[side]--;}
  if(!foul) {
    const eligible=before.discs.some(d=>d.kind===kind && d.pocketed);
    const cover=own.some(d=>g.discs.find(p=>p.id===d.id)?.pocketed);
    if(queen && !eligible){respot(g.discs,'queen');g.queen='board';g.queenTeam=undefined;repeat=false;note='Queen taken before an earlier own piece: queen returned; turn ends.';}
    else if(queen || before.queen==='pending') {
      if(cover){g.queen='covered';g.queenTeam=side;repeat=other.length===0;note='Queen covered!';}
      else if(queen && other.length===0){g.queen='pending';g.queenTeam=side;repeat=true;note='Queen pocketed. Cover with your colour on this next shot.';}
      else {respot(g.discs,'queen');g.queen='board';g.queenTeam=undefined;repeat=false;note='Queen not covered: returned to centre.';}
    } else if(other.length){note='Opponent piece pocketed; it counts for them. Turn ends.';repeat=false;}
    else if(own.length){note='Own piece pocketed. Shoot again.';}
  }
  const remaining=(k:Kind)=>g.discs.filter(d=>d.kind===k && !d.pocketed).length;
  if(!remaining(opponent)){g.winner=1-side;g.points=Math.max(1,remaining(kind)+3);note='Opponent’s last piece pocketed: opponent wins.';}
  else if(!remaining(kind)) {
    if(g.queen!=='covered'){g.winner=1-side;g.points=3;note='Last own piece before queen cover: board lost.';}
    else {g.winner=side;g.points=remaining(opponent)+(g.queenTeam===side?3:0);note='All own pieces cleared — board won!';}
  }
  g.current=repeat ? before.current : (before.current+1)%before.names.length;
  g.message=note;return g;
}
