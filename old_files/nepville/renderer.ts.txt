import type { ExpoWebGLRenderingContext as GL } from 'expo-gl';
import type { Look } from '../character/catalog';
import { withMoves, type Steps } from '../character/moves';
import { athlete, program } from '../components/sports/athletes';
import { vertex } from '../lounge/worldVertex';
import { animalMesh } from '../lounge/livestock';
import { villageMesh } from '../lounge/mesh';
import type { Farm } from './farm';
import { animalAt, growth, plots, trees, stock, type Camera, type Point } from './plot';
import { cropMesh, orchardTree } from './plants';
import { fieldMesh, valleyMesh, yardMesh } from './valley';

import {sites,layout,requiredLevel,level} from './land';
import {busMesh} from '../lounge/market';
const fragment=`
precision highp float;
varying vec3 world;
varying vec3 col;
varying float distanceFog;
uniform float shadowPlane, surface;
float hash(vec2 p){
 vec3 v=fract(vec3(p.xyx)*.1031);
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float noise(vec2 p){
 vec2 a=floor(p),b=fract(p);
 b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),
   mix(hash(a+vec2(0,1)),hash(a+vec2(1,1)),b.x),b.y);
}
void main(){
 if(shadowPlane>0.){gl_FragColor=vec4(.11,.075,.11,.29);return;}
 vec3 c=col;
 if(surface>0.){
   vec2 uv=world.xz+world.y*vec2(.94,.51);
   float variation=.6*noise(uv*1.3)+.4*noise(uv*29.);
   if(surface>1.5){
     c*=.82+.38*variation;
   }else{
     c*=.91+.19*variation;
     if(world.y==0.)c*=.83+.28*noise(uv*.46);
   }
 }
 c=mix(c,vec3(.78,.89,1.),min(.88,distanceFog*1.55));
 if(surface<0.){gl_FragColor=vec4(surface < -1.5?vec3(.95,.16,.12):c,.56);return;} gl_FragColor=vec4(c,1.);
}`;

type Player=Point & Steps & {yaw:number;work:number};
function effectMesh(){
  const m=villageMesh(true);
  m.crown(0,0,0,.04,'#ffda69');
  return m.vertices();
}

