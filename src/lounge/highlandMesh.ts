import { penSize, hillPens, hillside, crags, elevation, farmers, highlands, lake, lodges, pens, pines, trailBridges } from './highlands';
import { course } from './gallop';
import { villageMesh, type V, type VillageMesh } from './mesh';

const wood='#784832', gold='#F7AD34', red='#AE3526', white='#FFF1CC';
const flags=['#2C6BCE',white,'#DF372D','#289669','#FFBB23'];
const tau=2*Math.PI;
function banner(m:VillageMesh,x:number,y:number,z:number,w:number){
  for(const s of [-1,1])m.box(x+s*w/2,y,z,.12,4,.12,wood,gold);
  const point=(i:number,dy=0):V=>[x+w*(i/20-.5),y+4-.7*Math.sin(i*Math.PI/20)+dy,z+dy*.28];
  for(let i=0;i<20;i++){
    m.quad(point(i),point(i+1),point(i+1,-.034),point(i,-.034),wood);
    m.quad(point(i+.09),point(i+.91),point(i+.8,-.54),point(i,-.49),flags[i%5]);
  }
}

// Continuous ground and silhouettes stay visible beyond the detailed districts.
export function landscape(){
  const m=villageMesh(true);
  const {tri,quad,box}=m;
  const bands=[46,48,63,92,117,162,218,232,302];
  for(let i=1;i<bands.length;i++){
    const a=bands[i-1],b=bands[i];
    for(let x=-90;x<144;x+=6){
      const dry=x>=54 && a>=117 && b<=232;
      const base=dry?['#ce9d66','#d6a872']:a>=218?['#859451','#879655']:['#98ad51','#9aaf53'];
      quad([x,elevation(b),b],[x+6,elevation(b),b],[x+6,elevation(a),a],[x,elevation(a),a],base[+!!(x%12)]);
    }
  }
  for(const name of hillPens){
    const center=highlands[name];
    const pt=(x:number,z:number):V=>[x,hillside(x,z)+.009,z];
    for(let x=-54;x< -26;x++)for(let z=center.z-1;z<center.z+24;z++)
      quad(pt(x,z+1),pt(x+1,z+1),pt(x+1,z),pt(x,z),'#8FAB48');
  }
  // Faceted spurs, with a broken line of snow over the far rim.
  function ridge(axis:'x'|'z',edge:number,sign:number,start:number,end:number){
    const at=(i:number,j:number):V=>{
      const u=start+i*4, back=axis==='z', snowy=back||u>196;
      const alt=back?8:elevation(u);
      const peak=(snowy?27:14)+(snowy?13:6)*Math.sin(i*.44)+4*Math.cos(i*1.78)+3*Math.sin(i*7);
      const t=j/5,v=edge+sign*(t*26+Math.sin(i*.9)*3+Math.cos(i*4+j)*1.6);
      const h=alt-2+t*peak+Math.sin(i*4+j*2)*t*2;
      return back?[u,h,v]:[v,h,u];
    };
    for(let i=0;i<(end-start)/4;i++)for(let j=0;j<5;j++){
      const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1);
      const dry=axis==='x'&&sign===1&&a[2]>120&&a[2]<216;
      const colors=a[1]>21?['#E6F2FA','#A7BDD3','#faf8f3']:dry?['#A16349','#c18056','#d19768']:
        a[1]>14?['#657b89','#7A8EA0','#8b9fb2']:['#475f5b','#55776A','#68856E'];
      tri(a,b,c,colors[i%3]);tri(a,c,d,colors[(i+j+1)%3]);
    }
  }
  ridge('x',-66,-1,-10,336);ridge('x',116,1,25,337);ridge('z',300,1,-104,156);

  function path(x:number,z:number,toX:number,toZ:number,w=3){
    const d=Math.hypot(toX-x,toZ-z),dx=(toZ-z)*w/(2*d),dz=(x-toX)*w/(2*d);
    const pt=(s:number,t:number):V=>{
      const a=x+(toX-x)*t+s*dx,b=z+(toZ-z)*t+s*dz;
      return [a,hillside(a,b)+.026,b];
    };
    const n=Math.ceil(d);
    for(let i=0;i<n;i++)quad(pt(-1,i/n),pt(1,i/n),pt(1,(i+1)/n),pt(-1,(i+1)/n),'#DDB77B');
  }
  for(const x of trailBridges){
    path(x,32,x,70,3.6);
    const bend=x+(x<0?13:-10);
    path(x,70,x,78);
    path(x,70,bend,76);path(bend,76,bend,97);path(bend,97,x,122);
    path(x,122,x,133);
    if(x<0){
      for(const z of [133,158,197]){
        path(x,z,x,z+8);path(x,z,x+13,z+6);path(x+13,z+6,x+13,z+9);path(x+13,z+9,x+13,z+16);path(x+13,z+16,x,z+25);
      }
      path(x,183,x,197);path(x,222,x,285);
    }else path(x,133,x,285);
  }
  path(12,45,12,128,4);path(12,125,2,133);path(2,133,2,142);
  path(2,142,12,153);path(12,153,12,237);
  for(const z of [51,70,124,231,285])path(-40,z,76,z);
  for(const x of [-40,76,12])banner(m,x,elevation(52),52,6);
  for(const z of [102,158,191,218])banner(m,12,elevation(z),z,6);

  // Lay a stepping-stone apron at the shrine, then line the turns with cairns.
  for(let i=-5;i<=5;i++)for(let j=0;j<10;j++)
    box(12+i,8.04,126+j,.98,.031,.97,(i+j)%3?'#D7AE84':'#C7966A');
  for(const x of [9,15,-43,79])for(let z=54;z<=228;z+=19){
    if((x===79&&z>130) || Math.abs(z-133)<9 || farmers.some(([a,b])=>Math.hypot(a-x,b-z)<4) ||
       pens.some(name=>Math.hypot(highlands[name].x-x,highlands[name].z+4-z)<8))continue;
    for(let i=0;i<4;i++)box(x,hillside(x,z)+.23*i,z,.81-i*.16,.23,.83-i*.16,i===2?red:'#efe0c0');
    box(x,hillside(x,z)+.92,z,.12,.32,.12,gold);
  }
  for(const [x,z] of lodges){
    const y=hillside(x,z);
    box(x,y,z,6.6,4.5,4.8,'#f6e0b1');
    box(x,y,z,6.7,.65,4.9,'#995035');
    box(x,y+4.13,z,6.9,.38,5.1,red);
    box(x,y+4.51,z,7.2,.24,5.34,wood,'#b19065');
    box(x+2,y+4.75,z,.51,1,.5,'#E2BB8F');
    for(const s of [-1,1]){
      box(x,y,z+s*2.46,1.32,2.26,.16,wood);
      for(const dx of [-2,0,2]){
        box(x+dx,y+2.64,z+s*2.45,1.2,1.12,.13,'#5D2927');
        box(x+dx,y+2.77,z+s*2.53,.85,.89,.06,'#20263C');
        box(x+dx,y+3.8,z+s*2.55,1.53,.11,.38,wood);
      }
    }
  }
  return m.vertices();
}

