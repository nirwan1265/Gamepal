import { villageMesh, type V, type VillageMesh } from '../lounge/mesh';

const tau=Math.PI*2;
const green=['#34712a','#6ca42b','#9fc63b','#488831','#91b731'];
const fruit=['#ed3920','#f97d12','#ce9043','#f7c83a','#ffc42b','#692579','#ef331d','#84ba35','#fff7c4',
  '#ff7810','#ea2134','#52902e','#407d28','#aa4079','#fff8cd','#6dc639','#f53c63','#246737','#fc4932',
  '#fdda3d','#e6be54','#ad1744','#278438','#dfaa63','#ed9726'];

// A folded leaf with a raised midrib, rooted at the stem.
function leaf(m:VillageMesh,p:V,a:number,length:number,width:number,lift:number,color:string){
  const pt=(u:number,v:number,h:number):V=>[p[0]+Math.cos(a)*length*u-Math.sin(a)*width*v,p[1]+h,
    p[2]+Math.sin(a)*length*u+Math.cos(a)*width*v];
  const l=pt(.56,1,lift*.73),r=pt(.56,-1,lift*.73),tip=pt(1,0,lift),mid=pt(.55,0,lift*.73+width*.55);
  m.tri(p,l,mid,color);m.tri(p,mid,r,color);m.tri(mid,l,tip,color);m.tri(mid,tip,r,color);
}

function grain(m:VillageMesh,x:number,z:number,id:number,ripe:boolean,i:number){
  const h=(id===4?1.34:.84)+.15*Math.cos(i*3.5);
  const tip:V=[x+.09,h,z];
  m.branch([x,0,z],tip,.026,.014,ripe&&id!==4?'#d39630':'#55852c');
  for(let j=0;j<4;j++)leaf(m,[x,h*(.18+j*.14),z],j*2.8+i,.25,id===4?.085:.035,.22,ripe&&id!==4?'#e3ae32':green[j]);
  if(!ripe)return;
  if(id===4){
    m.branch([x,h*.43,z],[x+.17,h*.76,z],.086,.044,fruit[id]);
    leaf(m,[x,h*.42,z],0,.27,.065,.28,'#9db82c');
  }else for(let j=0;j<5;j++){
    const side=j%2===0?1:-1,dx=id===20?j*j*.009:0;
    m.branch([x+.09+dx,h-.16+.06*j,z],[x+.09+dx+side*.055,h-.04+.058*j,z],.05,.016,j%2?'#ffdc5d':'#eda626');
  }
}

function vegetable(m:VillageMesh,x:number,z:number,id:number,ripe:boolean,i:number){
  const color=fruit[id], twist=i*2.39;
  const root=[1,2,13,14,16,21,23].includes(id);
  const vine=[9,10,11,12].includes(id);
  const bush=[0,5,6,15,18,19].includes(id);
  const h=bush?(id===19?1.65:.8):root?.14:.2;
  if(!bush)m.branch([x,0,z],[x,h,z],.052,.035,'#487126');
  if(bush)m.branch([x,0,z],[x,h,z],id===19?.095:.045,.024,'#487e26');
  const n=bush?10:8;
  for(let j=0;j<n;j++){
    const a=j*2.4+twist, height=bush?h*(.16+.82*j/n):h*.47;
    const size=id===19?.68:root?.24:vine?.55:.42;
    leaf(m,[x,height,z],a,size*(.9+.13*Math.cos(j)),size*(bush?.29:.39),
      root?.38+.14*Math.sin(j):vine?.09:bush?.06+.14*Math.cos(j):.17+.18*j/n,green[(j+i)%5]);
  }
  if(!ripe){
    if(bush||vine)m.crown(x+.04,h+.045,z,.084,'#fff1a1');
    return;
  }
  if(root){
    if(id===1||id===16)m.branch([x,-.12,z],[x,.14,z],.03,.135,color);
    else for(let j=0;j<(id===2||id===23?3:1);j++)m.crown(x+.12*j,.09,z+.06*(j%2),.173,color);
    return;
  }
  if(bush||id===10){
    for(let k=0;k<4;k++){
      const a=k*2.4+twist, y=bush?h*(.48+.132*k):.26;
      const u=x+.3*Math.sin(a),v=z+.3*Math.cos(a);
      m.branch([x,y,z],[u,y-.03,v],.02,.014,'#638d2b');
      if([6,15,19].includes(id)){
        m.branch([u,y-.03,v],[u+.045,y-.29,v+.065],.068,.014,color);
      }else{
        const r=id===10?.09:.14;
        m.crown(u,y-r,v,r,color);
        if(id===5||id===18)m.crown(u,y-1.61*r,v,r,color);
        for(let j=0;j<3;j++)leaf(m,[u,y-.02,v],j*2.1,.113,.035,-.05,'#38642a');
      }
    }
    return;
  }
  if(id===7||id===8||id===17){
    m.crown(x,.31,z,.28,color);
    for(let j=0;j<7;j++){
      const a=j*2.4;
      if(id===7)leaf(m,[x,.1,z],a,.23,.2,.36,'#a6cf49');
      else m.crown(x+.19*Math.sin(a),.38+.06*Math.cos(j*5),z+.19*Math.cos(a),.14,color);
    }
  }else if(id===24){
    m.branch([x,.15,z],[x,.66,z],.2,.14,color);
    for(let j=0;j<9;j++)leaf(m,[x,.62,z],j*2.4,.2,.065,.25,green[j%5]);
  }else if(id===12){
    for(const s of [-1,1])m.branch([x-.28,.15,z+s*.12],[x+.24,.19,z+s*.2],.09,.074,color);
  }else{
    const pumpkin=id===9;
    for(let j=0;j<4;j++)leaf(m,[x,.11,z],j*1.55+.75,.65,.19,.14,green[j]);
    for(let j=0;j<10;j++){
      const a=j*tau/10;
      m.crown(x+.185*Math.sin(a),.239,z+.185*Math.cos(a),.284,pumpkin?(j%2?'#ff8914':color):(j%2?'#85b639':color));
    }
    m.branch([x,.36,z],[x+.074,.56,z],.065,.031,'#566b1e');
  }
}

