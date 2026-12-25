import type { ExpoWebGLRenderingContext as GL } from 'expo-gl';
import type { Look } from '@/src/character/catalog';
import { athlete, program } from '@/src/components/sports/athletes';
import { courtyard } from './scenery';
import { gatherings, tableTurn, type Gathering } from './gatherings';
import { movingPiece, surfaceHeight } from './tabletop';
import { floorHeight, project, focal, pitch } from './terrain';

type Position = {x:number;y:number;z:number};
export type Figure = Position & {name:string; yaw:number; stride:number; host:boolean};
export type Leaf = Position & {angle:number;scale:number};
const vertex = `
attribute vec3 pos, normal, pigment;
attribute float joint;
uniform vec3 camera, origin;
uniform float orbit;
uniform vec4 tablePose; // participating, seated, reaching, celebrating
uniform float aspect, sizing, yaw, stride, material;
varying vec3 world;
varying vec3 col;
varying float distanceFog;
mat2 rotate(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
 vec3 p=pos,n=normal;
 if(joint!=0. && joint!=10.){
   float side=sign(joint);
   bool arm=abs(joint)>3.;
   float hip=arm?2.96:1.65;
   float knee=arm?2.31:.95;
   float bend=(arm?-.38:.83)*max(0.,side*stride)*(1.-smoothstep(knee-.15,knee+.13,p.y));
   if(tablePose.x>.5){
     bend=arm ? -.58-tablePose.z*.26 : 1.32*tablePose.y;
   }
   p.yz=rotate(bend)*(p.yz-vec2(knee,0.))+vec2(knee,0.);
   float swing=(arm?.46:-.61)*side*stride;
   if(tablePose.x>.5){
     swing=arm ? -.26-(side>0.?tablePose.z:.15)*.84 : -1.32*tablePose.y;
   }
   p.yz=rotate(swing)*(p.yz-vec2(hip,0.))+vec2(hip,0.);
   n.yz=rotate(swing+bend)*n.yz;
   if(arm && tablePose.w>0.){
     vec2 shoulder=vec2(joint-side*3.,hip);
     float lift=side*tablePose.w*2.23;
     p.xy=rotate(lift)*(p.xy-shoulder)+shoulder;n.xy=rotate(lift)*n.xy;
   }
 }
 if(tablePose.x>.5 && (joint==0. || joint==10. || abs(joint)>3.)){
   float lean=.11+.2*tablePose.z-.14*tablePose.w;
   p.yz=rotate(lean)*(p.yz-vec2(1.65,0.))+vec2(1.65,0.);
   n.yz=rotate(lean)*n.yz;
 }
 p.xz=rotate(-yaw)*p.xz; n.xz=rotate(-yaw)*n.xz;
 world=p*sizing+origin;
 vec3 q=world-camera; q.xz=rotate(orbit)*q.xz;
 float depth=-q.z*cos(${pitch})-q.y*sin(${pitch});
 float vy=q.y*cos(${pitch})-q.z*sin(${pitch});
 gl_Position=vec4(q.x*${focal}/aspect,vy*${focal},depth*1.002-.20,depth);
 float sun=max(dot(normalize(n),normalize(vec3(-.48,.88,.44))),0.);
 col=pigment*(.75+.31*sun);
 if(material>0.5)col=material>1.5?vec3(.98,.79,.30):vec3(.50,.43,.32);
 distanceFog=smoothstep(21.,82.,depth)*.37;
}`;
const fragment=`precision mediump float;
varying vec3 world;
varying vec3 col;
varying float distanceFog;
uniform float surfaceDetail;
float hash(vec2 p){return fract(sin(mod(dot(p,vec2(17.17,41.73)),6.28318))*1437.54);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
void main(){
 vec2 uv=world.xz+vec2(world.y*.7,world.y*.4);
 float detail=.90+.13*noise(uv*2.)+.07*noise(uv*27.);
 float shade=1.-.24*exp(-.13*dot(uv-vec2(-4.1,2.),uv-vec2(-4.1,2.)));
 vec3 surface=col*mix(1.,detail*shade,surfaceDetail);
 if(surfaceDetail>.5 && world.z< -46. && world.y>5.){
   // Broken snow gullies follow the mountain faces down to the rock band.
   float ribs=noise(vec2(world.x*1.45+world.y*.34,world.y*.22));
   float snow=smoothstep(.51,.73,ribs+.08*noise(world.xy*3.))*smoothstep(6.,14.,world.y);
   surface=mix(surface,vec3(.96,.97,1.),snow*.79);
 }
 gl_FragColor=vec4(mix(surface,vec3(.70,.82,.87),distanceFog),1.);
}`;