export function farmland(){
  const m=villageMesh(true);
  const {box,tri,quad,crown}=m;
  // Alternating broad buckwheat and potato beds, divided by earth banks.
  for(const x of [-21,-6,4,20,34,55,96])for(const z of [78,87]){
    const y=hillside(x,z);
    if(lodges.some(([a,b])=>Math.abs(x-a)<10&&Math.abs(z-b)<7))continue;
    const crop=(x+z)%3;
    box(x,y,z,10,.075,9,crop?'#8E5734':'#C59444');
    for(let i=-4;i<=4;i++){
      box(x+i,y+.075,z,.66,.08,8.86,crop?'#ac7143':'#D9A64C');
      for(let j=-4;j<=4;j++){
        const a=x+i,b=z+j,h=y+.5+.093*Math.sin(i*9+j);
        // Folded leaf fans grow from the ridge. A few flowering stems rise above them.
        for(let k=0;k<5;k++){
          const angle=k*tau/5+i*2+j*.76,dx=Math.sin(angle),dz=Math.cos(angle);
          const root:V=[a,y+.14,b],tip:V=[a+dx*.45,h+.09*(k%2),b+dz*.45];
          const mid=(s:number):V=>[a+dx*.22+s*dz*.14,h-.04,b+dz*.22-s*dx*.14];
          quad(root,mid(1),tip,mid(-1),crop?(k%2?'#498432':'#8CBE39'):(k%2?'#E3A03B':'#F4CF64'));
        }
        if((i+j)%3===0){
          tri([a-.055,y+.16,b],[a+.055,y+.16,b],[a+.08,h+.17,b+.09],'#54802B');
          crown(a+.08,h+.17,b+.09,.105,crop?'#F1DCFF':'#FFF3CC');
        }
      }
    }
  }
  // Low bands of golden grain along the inclines and flowers in the grazing meadows.
  for(const start of [-17,22,47,87])for(let i=0;i<8;i++){
    const z=95+i*2,y=elevation(z);
    box(start+6,y-.23,z,12,.41,1.91,'#9A703F',i%3?'#E5B644':'#CCA449');
    for(let j=0;j<52;j++){
      const x=start+.23*j;
      tri([x,y+.18,z],[x+.28,y+.18,z],[x+.22,y+.62+.18*Math.cos(x*5),z+.5],'#F9D95F');
    }
  }
  for(let i=0;i<930;i++){
    const x=-60+169*((i*.618034)%1),z=47+172*((i*.41421356)%1),y=hillside(x,z);
    if([12,-40,76].some(a=>Math.abs(a-x)<2.6)||[51,70,124].some(a=>Math.abs(a-z)<2.3)||
       (z>119&&x>36&&x<48))continue;
    const dry=x>54&&z>117;
    for(let j=-2;j<=2;j++){
      const a=x+j*.17,b=z+.27*Math.cos(j*2),h=y+.35+.16*Math.sin(i+j);
      tri([a-.11,y-.1,b],[a+.13,y-.1,b],[a+.1*j,h,b+.03],dry?'#AA733B':'#618139');
      if(i%3===0&&!dry)tri([a+.1*j-.1,h-.11,b],[a+.1*j+.1,h-.11,b],[a+.1*j,h+.08,b+.04],i%2?'#FFCF31':'#FFF6D2');
    }
  }
  for(const [x,z] of farmers){
    const y=hillside(x,z);
    box(x-.96,y,z,.89,.4,.72,wood);
    for(let k=0;k<3;k++)box(x-.96,y+.06+k*.14,z,.94,.093,.77,'#DCA059');
    for(let k=0;k<9;k++)crown(x-1.21+k%3*.25,y+.43+.06*Math.sin(k),z-.21+Math.floor(k/3)*.21,.146,'#E5AC58');
  }
  for(const name of pens) {
    const {x,z}=highlands[name],{half,depth}=penSize(name);
    function fence(a:number,b:number,c:number,d:number){
      const count=Math.ceil(Math.hypot(c-a,d-b)/1.85);
      const point=(i:number,h=0):V=>{
        const u=x+a+(c-a)*i/count,v=z-1+b+(d-b)*i/count;
        return [u,hillside(u,v)+h,v];
      };
      for(let i=0;i<=count;i++){
        const [u,y,v]=point(i);
        box(u,y-.05,v,.17,1.28,.17,wood,white);
        if(i)for(const h of [.38,.91])m.branch(point(i-1,h),point(i,h),.079,.079,'#B57843');
      }
    }
    for(const s of [-1,1]){
      fence(s*half,0,s*half,depth);
      fence(s*half,0,s*1.6,0);
    }
    fence(-half,depth,half,depth);
    const hx=x+half-1.1,hz=z+depth-3,y=hillside(hx,hz);
    for(let i=0;i<3;i++){
      box(hx,y+.62*i-.13,hz,1.42,.74,1.93,'#DA9F35','#FDC956');
      for(const d of [-.55,.55])box(hx,y+.62*i-.13,hz+d,1.44,.75,.064,wood);
    }
  }
  temple(m);
  for(const {x,z,r,h} of crags){
    const levels=[0,.25,.28,.63,.67,1], palette=['#AA6040','#F0AE69','#D48350','#9E5740','#E4AF73'];
    const pt=(i:number,j:number):V=>{
      const t=levels[j],a=tau*i/8,w=r*(1-.55*t);
      return [x+w*Math.sin(a),8+h*t,z+w*Math.cos(a)];
    };
    for(let i=0;i<8;i++){
      for(let j=0;j<5;j++)quad(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),palette[j]);
      tri(pt(i,5),pt(i+1,5),[x,8+h+.5,z],'#FFCA83');
    }
  }
  return m.vertices();
}

