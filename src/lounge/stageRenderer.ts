import { vertex } from './worldVertex';
import { landscape, farmland, upperTrail, forest, picnicMesh } from './highlandMesh';
import { farmers, lake, elevation, hillside } from './highlands';
import { animalMesh, herds, type Breed } from './livestock';
import { cycleMesh } from './cycles';
import { vehicles,type Vehicle } from './rentals';
import { fishers } from './pier';
import { farmerStart, residentCount } from './ambient';
import { laneFrame, type LaneActor } from './playLane';
import { biyoView, type Round } from './challenges';
import { laneStart, animalState, motionMesh, residents } from './ambient';
import { busMesh,lampPools } from './riverside';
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
import { babaName, babaSeat, floorHeight, project, pitch } from './terrain';

type Position = {x:number;y:number;z:number};
export type Figure = Position & {name:string; yaw:number; stride:number; host:boolean;stance?:LaneActor;horse?:Breed;lift?:number;bike?:Vehicle;travel?:number;gesture?:Gesture};
export type Leaf = Position & {angle:number;scale:number};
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
 if(surfaceDetail>1.5){
   float glow=pow(max(0.,1.-dot(col.xy,col.xy)),2.6)*(1.-sky.x)*.61;
   gl_FragColor=vec4(glow*vec3(1.,.69,.16),1.);
   return;
 }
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
 if(surfaceDetail>.5 && world.z>237. && world.y<8.09 && col.b>col.r*1.32){
   vec2 p=(world.xz-vec2(${lake.x}.0,${lake.z}.0))/vec2(${lake.rx}.0,${lake.rz}.0);
   float ripple=noise(world.xz*vec2(.94,6.)+vec2(clock*.4,clock*.85));
   surface=mix(vec3(.04,.38,.46),vec3(.46,.88,.77),smoothstep(.32,1.,length(p)));
   surface+=.16*(ripple-.42)+.27*smoothstep(.72,.96,ripple);
 }
 if(world.z>24. && world.z<32. && world.y<-.86 && surfaceDetail>.5){
   float current=noise(vec2(world.x*.65-clock*.83,world.z*6.));
   surface+=vec3(.19,.32,.31)*smoothstep(.49,.83,current);
 }
 if(world.x>53. && world.x<65. && surfaceDetail>.5 && (world.y<-.85 || (world.z<0. && col.b>.78))){
   float stream=noise(vec2(world.x*6.,world.y*1.6-world.z*.8+clock*3.));
   surface+=vec3(.32,.34,.32)*smoothstep(.43,.8,stream);
 }
 if(rain>0. && abs(world.y)<.03){
   float puddle=smoothstep(.57,.71,noise(world.xz*.78));
   surface=mix(surface,vec3(.36,.54,.61)+.06*sin(length(fract(world.xz)-.5)*35.-clock*8.),rain*puddle*.83);
 }
 vec3 tint=mix(vec3(.28,.36,.58),vec3(1.),day)+dusk*vec3(.32,.07,-.11);
 bool lit=world.x> -59. && world.z<46. && surfaceDetail>.5 && world.y>.85 && ((col.r<.29 && col.b>col.r*1.11 && col.b<.51 && col.g>.13) ||
   (col.r>.71 && col.g>.68 && col.b<.69 && world.y>3.07 && world.y<3.83));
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
  const uniform=Object.fromEntries(['grade','riding','tilt','orbit','sky','motion','sportPose','tablePose','surfaceDetail','camera','origin','aspect','sizing','yaw','stride','material'].map(key=>[key,shader.loc(key)]));
  function upload(data:Float32Array){
    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    return {buffer,count:data.length/11};
  }
  const bikes=new Map<Vehicle,ReturnType<typeof upload>>();
  const terrain=upload(landscape()),trees=upload(forest()),picnic=upload(picnicMesh());
  const districts=[{min:46,max:225,build:farmland},{min:125,max:295,build:upperTrail}]
    .map(d=>({...d,part:undefined as ReturnType<typeof upload>|undefined}));
  const livestock=new Map<Breed,ReturnType<typeof upload>>();
  const lane=upload(new Float32Array());
  const land=upload(courtyard()),lights=upload(lampPools());
  const bus=upload(busMesh()),moving=upload(new Float32Array());
  const animals=animalState();
  let previous=-1;
  function gesture(name:Gesture|undefined,t:number){
    const beat=Math.sin(t*7);
    const palms=name==='Namaste'?1:name==='Clap'?.76+.24*beat:0;
    const wave=name==='Wave'||name==='Group selfie'?2.38+.31*beat:0;
    const dance=name==='Dance'?.16*beat:name==='Laugh'?.058*Math.sin(t*14):0;
    gl.uniform4f(uniform.motion,palms,wave,name==='Salute'?1:0,dance);
    const sit=name==='Picnic'||name==='Sit'||name==='Tea'||name==='Swing';
    gl.uniform4f(uniform.tablePose,sit?1:0,sit?1:0,name==='Tea'?.56:0,name==='Dance'?.55+.35*Math.cos(t*7):0);
    return sit?-.18:0;
  }
  function disk(leaf:boolean,cycle=false){
    const vertices:number[]=[];
    const count=leaf?6:22;
    for(let i=0;i<count;i++){
      for(const a of [-1,i,i+1]){
        const angle=2*Math.PI*a/count;
        const x=a<0?0:Math.cos(angle),z=a<0?0:Math.sin(angle);
        vertices.push(x*(leaf?.4:cycle?.25:1),leaf?.72*z:0,z*(leaf?.5:cycle?.84:1),0,1,0,.79,.71,.24,0,0);
      }
    }
    return upload(new Float32Array(vertices));
  }
  const shadow=disk(false),bikeShadow=disk(false,true),leaf=disk(true);
  const models=new Map<string,ReturnType<typeof athlete>>();
  function place(p:Position,size:number,angle=0,walk=0,material=0,grounded=false){
    if(grounded && p.z>=46){
      const {x,z}=p;
      gl.uniform2f(uniform.grade,hillside(x+.5,z)-hillside(x-.5,z),hillside(x,z+.5)-hillside(x,z-.5));
    }else gl.uniform2f(uniform.grade,0,0);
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
  function drawAnimal(kind:Breed,p:Position,size:number,yaw:number,stride:number,lift=0){
    let part=livestock.get(kind);
    if(!part){part=upload(animalMesh(kind));livestock.set(kind,part);}
    mesh(bikeShadow.buffer);place({...p,y:p.y+.062},size*.98,yaw,0,1,true);
    gl.drawArrays(gl.TRIANGLES,0,bikeShadow.count);
    mesh(part.buffer);place({...p,y:p.y+lift},size,yaw,stride,0,true);
    gl.drawArrays(gl.TRIANGLES,0,part.count);
  }
  function drawLocal(model:ReturnType<typeof athlete>,person:LaneActor,step=0){
    mesh(shadow.buffer);place({...person,y:.025},.37,0,0,1);
    gl.drawArrays(gl.TRIANGLES,0,shadow.count);
    gl.uniform3f(uniform.sportPose,person.kick,0,person.arm);
    gl.uniform4f(uniform.tablePose,person.low?1:0,person.low?1:0,person.low?.45:0,person.cheer);
    mesh(model.buffer);place({...person,y:person.low?-.48:.01},.36,person.yaw,step);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,model.elements);
    gl.drawElements(gl.TRIANGLES,model.count,gl.UNSIGNED_SHORT,0);
    gl.uniform3f(uniform.sportPose,0,0,0);
    gl.uniform4f(uniform.tablePose,0,0,0,0);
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
    draw(camera:Position & {angle:number},figures:Figure[],looks:Record<string,Look>,leaves:Leaf[],clock:number,rallies:Rally[],ride:ReturnType<typeof busAt>,round?:Round,racing=false){
      const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
      const {day,dusk,rain}=weather(clock);

      const dt=Math.min(.08,clock-previous);
      gl.viewport(0,0,w,h);
      gl.clearColor(.05+.53*day+.39*dusk,.09+.72*day-.17*rain,.21+.70*day-.21*dusk-.18*rain,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);gl.useProgram(shader.pr);gl.uniform3f(uniform.camera,camera.x,camera.y,camera.z);
      const tilt=round?.game==='Dandi Biyo'
        ? biyoView.tilt+(round.range?0:.48*Math.max(0,1-round.age/.34)**2)
        : round?.game==='Guchha'?Math.PI/2:pitch;
      gl.uniform1f(uniform.tilt,tilt);
      gl.uniform1f(uniform.aspect,w/h);
      gl.uniform4f(uniform.sky,round || racing?Math.max(day,.75):day,dusk,rain,clock);
      gesture(undefined,clock);
      gl.uniform1f(uniform.orbit,camera.angle);gl.uniform1f(uniform.surfaceDetail,1);
      place({x:0,y:0,z:0},1);
      if(camera.z<175){mesh(land.buffer);gl.drawArrays(gl.TRIANGLES,0,land.count);}
      mesh(terrain.buffer);gl.drawArrays(gl.TRIANGLES,0,terrain.count);
      mesh(trees.buffer);gl.drawArrays(gl.TRIANGLES,0,trees.count);
      for(const d of districts){
        if(camera.z<d.min-85 || camera.z>d.max+85)continue;
        d.part??=upload(d.build());
        mesh(d.part.buffer);gl.drawArrays(gl.TRIANGLES,0,d.part.count);
      }
      if(day<1&&!round){
        gl.uniform1f(uniform.surfaceDetail,2);
        gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);
        mesh(lights.buffer);place({x:0,y:0,z:0},1,0,0,3);
        gl.drawArrays(gl.TRIANGLES,0,lights.count);
        gl.depthMask(true);gl.disable(gl.BLEND);
      }
      gl.uniform1f(uniform.surfaceDetail,0);
      const viewer=figures[0];
      if(ride.visible){mesh(bus.buffer);place({...ride,y:0},1);gl.drawArrays(gl.TRIANGLES,0,bus.count);}
      mesh(moving.buffer);
      if(dt>=1/30){
        const data=motionMesh(clock,dt,viewer,animals,rain,viewer.gesture==='Tea',ride);
        gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
        moving.count=data.length/11;
        previous=clock;
      }
      place({x:0,y:0,z:0},1);gl.drawArrays(gl.TRIANGLES,0,moving.count);
      if(round || (viewer.x < 2 && viewer.z<20 && viewer.z> -16)){
        const scene=laneFrame(viewer,clock,round);
        mesh(lane.buffer);
        gl.bufferData(gl.ARRAY_BUFFER,scene.data,gl.DYNAMIC_DRAW);
        place({x:0,y:0,z:0},1);
        gl.drawArrays(gl.TRIANGLES,0,scene.data.length/11);
        for(const person of scene.actors){
          const model=crowdModel(crowdSize+laneStart+person.slot,clock);
          if(model)drawLocal(model,person);
        }
      }
      builtAudienceModel=false;
      if(viewer.z>38){
        for(const a of herds(clock)){
          if(Math.hypot(a.x-viewer.x,a.z-viewer.z)<37)drawAnimal(a.kind,a,a.size,a.yaw,a.stride);
        }
        farmers.forEach(([x,z],i)=>{
          if(Math.hypot(x-viewer.x,z-viewer.z)>31)return;
          const model=crowdModel(crowdSize+farmerStart+i,clock);
          if(!model)return;
          const y=elevation(z),bend=.5+.5*Math.sin(clock*2.7+i);
          mesh(shadow.buffer);place({x,y:y+.02,z},.4,0,0,1);
          gl.drawArrays(gl.TRIANGLES,0,shadow.count);
          gl.uniform4f(uniform.tablePose,2,.57*bend,3.7*bend,0);
          mesh(model.buffer);place({x,y:y-.081*bend+.02,z},.36,i%2?1.3:-1.3);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,model.elements);
          gl.drawElements(gl.TRIANGLES,model.count,gl.UNSIGNED_SHORT,0);
          gl.uniform4f(uniform.tablePose,0,0,0,0);
        });
      }
      for(const p of figures){
        if(Math.hypot(p.x-viewer.x,p.z-viewer.z)>40)continue;
        if(round?.game==='Dandi Biyo')continue;
        let model=models.get(p.name);
        if(!model){model=athlete(gl,looks[p.name],true);models.set(p.name,model);}
        if(p.stance){
          drawLocal(model,p.stance,round?.game==='Chungi'?Math.sin(round.step)*round.axis*.56:0);
          continue;
        }
        mesh(p.bike?bikeShadow.buffer:shadow.buffer);place({...p,y:p.y+.018},p.bike?1:p.host?.58:.39,p.yaw,0,p.host?2:1,true);
        gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,0,shadow.count);gl.depthMask(true);
        if(p.gesture==='Picnic'){
          mesh(picnic.buffer);place({...p,y:p.y-.055},1,p.yaw);
          gl.drawArrays(gl.TRIANGLES,0,picnic.count);
        }
        const pose=gesture(p.gesture,clock);
        const seated=p.gesture==='Picnic'||p.gesture==='Swing'||p.gesture==='Tea'||p.gesture==='Sit';
        if(p.horse){
          drawAnimal(p.horse,p,1,p.yaw,p.travel?Math.sin(p.travel*2.25)*.53:0,p.lift);
          gl.uniform3f(uniform.riding,3,0,0);
        }else if(p.bike){
          let bike=bikes.get(p.bike);
          if(!bike){bike=upload(cycleMesh(p.bike));bikes.set(p.bike,bike);}
          const distance=p.travel??0;
          gl.uniform3f(uniform.riding,0,distance/.32,distance/.89);
          mesh(bike.buffer);place(p,1,p.yaw,0,0,true);
          gl.drawArrays(gl.TRIANGLES,0,bike.count);
          gl.uniform3f(uniform.riding,vehicles[p.bike].motor?2:1,0,distance/.89);
        }
        mesh(model.buffer);place({...p,y:p.y+(p.horse?.84+(p.lift??0):p.bike?.246:seated?-.52:pose+soleOffset(p.stride))},.36,p.yaw,p.stride,0,true);

        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,model.elements);gl.drawElements(gl.TRIANGLES,model.count,gl.UNSIGNED_SHORT,0);
        if(p.bike||p.horse)gl.uniform3f(uniform.riding,0,0,0);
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
      fishers.forEach((person,i)=>{
        if(Math.hypot(viewer.x-person.x,viewer.z-person.z)>27)return;
        const model=crowdModel(crowdSize+residentCount-fishers.length+i,clock);
        if(!model)return;
        gl.uniform3f(uniform.sportPose,0,i===2?.64:.03,.5+.09*Math.sin(clock*2+i));
        mesh(model.buffer);place(person,.36,person.yaw);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,model.elements);
        gl.drawElements(gl.TRIANGLES,model.count,gl.UNSIGNED_SHORT,0);
        gl.uniform3f(uniform.sportPose,0,0,0);
      });
      for(const person of residents(clock,rain,ride)){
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
        if(!rallies[index] || Math.hypot(viewer.x-c.x,viewer.z-c.z)>23)continue;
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
      for(const d of districts)if(d.part)gl.deleteBuffer(d.part.buffer);
      for(const part of [terrain,trees,picnic,...livestock.values(),land,lights,lane,...bikes.values(),bus,moving,shadow,bikeShadow,leaf,...pieces,...balls,paddle])gl.deleteBuffer(part.buffer);
      gl.deleteProgram(shader.pr);
    }
  };
}
