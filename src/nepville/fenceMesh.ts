// Fences: 25 styles, drawn round the land you own.
import { fences } from './fences';
import { gap, landSides, plotTiles, tile } from './grid';
import { villageMesh, type V, type VillageMesh } from './shapes';

const timber = '#74391d',
  cedar = '#a85d2a';
/** One length of fence from a corner, along x or along z. */
function section(m: VillageMesh, style: number, x: number, z: number, turn: boolean, span: number) {
  const { box, branch, crown } = m;
    const point=(u:number,h:number):V=>[x+(turn?0:u*span),h,z+(turn?u*span:0)];
    const beam=(u:number,h:number,v:number,k:number,r=.055,c=timber)=>branch(point(u,h),point(v,k),r,r,c);
    const stone=[6,7,8,10,11].includes(style);
    const fill=(u:number,y:number,w:number,h:number,d:number,c:string)=>{
      const pos=point(u,y);box(pos[0],y,pos[2],turn?d:w,h,turn?w:d,c);
    };
    if(style===1||style===9){
      fill(.5,0,.1,.95,.14,timber);
      beam(.03,.83,.48,.23);beam(.52,.23,.98,.83);
      if(style===1)for(let i=1;i<8;i++)fill(i/8,.1,.11,.64,.09,cedar);
    }
    if(style===3)for(let j=0;j<3;j++)beam(.18,.38+j*.1,.82,.38+j*.1,.012,'#b2aaa1');
    if(style===10)for(let j=0;j<3;j++)fill((j+.5)/3,0,.38,.27,.25,'#958a79');
    if(style===11)for(let j=0;j<3;j++){const p=point((j+.5)/3,.14);crown(p[0],p[1],p[2],.24,'#a29580');}
    if(style===22)for(let j=0;j<4;j++)fill(.5,.43+j*.041,.23,.029,.2,'#b99b60');
    const posts=![19,20,21,22].includes(style);
    if(posts)for(const u of [0,1]){
      fill(u,0,stone?.29:.13,.89,stone?.31:.14,stone?'#9b9182':timber);
      fill(u,.88,stone?.32:.16,.07,stone?.34:.17,stone?'#bab1a1':cedar);
    }
    if([0,2,5,13,23].includes(style)){
      for(let i=1;i<=7;i++){
        const h=style===5?.65+.26*Math.sin(i*Math.PI/8):style===23?.66:.83;
        fill(i/8,0,style===2?.11:.14,h,.095,style===13?'#f4d8aa':cedar);
        if(style===0||style===2||style===13)branch(point(i/8,h),point(i/8,h+.13),.075,.001,cedar);
      }
    }
    if([1,4,9,14,15,19,20,21,22].includes(style)){
      beam(.04,.16,.96,.84);
      if([1,9,19,20,21,22].includes(style))beam(.04,.84,.96,.16);
      if(style===20||style===22)beam(.5,.04,.5,.95,.075);
    }
    if(stone&&style!==6&&style!==10){
      const courses=style===8?4:style===7?3:1;
      for(let j=0;j<courses;j++)for(let k=0;k<4;k++)
        fill((k+.5)/4,.01+j*.18,span*.242,.17,.23,k%2?'#a09889':'#b5a78e');
    }
    if(style===3||style===16||style===24){
      const h=style===24?.85:.73;
      for(let i=0;i<6;i++)beam(i/6,h-.16*Math.sin(i*Math.PI/6),(i+1)/6,h-.16*Math.sin((i+1)*Math.PI/6),.027,'#a58259');
      if(style===3)for(let i=1;i<8;i++)beam(i/8,.68,i/8,.38,.019);
    }else if(style===18){
      for(let j=0;j<6;j++)beam(.01,.12+j*.12,.99,.16+j*.12,.033,'#ad845c');
      for(const u of [.24,.53,.78])beam(u,.04,u,.85,.034);
    }else if(style!==7&&style!==8){
      const heights=style===15||style===11||style===19?[.54]:style===17?[.2,.52,.8]:[.3,.7];
      for(const h of heights)beam(0,h,1,h,style===12?.045:.06,style===17?'#eee0c3':cedar);
    }
  }
export function fenceMesh(owned: readonly number[], style: number) {
  const m = villageMesh(true);
  const kind = fences[style] ? style : 0;
  for (const s of landSides(owned))
    for (let i = 0; i < plotTiles; i++) {
      if (s.outer && i >= gap.from && i < gap.to) continue;
      const step = i * tile;
      section(m, kind, s.x + (s.along === 'x' ? step : 0), s.z + (s.along === 'z' ? step : 0), s.along === 'z', tile);
    }
  return m.vertices();
}
