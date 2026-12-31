// The valley round the farm: road and tunnel, bus stop, river, forest, terraces and mountains.
import { villageMesh, type V, type VillageMesh } from '../lounge/mesh';
import { farmEdge } from './plot';

const timber='#74391d', cedar='#a85d2a';
const tau=2*Math.PI;
const jitter=(i:number)=>Math.abs(Math.sin(818.33*i)*425.31)%1;

function rail(m:VillageMesh,x:number,z:number,u:number,v:number){
  const n=Math.ceil(Math.hypot(x-u,z-v)/1.58);
  for(let i=0;i<=n;i++){
    const a=x+(u-x)*i/n,b=z+(v-z)*i/n;
    m.box(a,0,b,.158,.91,.16,timber);
    m.box(a,.87,b,.19,.082,.19,'#f5bd72');
  }
  for(const h of [.31,.65])m.box((x+u)/2,h,(z+v)/2,Math.abs(x-u)+.1,.128,Math.abs(z-v)+.11,cedar,'#ebad64');
}
export function valleyMesh(){
  const m=villageMesh(true);
  const {quad,tri,crown,box,branch}=m;
  box(0,-.75,12,60,.75,56,'#996236','#7fae38');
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
  // A rail round the whole valley floor, open at the bus gate and the pier.
  rail(m,29,-15,29,1);rail(m,29,5,29,39);rail(m,-29,-15,-29,2);rail(m,-29,5,-29,39);
  for(const z of [-15,39])rail(m,-29,z,29,z);
  // Grass and flowers in the lane between the rail and the farm.
  for(let i=1;i<=900;i++){
    const x=56*jitter(i+741)-28,z=52.4*jitter(i)-14;
    if(x>farmEdge.left-.5&&x<farmEdge.right+.5&&z>farmEdge.back-.5&&z<farmEdge.front+.5)continue;
    if(x<farmEdge.left&&z>1.6&&z<5.4)continue;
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
