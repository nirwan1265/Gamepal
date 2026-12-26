export type V = [number,number,number];
const tau=2*Math.PI;
export function villageMesh(lightweight=false) {
  const data:number[]=[];
  const colors=new Map<string,number[]>();
  function tri(a:V,b:V,c:V,color:string) {
    const u=b.map((v,i)=>v-a[i]),v=c.map((n,i)=>n-a[i]);
    const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const len=Math.hypot(...normal)||1;
    let rgb=colors.get(color);
    if(!rgb){rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255);colors.set(color,rgb);}
    for(const p of [a,b,c])data.push(...p,...normal.map(n=>n/len),...rgb,0,0);
  }
  function quad(a:V,b:V,c:V,d:V,color:string){tri(a,b,c,color);tri(a,c,d,color);}
  function box(x:number,y:number,z:number,w:number,h:number,d:number,color:string,top=color){
    const l=x-w/2,r=x+w/2,n=z+d/2,f=z-d/2,t=y+h;
    quad([l,y,n],[r,y,n],[r,t,n],[l,t,n],color);
    quad([r,y,f],[l,y,f],[l,t,f],[r,t,f],color);
    quad([l,y,f],[l,y,n],[l,t,n],[l,t,f],color);
    quad([r,y,n],[r,y,f],[r,t,f],[r,t,n],color);
    quad([l,t,n],[r,t,n],[r,t,f],[l,t,f],top);
  }
  function branch(a:V,b:V,r:number,s:number,color:string){
    // Orthogonal cross sections allow the limbs to fork in any direction.
    const dir=b.map((v,i)=>v-a[i]),len=Math.hypot(...dir),axis=dir.map(n=>n/len);
    // A horizontal biyo can lie exactly along Z. Use a different reference
    // axis there so its cross section never collapses to a line.
    const u=Math.abs(axis[2])>.9999?[axis[2],0,-axis[0]]:[axis[1],-axis[0],0],ul=Math.hypot(...u)||1;for(let i=0;i<3;i++)u[i]/=ul;
    const v=[axis[1]*u[2]-axis[2]*u[1],axis[2]*u[0]-axis[0]*u[2],axis[0]*u[1]-axis[1]*u[0]];
    const pt=(p:V,rad:number,i:number)=>p.map((n,j)=>n+rad*(Math.cos(i*tau/9)*u[j]+Math.sin(i*tau/9)*v[j])) as V;
    for(let i=0;i<9;i++)quad(pt(a,r,i),pt(a,r,i+1),pt(b,s,i+1),pt(b,s,i),color);
  }
  function crown(x:number,y:number,z:number,r:number,col:string){
    const rows=lightweight?3:5,segments=lightweight?6:9;
    const vertex=(j:number,i:number):V=>{
      const lat=(j/rows-.5)*Math.PI,a=(i+(j%2)*.45)*tau/segments;
      const radius=r*(1+.07*Math.sin(3*a+j));
      return [x+radius*Math.cos(lat)*Math.sin(a),y+r*.74*Math.sin(lat),z+radius*Math.cos(lat)*Math.cos(a)];
    };
    for(let j=0;j<rows;j++)for(let i=0;i<segments;i++)quad(vertex(j,i),vertex(j,i+1),vertex(j+1,i+1),vertex(j+1,i),col);
  }
  return {box,branch,crown,tri,quad,get length(){return data.length;},vertices:()=>new Float32Array(data)};
}
export type VillageMesh = ReturnType<typeof villageMesh>;
