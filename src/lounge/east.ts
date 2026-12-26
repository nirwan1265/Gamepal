import type { VillageMesh, V } from './mesh';

export const crossing = { west:53, east:65, z:8.9, half:1.55 };
export const road={z:19.15,half:2.62,end:125};
export function overWater(x:number,z:number) {
  return z<24 && x>crossing.west && x<crossing.east && Math.abs(z-road.z)>road.half-.35 && Math.abs(z-crossing.z)>crossing.half-.25;
}
export function plankHeight(x:number) {
  return x<=53 || x>=65 ? 0 : -.44*Math.sin((x-53)*Math.PI/12);
}

const flags=['#F94547','#FFC53A','#FFF9DC','#24AA87','#3861C8'];
export function eastBank({box,branch,crown,tri,quad}:VillageMesh){
  const {z,half}=crossing;
  box(59,-1.3,6,12,.43,36,'#178FA9');
  // Cross sections run from the snowy saddle down the feeder stream to the lip.
  const layers=[
    {z:-36,h:22,w:17},{z:-28,h:19,w:18},{z:-20,h:14,w:15},
    {z:-12,h:10,w:12},{z:-6,h:8,w:9},{z:-2.5,h:7.6,w:6},
  ];
  const surface=layers.map(({z,h,w},i)=>{
    const x=59+Math.sin(i*1.26)*1.25;
    return [[x-w,-1,z],[x-w*.55,h*.78,z],[x-2,h+.55,z],[x-1.35,h,z],
      [x+1.35,h,z],[x+2,h+.7,z],[x+w*.58,h*.7,z],[x+w,-1,z]] as V[];
  });
  for(let i=1;i<surface.length;i++){
    const a=surface[i-1],b=surface[i];
    for(let j=0;j<7;j++){
      const color=j===3?'#68CBDC':i<3&&j>0&&j<6?'#D5E2E6':j===0||j===6?'#718658':'#77817B';
      quad(a[j],a[j+1],b[j+1],b[j],color);
    }
  }
  const lip=surface[surface.length-1];
  for(let j=0;j<7;j++)quad(lip[j],lip[j+1],[lip[j+1][0],-1,-2.6],[lip[j][0],-1,-2.6],'#64706B');
  for(let i=0;i<9;i++){
    const x=lip[3][0]+i*.3;
    quad([x,7.6,-2.5],[x+.31,7.6,-2.5],[x+.35,-.6,-1.65],[x,-.6,-1.65],i%3?'#73D5F0':'#BAF3F6');
    crown(x,-.43,-1.5+.17*Math.sin(i),.52,'#D7FAFF');
  }
  for(let i=0;i<24;i++)for(const side of [-1,1]){
    if(Math.abs(i-road.z)<road.half+.6)continue;
    const x=59+side*(5.88+.15*Math.cos(i));
    crown(x,-.54,i,.63,i%2?'#727874':'#90816D');
    if(i%4===0)crown(x+side*.49,0,i,.44,'#699448');
  }
  for(const side of [-1,1]){
    const edge=z+side*half;
    const cable=(x:number):V=>[x,1.6+.068*(x-59)**2,edge];
    for(const x of [53,65]){
      box(x,0,edge,.34,4.2,.34,'#783B2E');
      box(x,4.2,edge,.48,.18,.48,'#FFBD43');
    }
    for(let i=0;i<48;i++){
      const x=53+i*.25,y=plankHeight(x);
      if(side===1)box(x+.125,plankHeight(x+.125)-.11,z,.238,.11,half*2,i%3?'#BB8252':'#906146');
      branch(cable(x),cable(x+.25),.05,.05,'#413D47');
      branch([x,y+.96,edge],[x+.25,plankHeight(x+.25)+.96,edge],.04,.04,'#834125');
      if(i%2===0){
        branch([x,y,edge],cable(x),.021,.021,'#453B39');
        tri(cable(x),cable(x+.43),[x+.22,cable(x+.22)[1]-.38,edge+.07],flags[i/2%5]);
      }
    }
  }
}

// A shaded grandstand with a central tunnel that uses the existing menu threshold.
export function sportsStand({box,branch,tri}:VillageMesh,x:number,z:number,width:number,slug:string){
  const football=slug==='football',volley=slug==='volleyball';
  const color=football?'#A92A42':volley?'#2857B5':'#13726E',ivory='#FFF2D9';
  const front=z+2.25;
  box(x,0,front-1.21,1.86,3,.06,'#23223C');
  for(const side of [-1,1]){
    for(let row=0;row<5;row++){
      const span=width/2-1,center=x+side*(1+span/2),rz=front-.44-row*.88;
      box(center,0,rz,span,.37+row*.44,.88,'#B9A994',ivory);
      for(let i=0;i<7;i++){
        const sx=x+side*(1.3+i*(span-.6)/6);
        box(sx,.37+row*.44,rz,.61,.14,.54,color);
        box(sx,.49+row*.44,rz-.25,.61,.48,.12,(i+row)%4?color:'#FFBB36');
      }
    }
    for(const dx of [1,width/2-.14])box(x+side*dx,0,front-.23,.2,3.82,.2,'#322F46');
    box(x+side,0,front,.18,3,.18,color);
    const pole=x+side*(width/2-.38);
    box(pole,3.91,z,.07,2.1,.07,ivory);
    tri([pole,6,z],[pole,5.33,z],[pole+.96,5.74,z+.12],color);
    box(pole,4.09,front,1.44,.6,.22,'#32384E');
    for(let i=-1;i<=1;i++)box(pole+i*.44,4.18,front+.13,.36,.39,.035,'#FFF4CC');
  }
  box(x,3.74,z+.5,width+.48,.24,5.88,color);
  box(x,3.69,z+.5,width+.53,.08,5.94,ivory);
  box(x,2.66,front+1.53,3.7,.74,.15,color);
  for(const side of [-1,1])box(x+side*1.53,3.32,front+1.53,.064,.49,.08,'#3C3741');
  const cx=x-2.55,cz=front+3.42,w=football?9.4:7.2,d=5.58;
  for(let i=0;i<10;i++)box(cx-w/2+(i+.5)*w/10,-.035,cz,w/10,.036,d,
    football?(i%2?'#509747':'#61A754'):volley?'#DF8D51':'#3878A2');
  for(const side of [-1,1]){
    box(cx,.002,cz+side*d/2,w,.008,.056,ivory);
    const end=cx+side*w/2;
    box(end,.002,cz,.056,.008,d,ivory);
    if(football){
      for(const e of [-1,1]){
        box(end,0,cz+e, .07,1.25,.07,ivory);
        box(end-side*.61,.002,cz+e*1.48,1.22,.008,.05,ivory);
      }
      box(end,.002,cz,.04,.01,2,ivory);
      box(end,1.24,cz,.08,.08,2.08,ivory);
      box(end-side*1.22,.002,cz,.05,.008,3,ivory);
      for(let i=-5;i<=5;i++)branch([end,1.24,cz+i*.19],[end+side*.36,0,cz+i*.19],.013,.013,ivory);
    }
  }
  box(cx,.002,cz,.048,.008,d,ivory);
  if(football)for(let i=0;i<32;i++){
    const pt=(j:number):V=>[cx+Math.cos(j*Math.PI/16),.012,cz+Math.sin(j*Math.PI/16)];
    branch(pt(i),pt(i+1),.026,.026,ivory);
  }
}
