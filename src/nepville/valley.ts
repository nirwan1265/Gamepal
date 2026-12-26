import { villageMesh, type V, type VillageMesh } from '../lounge/mesh';
import { barn, pen, plots } from './plot';

const timber='#74391d', cedar='#a85d2a', straw='#ffbf39', plaster='#ffeab7';
const tau=2*Math.PI;
const jitter=(i:number)=>Math.abs(Math.sin(818.33*i)*425.31)%1;

export function fieldMesh(count:number,positions=plots.slice(0,count)){
  const m=villageMesh(true);
  for(const {x,z} of positions){
    // Low earthen banks and four parallel furrows per bed. Roots go down to the soil.
    const pt=(i:number,t:number):V=>{
      const angle=(i+.5)*tau/16;
      return [x+Math.sign(Math.cos(angle))*Math.pow(Math.abs(Math.cos(angle)),.37)*(1.058-.061*t),
        .003+.095*t,z+Math.sign(Math.sin(angle))*Math.pow(Math.abs(Math.sin(angle)),.37)*(.996-.06*t)];
    };
    for(let j=0;j<16;j++){
      m.quad(pt(j,0),pt(j,1),pt(j+1,1),pt(j+1,0),'#683a20');
      m.tri(pt(j+1,1),pt(j,1),[x,.098,z],'#8d4a28');
    }
    for(let j=0;j<4;j++){
      const u=x-.72+j*.48;
      for(const s of [-1,1]){
        const a=u+s*.22;
        m.quad([a,.098,z-.81],[a,.098,z+.81],[u,.153,z+.81],[u,.153,z-.81],s<0?'#b96938':'#a3572e');
        m.tri([u,.153,z+.81],[a,.098,z+.81],[u,.098,z+.91],'#754022');
        m.tri([u,.153,z-.81],[a,.098,z-.81],[u,.098,z-.91],'#754022');
      }
    }
    for(let j=0;j<19;j++){
      const a=x-.92+jitter(j+21)*1.84,b=z-.9+jitter(j+31)*1.8;
      m.tri([a,.147,b],[a+.07,.15,b-.02],[a+.04,.18,b+.072],j%2?'#774226':'#d18b51');
    }
  }
  return m.vertices();
}

function buildBarn(m:VillageMesh){
  const {box,tri,quad,crown,branch}=m;
  const {x,z}=barn,front=z+2;
  box(x,0,z,5.6,3.68,4,plaster);
  box(x,0,z,5.7,.7,4.09,'#a74324');
  box(x,.69,z,5.72,.09,4.12,'#d87236');
  box(x,2.58,z,5.66,.18,4.11,timber);
  for(const s of [-1,1]){
    tri([x-2.8,3.67,z+s*2],[x+2.8,3.67,z+s*2],[x,5.5,z+s*2],timber);
    for(let j=0;j<11;j++){
      const a=x+s*j*.305,b=a+s*.32,h=5.62-j*.207;
      quad([a,h,z-2.5],[a,h,z+2.5],[b,h-.208,z+2.5],[b,h-.208,z-2.5],j%2?'#3a4659':'#495368');
      box(b,h-.224,z,.065,.046,5.04,'#303341');
      for(const side of [-1,1])box(a+s*.145,h-.206,z+side*2.5,.32,.19,.11,cedar);
    }
    const dx=x+s*.56;
    box(dx,0,front+.04,1.08,2.27,.13,'#983123');
    for(let j=0;j<5;j++)box(dx-.42+j*.21,.04,front+.115,.032,2.18,.045,timber);
    for(const h of [.14,2.12])box(dx,h,front+.13,1.13,.117,.08,'#ffc57a');
    for(const d of [-1,1])branch([dx-.49,d>0?.24:2.1,front+.173],[dx+.49,d>0?2.1:.24,front+.173],.056,.056,'#ffdb91');
    box(x+s*1.2,0,front+.08,.15,2.4,.25,timber);
    box(x+s*2.64,0,front+.08,.16,3.7,.22,timber);
    for(const h of [1.04,2.91]){
      const u=x+s*1.94;
      box(u,h,front+.049,.84,.69,.14,timber);
      box(u,h+.094,front+.13,.68,.5,.05,'#293042');
      for(const d of [-1,0,1])box(u+d*.21,h+.05,front+.17,.062,.56,.05,cedar);
      box(u,h-.056,front+.16,1,.12,.31,cedar);
    }
  }
  box(x,5.54,z,.25,.18,5.12,'#2c3445');
  box(x,2.29,front+.12,2.87,.21,.35,timber);
  box(x,3.16,front+.12,1.1,1.2,.19,timber);
  box(x,3.28,front+.22,.85,.96,.1,'#261e21');
  for(let j=0;j<6;j++){
    box(x-.4+j*.161,3.34,front+.283,.055,.69,.08,cedar);
    crown(x+3.55+j%2*.72,.43+Math.floor(j/2)*.56,front-.46,.59,straw);
  }
  box(x-1.9,3.62,z-.7,.82,1.84,.82,'#945739');
  box(x-1.9,5.36,z-.7,.97,.22,.94,timber);
}

