import {villageMesh,type VillageMesh,type V} from './mesh';
import {vehicles,type Vehicle,rentalStand} from './rentals';

const tyre='#1D1B29', chrome='#CFD9E1', steel='#59616C', leather='#442831';
const tau=2*Math.PI;

// Local +Z is forward. Joint codes 20/21 spin the wheels and 22/23 turn the pedals.
export function cycleMesh(model:Vehicle){
  const m=villageMesh(true),{box,branch,crown,quad}=m;
  const {motor,color}=vehicles[model];
  const classic=model==='classic', suspension=model==='enduro';
  const accent=suspension?'#DE222B':classic?'#E3B451':tyre;
  const parts:{start:number;end:number;code:number}[]=[];
  const axle:V=[0,.405,.06],seat:V=[0,.74,-.035],stem:V=[0,.81,.46];
  const tube=(a:V,b:V,r:number,c:string=color)=>branch(a,b,r,r,c);
  for(const s of [-1,1]){
    const z=s===1?.61:-.49;
    const point=(a:number,r:number,x:number):V=>[x,.32+r*Math.sin(a),z+r*Math.cos(a)];
    const start=m.length;
    const width=motor?.085:model==='city'?.032:.047;
    for(let i=0;i<28;i++){
      const a=i*tau/28,b=(i+1)*tau/28;
      for(const side of [-1,1]){
        const w=side*width;
        quad(point(a,.32,0),point(b,.32,0),point(b,.29,w),point(a,.29,w),tyre);
        quad(point(a,.29,w),point(b,.29,w),point(b,.26-width*.55,w),point(a,.26-width*.55,w),tyre);
        quad(point(a,.26-width*.55,w),point(b,.26-width*.55,w),point(b,.24-width*.55,w),point(a,.24-width*.55,w),classic?chrome:steel);
      }
      if(i%2===0)tube(point(a,.016,0),point(a+.17,.26-width*.55,0),motor&&!classic?.014:.005,classic?chrome:steel);
    }
    tube([-.1,.32,z],[.1,.32,z],motor?.078:.038,chrome);
    parts.push({start,end:m.length,code:s===1?20:21});
    if(motor){
      for(let i=1;i<10;i++){
        const a=i*Math.PI/11,b=(i+1)*Math.PI/11;
        quad(point(a,.36,-.088),point(a,.36,.088),point(b,.36,.088),point(b,.36,-.088),color);
      }
    }
  }
  for(const s of [-1,1]){
    const rear:V=[s*.09,.32,-.49],front:V=[s*.09,.32,.61];
    tube(rear,seat,.021,steel);
    tube(rear,axle,.025,tyre);
    tube(front,[s*.07,.78,.46],motor?.037:.023,chrome);
    tube(front,[s*.08,.6,.52],.033,accent);
    tube([0,.94,.45],[s*.31,1,.38],.018,chrome);
    tube([s*.21,.98,.41],[s*.34,1,.37],.027,tyre);
    if(motor){
      tube([s*.15,.47,-.44],[s*.15,.47,.27],.049,chrome);
      tube([s*.15,.47,.27],[s*.15,.69,.31],.027,chrome);
      tube([s*.29,.99,.38],[s*.38,1.16,.41],.01,chrome);
      crown(s*.38,1.17,.41,.055,tyre);
    }
    const start=m.length;
    const pedal:V=[s*.157,.405+(motor?0:s*.095),.06];
    tube(axle,pedal,.016,chrome);
    box(pedal[0],pedal[1]-.019,pedal[2],.12,.026,.084,tyre);
    if(!motor)parts.push({start,end:m.length,code:s===1?22:23});
  }
  tube(axle,seat,.029,tyre);
  tube(axle,[0,.7,.48],suspension?.056:.035);
  tube([0,model==='city'?.54:.72,-.035],stem,.029);
  tube([0,.69,.49],[0,.94,.45],.032,accent);
  if(model==='trail'||suspension){
    tube([0,.55,0],[0,.72,.24],.032,chrome);
    for(let j=0;j<6;j++)tube([0,.55+j*.025,j*.036],[0,.562+j*.025,.017+j*.036],.042,accent);
  }
  box(0,.72,motor?-.17:-.03,.22,.072,motor?.54:.23,classic?leather:tyre);
  if(motor){
    box(0,.48,-.22,.26,.23,.34,color);
    box(0,.51,.17,.27,.22,.24,steel);
    for(let j=0;j<5;j++)box(0,.52+j*.036,.17,.31,.015,.245,chrome);
    for(let i=0;i<3;i++)crown(0,.76,.17+i*.065,.17,color);
    box(0,.74,.24,.35,.022,.22,accent);
    tube([0,.83,.46],[0,.83,.615],.114,chrome);
    tube([0,.83,.616],[0,.83,.63],.093,'#FFF6BA');
    box(0,.69,-.45,.15,.072,.05,'#FF372C');
  }
  const data=m.vertices();
  for(const {start,end,code} of parts)for(let i=start+10;i<end;i+=11)data[i]=code;
  return data;
}

