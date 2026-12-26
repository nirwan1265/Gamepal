import { trailBridges } from './highlands';
import {road,crossing} from './east';
import { drawPier,pier } from './pier';
import { villageMesh,type VillageMesh,type V } from './mesh';
import { bridgeHeight, places, stores } from './life';

const timber='#70412b', cream='#ffe4ae', brass='#efb444', dark='#302c33';
export function riverside(m:VillageMesh){
  drawPier(m);
  const {box,branch,crown,tri}=m;
  box(0,-.46,39,226,.45,14,'#899f50');
  for(const x of trailBridges){
    box(x,-.3,28,4,.26,8,timber);
    for(let i=0;i<24;i++)box(x,-.06,24+(i+.5)/3,4,.06,.32,i%3?cream:'#D4A366');
    for(const side of [-1,1]){
      const edge=x+side*1.91;
      for(let i=0;i<5;i++){
        box(edge,-1,24+i*2,.2,2.32,.2,timber);
        box(edge,1.32,24+i*2,.28,.1,.28,brass);
      }
      for(const y of [.46,1.1])box(edge,y,28,.12,.12,8,'#9f3827');
    }
  }
  box(0,-1.22,28,226,.33,8,'#258a9e');
  for(let i=-50;i<=50;i++){
    const x=i*1.2;
    if(Math.abs(x)<1.6 || trailBridges.some(b=>Math.abs(b-x)<2.5))continue;
    for(const side of [-1,1]){
      crown(x,-.54,28+side*(3.95+.29*Math.sin(i*side)),.59+.2*Math.sin(i*4),'#887d67');
      if(i%3===0)crown(x,-.63,28+side*2.5,.52,'#5b6361');
    }
  }
  for(let i=0;i<32;i++){
    const z=24+i/4;
    box(0,bridgeHeight(z+.125)-.105,z+.125,2.64,.1,.237,i%3===0?'#916445':'#b18151');
    for(const side of [-1,1]){
      const cable=(v:number):V=>[side*1.31,1.65+.133*(v-28)**2,v];
      branch(cable(z),cable(z+.25),.047,.047,dark);
      branch([side*1.31,bridgeHeight(z)+.97,z],[side*1.31,bridgeHeight(z+.25)+.97,z+.25],.035,.035,timber);
      if(i%2===0)branch([side*1.31,bridgeHeight(z),z],cable(z),.025,.025,dark);
      if(i%3===0){
        const [x,y]=cable(z);
        tri([x,y,z],[x,y-.31,z+.3],[x,y+.26*(z-28)*.48,z+.48],['#df4243','#f2cf38','#2ca481','#486ab9','#fff4cb'][i%5]);
      }
    }
  }
  for(const z of [24,32])for(const side of [-1,1]){
    box(side*1.4,0,z,.28,4,.32,'#695644');
    box(side*1.4,3.94,z,.43,.16,.48,brass);
  }

  for(const [i,name] of stores.entries()){
    const {x,z}=places[name],accent=['#b94736','#1d797a','#325fa4'][i];
    box(x,0,z,6,3.75,3.2,['#eab570','#f5dda8','#e49968'][i]);
    box(x,0,z,6.06,.5,3.24,accent);
    box(x,3.75,z,6.54,.22,3.87,timber);
    for(let j=0;j<9;j++)box(x,3.97+j*.092,z,6.58,.1,3.97-j*.43,j%2?'#aa4936':'#913f32');
    box(x,0,z+1.64,1.62,2.65,.12,dark);
    for(const s of [-1,1]){
      box(x+s*1.92,.74,z+1.64,1.72,1.64,.12,timber);
      box(x+s*1.92,.84,z+1.72,1.54,1.43,.07,'#243c42');
      if(i===0){
        box(x+s*1.92,1.08,z+1.8,.64,.93,.07,s>0?'#f64751':'#3296cc');
        box(x+s*1.92,1.66,z+1.8,1.02,.35,.09,s>0?'#f64751':'#3296cc');
      }else if(i===1){
        for(let k=-5;k<=5;k++)crown(x+s*1.92+k*.09,1.29+k*k*.023,z+1.82,.063,brass);
        crown(x+s*1.92,1.17,z+1.85,.14,'#e7443e');
      }else crown(x+s*1.92,1.57,z+1.84,.51,s>0?'#f8db43':'#fbefe2');
    }
    for(let j=0;j<12;j++)box(x-2.75+j*.5,2.65,z+2,.5,.25,1.18,j%2?cream:accent);
    box(x,3.04,z+1.68,3.85,.77,.12,brass);
    box(x,3.09,z+1.76,3.74,.67,.1,'#312450');
    for(let j=0;j<12;j++){
      const bx=x-2.75+j*.5;
      box(bx,2.48,z+2.55,.5,.24,.055,j%2?cream:accent);
      tri([bx-.25,2.48,z+2.58],[bx+.25,2.48,z+2.58],[bx,2.32,z+2.58],j%2?cream:accent);
    }
    for(const side of [-1,1]){
      const lx=x+side*2.8;
      box(lx,2.02,z+2.34,.04,.68,.04,timber);
      crown(lx,2.08,z+2.34,.24,'#FFB33C');
      box(lx,1.73,z+2.34,.055,.21,.055,'#D33828');
      box(x+side*1.92,.37,z+1.86,1.88,.33,.52,timber,brass);
      for(let j=-3;j<=3;j++){
        const fx=x+side*1.92+j*.24;
        crown(fx,.72,z+1.9,.16,'#497C43');
        crown(fx,.85+.05*Math.sin(j*6.9),z+1.94,.13,j%2?'#FFB724':'#F95044');
      }
    }
  }
  for(const x of [23,30,-23,-30]){
    box(x,0,35,5.4,3.2,3.7,cream);
    for(let j=0;j<8;j++)box(x,3.2+j*.14,35,6,.15,4.5-j*.53,'#684539');
    for(const dx of [-1.6,0,1.6])box(x+dx,1.17,36.87,.89,1.19,.1,'#284663');
  }
  // A second entrance serves the narrow path along the terrace.
  for(const [i,name] of stores.entries()){
    const {x,z}=places[name];
    box(x,0,z-1.64,1.54,2.69,.12,timber);
    for(const side of [-1,1]){
      box(x+side*1.89,.89,z-1.66,1.53,1.52,.12,timber);
      box(x+side*1.89,1,z-1.74,1.34,1.31,.05,'#373c40');
      box(x+side*1.89,1,z-1.78,.075,1.31,.04,timber);
    }
    for(let j=0;j<12;j++)box(x-2.75+j*.5,2.65,z-2,.5,.25,1.18,j%2?cream:['#b94736','#1d797a','#325fa4'][i]);
  }
  // Tea counter, biscuit jars, stove, kettle and two benches.
  box(-12,0,13.1,5.9,2.86,.2,timber);
  for(const s of [-1,1])box(-12+s*2.85,0,15,.18,3,.18,timber);
  for(let i=0;i<8;i++)box(-12,2.86+i*.105,14,6.55,.13,3.96-i*.46,'#984731');
  box(-12,0,14.8,5.72,.9,.69,'#a95a32');
  box(-12,.9,14.8,5.95,.11,.84,'#583226');
  for(let i=0;i<4;i++){
    box(-14.12+i*.4,1.01,14.91,.29,.39,.3,i%2?'#e6ad62':'#d38351');
    box(-14.12+i*.4,1.40,14.91,.31,.06,.32,'#ae3430');
  }
  box(-11,1.01,14.84,.61,.14,.53,dark);
  crown(-11,1.37,14.84,.34,'#919799');
  branch([-11.2,1.33,14.84],[-11.53,1.57,14.84],.098,.052,'#b9bcbe');
  for(let i=0;i<8;i++){
    const handle=(a:number):V=>[-11+.28*Math.cos(a),1.49+.37*Math.sin(a),14.84];
    branch(handle(i*Math.PI/8),handle((i+1)*Math.PI/8),.036,.036,dark);
  }
  for(const x of [-13.72,-10.28]){
    box(x,.43,16.32,2.04,.12,.5,'#86492a');
    for(const s of [-1,1])box(x+s*.8,0,16.32,.13,.43,.43,timber);
  }
  for(const x of [-26,-22])box(x,0,15.5,.13,2.72,.15,dark);
  box(-24,2.72,15.6,4.6,.17,2.3,'#378181');
  box(-24,.4,15.5,3.9,.18,.55,timber);
  busRoad(m);
  // Four bamboo poles meet above a suspended plank.
  for(const side of [-1,1])for(const end of [-1,1]){
    const pt=(t:number):V=>[13+side*(1.6-1.25*t),5.04*t,15+end*1.3*(1-t)];
    branch(pt(0),pt(1),.101,.067,'#879346');
    for(let k=1;k<8;k++)branch(pt(k/8),pt(k/8+.01),.105,.104,'#53652e');
  }
  branch([12.25,4.6,15],[13.75,4.6,15],.115,.115,timber);
  for(let i=0;i<12;i++)crown(17+Math.sin(i*3)*.35,.051,15+Math.cos(i*2)*.36,.064,['#d34835','#1c979b','#f2bd32'][i%3]);
  // Triple lanterns along the road, the two banks and the market lane.
  for(const [z,posts] of lanternRows){
    for(const x of posts){
      box(x,0,z,.35,.18,.35,dark);
      box(x,.18,z,.19,.53,.19,dark);
      box(x,.71,z,.11,2.64,.11,dark);
      for(const y of [.18,.71,2.74,3.25])box(x,y,z,.21,.065,.21,brass);
      for(const side of [-1,0,1]){
        const lx=x+side*.48,base=side?3.02:3.36;
        if(side){
          const a:V=[x,2.8,z],b:V=[lx,3.04,z];
          branch(a,[x+.33*side,2.75,z],.034,.035,dark);
          branch([x+.33*side,2.75,z],b,.035,.03,dark);
        }
        box(lx,base,z,.29,.065,.29,dark);
        box(lx,base+.06,z,.25,.39,.25,'#FFF399');
        for(const i of [-1,1])for(const j of [-1,1])
          box(lx+i*.128,base+.05,z+j*.128,.03,.41,.03,dark);
        box(lx,base+.45,z,.39,.055,.39,dark);
        for(const i of [-1,1]){
          const tip:V=[lx,base+.72,z];
          tri([lx-.195,base+.5,z+i*.195],[lx+.195,base+.5,z+i*.195],tip,dark);
          tri([lx+i*.195,base+.5,z-.195],[lx+i*.195,base+.5,z+.195],tip,dark);
        }
        box(lx,base+.7,z,.05,.09,.05,brass);
      }
    }
  }
}