function rail(m:VillageMesh,x:number,z:number,u:number,v:number){
  const n=Math.ceil(Math.hypot(x-u,z-v)/1.58);
  for(let i=0;i<=n;i++){
    const a=x+(u-x)*i/n,b=z+(v-z)*i/n;
    m.box(a,0,b,.158,.91,.16,timber);
    m.box(a,.87,b,.19,.082,.19,'#f5bd72');
  }
  for(const h of [.31,.65])m.box((x+u)/2,h,(z+v)/2,Math.abs(x-u)+.1,.128,Math.abs(z-v)+.11,cedar,'#ebad64');
}
export function yardMesh(style=0,tier=1){
  const m=villageMesh(true);
  const {box,branch,crown,quad}=m;
  buildBarn(m);
  for(let i=1;i<tier;i++){
    const x=barn.x+3.15+(i-1)*1.15;
    box(x,0,barn.z,1.15,2.5+i*.28,2.7,plaster);
    box(x,2.5+i*.28,barn.z,1.25,.22,3,cedar);
    box(x,.45,barn.z+1.36,.55,.91,.07,timber);
  }
  // Roadside press and grain mills have separate hoppers and machinery.
  for(let i=0;i<2;i++){
    const x=1+i*3,z=-9;
    box(x,0,z,2.4,1.7,2.1,plaster);
    box(x,1.7,z,2.7,.25,2.4,['#bf5231','#456c87','#68844e'][i]);
    box(x,.06,z+1.08,.75,1.2,.08,timber);
    if(i===0){box(x,2,z,.85,.65,.8,cedar);crown(x,2.7,z,.38,'#e44f32');}
    else for(let j=0;j<(i===1?4:8);j++){
      const a=j*Math.PI*2/(i===1?4:8);
      branch([x,1.8,z+1.24],[x+.97*Math.cos(a),1.8+.97*Math.sin(a),z+1.24],.05,.14,cedar);
    }
  }
  // A sample run along the orchard and a matching livestock enclosure.
  function section(x:number,z:number,turn:boolean,span:number){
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
  for(let j=0;j<8;j++)section(-17+j*1.2,6.65,false,1.2);
  // Stone footings, flower boxes and stacked garden crates along the barn front.
  for(const side of [-1,1]){
    const x=barn.x+side*2,z=barn.z+2.23;
    box(x,0,z,1.4,.31,.52,timber);
    for(let k=0;k<6;k++){
      const u=x-.56+k*.224;
      box(u,.04,z+.26,.19,.27,.06,cedar);
      crown(u,.34,z,.24,k%2?'#628a25':'#7eb72c');
      crown(u,.52+jitter(k)*.13,z,.127,k%2?'#ffab1d':'#ed3636');
    }
  }
  for(let j=0;j<3;j++){
    const x=5.65+j%2*.96,z=-6.3;
    const y=Math.floor(j/2)*.51;
    box(x,y,z,.89,.47,.68,timber);
    for(let r=0;r<3;r++)box(x,y+.05+r*.173,z,.94,.11,.71,cedar);
    for(let k=0;k<8;k++)crown(x+.23*(k%4)-.34,y+.47,z+(k<4?.13:-.13),.125,j%2?'#ffae15':'#db3327');
  }
  const {left,right,near,far}=pen;
  rail(m,left,near,right,near);rail(m,right,near,right,far);
  rail(m,left,near,left,far);rail(m,left,far,right,far);
  rail(m,29,-15,29,39);rail(m,-29,-15,-29,2);rail(m,-29,5,-29,39);
  for(const z of [-15,39])rail(m,-29,z,29,z);
  for(const x of [7,11])for(let j=0;j<3;j++){
    box(x+j*.12,j*.43,-6.33,1.32,.44,.88,'#d88a21','#fed053');
    for(const s of [-1,1])box(x+j*.12+s*.4,j*.43,-6.33,.063,.46,.91,'#956224');
  }
  // Open timber shelter with a sloping slate roof.
  for(const x of [7.1,11.7])for(const z of [-5.4,-7.58])box(x,0,z,.19,z>-6?2.41:3,.19,timber);
  quad([6.6,2.28,-5],[12.27,2.28,-5],[12.27,3.07,-7.95],[6.6,3.07,-7.95],'#42526a');
  box(9.4,2.16,-5,5.69,.15,.16,timber);
  for(let j=0;j<=13;j++)branch([6.68+j*.426,2.28,-5],[6.68+j*.426,3.07,-7.95],.04,.04,'#2f3d51');
  // Prayer flags over the farm lane.
  for(const x of [-1.42,6.7])box(x,0,-6.32,.088,3.5,.088,timber);
  const flag=(t:number,d=0):V=>[-1.42+8.12*t,3.47-.75*Math.sin(t*Math.PI)-d,-6.32+d*.27];
  for(let i=0;i<17;i++){
    branch(flag(i/17),flag((i+1)/17),.018,.018,timber);
    quad(flag(i/17),flag((i+.84)/17),flag((i+.95)/17,.55),flag((i+.12)/17,.55),
      ['#215fb6','#ffebc9','#d32b32','#209369','#ffbd14'][i%5]);
  }
  for(let j=0;j<15;j++){
    const x=-12+j*1.78;
    for(const s of [-1,1]){
      const z=s<0?-11.5:8.9;
      crown(x,.46,z,1+jitter(j)*.42,j%2?'#53862b':'#649e31');
      for(let k=0;k<4;k++)crown(x+jitter(k+j)-.35,1+jitter(k+j)*.31,z-s*.41,.14,k%2?'#ff9a28':'#f95148');
    }
  }
  return m.vertices();
}

export function valleyMesh(){
  const m=villageMesh(true);
  const {quad,tri,crown,box,branch}=m;
  box(0,-.75,12,60,.75,56,'#996236','#86b73b');
  // Low stone markers follow the boundaries between the growing fields.
  for(const z of [10,18,26])for(const x of [-14.2,14.2])box(x,0,z,.5,.72,.5,'#9d8870');
  for(let i=0;i<10;i++)box(23+i*.35,.04,3,.33,.15,1.8,'#a57449');
  // Two lanes outside the western fence lead into a vaulted hillside tunnel.
  box(-33,-1.25,-6,8,1.25,52,'#89935a','#82a541');
  box(-33,.002,-6,6.6,.03,48,'#706c66');
  for(let z=-26;z<10;z+=3)box(-33,.038,z,.09,.01,1.4,'#f6d99a');
  box(-30.15,.036,3.5,1.1,.15,5,'#cbbd9c');
  box(-28.5,.001,3.6,3,.04,2,'#caa873');
  for(let i=0;i<14;i++){
    const a=i*Math.PI/14,b=(i+1)*Math.PI/14;
    const pt=(angle:number,r:number,z:number):V=>[-33+r*Math.cos(angle),.05+r*Math.sin(angle),z];
    quad(pt(a,3.85,-17),pt(b,3.85,-17),pt(b,4.6,-17),pt(a,4.6,-17),i%2?'#afa594':'#978d80');
    quad(pt(a,3.85,-17),pt(b,3.85,-17),pt(b,3.85,-29),pt(a,3.85,-29),'#393633');
    quad(pt(a,4.6,-17),pt(b,4.6,-17),pt(b,11,-24),pt(a,11,-24),i%3?'#697753':'#808858');
    tri([-33,0,-29],pt(a,3.85,-29),pt(b,3.85,-29),'#25282a');
  }
  // Winding lane to the barn and stepping stones by the doors.
  for(let i=0;i<28;i++){
    const x=-12+.82*i,z=-5.69+.21*Math.sin(i*.3);
    quad([x,.009,z-.71],[x,.009,z+.59],[x+.85,.009,z+.64],[x+.85,.009,z-.69],'#dca966');
  }
  for(let j=0;j<9;j++)box(-5.6+.1*Math.cos(j),0,-5+j*1.17,1.18,.024,1.29,'#c39952','#d9ab69');
  for(let i=0;i<28;i++){
    const x=-5.67+.72*Math.sin(i*2.8),z=-5+i*.4;
    crown(x,.012,z,.105+jitter(i)*.06,'#b7a47b');
  }
  for(let i=0;i<62;i++){
    const x=-5.6+(i%2?-.71:.71),z=-5+i*.204;
    for(let k=0;k<3;k++)tri([x-.082,0,z],[x+.076,0,z],[x+.15*Math.sin(k*2),.15+jitter(i)*.14,z+.16*Math.cos(k*2)],k%2?'#80a826':'#508023');
    if(i%3===0)crown(x,.23,z,.084,i%2?'#ffe746':'#fff4cf');
  }
  for(let i=1;i<=980;i++){
    const x=28*jitter(i+741)-14,z=24*jitter(i)-12;
    if((Math.abs(x)<5.72&&Math.abs(z)<6.6)||Math.abs(x+5.67)<.86||Math.abs(z+5.69)<.86)continue;
    for(let k=0;k<4;k++)tri([x-.065,0,z],[x+.076,0,z],[x+.28*Math.sin(k*3.71),.12+jitter(i)*.23,z+.18*Math.cos(k*3.71)],k%2?'#57952e':'#c3d840');
    if(i%5===0)for(let k=0;k<3;k++)crown(x+.14*Math.sin(k*2.4),.23,z+.17*Math.cos(k*2.4),.085,
      ['#ff7035','#ffd52c','#fffbed','#ea4763'][i%4]);
  }
  // Forest, terraced fields, river and snowy ridgelines wrap the whole valley.
  box(0,-2.2,0,140,1,140,'#547821','#739c35');
  box(27,.001,12,4,.03,54,'#279bbc','#39bed3');
  for(let i=0;i<90;i++)crown(25+.26*Math.sin(i*7),-.4,i*.5-21,.6,'#8a9392');
  for(let side=0;side<4;side++){
    const a=side*tau/4;
    const pt=(d:number,y:number,u:number):V=>[d*Math.cos(a)-u*Math.sin(a),y,d*Math.sin(a)+u*Math.cos(a)];
    for(let k=0;k<8;k++){
      const d=43+k*2,h=.58*k;
      const [x,y,z]=pt(d,h-1,0);
      box(x,y,z,side%2?71:3,1,side%2?3:71,'#916738',k%2?'#d4be45':'#98bb3e');
    }
    for(let i=0;i<37;i++){
      const [x,y,z]=pt((side===1?42:33)+jitter(i+side)*5,-1.3,i*1.3-24);
      if(x< -28&&x> -39&&z<18)continue;
      const h=3.4+4*jitter(i*2+side);
      branch([x,y,z],[x,y+h,z],.18,.08,'#5d4226');
      for(let j=0;j<3;j++){
        const w=h*(.24-j*.045);
        for(let k=0;k<7;k++){
          const v=(b:number):V=>[x+w*Math.cos(b*tau/7),y+h*(.25+j*.2),z+w*Math.sin(b*tau/7)];
          tri(v(k),[x,y+h*(.78+j*.16),z],v(k+1),['#18614a','#247c53','#408753'][j]);
        }
      }
    }
    for(let i=-9;i<=9;i++){
      const peak=pt(57,14+jitter(i+45*side)*17,i*7);
      for(let k=0;k<9;k++){
        const base=(j:number)=>pt(53+Math.cos(j*.698)*14,0,i*7+Math.sin(j*.698)*12);
        const snow=(j:number):V=>base(j).map((v,q)=>v+(peak[q]-v)*(.52+.23*jitter(j+i))) as V;
        quad(base(k),base(k+1),snow(k+1),snow(k),k%2?'#617899':'#7794a8');
        tri(peak,snow(k),snow(k+1),k%2?'#e8f4ff':'#c7dcf1');
      }
    }
  }
  return m.vertices();
}