export function rentalShop({box,branch,quad,tri}:VillageMesh){
  const {x,z}=rentalStand;
  const paint='#145765',gold='#FFBB44',cream='#FFF1CA';
  box(x,0,z,6.7,.055,2.4,'#B69673');
  box(x,0,z+.94,6.5,2.55,.22,paint);
  for(let i=-16;i<=16;i++)box(x+i*.196,.11,z+.81,.026,2.37,.032,'#247383');
  for(const s of [-1,1]){
    box(x+s*3.16,0,z,.18,2.66,2.03,paint);
    box(x+s*3.16,0,z-1,.22,2.64,.22,gold);
    for(let i=0;i<6;i++)box(x+s*3.09,.24+i*.35,z, .06,.08,1.9,cream);
  }
  box(x,2.39,z,6.86,.21,2.62,tyre);
  for(let i=0;i<18;i++){
    const u=x-3.6+i*.4,c=i%2?cream:'#DE5142';
    quad([u,2.64,z-1],[u+.4,2.64,z-1],[u+.4,2.27,z-2.51],[u,2.27,z-2.51],c);
    box(u+.2,2.13,z-2.5,.4,.15,.04,c);
  }
  box(x,2.58,z-.93,4.6,.17,.22,gold);
  // A large illuminated bicycle silhouette above the awning.
  const pt=(dx:number,h:number):V=>[x+dx,h,z-1.04];
  const bar=(a:V,b:V,c=gold)=>branch(a,b,.034,.034,c);
  for(const s of [-1,1]){
    const rim=(i:number)=>pt(.72*s+.41*Math.cos(i*tau/20),3.2+.41*Math.sin(i*tau/20));
    for(let i=0;i<20;i++)bar(rim(i),rim(i+1),cream);
    bar(pt(s*.72,3.2),pt(s*.39,3.86));
    bar(pt(0,3.2),pt(s*.46,3.69));
    bar(pt(s*.39-.16,3.86),pt(s*.39+.16,3.86));
  }
  bar(pt(-.46,3.69),pt(.46,3.69));bar(pt(0,3.2),pt(.72,3.2));
  for(const [i,model] of (['city','enduro','classic'] as const).entries()){
    const data=cycleMesh(model);
    const v=(j:number):V=>[x+(i-1)*2.03+data[j+2],.055+data[j+1],z-.54-data[j]];
    for(let j=0;j<data.length;j+=33){
      const color='#'+[6,7,8].map(k=>Math.round(data[j+k]*255).toString(16).padStart(2,'0')).join('');
      tri(v(j),v(j+11),v(j+22),color);
    }
  }
}

// Shared by all nearby bikes of either class. Static fittings stay outside the wheel joints.
export function cycleTrim(motor:boolean){
  const {box,branch,crown,vertices}=villageMesh(true);
  for(const s of [-1,1]){
    const z=s===1?.61:-.49;
    const edge=motor?.093:.049;
    branch([edge,.32,z],[edge+.013,.32,z],motor?.146:.094,.04,chrome);
    box(edge+.01,.305,z+.077,.036,.084,.053,'#d03525');
    if(motor){
      box(.19*s,.72,-.434,.069,.044,.06,'#ffbe54');
      box(.16*s,.823,.51,.072,.06,.053,'#ffbe54');
      crown(.38*s,1.17,.38,.042,chrome);
      branch([s*.17,.47,-.448],[s*.17,.47,-.49],.039,.028,tyre);
      for(let i=0;i<5;i++){
        const y=.4+i*.045;
        branch([s*.118,y,-.42+i*.026],[s*.118,y+.019,-.409+i*.026],.032,.032,'#edb040');
      }
      box(.134*s,.61,-.22,.011,.032,.3,chrome);
    }else{
      branch([s*.295,.985,.39],[s*.3,.93,.46],.011,.009,chrome);
      branch([.105,.32,-.49],[.105,.47,.06],.008,.008,steel);
    }
  }
  if(motor){
    box(0,.568,-.492,.204,.098,.02,'#b02433');
    box(0,.6,-.505,.132,.016,.007,'#fff4bf');
    branch([0,.87,.23],[0,.904,.23],.054,.047,chrome);
    branch([0,.835,.632],[0,.835,.635],.089,.001,'#fff4bf');
  }else{
    box(0,.67,-.135,.094,.051,.03,'#f32740');
    box(0,.869,.494,.082,.06,.043,'#fff4bf');
    branch([.087,.422,.06],[.087,.61,.236],.039,.039,chrome);
    branch([.087,.61,.236],[.087,.643,.267],.026,.026,'#207187');
  }
  return vertices();
}