export function cropMesh(id:number,stage:number){
  const m=villageMesh(true);
  const grainCrop=id===3||id===4||id===20;
  const n=grainCrop&&id!==4?5:[1,2,10,13,14,16,21,22,23].includes(id)?3:2;
  for(let i=0;i<n*n;i++){
    const x=(i%n-(n-1)/2)*1.85/n,z=(Math.floor(i/n)-(n-1)/2)*1.8/n;
    if(stage===0){
      m.crown(x,.032,z,.144,'#703715');
      m.crown(x,.116,z,.058,'#ffdd82');
      m.crown(x+.066,.121,z+.046,.041,'#eeb456');
    }else if(stage===1){
      m.branch([x,0,z],[x,.19,z],.023,.016,'#55952a');
      for(let j=0;j<2;j++)leaf(m,[x,.14,z],i*.39+j*Math.PI,.21,.094,.1,green[j+1]);
    }else if(grainCrop)grain(m,x,z,id,stage===3,i);
    else vegetable(m,x,z,id,stage===3,i);
  }
  const data=m.vertices();
  if(stage===2)for(let i=0;i<data.length;i+=11)data[i+1]*=.72;
  return data;
}

export function orchardTree(index:number,ripe:boolean){
  const m=villageMesh(true);
  m.branch([0,0,0],[0,1.87,0],.225,.11,'#874522');
  for(let j=0;j<8;j++){
    const a=j*2.4,y=1.68+.13*j,x=.74*Math.sin(a),z=.74*Math.cos(a);
    m.branch([0,.82,0],[x,y,z],.1,.048,'#704326');
    m.crown(x,y,z,.84,green[j%3]);
    for(let k=0;k<4;k++){
      const b=a-.7+k*.45;
      leaf(m,[x+.59*Math.sin(b),y+.16,z+.59*Math.cos(b)],Math.PI/2-b,.41,.13,-.2,green[(j+k)%5]);
    }
    if(ripe)for(let k=0;k<3;k++){
      const b=a-.7+k*.7;
      const fx=x+.77*Math.sin(b),fy=y+.23*Math.cos(4*k+j),fz=z+.77*Math.cos(b);
      m.branch([fx,fy,fz],[fx-.21*Math.sin(b),fy+.21,fz-.21*Math.cos(b)],.019,.03,'#6a4423');
      m.crown(fx,fy,fz,.168,
        ['#e32417','#ff8609','#ffde1a','#fbb535'][index]);
    }
  }
  m.crown(0,2.74,0,.99,'#9fc33c');
  return m.vertices();
}