function temple(m:VillageMesh){
  const {box,branch,quad,crown}=m;
  const x=12,z=136;
  banner(m,x,8,129,11);
  for(let i=0;i<3;i++)box(x,8+i*.32,z,9-i,.32,9-i,'#a15c42','#DDB481');
  for(let j=0;j<3;j++){
    const y=8.96+[0,4.6,8][j],h=j?1.8:3,w=3-j*.86;
    box(x,y,z,w*1.8,h,w*1.8,red);
    for(const s of [-1,1]){
      for(let k=-2;k<=2;k++){
        box(x+w*.5*k,y,z+s*w,.18,h,.18,wood);
        box(x+s*w,y,z+w*.5*k,.18,h,.18,wood);
        box(x+w*.5*k,y+h-.35,z+s*w,.31,.21,.31,gold);
      }
      box(x,y,z+s*w*.93,w*.68,h*.81,.32,'#471E20');
      box(x,y+h*.8,z+s*w*.96,w*.86,.16,.41,gold);
    }
    const corner=(i:number,r:number,dy:number):V=>[x+(i%4<2?1:-1)*r,y+h+dy,z+((i+1)%4<2?1:-1)*r];
    for(let i=0;i<4;i++){
      const a=w+1.36;
      quad(corner(i,a,0),corner(i+1,a,0),corner(i+1,w, .31),corner(i,w,.31),'#584141');
      quad(corner(i,w,.31),corner(i+1,w,.31),corner(i+1,w*.49,1.61),corner(i,w*.49,1.61),'#393246');
      branch(corner(i,a,0),corner(i+1,a,0),.085,.085,gold);
      branch(corner(i,a+.23,.38),corner(i,w,.31),.095,.085,gold);
    }
  }
  for(let i=0;i<6;i++)branch([x,20.3+i*.34,z],[x,20.69+i*.34,z],.77-i*.12,.53-i*.1,gold);
  crown(x,22.54,z,.19,gold);
  for(const s of [-1,1]){
    const a=x+s*3.25;
    box(a,8,130,.21,3.33,.21,wood);box(a,11.2,130,1.31,.16,.23,red);
    branch([a+s*.46,11.22,130],[a+s*.46,10.52,130],.13,.37,gold);
    crown(a+s*.46,10.46,130,.105,gold);
  }
}