export function busMesh(){
  const m=villageMesh();
  m.box(0,.55,0,6.9,2.61,2.28,'#2d8995');
  m.box(0,1.21,0,6.94,.48,2.32,cream);
  m.box(0,.81,0,6.95,.21,2.34,'#d84733');
  m.box(0,3.15,0,7.09,.18,2.45,'#f9b337');
  for(const s of [-1,1]){
    for(let i=-3;i<=3;i++)m.box(i*.91,1.86,s*1.15,.8,1.05,.05,'#20354b');
    m.box(3.46,1.81,s*.54,.04,1.18,1,'#233b49');
    m.box(3.47,.95,s*.77,.06,.27,.41,'#fff7bd');
    for(const x of [-2.24,2.24]){
      const wheel=(i:number,r:number,d:number):V=>[x+Math.cos(i*Math.PI/10)*r,.57+Math.sin(i*Math.PI/10)*r,s*d];
      for(let i=0;i<20;i++){
        m.quad(wheel(i,.57,1),wheel(i+1,.57,1),wheel(i+1,.57,1.27),wheel(i,.57,1.27),'#24242b');
        for(const [r,d,color] of [[.57,1.27,'#24242b'],[.32,1.28,'#c4c2b6'],[.16,1.29,'#a73929']] as const)
          m.tri(wheel(i,r,d),wheel(i+1,r,d),wheel(i,0,d),color);
      }
    }
  }
  for(let i=0;i<12;i++){
    const x=-3.15+i*.55;
    m.tri([x,1.67,1.17],[x+.52,1.67,1.17],[x+.26,1.25,1.17],i%2?'#d33d33':'#168785');
  }
  for(const s of [-1,1]){
    m.box(0,3.37,s*.96,6.94,.08,.075,dark);
    for(let i=-3;i<=3;i++)m.box(i,3.29,s*.96,.07,.32,.07,dark);
  }
  m.box(1.3,.56,1.19,1.03,2.48,.06,dark);
  return m.vertices();
}


