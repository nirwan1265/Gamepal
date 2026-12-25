import { animalState, motionMesh, residents } from './ambient';
import { busMesh } from './riverside';
import { busAt, patrol, weather, type Gesture } from './life';
import { crowdSize } from './sportsCircles';
import type { ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { officers, station } from './station';
import { presets } from '@/src/character/catalog';
import type { CastLook } from '@/src/character/model';
import type { Look } from '@/src/character/catalog';
import { athlete, program } from '@/src/components/sports/athletes';
import { courtyard } from './scenery';
import { gatherings, tableTurn, type Gathering } from './gatherings';
import { circles, paddlePosition, type Circle, type Rally } from './sportsCircles';
import { rallyBall, rallyPaddle } from './sportsProps';
import { movingPiece, surfaceHeight } from './tabletop';
import { babaName, babaSeat, floorHeight, project, focal, pitch } from './terrain';

type Position = {x:number;y:number;z:number};
export type Figure = Position & {name:string; yaw:number; stride:number; host:boolean;gesture?:Gesture};
export type Leaf = Position & {angle:number;scale:number};
const vertex = `
attribute vec3 pos, normal, pigment;
attribute float joint;
uniform vec3 camera, origin;
uniform vec4 motion; // palms, wave, salute, dance
uniform vec3 sportPose; // football kick, forearm pass, paddle swing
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
   if(arm && sportPose.y>0.)bend-=.32*sportPose.y;
   if(arm && side>0. && sportPose.z>0.)bend-=.72*sportPose.z;
   p.yz=rotate(bend)*(p.yz-vec2(knee,0.))+vec2(knee,0.);
   float swing=(arm?.46:-.61)*side*stride;
   if(tablePose.x>.5){
     swing=arm ? -.26-(side>0.?tablePose.z:.15)*.84 : -1.32*tablePose.y;
   }
   if(!arm && side>0.)swing-=.97*sportPose.x;
   if(arm)swing-=1.23*sportPose.y+(side>0.?.88*sportPose.z:0.);
   p.yz=rotate(swing)*(p.yz-vec2(hip,0.))+vec2(hip,0.);
   n.yz=rotate(swing+bend)*n.yz;
   if(arm){
     float grip=clamp((hip-pos.y)/1.48,0.,1.);
     if(motion.x>0.){
       p.x=mix(p.x,side*.095,motion.x*grip);
       p.z+=grip*.59;
       p.y+=grip*grip*1.19;
     }
     if(side>0. && motion.y!=0.){
       vec2 pivot=vec2(joint-3.,hip);
       p.xy=rotate(motion.y)*(p.xy-pivot)+pivot;
     }
     if(side>0. && motion.z>0.){
       float wrist=clamp((2.35-pos.y)/.82,0.,1.);
       p.x+=.4*grip-.62*wrist;
       p.y+=2.14*wrist;
       p.z+=.68*grip;
     }
   }
   if(arm)p.x-=side*.39*sportPose.y*clamp((hip-pos.y)/1.35,0.,1.);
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
 p.xy=rotate(motion.w)*p.xy;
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
uniform vec4 sky;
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
 float day=sky.x,dusk=sky.y,rain=sky.z,clock=sky.w;
 if(world.z>24. && world.z<32. && world.y<-.86 && surfaceDetail>.5){
   float current=noise(vec2(world.x*.65-clock*.83,world.z*6.));
   surface+=vec3(.19,.32,.31)*smoothstep(.49,.83,current);
 }
 if(rain>0. && abs(world.y)<.03){
   float puddle=smoothstep(.57,.71,noise(world.xz*.78));
   surface=mix(surface,vec3(.36,.54,.61)+.06*sin(length(fract(world.xz)-.5)*35.-clock*8.),rain*puddle*.83);
 }
 vec3 tint=mix(vec3(.28,.36,.58),vec3(1.),day)+dusk*vec3(.32,.07,-.11);
 bool lit=surfaceDetail>.5 && world.y>.85 && ((col.r<.29 && col.b>col.r*1.11 && col.b<.51 && col.g>.13) ||
   (col.r>.71 && col.g>.68 && col.b<.69 && world.y>3.24 && world.y<3.72));
 surface*=tint*(1.-rain*.21);
 if(lit)surface=mix(surface,vec3(1.,.71,.31),.91*(1.-day));
 gl_FragColor=vec4(mix(surface,vec3(.70,.82,.87)*tint,distanceFog),1.);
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
  const uniforms:CastLook[]=officers.map(({stick},i)=>({
    ...presets[0].look, frame:'Male', build:'Regular', height:170,
    face: (['Oval','Square','Round','Angular','Long'] as const)[i],
    hair:'Buzz', hat:stick?'Beret':'Captain', earrings:'None', lashes:'Natural',
    beard:i===2?'Moustache':'None', skin:['#c47e4f','#e6a878','#aa653e','#d79260','#be7442'][i],
    fabric:'#4899ef',trim:'#192d55',lipstick:'Natural',police:{stick},
  }));
  const shader=program(gl,vertex,fragment);
  const bind=[shader.attr('pos',3,11,0),shader.attr('normal',3,11,3),shader.attr('pigment',3,11,6),shader.attr('joint',1,11,10)];
  const uniform=Object.fromEntries(['orbit','sky','motion','sportPose','tablePose','surfaceDetail','camera','origin','aspect','sizing','yaw','stride','material'].map(key=>[key,shader.loc(key)]));
  function upload(data:Float32Array){
    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    return {buffer,count:data.length/11};
  }
  const land=upload(courtyard());
  const bus=upload(busMesh()),moving=upload(new Float32Array());
  const animals=animalState();
  let previous=-1;
  function gesture(name:Gesture|undefined,t:number){
    const beat=Math.sin(t*7);
    const palms=name==='Namaste'?1:name==='Clap'?.76+.24*beat:0;
    const wave=name==='Wave'||name==='Group selfie'?2.38+.31*beat:0;
    const dance=name==='Dance'?.16*beat:name==='Laugh'?.058*Math.sin(t*14):0;
    gl.uniform4f(uniform.motion,palms,wave,name==='Salute'?1:0,dance);
    const sit=name==='Sit'||name==='Tea'||name==='Swing';
    gl.uniform4f(uniform.tablePose,sit?1:0,sit?1:0,name==='Tea'?.56:0,name==='Dance'?.55+.35*Math.cos(t*7):0);
    return sit?-.18:0;
  }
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
  const balls=circles.map(c=>upload(rallyBall(c.sport)));
  const paddle=upload(rallyPaddle());
  let builtAudienceModel=false;
  const audience=new Map<number,ReturnType<typeof athlete>>();
  const lastSeen=new Map<number,number>();
  function crowdModel(id:number,clock:number){
    lastSeen.set(id,clock);
    let model=audience.get(id);
    if(!model && !builtAudienceModel){
      model=athlete(gl,spectators[id],true);
      audience.set(id,model);
      builtAudienceModel=true;
    }
    return model;
  }
  function playSport(c:Circle,index:number,rally:Rally,clock:number){
    const ground=floorHeight(c.x,c.z), football=c.sport==='football', volley=c.sport==='volleyball';
    for(const [i,actor] of rally.players.entries()){
      const x=c.x+actor.x,z=c.z+actor.z;
      mesh(shadow.buffer);place({x,y:ground+.014,z},.34,0,0,1);
      gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,0,shadow.count);gl.depthMask(true);
      const model=crowdModel(c.first+i,clock);
      if(!model)continue;
      gl.uniform3f(uniform.sportPose,football?actor.touch:0,volley?.12+.88*actor.touch:0,!football&&!volley?.53+.47*actor.touch:0);
      mesh(model.buffer);place({x,y:ground+soleOffset(actor.stride),z},.36,actor.yaw,actor.stride);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,model.elements);
      gl.drawElements(gl.TRIANGLES,model.count,gl.UNSIGNED_SHORT,0);
      gl.uniform3f(uniform.sportPose,0,0,0);
      if(c.sport==='table-tennis'){
        const grip=paddlePosition(actor);
        mesh(paddle.buffer);place({x:c.x+grip.x,y:ground+grip.y,z:c.z+grip.z},1,actor.yaw+.5-actor.touch);
        gl.drawArrays(gl.TRIANGLES,0,paddle.count);
      }
    }
    const {ball}=rally;
    const radius=football?.14:volley?.15:.058;
    const x=c.x+ball.x,z=c.z+ball.z;
    mesh(shadow.buffer);place({x,y:ground+.015,z},radius*.85,0,0,1);
    gl.drawArrays(gl.TRIANGLES,0,shadow.count);
    mesh(balls[index].buffer);
    place({x,y:ground+ball.y,z},radius,clock*(football?8:2));
    gl.drawArrays(gl.TRIANGLES,0,balls[index].count);
  }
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
      const model=crowdModel(seat.model,clock);
      if(!model)continue;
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
    draw(camera:Position & {angle:number},figures:Figure[],looks:Record<string,Look>,leaves:Leaf[],clock:number,rallies:Rally[]){
      const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
      const {day,dusk,rain}=weather(clock);
      const dt=Math.min(.08,clock-previous);
      gl.viewport(0,0,w,h);
      gl.clearColor(.05+.53*day+.39*dusk,.09+.72*day-.17*rain,.21+.70*day-.21*dusk-.18*rain,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);gl.useProgram(shader.pr);gl.uniform3f(uniform.camera,camera.x,camera.y,camera.z);
      gl.uniform1f(uniform.aspect,w/h);
      gl.uniform4f(uniform.sky,day,dusk,rain,clock);
      gesture(undefined,clock);
      gl.uniform1f(uniform.orbit,camera.angle);gl.uniform1f(uniform.surfaceDetail,1);
      mesh(land.buffer);place({x:0,y:0,z:0},1);gl.drawArrays(gl.TRIANGLES,0,land.count);
      gl.uniform1f(uniform.surfaceDetail,0);
      const viewer=figures[0], ride=busAt(clock);
      mesh(bus.buffer);place({...ride,y:0},1);gl.drawArrays(gl.TRIANGLES,0,bus.count);
      mesh(moving.buffer);
      if(dt>=1/30){
        const data=motionMesh(clock,dt,viewer,animals,rain,viewer.gesture==='Tea');
        gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
        moving.count=data.length/11;
        previous=clock;
      }
      place({x:0,y:0,z:0},1);gl.drawArrays(gl.TRIANGLES,0,moving.count);
      for(const p of figures){
        let model=models.get(p.name);
        if(!model){model=athlete(gl,looks[p.name],true);models.set(p.name,model);}
        mesh(shadow.buffer);place({...p,y:p.y+.018},p.host?.58:.39,0,0,p.host?2:1);
        gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,0,shadow.count);gl.depthMask(true);
        const pose=gesture(p.gesture,clock);
        const seated=p.gesture==='Swing'||p.gesture==='Tea'||p.gesture==='Sit';
        mesh(model.buffer);place({...p,y:p.y+(seated?-.52:pose+soleOffset(p.stride))},.36,p.yaw,p.stride);

        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,model.elements);gl.drawElements(gl.TRIANGLES,model.count,gl.UNSIGNED_SHORT,0);
      }
      gesture(undefined,clock);
      if(Math.hypot(figures[0].x-babaSeat.x,figures[0].z-babaSeat.z)<24){
        let baba=models.get(babaName);
        if(!baba){baba=athlete(gl,looks[babaName],true,undefined,undefined,true);models.set(babaName,baba);}
        const y=floorHeight(babaSeat.x,babaSeat.z);
        mesh(shadow.buffer);place({...babaSeat,y:y+.01},.39,0,0,1);gl.drawArrays(gl.TRIANGLES,0,shadow.count);
        mesh(baba.buffer);place({...babaSeat,y:y-1.16*.39},.39,.36);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,baba.elements);gl.drawElements(gl.TRIANGLES,baba.count,gl.UNSIGNED_SHORT,0);
      }
      // Only nearby tables in view need posed, high-detail character meshes.
      builtAudienceModel=false;
      for(const person of residents(clock,rain)){
        if(Math.hypot(viewer.x-person.x,viewer.z-person.z)>20)continue;
        const model=crowdModel(crowdSize+person.slot,clock);
        if(!model)continue;
        const lift=gesture(person.gesture,clock);
        mesh(model.buffer);
        place({...person,y:person.y+(person.gesture==='Sit'?-.34:person.gesture==='Tea'?0:lift)},person.size,person.yaw,person.stride);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,model.elements);
        gl.drawElements(gl.TRIANGLES,model.count,gl.UNSIGNED_SHORT,0);
      }
      gesture(undefined,clock);
      const guard=patrol(clock);
      if(Math.hypot(viewer.x-station.x,viewer.z-station.z)<36 || Math.hypot(viewer.x-guard.x,viewer.z-guard.z)<20){
        for(const [i,home] of officers.entries()){
          const officer=i===3?guard:home;
          const stride=i===3?guard.stride:0;
          const key='officer-'+i;
          let model=models.get(key);
          if(!model){
            if(builtAudienceModel)break;
            model=athlete(gl,uniforms[i],true);
            models.set(key,model);
            builtAudienceModel=true;
          }
          mesh(shadow.buffer);place({...officer,y:.014},.37,0,0,1);
          gl.drawArrays(gl.TRIANGLES,0,shadow.count);
          const salute=Math.hypot(viewer.x-officer.x,viewer.z-officer.z)<3 && !home.stick;
          gesture(salute?'Salute':undefined,clock);
          mesh(model.buffer);place({...officer,y:soleOffset(stride)},.36,salute?Math.atan2(viewer.x-officer.x,viewer.z-officer.z):officer.yaw+.07*Math.sin(clock*.7+i),stride);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,model.elements);
          gl.drawElements(gl.TRIANGLES,model.count,gl.UNSIGNED_SHORT,0);
        }
      }
      gesture(undefined,clock);
      for(const [index,c] of circles.entries()){
        if(Math.hypot(viewer.x-c.x,viewer.z-c.z)>23)continue;
        const screen=project(c,1,camera,w/h);
        if(screen.depth>.5 && screen.x>-.25 && screen.x<1.25 && screen.y>-.25 && screen.y<1.25)
          playSport(c,index,rallies[index],clock);
      }
      for(const [index,table] of gatherings.entries()){
        if(Math.hypot(viewer.x-table.x,viewer.z-table.z)>23)continue;
        const screen=project(table,surfaceHeight(table),camera,w/h);
        if(screen.depth>1 && screen.x>-.15 && screen.x<1.15 && screen.y>-.2 && screen.y<1.2)
          playAt(table,index,clock);
      }
      // Release character geometry after leaving a street. Their outfits stay
      // in the visit roster and are restored when the player walks back.
      for(const [id,seen] of lastSeen)if(clock-seen>3){
        const model=audience.get(id);
        if(model){gl.deleteBuffer(model.buffer);gl.deleteBuffer(model.elements);audience.delete(id);}
        lastSeen.delete(id);
      }
      mesh(leaf.buffer);
      for(const p of leaves){place(p,p.scale,p.angle);gl.drawArrays(gl.TRIANGLES,0,leaf.count);}
      gl.endFrameEXP?.();
    },
    dispose(){
      for(const model of [...models.values(),...audience.values()]){gl.deleteBuffer(model.buffer);gl.deleteBuffer(model.elements);}
      for(const part of [land,bus,moving,shadow,leaf,...pieces,...balls,paddle])gl.deleteBuffer(part.buffer);
      gl.deleteProgram(shader.pr);
    }
  };
}
