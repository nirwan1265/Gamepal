import {mountainGate,bunting} from './mountainGate';
import {homesteads} from './foothills';
import {valleyTerrain} from './valleyTerrain';
import { laneGround } from './playLane';
import { healthCentre } from './healthCentre';
import { market } from './market';
import { drawStation } from './station';
import { bounds, houses, houseDepth, doorway, porch, facing, signHeight, type VillageHouse } from './village';
import { platform, floorHeight, tree } from './terrain';
import { villageMesh, type V } from './mesh';
import { dressSports } from './sportsProps';
import { gatherings } from './gatherings';
import { dressTable } from './tabletop';
const tau=2*Math.PI;
export function courtyard() {
  const mesh=villageMesh(true);
  const {box,branch,crown,tri,quad}=mesh;
  let seed=35409;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  valleyTerrain(mesh,rand);
  mountainGate(mesh,rand);
  function paving(left:number,right:number,front:number,back:number,y:number){
    box((left+right)/2,y-.14,(front+back)/2,right-left,.13,front-back,'#8d816e');
    const shades=['#d1b48a','#dbc69f','#c7aa83','#dbc19a','#cbb99b','#d8bc92'];
    for(let j=0;front-j*.79>back;j++){
      const near=front-j*.79,far=Math.max(back,near-.79);
      for(let x=left-(j%2)*.66;x<right;x+=1.34){
        const l=Math.max(left,x)+.012,r=Math.min(right,x+1.34)-.012;
        if(r>l)quad([l,y,near-.011],[r,y,near-.011],[r,y,far+.011],[l,y,far+.011],shades[Math.floor(rand()*6)]);
      }
    }
  }
  laneGround(mesh);
  // Narrow flagstone lanes stay within the two neighbourhoods.
  for(const [x,r,z] of [[17,81,6],[25,85,15.7],[28,66,33],[28,31,32],[-53,-7,11.55],[-55,-8,23],[-52,-13,33]]){
    paving(x,r,z,x===28&&r===31?15.7:z-1.85,.006);
  }
  for(const x of [18,27.5,54,63])paving(x,x+1.68,13.85,6,.006);
  for(const z of [5,14.9])box(11,-.02,z,16,.031,1.63,'#b79a70');
  box(-5,-.02,10.9,17,.031,1.53,'#b79a70');
  healthCentre(mesh);
  function villageHouse(h: VillageHouse,home=false) {
    const { x, z, width, style } = h;
    const y = floorHeight(x, z), front = z+houseDepth/2;
    // Mirror the openings and porch together. The gable and roof are symmetric.
    const worldZ=(local:number)=>z+(local-z)*(home && z>0?-1:facing(h));
    const box:typeof mesh.box=(bx,by,bz,...rest)=>mesh.box(bx,by,worldZ(bz),...rest);
    const plaster = ['#eee4ce', '#d6ad67', '#eee2c4', '#c68963'][style % 4];
    const trim = ['#376f78', '#624b37', '#4d7376', '#6a4331'][style % 4];
    const slate = ['#485769', '#715249', '#347599', '#74564a'][style % 4];
    const eaves = y + 4.6 + (style % 3) * .23;
    // The side walls and lintel leave an avatar-sized recess behind the porch.
    const halfOpening = doorway.width / 2, wing = (width-doorway.width)/2;
    const lintel = y + porch.rise + doorway.height;
    box(x,y,z-doorway.recess/2,width,eaves-y,houseDepth-doorway.recess,plaster);
    box(x,y+porch.rise,front-doorway.recess+.01,doorway.width,doorway.height,.05,'#342c28');
    for (const side of [-1,1]) {
      const center = x + side*(halfOpening+wing/2);
      box(center,y,front-doorway.recess/2,wing,eaves-y,doorway.recess,plaster);
      box(center,y+.2,front+.01,wing,.47,.04,'#a76247');
      box(x+side*(halfOpening+.07),y+porch.rise,front+.04,.14,doorway.height,.16,trim);
    }
    box(x,lintel,front-doorway.recess/2,doorway.width,eaves-lintel,doorway.recess,plaster);
    box(x,lintel,front+.04,doorway.width+.28,.13,.16,trim);
    for(const offset of [-width*.31, 0, width*.31]){
      const wx=x+offset, wy=eaves-.98;
      box(wx,wy,front+.03,.79,.75,.14,trim);
      box(wx,wy+.085,front+.11,.59,.58,.04,'#373c40');
      box(wx,wy+.08,front+.14,.055,.60,.04,trim);
      box(wx,wy+.04,front+.13,.87,.08,.16,trim);
      if(offset!==0)box(wx,y+.85,front+.02,.63,.63,.09,trim);
    }
    box(x, y, front+(porch.depth-doorway.recess)/2, width+2*porch.overhang,porch.rise,
      porch.depth+doorway.recess,'#b6a085','#cbb89c');
    // Downhill sightlines pass the rear galleries before reaching the porches.
    const rear=z-houseDepth/2;
    box(x,y+.14,rear,width,.51,.08,'#a4593f');
    box(x,eaves-.23,rear,width,.16,.26,'#653e2d');
    for(const side of [-1,1]){
      for(const level of [y+.92,eaves-1.53]){
        const wx=x+side*width*.285;
        box(wx,level,rear-.05,1.19,1.03,.12,trim);
        box(wx,level+.12,rear-.13,.97,.81,.05,'#282d32');
        for(const offset of [-.24,0,.24])box(wx+offset,level+.1,rear-.17,.052,.85,.055,trim);
        box(wx,level+.6,rear-.17,.97,.052,.055,trim);
        box(wx,level-.06,rear-.12,1.42,.14,.26,'#583628');
        const end=x+side*width/2;
        box(end,level,z, .14,.97,1.22,trim);
        box(end+side*.076,level+.11,z,.05,.74,.98,'#353439');
        for(const k of [-.23,0,.23])box(end+side*.116,level+.09,z+k,.05,.79,.046,trim);
      }
    }
    if(style%2===0){
      box(x,y+2.4,rear-.41,width,.15,.87,'#6d4830');
      box(x,y+3.2,rear-.77,width,.093,.1,trim);
      for(let k=0;k<=20;k++)box(x+width*(k/20-.5),y+2.54,rear-.77,.071,k%5===0?eaves-y-2.54:.71,.08,trim);
      for(let k=0;k<4;k++)box(x-width*.3+k*.57,y+2.78,rear-.84,.48,.47,.06,['#b04c32','#e8b850','#dfeddd','#3c7d91'][k]);
    }
    const roofZ = houseDepth/2+.4, w=width/2+.39, rise=.92+(style%2)*.27;
    // Full gables and individually coursed slate on both roof slopes.
    for(const side of [-1,1]){
      const sideX=x+side*width/2;
      tri([sideX,eaves,z+houseDepth/2],[sideX,eaves+rise,z],[sideX,eaves,z-houseDepth/2],plaster);
      for(let row=0;row<7;row++){
        const lo=row/7, hi=(row+1)/7, near=z+side*roofZ*(1-lo), far=z+side*roofZ*(1-hi);
        const low=eaves+lo*rise, high=eaves+hi*rise;
        for(let start=-w-(row%2)*.24;start<w;start+=.5){
          const l=x+Math.max(-w,start),r=x+Math.min(w,start+.5);
          if(r<=l)continue;
          const tint=rand()<.24 ? ['#75747a','#856e60','#71818a','#886d5e'][style%4] : slate;
          quad([l,low,near],[r,low,near],[r,high,far],[l,high,far],tint);
        }
        box(x,low-.036,near,w*2,.043,.04,'#514c48');
      }
    }
    box(x,eaves+rise-.02,z,2*w,.11,.13,'#756d68');
    const canopy=y+3.0, lip=front+porch.depth;
    quad([x-w,canopy,worldZ(lip)],[x+w,canopy,worldZ(lip)],[x+w,canopy+.32,worldZ(front-.06)],[x-w,canopy+.32,worldZ(front-.06)],slate);
    box(x,canopy-.11,lip,2*w,.14,.14,'#654836');
    // Timber lintels, carved shutters, projecting joists and stone foundations.
    for(const sign of [-1,1]){
      const mid=x+sign*width*.31;
      for(const dir of [-1,1]){
        box(mid+dir*.51,eaves-.98,front+.07,.17,.75,.09,trim);
        box(mid+dir*.51,eaves-.8,front+.13,.18,.04,.06,'#a59272');
      }
      box(mid,y+.94,front+.09,.5,.46,.04,'#372e2a');
      for(let k=-1;k<=1;k++)box(mid+k*.14,y+.94,front+.13,.032,.47,.036,trim);
      for(let j=0;j<3;j++)for(let k=0;k<7;k++)
        box(x+sign*width/2,y+j*.22,z-1.92+k*.64,.044,.21,.625,rand()<.5?'#857564':'#ad9983');
      box(mid,canopy+.13,lip-.28,1.03,.18,.28,'#b75834');
      for(let j=0;j<6;j++){
        const fx=mid-.4+.16*j;
        crown(fx,canopy+.32,worldZ(lip-.28),.134,'#597830');
        crown(fx,canopy+.43,worldZ(lip-.27),.082,j%2?'#e95b26':'#ffba32');
      }
    }
    for(let u=-w+.14;u<w;u+=.43)box(x+u,eaves-.17,front+.16,.11,.16,.55,'#604131');
    box(x,eaves-.24,front+.08,width,.12,.19,trim);
    if(home){
      box(x,y+.17,front,doorway.width,doorway.height,.1,trim);
      for(let j=-3;j<=3;j++)box(x+j*.25,y+.17,front+.07,.23,doorway.height-.1,.08,'#633e2f');
      for(let j=0;j<3;j++)box(x,y+.24+.85*j,front+.13,1.74,.1,.07,'#352b25');
      for(let j=0;j<8;j++)box(x+width*.24+(j%3)*.22,y+.17+Math.floor(j/3)*.17,front+.6,.2,.16,.86,j%2?'#865333':'#b07645');
    }else{
    // Brass hangers secure the illustrated nameboard to the porch fascia.
    box(x,y+signHeight-.22,lip+.035,2.4,.47,.10,'#71492c');
    for(const side of [-1,1])box(x+side*.85,y+signHeight+.17,lip+.04,.055,.24,.055,'#ad8652');
    }
    for(const fraction of [-.46,-.17,.17,.46]){
      box(x+width*fraction,y+.16,lip-.10,.105,canopy-y-.23,.105,'#79553b');
    }
  }
  houses.forEach(h=>villageHouse(h));
  homesteads.forEach(({x,z,w},i)=>villageHouse({...houses[0],x,z,width:w,style:i},true));
  for(const [x,z,r,f] of [[23,10,32,10],[40,0,40,10],[49,0,58,0],[58,0,76,0],[32,37,50,37],[-46,-1,-33,-1],[-40,27,-22,26]])
    bunting(mesh,[x,4.9,z],[r,4.9,f],24,1.05);
  const {x,z}=tree;
  // Recess the mortar behind four courses of hand-fired brick.
  const {half,height,steps,tread,width}=platform;
  const span=2*half, cap=.09, brickHeight=(height-cap)/4;
  const clay=['#a95539','#c67549','#a64d32','#b76342','#cf8259','#914931'];
  box(x,0,z,span-.04,height-cap,span-.04,'#866855');
  for(let row=0;row<4;row++){
    const length=span/10;
    for(let i=0;i<10+row%2;i++){
      const start=Math.max(0,(i-row%2*.5)*length);
      const end=Math.min(span,(i+1-row%2*.5)*length);
      const offset=(start+end)/2-half, size=end-start-.016;
      const base=row*brickHeight+.008;
      for(const side of [-1,1]){
        const color=clay[(i*7+row*3+side+1+Math.floor(i/3))%clay.length];
        box(x+offset,base,z+side*(half-.06),size,brickHeight-.015,.12,color);
        box(x+side*(half-.06),base,z+offset,.12,brickHeight-.015,size,color);
      }
    }
  }
  box(x,height-cap,z,span+.08,cap,span+.08,'#d2af83','#d6be99');
  // A short flight on the square side leaves the front wall free for sitting.
  for(let i=0;i<steps;i++){
    const center=x+half+(i+.5)*tread, top=height*(steps-i)/(steps+1);
    box(center,0,z,tread,top-.055,width,'#a95336');
    box(center,top-.055,z,tread+.025,.055,width+.04,'#cca478','#e1c79c');
  }
  branch([x,0,z],[x-.18,2.8,z],.92,.6,'#79603e');
  const foliage=['#649547','#467c43','#80a64a','#98b745','#56863b'];
  for(let i=0;i<12;i++){
    const a=i*tau/12,dx=Math.cos(a),dz=Math.sin(a),height=4.1+rand()*1.45;
    branch([x-.18,1.7+rand(),z],[x+dx*1.25,height-.6,z+dz*1.25],.38,.19,'#796140');
    branch([x+dx*1.25,height-.6,z+dz*1.25],[x+dx*2.5,height,z+dz*2.5],.2,.08,'#8b7148');
    const radius=1.4+rand()*.85, cx=x+dx*2.4, cy=height+.38, cz=z+dz*2.4;
    crown(cx,cy,cz,radius,foliage[i%5]);
    // Short sprays of pointed leaves break up the silhouette of each bough.
    for(let j=0;j<74;j++){
      const az=rand()*tau,lat=(rand()-.5)*Math.PI;
      const lx=cx+radius*Math.cos(lat)*Math.cos(az),ly=cy+.74*radius*Math.sin(lat),lz=cz+radius*Math.cos(lat)*Math.sin(az);
      const tip:V=[lx+Math.cos(az)*.33,ly-.21,lz+Math.sin(az)*.33],root:V=[lx,ly+.1,lz];
      const mid:V=[lx+Math.cos(az)*.17,ly+.02,lz+Math.sin(az)*.17];
      tri(root,[mid[0]-.12*Math.sin(az),ly,mid[2]+.12*Math.cos(az)],tip,'#8dac48');
      tri(root,tip,[mid[0]+.12*Math.sin(az),ly-.035,mid[2]-.12*Math.cos(az)],foliage[j%5]);
    }
    branch([x+dx*1.13,platform.height-.04,z+dz*1.13],[x,1.13,z],.16,.3,'#80694b');
  }
  crown(x-.2,6.3,z,2.25,'#83ac50');
  for(const table of gatherings)dressTable(mesh,table);
  market(mesh);
  drawStation(mesh);
  dressSports(mesh);
  return mesh.vertices();
}
