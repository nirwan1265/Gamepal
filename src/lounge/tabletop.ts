import { coordinates, EDGES } from '../games/baghchal/board';
import { boardColors, type Gathering } from './gatherings';
import { floorHeight } from './terrain';
import { villageMesh, type VillageMesh } from './mesh';

export const surfaceHeight=(t:Gathering)=>floorHeight(t.x,t.z)+(t.standing?.96:.74);
const wood='#794b37', cream='#f4e2b9', ink='#47392c';

// All board coordinates below are local to the centre of the playing surface.
export function dressTable(m:VillageMesh,t:Gathering){
  const y=surfaceHeight(t), tableHalf=.74, x=t.x,z=t.z;
  const tile=(dx:number,dz:number,w:number,d:number,color:string,level=.004,h=.008)=>
    m.box(x+dx,y+level,z+dz,w,h,d,color);
  const disc=(dx:number,dz:number,r:number,color:string,h=.05,level=.016)=>
    m.branch([x+dx,y+level,z+dz],[x+dx,y+level+h,z+dz],r,r*.8,color);
  // branch has open ends; a small crown caps the turned wooden pieces.
  const pawn=(dx:number,dz:number,color:string,r=.055)=>{
    disc(dx,dz,r,color,.09); m.crown(x+dx,y+.114,z+dz,r*.73,color);
  };
  const line=(ax:number,az:number,bx:number,bz:number,color:string,w=.009)=>{
    const len=Math.hypot(ax-bx,az-bz),nx=(bz-az)*w/len,nz=(ax-bx)*w/len;
    const h=y+.023;
    m.quad([x+ax-nx,h,z+az-nz],[x+bx-nx,h,z+bz-nz],[x+bx+nx,h,z+bz+nz],[x+ax+nx,h,z+az+nz],color);
  };
  m.box(x,y-.12,z,2*tableHalf,.12,2*tableHalf,wood,t.card?'#277262':cream);
  for(const sx of [-.57,.57])for(const sz of [-.57,.57]){
    const ground=floorHeight(x+sx,z+sz);
    m.box(x+sx,ground,z+sz,.092,y-ground-.11,.092,wood);
  }
  if(!t.standing)for(const s of t.seats){
    const ground=floorHeight(s.x,s.z);
    m.box(s.x,ground+.32,s.z,.45,.09,.44,'#9e704a');
    for(const side of [-.15,.15])m.box(s.x+side,ground,s.z,.075,.32,.31,wood);
  }
  if(t.card){
    const card=(dx:number,dz:number,layer:number,face:boolean,red:boolean)=>{
      const h=.014+layer*.011;
      tile(dx,dz,.15,.205,cream,h);
      if(!face){tile(dx,dz,.128,.182,'#425684',h+.009);return;}
      const suit=red?'#b13a37':ink;
      tile(dx-.047,dz-.066,.021,.035,suit,h+.009);
      tile(dx,dz,.033,.041,suit,h+.009);
    };
    // Use the public table layout as the cue for each card game.
    const fan=(dx:number,dz:number,count:number,face:boolean)=>{
      for(let j=0;j<count;j++)card(dx+j*.052,dz+j*.012,j,face,j%2===0);
    };
    if(t.slug==='call-break'||t.slug==='twenty-nine'){
      for(const [i,s] of t.seats.entries())card((s.x-x)*.26,(s.z-z)*.26,0,true,i%2===0);
    }else if(t.slug==='marriage'||t.slug==='kitti'){
      for(let j=0;j<3;j++)fan(-.38,j*.23-.24,3,true);
    }else if(t.slug==='in-between'){
      card(-.24,0,0,true,true);card(.24,0,0,true,false);
    }else if(t.slug==='flash'){
      for(let j=0;j<7;j++)m.crown(x+.12*Math.cos(j*2.3),y+.033+j*.004,z+.12*Math.sin(j*2.3),.049,j%2?wood:cream);
    }else if(t.slug==='joker'){
      fan(-.23,-.15,2,true);fan(.07,.2,2,true);
    }else{
      tile(.16,-.04,.18,.25,'#efe9d6',.008,.063);
      tile(.16,-.04,.15,.22,'#334b83',.073);
      card(-.17,0,0,true,true);
    }
    for(const s of t.seats)fan((s.x-x)*.47-.06,(s.z-z)*.47,3,false);
    return;
  }
  if(t.slug==='chess'){
    for(let a=0;a<8;a++)for(let b=0;b<8;b++)tile((a-3.5)*.162,(b-3.5)*.162,.162,.162,(a+b)%2?'#785642':'#f0d8ac');
    for(const side of [-1,1]){
      const color=side<0?'#453641':'#fff3d5';
      for(const col of [0,1,3,5,6,7])pawn((col-3.5)*.162,side*.40,color);
      pawn(-.56,side*.56,color,.074);pawn(.56,side*.56,color,.074);
      pawn(.08,side*.56,color,.091);
    }
  }else if(t.slug==='baghchal'){
    const pt=(n:number)=>{const {row,col}=coordinates(n);return [(col-2)*.28,(row-2)*.28];};
    for(const [a,b] of EDGES){const [ax,az]=pt(a),[bx,bz]=pt(b);line(ax,az,bx,bz,ink);}
    for(const n of [0,4,20,24,6,11,13,16,17]){
      const [a,b]=pt(n);pawn(a,b,[0,4,20,24].includes(n)?'#a74b2b':'#f5e9c6',.071);
    }
  }else if(t.slug==='carrom'){
    for(const side of [-1,1]){
      tile(side*.70,0,.075,1.44,wood,.01,.035);tile(0,side*.7,1.44,.075,wood,.01,.035);
      line(-.44,side*.43,.44,side*.43,'#ae5440');
      line(side*.43,-.44,side*.43,.44,'#ae5440');
      for(const end of [-1,1])m.crown(x+end*.61,y+.014,z+side*.61,.085,ink);
    }
    for(let n=0;n<8;n++){const a=n*2.4; m.crown(x+.27*Math.cos(a),y+.029,z+.25*Math.sin(a),.052,n%2?ink:cream);}
    m.crown(x,y+.03,z,.055,'#b64139');
  }else if(t.slug==='ludo'){
    for(let row=0;row<15;row++)for(let col=0;col<15;col++){
      const a=col-7,b=row-7;
      const home=Math.abs(a)>1&&Math.abs(b)>1;
      const team=b<0?(a<0?0:1):(a<0?3:2);
      const lane=a===0||b===0;
      const color=home?boardColors[team]:lane?boardColors[a===0?(b<0?1:3):(a<0?0:2)]:cream;
      tile(a*.087,b*.087,.083,.083,color);
    }
    for(let n=0;n<4;n++){
      const a=(n===0||n===3)?-.39:.39,b=n<2?-.39:.39;
      tile(a,b,.32,.32,cream,.015);
      pawn(a-.075,b-.075,boardColors[n]);pawn(a+.075,b+.075,boardColors[n]);
    }
  }else{
    for(let a=0;a<10;a++)for(let b=0;b<10;b++)tile((a-4.5)*.13,(b-4.5)*.13,.126,.126,(a+b)%2?'#e8ca8b':'#e9dcac');
    for(const offset of [0,.52]){
      for(const rail of [-.034,.034])line(-.51+offset+rail,.43,-.29+offset+rail,-.22,wood);
      for(let j=0;j<6;j++)line(-.54+offset+j*.033,.39-j*.097,-.47+offset+j*.033,.39-j*.097,wood);
    }
    for(let j=0;j<15;j++)line(.38+.071*Math.sin(j*.53),-.51+j*.048,.38+.071*Math.sin((j+1)*.53),-.51+(j+1)*.048,'#398657',.023);
    pawn(-.45,.53,'#5672a9');
  }
}

export function movingPiece(t:Gathering){
  const m=villageMesh();
  if(t.card){
    m.box(0,0,0,.17,.017,.23,'#fff4d8');
    m.box(0,.017,0,.051,.003,.06,'#ca483d');
  }else if(t.standing){
    m.crown(0,.025,0,.082,'#dc9d40');
  }else{
    const color=t.slug==='chess'?'#fff1c9':t.slug==='baghchal'?'#ead7b4':boardColors[0];
    m.branch([0,0,0],[0,.07,0],.061,.042,color);m.crown(0,.085,0,.046,color);
  }
  return m.vertices();
}