export function upperTrail(){
  const m=villageMesh(true);
  const {box,tri,quad,crown}=m;
  const {x,start,length,hurdles}=course;
  // Three open-front stalls beside the starting lane.
  const stable=highlands['Horse race'],front=stable.z-3.5,back=stable.z-.5;
  for(let i=0;i<=3;i++){
    const post=stable.x+5+i*2;
    for(const z of [front,back])box(post,8,z,.16,2.75,.16,wood);
    for(const h of [.4,.85,1.25])box(post,8+h,(front+back)/2,.11,.13,3,wood);
    if(i<3){
      box(post+1,8.02,(front+back)/2,1.9,.04,2.9,'#C9A452');
      box(post+1,8,back,2,2.5,.12,'#90694B');
      box(post+1,8.62,front,1.85,.23,.14,wood);
    }
  }
  for(const z of [front-.35,back+.35]){
    const mid=(front+back)/2,left=stable.x+4.6,right=stable.x+11.4;
    quad([left,10.72,z],[right,10.72,z],[right,11.45,mid],[left,11.45,mid],'#755245');
  }
  box(x,8,start+length/2,10,.041,length+7,'#C69157');
  for(let i=0;i<=length;i+=2)for(const s of [-1,1]){
    box(x+s*1.5,8.042,start+i,.065,.01,1,white);
    box(x+s*5,8,start+i,.16,.84,.16,i%4?red:white);
  }
  for(const d of [0,length]){
    banner(m,x,8,start+d,10);
    for(let i=0;i<20;i++)for(let j=0;j<2;j++)
      box(x-4.75+i*.5,8.05,start+d+j*.5,.5,.02,.5,(i+j)%2?white:'#302437');
  }
  for(const d of hurdles){
    for(const s of [-1,1])box(x+s*4.68,8,start+d,.2,1.07,.2,wood,gold);
    for(let i=0;i<15;i++)box(x-4.41+i*.63,8.47,start+d,.63,.21,.2,i%2?white:red);
  }
  return m.vertices();
}