export function farmRenderer(gl:GL,look:Look){
  const shader=program(gl,'#define FARM\n'+vertex,fragment);
  const attrs=[shader.attr('pos',3,11,0),shader.attr('normal',3,11,3),shader.attr('pigment',3,11,6),shader.attr('joint',1,11,10)];
  const u=Object.fromEntries(['camera','aspect','orbit','tilt','origin','yaw','sizing','stride','body','motion','tending',
    'shadowPlane','surface','breeze','emerging'].map(k=>[k,shader.loc(k)]));
  const player=athlete(gl,look,true);
  function upload(data:Float32Array){
    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    return {buffer,count:data.length/11};
  }
  type Part=ReturnType<typeof upload>;
  const valley=upload(valleyMesh()),bus=upload(busMesh()),spark=upload(effectMesh());
  const parts=new Map<string,Part>();
  // Keep only the models in the current layout. Identical crops share one VBO.
  const used=new Set<string>();
  const shoots=new Map<number,{stage:number;start:number}>();
  function model(key:string,build:()=>Float32Array){
    used.add(key);
    if(!parts.has(key))parts.set(key,upload(build()));
    return parts.get(key)!;
  }
  function draw(part:Part,x=0,y=0,z=0,scale=1,yaw=0,stride=0,shadow=0){
    gl.bindBuffer(gl.ARRAY_BUFFER,part.buffer);
    for(const bind of attrs)bind();
    gl.uniform3f(u.origin,x,y,z);
    gl.uniform1f(u.sizing,scale);
    gl.uniform1f(u.yaw,yaw);
    gl.uniform1f(u.stride,stride);
    function paint(){
      if(part===player){
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,player.elements);
        gl.drawElements(gl.TRIANGLES,part.count,gl.UNSIGNED_SHORT,0);
      }else gl.drawArrays(gl.TRIANGLES,0,part.count);
    }
    if(shadow){
      gl.uniform1f(u.shadowPlane,shadow);
      gl.enable(gl.BLEND);
      paint();
      gl.disable(gl.BLEND);
      gl.uniform1f(u.shadowPlane,0);
    }
    paint();
  }
  return {
    draw(cam:Camera,farmer:Player,data:Farm,now:number,t:number,burst?:Point & {age:number},preview?:number){
      used.clear();
      const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
      gl.viewport(0,0,w,h);
      gl.clearColor(.54,.81,.97,1);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(shader.pr);
      gl.uniform3f(u.camera,cam.x,cam.y,cam.z);
      gl.uniform1f(u.tilt,cam.tilt);
      gl.uniform1f(u.orbit,cam.angle);
      gl.uniform1f(u.aspect,w/h);
      gl.uniform1f(u.surface,1);
      draw(valley);
      draw(model('yard'+(data.fence??0)+'-'+(data.barnLevel??1),()=>yardMesh(data.fence,data.barnLevel)),0,0,0,1,0,0,.018);
      const phase=t===0?7:t%38;
      const angle=Math.PI*Math.max(0,Math.min(1,(phase-14)/4));
      const x=-33+1.4*Math.cos(angle);
      const z=phase<5?-23+26*phase/5:phase<11?3:phase<14?3+(phase-11)*2:phase<18?9+1.4*Math.sin(angle):9-(phase-18)*3;
      if(phase<30)draw(bus,x,.035,z,.73,Math.PI/2+angle);
      gl.uniform1f(u.surface,2);
      const locations=layout(data);
      const soil=model('soil',()=>fieldMesh(1,[{x:0,z:0}]));
      for(const id of locations)draw(soil,sites[id].x,0,sites[id].z,.525);
      if(preview!==undefined){
        const p=sites[preview];
        gl.enable(gl.BLEND);gl.depthMask(false);
        gl.uniform1f(u.surface,locations.includes(preview)||requiredLevel(p)>level(data.xp)?-2:-1);
        draw(soil,p.x,.13,p.z,.525);
        gl.depthMask(true);gl.disable(gl.BLEND);
      }
      gl.uniform1f(u.surface,0);
      gl.uniform1f(u.breeze,t);
      data.beds.forEach((p,i)=>{
        if(!p){shoots.delete(i);return;}
        const stage=growth(p,now), {x,z}=sites[locations[i]];
        const part=model('crop'+p.id+'-'+stage,()=>cropMesh(p.id,stage));
        const previous=shoots.get(i);
        if(previous&&previous.stage!==stage)shoots.set(i,{stage,start:t});
        if(!previous)shoots.set(i,{stage,start:t-1});
        const age=t-shoots.get(i)!.start;
        const startSize=stage===1?.08:stage===2?.34:.75;
        gl.uniform1f(u.emerging,t>0&&age<.85?1-(1-startSize)*(1-age/.85)**3:1);
        draw(part,x,.05,z,.525,i%2*Math.PI,0,.157);
      });
      gl.uniform1f(u.emerging,0);
      trees.forEach(({x,z},i)=>{
        const p=data.yard[i];
        if(!p)return;
        const ripe=now>=p.readyAt;
        const part=model('tree'+i+ripe,()=>orchardTree(i,ripe));
        // Don't hide the player behind a tree when orbiting.
        const dx=x-cam.x,dz=z-cam.z;
        if(Math.hypot(dx,dz)>4 || Math.abs(dx*Math.cos(cam.angle)-dz*Math.sin(cam.angle))>1.9)
          draw(part,x,0,z,1,0,0,.018);
      });
      gl.uniform1f(u.breeze,0);
      stock.forEach((kind,i)=>{
        if(!data.yard[i+4])return;
        const a=animalAt(i,t);
        draw(model(kind,()=>animalMesh(kind)),a.x,0,a.z,[1.32,1,.73,1.06][i],a.yaw,a.stride,.018);
      });
      if(burst&&burst.age<.6){
        const f=burst.age/.6;
        for(let j=0;j<15;j++){
          const a=j*2.4,r=.23+.68*f;
          draw(spark,burst.x+r*Math.sin(a),.16+(2+j%4)*f*(1-f),burst.z+r*Math.cos(a),1.6*(1-f));
        }
      }
      gl.uniform1f(u.tending,farmer.work);
      if(t===0||t>=5)withMoves(gl,u,farmer,t,()=>draw(player,farmer.x,0,farmer.z,.36,farmer.yaw,farmer.stride,.018));
      gl.uniform1f(u.tending,0);
      for(const [key,part] of parts)if(!used.has(key)){gl.deleteBuffer(part.buffer);parts.delete(key);}
      gl.endFrameEXP?.();
    },
    dispose(){
      for(const part of [player,valley,bus,spark,...parts.values()])gl.deleteBuffer(part.buffer);
      gl.deleteBuffer(player.elements);
      gl.deleteProgram(shader.pr);
    },
  };
}