// Match the leg rotations in the vertex shader. At least one sole stays on the
// support surface throughout the stride, including when that surface is a porch.
function soleOffset(stride: number) {
  let lowest = Infinity;
  for (const side of [-1,1]) {
    const bend=.83*Math.max(0,side*stride), swing=-.61*side*stride;
    for (const tip of [-.258,.496]) {
      const y=.95+Math.cos(bend)*(.026-.95)-Math.sin(bend)*tip;
      const z=Math.sin(bend)*(.026-.95)+Math.cos(bend)*tip;
      lowest=Math.min(lowest,1.65+Math.cos(swing)*(y-1.65)-Math.sin(swing)*z);
    }
  }
  return -.36*lowest;
}

export function stageRenderer(gl:GL, spectators:Look[]) {
  const shader=program(gl,vertex,fragment);
  const bind=[shader.attr('pos',3,11,0),shader.attr('normal',3,11,3),shader.attr('pigment',3,11,6),shader.attr('joint',1,11,10)];
  const uniform=Object.fromEntries(['orbit','tablePose','surfaceDetail','camera','origin','aspect','sizing','yaw','stride','material'].map(key=>[key,shader.loc(key)]));
  function upload(data:Float32Array){
    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    return {buffer,count:data.length/11};
  }
  const land=upload(courtyard());
  function disk(leaf:boolean){
    const vertices:number[]=[];
    const count=leaf?6:22;
    for(let i=0;i<count;i++){
      for(const a of [-1,i,i+1]){
        const angle=2*Math.PI*a/count;
        const x=a<0?0:Math.cos(angle),z=a<0?0:Math.sin(angle);
        vertices.push(x*(leaf?.4:1),leaf?.72*z:0,z*(leaf?.5:1),0,1,0,.79,.71,.24,0,0);
      }
    }
    return upload(new Float32Array(vertices));
  }
  const shadow=disk(false),leaf=disk(true);
  const models=new Map<string,ReturnType<typeof athlete>>();
  function place(p:Position,size:number,angle=0,walk=0,material=0){
    gl.uniform3f(uniform.origin,p.x,p.y,p.z);gl.uniform1f(uniform.sizing,size);
    gl.uniform1f(uniform.yaw,angle);gl.uniform1f(uniform.stride,walk);gl.uniform1f(uniform.material,material);
  }
  function mesh(buffer:WebGLBuffer|null){gl.bindBuffer(gl.ARRAY_BUFFER,buffer); for(const attr of bind)attr();}
  const pieces=gatherings.map(t=>upload(movingPiece(t)));
  let builtAudienceModel=false;
  const audience=new Map<number,ReturnType<typeof athlete>>();
  function playAt(t:Gathering,index:number,clock:number){
    const {actor,turn,progress,reach,cheer}=tableTurn(t,clock);
    const active=t.seats[actor], top=surfaceHeight(t);
    const direction=turn%2===0?progress:1-progress;
    let dx=(direction-.5)*.32,dz=-.08,lift=Math.sin(Math.PI*progress)*.065;
    if(t.card || t.standing){
      dx=(active.x-t.x)*(.49-progress*.5);
      dz=(active.z-t.z)*(.49-progress*(t.standing?.96:.5));
      lift=t.card?Math.sin(Math.PI*progress)*.13:0;
    }else if(t.slug==='baghchal'){
      dx=(direction-1)*.28;dz=0;
    }else if(t.slug==='ludo'){
      dx=(direction*3-3)*.087;dz=.087;
    }
    const piece=pieces[index];
    mesh(piece.buffer);place({x:t.x+dx,y:top+.03+lift,z:t.z+dz},1);
    gl.drawArrays(gl.TRIANGLES,0,piece.count);
    for(const [i,seat] of t.seats.entries()){
      let model=audience.get(seat.model);
      if(!model){
        if(builtAudienceModel)continue;
        model=athlete(gl,spectators[seat.model],true);
        audience.set(seat.model,model);
        builtAudienceModel=true;
      }
      const ground=floorHeight(seat.x,seat.z);
      const seated=t.standing?0:1;
      mesh(shadow.buffer);place({x:seat.x,y:ground+.012,z:seat.z},.34,0,0,1);
      gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,0,shadow.count);gl.depthMask(true);
      gl.uniform4f(uniform.tablePose,1,seated,i===actor?reach:.08,cheer*(i===actor?1:.40));
      mesh(model.buffer);
      place({x:seat.x,y:ground-seated*.19,z:seat.z},.36,seat.yaw);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,model.elements);
      gl.drawElements(gl.TRIANGLES,model.count,gl.UNSIGNED_SHORT,0);
    }
    gl.uniform4f(uniform.tablePose,0,0,0,0);
  }
  return {
    draw(camera:Position & {angle:number},figures:Figure[],looks:Record<string,Look>,leaves:Leaf[],clock:number){
      const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
      gl.viewport(0,0,w,h);gl.clearColor(.58,.81,.91,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);gl.useProgram(shader.pr);gl.uniform3f(uniform.camera,camera.x,camera.y,camera.z);
      gl.uniform1f(uniform.aspect,w/h);
      gl.uniform1f(uniform.orbit,camera.angle);gl.uniform1f(uniform.surfaceDetail,1);
      mesh(land.buffer);place({x:0,y:0,z:0},1);gl.drawArrays(gl.TRIANGLES,0,land.count);
      gl.uniform1f(uniform.surfaceDetail,0);
      for(const p of figures){
        let model=models.get(p.name);
        if(!model){model=athlete(gl,looks[p.name],true);models.set(p.name,model);}
        mesh(shadow.buffer);place({...p,y:p.y+.018},p.host?.58:.39,0,0,p.host?2:1);
        gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,0,shadow.count);gl.depthMask(true);
        mesh(model.buffer);place({...p,y:p.y+soleOffset(p.stride)},.36,p.yaw,p.stride);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,model.elements);gl.drawElements(gl.TRIANGLES,model.count,gl.UNSIGNED_SHORT,0);
      }
      // Only nearby tables in view need posed, high-detail character meshes.
      builtAudienceModel=false;
      const viewer=figures[0];
      for(const [index,table] of gatherings.entries()){
        if(Math.hypot(viewer.x-table.x,viewer.z-table.z)>23)continue;
        const screen=project(table,surfaceHeight(table),camera,w/h);
        if(screen.depth>1 && screen.x>-.15 && screen.x<1.15 && screen.y>-.2 && screen.y<1.2)
          playAt(table,index,clock);
      }
      mesh(leaf.buffer);
      for(const p of leaves){place(p,p.scale,p.angle);gl.drawArrays(gl.TRIANGLES,0,leaf.count);}
      gl.endFrameEXP?.();
    },
    dispose(){
      for(const model of [...models.values(),...audience.values()]){gl.deleteBuffer(model.buffer);gl.deleteBuffer(model.elements);}
      for(const part of [land,shadow,leaf,...pieces])gl.deleteBuffer(part.buffer);
      gl.deleteProgram(shader.pr);
    }
  };
}
