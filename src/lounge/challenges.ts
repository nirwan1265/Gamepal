// Short Gamepal challenges, independent of catalog matches and their rewards.
export const challengePreset = 'chautari-street-v2';
export const challenges = ['Dandi Biyo','Guchha','Chungi'] as const;
export type Challenge = typeof challenges[number];
export function isChallenge(name:string):name is Challenge {
  return challenges.some(game=>game===name);
}
export const rules = {
  'Dandi Biyo': {target:45, unit:'m', hint:'Flick up to toss. Flick up again as the biyo falls through the mark.'},
  Guchha: {target:1, unit:'out', hint:'Aim along the dots. Flick fast to knock marbles out of the ring.'},
  Chungi: {target:10, unit:'kicks', hint:'Swipe through each ring before it fades.'},
};
export function scoreText(game:Challenge,n:number){
  return (game==='Dandi Biyo'?(n/10).toFixed(1):n)+' '+rules[game].unit;
}
export const ringRadius=1.18;
export const shootingLine=4.75;
export const marbleCenter=1.75;
const limit=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v));
export function rack(){
  return [[0,shootingLine],[-.62,.38],[0,.46],[.62,.38],[-.36,-.15],[.36,-.15],[0,-.65]].map(([x,z])=>({x,z,vx:0,vz:0,out:false}));
}
export type Round = ReturnType<typeof makeRound>;
export function makeRound(game:Challenge){
  return {game,slash:false,seed:1,ringAge:0,duel:false,firstScore:undefined as number|undefined,phase:'ready' as 'ready'|'play'|'flight'|'done',age:0,score:0,reason:'',
    angle:0,power:0,balls:rack(),steps:0,hitHeight:0,range:0,caught:false,
    playerX:0,axis:0,fromX:0,landingX:0,step:0,
    lift:0,spin:0,hitSpin:0,side:0};
}
export function aim(r:Round,dx:number,up:number,speed:number){
  r.angle=limit(Math.atan2(dx,Math.max(1,up)),-.55,.55);
  r.power=Math.min(1,Math.max(0,speed/1.65));
}
export function flick(r:Round){
  if(r.phase!=='ready'||r.game!=='Guchha')return;
  r.phase='flight';
  const v=1.4+8.6*r.power;
  r.balls[0].vx=v*Math.sin(r.angle);
  r.balls[0].vz=-v*Math.cos(r.angle);
}
function roll(r:Round){
  const dt=1/120;
  for(const [i,a] of r.balls.entries()){
    if(a.out)continue;
    a.x+=a.vx*dt;a.z+=a.vz*dt;
    const friction=Math.max(0,1-3.2*dt/(Math.hypot(a.vx,a.vz)||1));
    a.vx*=friction;a.vz*=friction;
    if(i && Math.hypot(a.x,a.z)>ringRadius){
      a.out=true;r.score++;
    }
  }
  for(let i=0;i<r.balls.length;i++)for(let j=i+1;j<r.balls.length;j++){
    const a=r.balls[i],b=r.balls[j];
    if(a.out||b.out)continue;
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
    if(!d||d>.26)continue;
    const impulse=.96*((a.vx-b.vx)*dx+(a.vz-b.vz)*dz)/(d*d);
    if(impulse<=0)continue;
    a.vx-=impulse*dx;a.vz-=impulse*dz;
    b.vx+=impulse*dx;b.vz+=impulse*dz;
  }
}
// The biyo starts 1.72 m in front of the eye. The descending crossing of
// the sight line is both the visual bullseye and the scoring instant.
export const biyoView={eye:1.46,depth:1.72,tilt:.09};
const contact=biyoView.eye-biyoView.depth*Math.tan(biyoView.tilt);
const gravity=8.6;
export function period(r:Round){
  if(r.game==='Chungi')return Math.max(.51,1.15-.031*r.score);
  return (r.lift+Math.sqrt(Math.max(0,r.lift*r.lift-2*gravity*(contact-.09))))/gravity;
}
export function windowSize(r:Round){
  return r.game==='Dandi Biyo'?.149:Math.max(.108,.24-.006*r.score);
}
export function sweetSpot(r:Round){
  return r.game==='Dandi Biyo'?.052:windowSize(r)*Math.max(.075,.64*Math.exp(-r.score*.126));
}
export const biyoSpin=(r:Round)=>r.phase==='play'?r.age*r.spin:r.hitSpin+r.age*r.spin;
export function tossHeight(r:Round){
  if(r.game==='Dandi Biyo')return Math.max(.09,.09+r.lift*r.age-gravity*r.age*r.age/2);
  // Ease into the foot through the kick window, including a slightly late touch.
  const t=Math.min(1,r.age/period(r));
  const rise=4*t*(1-t);
  return Math.max(.14,.46+1.67*rise*rise-.32*Math.max(0,r.age-period(r))/windowSize(r));
}
function finish(r:Round,reason:string){
  r.phase='done';r.reason=reason;
}