const lanternRows=[
    [11.7,[-45,-35,-26,-18,-9,-1,20,30,40,50,68,83,98,108]],
    [22.6,[-45,-36,-27,-18,-10,-3,3,12,21,30,39,48]],
    [32.55,[-34,-20,-12,-4,4,12,20,34]],
    [5.42,[-43,-32,-21,-11,8.75,15.85,22.95,30,40,50,68,83,98,108]],
  ] as const;

// Pigment stores the radial coordinates for a single additive ground-light pass.
export function lampPools(){
  const data:number[]=[];
  for(const [z,posts] of lanternRows)for(const x of posts){
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])
      data.push(x+u*2.9,.025,z+v*2.9,0,1,0,u,v,0,0,0);
  }
  return new Float32Array(data);
}

function busRoad({box,crown}:VillageMesh){
  const {west,east}=crossing;
  const {z,half}=road;
  const stone='#887E72',rail='#28354B',gold='#FFB640';
  box(31,-.115,z,188,.12,3.35,'#6C6361');
  // Keep the centre line out of the crossing and align the stripes with the jetty.
  for(let i=-3;i<=3;i++)box(pier.x,.009,z+i*.42,2.85,.008,.24,'#FFFBEA');
  box(pier.x-2.38,.009,z,.2,.008,2.96,'#FFFBEA');
  for(let x=-60;x<121;x+=3)if(Math.abs(x-pier.x)>3.2)box(x,.006,z,1.42,.006,.065,'#F4DBA4');
  for(const s of [-1,1]){
    box(31,.006,z+s*1.52,188,.006,.07,'#F4DBA4');
    box(59,-.39,z+s*1.03,12.4,.26,.43,stone);
    box(59,-.15,z+s*2.15,12.5,.19,1,'#C8AC89');
    for(const h of [.39,.91])box(59,h,z+s*half,12.5,.084,.09,rail);
    for(let x=west;x<=east;x++){
      box(x,0,z+s*half,.13,1.07,.13,rail);
      box(x,.89,z+s*half,.15,.12,.15,gold);
    }
    for(const x of [55,59,63])box(x,-1.31,z+s*1.03,.73,1.12,.66,stone);
    for(const x of [west,east]){
      box(x,0,z+s*half,.45,1.32,.45,stone);
      box(x,1.32,z+s*half,.52,.12,.52,gold);
    }
    // Stone portal framed by the foothills beyond the playable boundary.
    crown(123,0,z+s*11,10,s===1?'#526D57':'#65845A');
    box(117,0,z+s*2.65,2,4.65,.86,stone);
    for(let i=0;i<7;i++)box(115.94,i*.62,z+s*2.65,.16,.58,.92,i%2?rail:gold);
  }
  box(117,4.25,z,2.3,.85,6.46,stone);
  box(118,0,z,.2,4.42,4.55,'#171827');
  box(121,-1,z,16,1,20,'#63824E');
  crown(123,5,z,6,'#68855C');
}