export function forest(){
  const m=villageMesh(true);
  const {box,tri,quad,crown}=m;
  for(const t of pines){
    const {x,z,h}=t;
    const y=hillside(x,z);
    box(x,y-.1,z,.36,h*.76,.36,wood);
    for(let j=0;j<3;j++){
      const pt=(i:number):V=>[x+h*(.29-.056*j)*Math.sin(i*tau/7),y+h*(.16+.21*j),z+h*(.29-.056*j)*Math.cos(i*tau/7)];
      for(let i=0;i<7;i++)tri(pt(i),pt(i+1),[x,y+h*(.65+j*.21),z],['#174837','#23614B','#367752'][j]);
    }
  }
  const shore=(i:number,r:number,y:number):V=>[lake.x+lake.rx*r*Math.cos(i*tau/96),y,lake.z+lake.rz*r*Math.sin(i*tau/96)];
  for(let i=0;i<96;i++){
    const rings=[0,.58,.85,1,1.08];
    for(let j=0;j<4;j++){
      const a=rings[j],b=rings[j+1],y=j===3?8.034:8.058;
      quad(shore(i,a,y),shore(i,b,y),shore(i+1,b,y),shore(i+1,a,y),['#137993','#1EABAE','#63D6CC','#DEC79A'][j]);
    }
    const [a,y,b]=shore(i,1.027,8);
    if(Math.abs(a-12)>4 && i%4)crown(a,y,b,.56+.34*Math.sin(i*5),'#7C7971');
  }
  return m.vertices();
}

// Local coordinates around the seated player, with a woven border, brass
// plates, butter tea, potatoes, goat cheese and eggs.
export function picnicMesh(){
  const m=villageMesh(true);
  const {box,crown,branch}=m;
  box(0,0,.18,2.85,.04,1.94,red);
  for(const s of [-1,1]){
    for(const d of [1.21,1.32])box(s*d,.04,.18,.05,.01,1.94,gold);
    for(let i=0;i<14;i++)box(s*1.48,.014,i*.14-.72,.12,.019,.052,white);
    branch([s*.75,.042,.46],[s*.75,.1,.46],.2,.28,gold);
    for(let i=0;i<5;i++)crown(s*.75+.14*Math.cos(i*1.26),.13,.46+.14*Math.sin(i*1.26),.095,s>0?'#DF9F4D':white);
    box(s*.75,.04,-.1,.34,.095,.21,'#FDE39A');
  }
  branch([0,.04,.83],[0,.23,.83],.092,.13,gold);
  crown(0,.19,.83,.117,'#BC8960');
  return m.vertices();
}