export function swing(r:Round,power:number,offset=0){
  if(r.game!=='Dandi Biyo')return;
  const strength=limit(power,0,1);
  if(r.phase==='ready'){
    r.phase='play';
    r.side=limit(offset,-1,1);
    r.spin=(r.side<0?-1:1)*(3.2+strength*5+Math.abs(r.side)*9);
    r.lift=5.25+strength*.64;
    r.power=strength;
    return;
  }
  if(r.phase!=='play')return;
  const error=r.age-period(r);
  if(Math.abs(error)>windowSize(r))return finish(r,error<0?'Too early':'Too late');
  r.hitHeight=tossHeight(r);
  r.hitSpin=biyoSpin(r);
  // A hard, spinning toss offers extra distance but needs a cleaner strike.
  const precision=1.5-.35*Math.abs(r.side)*r.power;
  const accuracy=Math.max(0,1-(Math.abs(error)/windowSize(r))**precision);
  const potential=4.65+1.18*r.power+.9*Math.abs(r.side);
  r.range=1+potential*accuracy*(.43+.57*strength);
  r.spin*=1.9;
  const t=3.4/r.range;
  r.caught=t<=1.08 && (1-t)*(r.hitHeight+7*t)<1.55;
  r.phase='flight';r.age=0;
}

export const reach=.28;
export const laneLimit=1.54;
export const onTarget=(r:Round)=>Math.abs(r.landingX-r.playerX)<=reach;
export function chungiX(r:Round){
  const t=limit(r.age/(period(r)-windowSize(r)),0,1);
  return r.fromX+(r.landingX-r.fromX)*t*(2-t);
}
export function tap(r:Round){
  if(r.game!=='Chungi')return;
  if(r.phase==='ready'){r.phase='play';return;}
  if(r.phase!=='play'||r.age<.14)return;
  const error=r.age-period(r), width=windowSize(r), sweet=sweetSpot(r);
  if(Math.abs(error)>width)return finish(r,error<0?'Too early':'Too late');
  if(!onTarget(r))return finish(r,'Out of reach');
  r.fromX=r.landingX;
  if(Math.abs(error)>sweet){
    const distance=.45+.68*(Math.abs(error)-sweet)/(width-sweet);
    const drift=Math.sign(error)*distance;
    // A touch at the chalk boundary rebounds back into the play lane.
    r.landingX+=Math.abs(r.fromX+drift)>laneLimit?-drift:drift;
  }
  r.score++;
  r.age=0;
}

export function advance(r:Round,seconds:number){
  if(r.phase==='ready'||r.phase==='done')return;
  if(r.slash && r.phase==='play'){
    r.age=(r.age+seconds)%period(r);
    r.ringAge+=seconds;
    if(r.ringAge>=ringLifetime(r.score))finish(r,'Ring faded');
    return;
  }
  r.age+=seconds;
  if(r.phase==='play'){
    if(r.game==='Chungi'){
      const old=r.playerX;
      r.playerX=limit(old+limit(r.axis,-1,1)*3.4*seconds,-laneLimit,laneLimit);
      r.step+=Math.abs(old-r.playerX)*6;
    }
    if(r.age>period(r)+windowSize(r))finish(r,r.game==='Chungi'?'Chungi dropped':'Missed the toss');
  }else if(r.game==='Guchha'){
    while(r.steps<Math.min(420,Math.floor(r.age*120))){roll(r);r.steps++;}
    if(r.steps>=420||r.balls.every(b=>b.out||(!b.vx&&!b.vz)))finish(r,r.score?'Out of the ring':'Still in the ring');
  }else if(r.age>=1.35*(r.caught?3.4/r.range:1)){
    r.score=r.caught?0:Math.round(r.range*10);
    finish(r,r.caught?'Caught!':r.range>3.4?'Past the catcher':'Short of the catcher');
  }
}

export const ringLifetime=(score:number)=>Math.max(.68,2.8-score*.085);
export function nextRing(r:Round){
  r.seed=(Math.imul(r.seed,1664525)+1013904223)>>>0;
  r.ringAge=0;
}
export function ringShape(r:Round,w:number,h:number){
  const radius=Math.min(w/3,h/3,Math.max(15,Math.min(53,h*.23)-r.score*1.25));
  return {radius,x:radius+(w-2*radius)*(r.seed>>>16)/65535,y:radius+(h-2*radius)*(r.seed&65535)/65535};
}
export function cutsRing(ax:number,ay:number,bx:number,by:number,x:number,y:number,radius:number){
  const dx=bx-ax,dy=by-ay,len=dx*dx+dy*dy;
  if(!len)return false;
  const t=limit(((x-ax)*dx+(y-ay)*dy)/len,0,1);
  return Math.hypot(ax+t*dx-x,ay+t*dy-y)<radius;
}
