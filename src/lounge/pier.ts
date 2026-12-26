import type {VillageMesh,V} from './mesh';

export const pier={x:91,z:26.5};
export function onPier(x:number,z:number){
  return z>=23.5 && z<=28.62 && Math.abs(x-pier.x)<(z<25.8?1.26:4.2);
}
export const fishers=[
  {x:88.2,y:.06,z:28.32,yaw:0},
  {x:94.15,y:.06,z:28.29,yaw:.2},
  {x:85.4,y:-1.6,z:26.3,yaw:.42},
];

export function drawPier(m:VillageMesh){
  const {box,branch,crown}=m;
  const wood='#71412D',rope='#E5B96F';
  for(let i=0;i<18;i++){
    const z=23.6+.3*i;
    box(pier.x,-.1,z,i<7?3:9,.16,.289,['#B67140','#D78E52','#C17E4A'][i%3]);
  }
  for(const side of [-1,1]){
    for(const [d,z] of [[1.46,23.6],[1.46,25.7],[4.35,25.7],[4.35,28.65]]){
      const x=pier.x+side*d;
      box(x,-1.24,z,.24,2.12,.24,wood,rope);
      for(let j=0;j<3;j++)box(x,.52+j*.069,z,.26,.047,.26,rope);
    }
    const edge=pier.x+side*1.46;
    branch([edge,.6,23.6],[edge,.41,24.65],.04,.04,rope);
    branch([edge,.41,24.65],[edge,.6,25.7],.04,.04,rope);
    box(edge,.87,23.6,.39,.5,.39,'#FFCA56');
    box(edge,1.37,23.6,.52,.1,.52,wood);
    const x=pier.x+side*3.6;
    box(x,.06,26.3,.68,.52,.66,wood);
    for(let i=0;i<4;i++)box(x,.1+i*.13,26.3,.7,.09,.68,'#DA985C');
    for(let i=0;i<3;i++)crown(x-.2+i*.2,.62,26.3,.14,'#80B7B7');
  }
  for(const {x,z} of fishers.slice(0,2)){
    branch([x+.22,.72,z+.2],[x+.52,2.29,z+1.65],.042,.018,wood);
    branch([x+.52,2.29,z+1.65],[x+.6,-.85,z+2],.008,.008,'#FFF3E0');
    crown(x+.6,-.855,z+2,.1,'#FF5839');
  }
  // Bamboo hoop, ribs and a tapered woven basket at the wader's hands.
  const pt=(i:number,t:number):V=>[85.74+(.65-.47*t)*Math.cos(i*Math.PI/10),-.67-.61*t,27+(.48-.33*t)*Math.sin(i*Math.PI/10)];
  for(let i=0;i<20;i++){
    branch(pt(i,0),pt(i,1),.014,.014,wood);
    for(let k=0;k<5;k++)branch(pt(i,k/5),pt(i+1,k/5),k?.009:.035,k?.009:.035,rope);
  }
}
