import { rentalShop } from './cycles';
import { laneGround } from './playLane';
import { eastBank, sportsStand } from './east';
import { riverside } from './riverside';
import { drawStation } from './station';
import { bounds, houses, houseDepth, doorway, porch, facing, signHeight, shrine, type VillageHouse } from './village';
import { platform, floorHeight, stair, stairways, terraceEdge, tree } from './terrain';
import { villageMesh, type V } from './mesh';
import { dressSports } from './sportsProps';
import { gatherings } from './gatherings';
import { dressTable } from './tabletop';
const tau=2*Math.PI;
export function courtyard() {
  const mesh=villageMesh();
  const {box,branch,crown,tri,quad}=mesh;
  let seed=35409;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  // Successive rice benches and distant ridges frame the playable court.
  box(0,-3,-8,300,2,180,'#768c49');
  for(let k=0;k<12;k++){
    const z=-23-k*1.8;
    for(let i=-12;i<12;i++){
      const x=i*4,h=.5+k*.27+1.35*Math.sin(x*.064+k*.21);
      box(x,h-1.6,z,4.03,1.5,2.7,'#809445',['#a8bd5b','#93b456','#b1c46c'][k%3]);
    }
  }
  // Connect neighboring peaks along a broken ridgeline. Ribs and snowfields
  // share vertices, so the range stays continuous from the side streets.
  const ridge: V[][] = [];
  for(let i=0;i<=90;i++){
    const x=-135+3*i;
    const peak=4 + Math.max(...[[-93,15,31],[-58,21,24],[-31,14,20],[-10,24,27],[6,17,17],[34,22,22],[60,16,18],[89,23,30],[116,18,23]].map(
      ([center,height,spread])=>height*Math.max(0,1-Math.abs(x-center)/spread)
    )) + rand()*1.9;
    const crest=-62+2*Math.sin(i*.68),rib=rand()*2;
    ridge.push(Array.from({length:7},(_,j):V=>{
      const t=j/6;
      return [x+(j===0?0:Math.sin(i*.7+j*.8)*.8),peak*(1-t)-1.8*t+(j===0?0:rand()*1.3),crest+t*(19+rib)+Math.sin(i*1.8)*t*2];
    }));
  }
  for(let i=0;i<ridge.length-1;i++)for(let j=0;j<6;j++){
    const a=ridge[i][j],b=ridge[i+1][j],c=ridge[i+1][j+1],d=ridge[i][j+1];
    const sunny=a[1]<b[1], snow=a[1]>8 && (j<2 || (j<4 && i%4!==0));
    const light=snow?(sunny?'#fff5e6':'#d4deed'):(sunny?'#9aa4b6':'#79859a');
    const dark=snow?(sunny?'#e6e7eb':'#aabbd0'):(sunny?'#858da0':'#68798c');
    tri(a,b,c,light);tri(a,c,d,dark);
  }
  // Blue foothills separate the high white massif from the cultivated terraces.
  for(let layer=0;layer<2;layer++){
    const z=-39-layer*7, step=2.4;
    const summit=(x:number):V=>[
      x, 3.9+layer*1.7+1.6*Math.sin(x*.135+layer)+1.25*Math.cos(x*.063)+.55*Math.sin(x*.44),
      z+.92*Math.sin(x*.19)
    ];
    for(let x=-105;x<105;x+=step){
      const a=summit(x), b=summit(x+step);
      quad([x,-1,z+4],[x+step,-1,z+4],b,a,layer?'#70849b':'#567d74');
    }
  }
  // The valley continues around the court when the player turns the camera.
  for(let i=0;i<54;i++){
    const a=i*tau/54,r=66+rand()*11,h=5+rand()*8;
    const at=(angle:number,radius:number,y:number):V=>[Math.sin(angle)*radius*(Math.sin(angle)>0?2:1),y,Math.cos(angle)*radius];
    if(Math.cos(a)<-.7 || Math.cos(a)>.12)continue;
    const peak=at(a,r,h),foot=at(a,r-9,-1.5);
    tri(at(a-.15,r,-1.5),foot,peak,'#659084');
    tri(foot,at(a+.15,r,-1.5),peak,'#739b8e');
  }
  for(let i=0;i<15;i++){
    const a=i*tau/15,x=60*Math.sin(a),z=60*Math.cos(a),y=10+rand()*9;
    for(let j=0;j<3;j++)crown(x+j*2,y+rand()*.6,z,1.8+rand(),'#e9edda');
  }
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
  const west = bounds.west-1, east = 53;
  box((east+west)/2,-.27,9.5,east-west,.26,29,'#98a364');
  box(89,-.27,9.5,48,.26,29,'#92AA61');
  eastBank(mesh);
  laneGround(mesh);
  paving(65,110,10.2,7.62,0);
  paving(48,53,10.2,8,0);
  paving(west,east,8,4.2,0);
  paving(-11.5,30,12,8,0);
  paving(9,30,4.2,2.62,0);
  paving(-20,20,38,33,0);
  paving(-11.5,10.5,4.2,terraceEdge,0);
  const back=bounds.north-1;
  box((bounds.east+west+1)/2,0,(back+terraceEdge)/2,bounds.east+1-west,stair.count*stair.rise,terraceEdge-back,'#93896e','#b1af79');
  paving(west,east,-5,-9.5,stair.count*stair.rise+.004);
  for(const flight of stairways)for(let i=0;i<stair.count;i++){
    const z=stair.front-(i+.5)*stair.tread,h=(i+1)*stair.rise;
    box((flight.left+flight.right)/2,0,z,flight.right-flight.left,h,stair.tread,'#9a866c','#e2c8a1');
    box((flight.left+flight.right)/2,h-.04,z+stair.tread/2,flight.right-flight.left,.045,.05,'#f2ddbb');
  }
  const top=stair.count*stair.rise;
  for(let gap=0;gap<=stairways.length;gap++){
    const left=gap===0?west:stairways[gap-1].right;
    const right=gap===stairways.length?east:stairways[gap].left;
    for(let row=0;row<3;row++){
      for(let start=left-(row%2)*.6;start<right;start+=1.23){
        const l=Math.max(left,start),r=Math.min(right,start+1.23);
        if(r-l>.03)box((l+r)/2,row*.42,terraceEdge+.025,r-l-.019,.403,.1,['#a8977d','#b39f84','#aa997e'][(row+Math.floor(Math.abs(start)))%3]);
      }
    }
    box((left+right)/2,top-.1,terraceEdge+.05,right-left,.1,.32,'#c6b192');
  }
  function villageHouse(h: VillageHouse) {
    const { x, z, width, style } = h;
    const y = floorHeight(x, z), front = z+houseDepth/2;
    // Mirror the openings and porch together. The gable and roof are symmetric.
    const worldZ=(local:number)=>z+(local-z)*facing(h);
    const box:typeof mesh.box=(bx,by,bz,...rest)=>mesh.box(bx,by,worldZ(bz),...rest);
    const plaster = ['#eee4ce', '#d6ad67', '#eee2c4', '#c68963'][style % 4];
    const trim = ['#376f78', '#624b37', '#4d7376', '#6a4331'][style % 4];
    const slate = ['#616372', '#725e56', '#586775', '#74564a'][style % 4];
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
    // Brass hangers secure the illustrated nameboard to the porch fascia.
    box(x,y+signHeight-.22,lip+.035,2.4,.47,.10,'#71492c');
    for(const side of [-1,1])box(x+side*.85,y+signHeight+.17,lip+.04,.055,.24,.055,'#ad8652');
    for(const fraction of [-.46,-.17,.17,.46]){
      box(x+width*fraction,y+.16,lip-.10,.105,canopy-y-.23,.105,'#79553b');
    }
  }
  houses.forEach(h=>h.game.kind==='Outdoor'?sportsStand(mesh,h.x,h.z,h.width,h.game.slug):villageHouse(h));

  // A squat white stone chorten on the ridge, with a stepped plinth and gilt spire.
  const sy=floorHeight(shrine.x,shrine.z);
  function drum(y:number, lower:number, upper:number, height:number, color:string) {
    for(let i=0;i<24;i++){
      const point=(index:number,r:number,dy:number):V=>[
        shrine.x+r*Math.cos(index*tau/24), sy+y+dy, shrine.z+r*Math.sin(index*tau/24)
      ];
      quad(point(i,lower,0),point(i+1,lower,0),point(i+1,upper,height),point(i,upper,height),color);
      tri(point(i,upper,height),point(i+1,upper,height),[shrine.x,sy+y+height,shrine.z],color);
    }
  }
  box(shrine.x,sy,shrine.z,2.5,.32,2.5,'#9d907c');
  box(shrine.x,sy+.32,shrine.z,2.15,.28,2.15,'#dacfbb');
  drum(.60,1.02,1.02,.39,'#ece2cf');
  drum(.99,1.09,1.06,.14,'#bbad94');
  for(let i=0;i<6;i++){
    const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
    drum(1.13+.91*Math.sin(a),1.04*Math.cos(a),1.04*Math.cos(b),.91*(Math.sin(b)-Math.sin(a)),'#f5efdb');
  }
  box(shrine.x,sy+1.95,shrine.z,.70,.58,.70,'#e5d4aa');
  for(let i=0;i<9;i++)drum(2.52+i*.097,.43-i*.037,.35-i*.033,.097,i%2?'#b97d36':'#d9a148');
  drum(3.39,.15,.015,.33,'#e6be64');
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
  for(let i=0;i<32;i++){
    const x=west+rand()*(east-west),z=-17-rand()*1.5;
    crown(x,1.75,z,.39+rand()*.35,'#588341');
    crown(x,2.02,z,.18,['#df805a','#efb251','#e67e8b'][i%3]);
  }
  const flags=['#cc4435','#e3ae38','#eee8cb','#2b9176','#3b73a4'];
  for(let i=0;i<30;i++){
    const x=-11+i*.73,y=5.45-.94*Math.sin(Math.PI*i/30),z=-5.8;
    branch([x,y,z],[x+.74,5.45-.94*Math.sin(Math.PI*(i+1)/30),z+.001],.016,.016,'#855f3e');
    quad([x,y,z],[x+.48,y-.02,z],[x+.43,y-.49,z+.1],[x-.03,y-.52,z+.11],flags[i%5]);
  }
  for(const table of gatherings)dressTable(mesh,table);
  riverside(mesh);
  rentalShop(mesh);
  drawStation(mesh);
  dressSports(mesh);
  return mesh.vertices();
}
