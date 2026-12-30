import { barPose, barGlass, barBeat } from '../lounge/barGuests';
import { indoorRider, type IndoorPose } from '../lounge/indoor';
import type { ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { athlete, program } from '../components/sports/athletes';
import { vertex } from '../lounge/worldVertex';
import { presets, type Look } from '../character/catalog';
import { tableCast } from '../character/tableCast';
import {
  local,
  arcadeZ,
  fountainZ,
  prizeZ,
  prizeX,
  chandelierZ,
  prizeGuards,
  aisleWidth,
  barZ,
  skyGuests,
  drinks,
  exit,
  floor,
  guards,
  deskX,
  machine,
  serverAt,
  slots,
  type Point,
} from './floor';
import { cameraWall, exitDoor } from '../world/exitDoor';
import * as mesh from './mesh';

const fragment = `
precision highp float;
varying vec3 col,world;
varying float luminous;
uniform vec3 camera,walker;
uniform float clock,room;
// A continuous meander drawn in local border coordinates.
float keyBorder(vec2 uv){
 vec2 k=vec2(fract(uv.x),uv.y);
 float dist=min(abs(k.y-.15)+max(k.x-.84,0.),abs(k.y-.85)+max(.16-k.x,0.));
 dist=min(dist,abs(k.x-.84)+max(.15-k.y,max(k.y-.64,0.)));
 dist=min(dist,abs(k.x-.16)+max(.36-k.y,max(k.y-.85,0.)));
 dist=min(dist,abs(k.y-.64)+max(.39-k.x,max(k.x-.84,0.)));
 dist=min(dist,abs(k.y-.36)+max(.16-k.x,max(k.x-.61,0.)));
 return 1.-smoothstep(.047,.074,dist);
}
void main(){
 vec3 c=col;
 float d=length(camera-world);
 float x=abs(world.x);
 vec2 p=world.xz;
 if(room>0.5&&room<1.5&&world.y<.005){

   vec2 q=vec2(p.x+p.y,p.y-p.x);
   float fade=1.-smoothstep(10.,28.,d);
   vec2 b=fract(p*.64)-.5;
   float r=length(b);
   float petal=cos(atan(b.y,b.x)*6.)*.079+.23;
   float pattern=1.-smoothstep(.006,.022,abs(r-petal));
   vec2 a=abs(fract(q*.32)-.5);
   float lattice=smoothstep(.47,.49,max(a.x,a.y));
   float rim=min(9.65-x,min(p.y-9.,68.-p.y));
   vec3 gild=vec3(.98,.71,.34);
   if(rim>0.){
     float vein=sin(q.x*5.+sin(q.y*4.)+.26*sin(q.x*16.));
     vec3 mocha=vec3(.24,.134,.083);
     vec3 ivory=vec3(.97,.83,.61)*(.95+.037*vein+.013*sin(q.y*19.));
     vec2 tile=abs(fract(vec2(x,p.y-12.)*.25)-.5);
     float edge=max(tile.x,tile.y);
     c=ivory;
     if(abs(edge-.435)<.016 || abs(edge-.35)<.009 || abs(edge-.23)<.009)c=mix(c,mocha,fade*.72);
     if(abs(edge-.39)<.026||edge<.17)c*=vec3(.88,.76,.66);
   }else if(x>11.4&&p.y>10.&&p.y<69.){
     c=mix(vec3(.29,.025,.117),vec3(.57,.074,.176),.52+.31*sin(q.x*2.)*sin(q.y*2.));
     c+=vec3(.27,.164,.07)*(lattice*.6+pattern)*fade;
   }else{
     vec2 tile=abs(fract(q*.43)-.5);
     float vein=sin(p.x*4.+sin(p.y*5.)+p.y*3.);
     c=vec3(.89,.742,.584)*(.90+.055*vein-.23*smoothstep(.483,.5,max(tile.x,tile.y))*fade);
     if(min(tile.x,tile.y)>.435)c=vec3(.25,.108,.125);
   }
   if(abs(rim)<.09||abs(rim-.34)<.048)c=gild;
   // A continuous runner with two curved branches around the pool.
   float f=length(vec2(p.x,p.y-14.));
   float hem=min(max(2.12-x,5.-f),f-2.75);
   if(hem>0.){
     vec3 wine=vec3(.38,.093,.056);
     float weave=.03*sin(48.*q.y)*sin(48.*q.x);
     c=vec3(1.,.753,.118)*(.97+weave*fade);
     c+=vec3(.11,.12,.14)*fade*(pattern+lattice*.55);
     float run=f<5.&&f-2.75<2.12-x?atan(p.x,p.y-14.)*5.73:p.y/.55;
     if(hem<.32)c=mix(vec3(1.,.88,.47),wine,keyBorder(vec2(run,(hem-.06)/.22))*fade);
     if(hem<.06||abs(hem-.31)<.03||abs(hem-.40)<.012)c=wine;
   }
   if(f<2.75)c=vec3(.035,.126,.18)+.09*cos(clock*.5+vec3(0.,2.094,4.189));
   if(abs(f-2.49)<.035||abs(f-2.61-.09*cos(16.*atan(p.x,p.y-14.)))<.04)c=gild;
   float lamp=length(vec2(mod(p.x+5.,10.)-5.,mod(p.y+1.,13.)-6.5));
   c*=.78+.43*(1.-smoothstep(0.,6.,lamp));
   c+=mix(vec3(.048,.19,.52),vec3(.35,.015,.23),smoothstep(-4.,4.,p.x))*smoothstep(2.,5.,x)*(1.-smoothstep(0.,3.,abs(p.y-6.2)));
   c*=.53+.47*smoothstep(.04,.55,distance(walker.xz,p));
 }else{
   if(col.b>.72&&col.g>.68&&col.r<.54)c+=vec3(.15,.26,.28)*pow(.5+.5*sin(world.y*14.+clock*7.+p.x*5.+p.y*12.),3.);
   float pulse=.94+.06*sin(clock*3.+p.x*1.7+world.y*3.);
   c*=vec3(1.02,.94,.95);
   if(room>.5 && world.y>9.9)c+=vec3(.25,.12,.025)*(.61+.39*cos(p.x*1.9635)*cos(p.y*1.454));
   float poolRadius=distance(p,vec2(0.,14.));
   if(room>1.5 && col.b>.43 && col.r<.65){
     float ripple=pow(.5+.5*sin(world.y*9.+clock*12.+p.x*14.+p.y*9.),4.);
     c=(.54+.44*cos(.5*clock+vec3(0.,2.094,4.189)+.14*world.y))*(.8+.24*sin(p.x*28.+p.y*27.)+.48*ripple);
     if(world.y<.67)c*=.67+.37*sin(poolRadius*22.-clock*4.);
   }
   if(world.y>4.6 && world.y<9.42 && distance(p,vec2(0.,${chandelierZ}))<7.19 && col.b>.4){
     float diamond=sin(dot(world,vec3(24.2,11.1,7.1))+camera.x*.68+clock*2.);
     c+=vec3(1.,.88,.62)*(.19+.6*smoothstep(.72,1.,diamond));
   }
   if(luminous>.5||max(col.r,col.b)>.72)c*=1.23*pulse;
   if(col.r>col.b*2.6&&col.g>col.r*.54)c+=vec3(.32,.19,.06)*pow(.5+.5*sin(p.x*1.46+p.y*2.+world.y+camera.x*.33),4.);
 }
 gl_FragColor=vec4(mix(c,vec3(.155,.057,.125),smoothstep(9.,55.,d)*.8),1.);
}`;
export type Walker = Point & IndoorPose & { drink?: number };
type Part = {
  buffer: ReturnType<GL['createBuffer']>;
  elements?: ReturnType<GL['createBuffer']>;
  count: number;
};
const velvet = ['#741636', '#173267', '#166055', '#632368', '#883d20'];
export function casinoRenderer(gl: GL, look: Look, seed: number) {
  const shader = program(gl, '#define BAR_GUESTS\n#define CITY\n' + vertex + barPose, fragment);
  const attrs = [
    shader.attr('pos', 3, 11, 0),
    shader.attr('normal', 3, 11, 3),
    shader.attr('pigment', 3, 11, 6),
    shader.attr('joint', 1, 11, 10),
  ];
  const u = Object.fromEntries(
    [
      'origin',
      'sizing',
      'stride',
      'riding',
      'motion',
      'dive',
      'body',
      'yaw',
      'tablePose',
      'camera',
      'aspect',
      'orbit',
      'tilt',
      'walker',
      'clock',
      'room',
    ].map((k) => [k, shader.loc(k)]),
  );
  const parts: Part[] = [];
  function upload(data: Float32Array) {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const part = { buffer, count: data.length / 11 };
    parts.push(part);
    return part;
  }
  function actor(l: Look, uniform?: 'card' | 'idle') {
    const p = athlete(gl, l, true, undefined, undefined, false, uniform);
    parts.push(p);
    return p;
  }
  const room = upload(mesh.hall()),
    pillar = upload(mesh.pillar()),
    fountain = upload(mesh.fountain()),
    grand = upload(mesh.grandChandelier()),
    car = upload(mesh.prizeCar(seed)),
    fan = upload(mesh.marquee()),
    crystals = upload(mesh.chandelier()),
    bar = upload(mesh.bar()),
    wheel = upload(mesh.prizeWheel());
  const door = exitDoor(upload, exit);
  const cabinets = Array.from({ length: 6 }, (_, i) => upload(mesh.cabinet(i)));
  const plaques = Array.from({ length: 6 }, (_, i) => upload(mesh.plaque(i + 1)));
  const trays = drinks.map((_, i) => upload(mesh.tray(i)));
  const glasses = drinks.map((_, i) => upload(mesh.tray(i, true)));
  const signs = new Map<string, Part>(),
    tables = new Map<string, Part>();
  const stations = floor
    .filter((s) => s.kind !== 'Lobby')
    .map((s) => {
      const slot = machine(s);
      if (!signs.has(s.name))
        signs.set(
          s.name,
          upload(mesh.sign(s.name.replace('Digital · ', ''), slot ? 3.26 : 3.63, slots[s.bank % 5].light)),
        );
      const category = ['roulette', 'craps', 'sic'].includes(s.game ?? '') ? s.game : 'cards';
      const key = category + '-' + (s.bank % 5);
      if (!slot && !tables.has(key))
        tables.set(
          key,
          upload(mesh.table(s.game, ['#096956', '#8a1d3b', '#244093', '#126078', '#68285b'][s.bank % 5])),
        );
      return { ...s, slot, mesh: slot ? cabinets[s.bank] : tables.get(key)!, sign: signs.get(s.name)! };
    });
  const player = actor(look);
  const uniform = (i: number, fabric: string, trim = '#ffcc6f'): Look => ({
    ...tableCast[i].look,
    hat: 'None',
    outfit: 'Gala',
    fabric,
    trim,
    necklace: 'None',
    earrings: 'None',
    bangles: 'None',
    height: 170,
  });
  const dealers = [1, 4, 7, 9, 0].map((idx, i) => actor(uniform(idx, velvet[i]), 'card'));
  const guardsMesh = [3, 7, 0].map((idx) =>
    actor(
      { ...uniform(idx, '#151523', '#aaa4ac'), build: 'Powerhouse', glasses: 'Type I', lenses: 'Shades' },
      'idle',
    ),
  );
  const clerks = [1, 2, 5, 9, 1].map((idx, i) =>
    actor(
      {
        ...uniform(idx, '#361429'),
        frame: 'Female',
        hair: i % 2 ? 'Waves' : 'High bun',
      },
      'idle',
    ),
  );
  const servers = [
    actor({ ...uniform(1, '#1b1521', '#8bdedb'), hair: 'Waves' }, 'idle'),
    actor({ ...uniform(9, '#231426', '#fff6ed'), hairColor: '#e7b76b', hair: 'High bun' }, 'idle'),
    actor(uniform(7, '#151320', '#ffffec'), 'idle'),
  ];
  const regulars = skyGuests.map(({ look, drink }) => ({
    person: actor(look, look.frame === 'Male' ? 'idle' : undefined),
    glass: upload(barGlass(drink)),
  }));
  const guests = Array.from({ length: 8 }, (_, i) => {
    const l = tableCast[(seed + i * 5) % tableCast.length].look;
    return actor({
      ...l,
      outfit: i % 2 ? 'Track suit' : 'Ripped denim',
      fabric: presets[(i + seed) % presets.length].look.fabric,
    });
  });
  let carrying = false;
  const rider = indoorRider<Part>(gl, u, upload, (part, x, y, z, size, yaw, stride) =>
    draw(part, x, y, z, yaw, size, stride, carrying ? 3 : 0, carrying ? 0.51 : 0),
  );
  function draw(
    part: Part,
    x: number,
    y: number,
    z: number,
    yaw = Math.PI,
    size = 1,
    stride = 0,
    pose = 0,
    reach = 0,
    clock = 0,
    toast = 0,
  ) {
    gl.bindBuffer(gl.ARRAY_BUFFER, part.buffer);
    for (const bind of attrs) bind();
    gl.uniform3f(u.origin, x, y, z);
    gl.uniform1f(u.sizing, size);
    gl.uniform1f(u.yaw, yaw);
    gl.uniform1f(u.stride, stride);
    if (pose < 0) gl.uniform4f(u.tablePose, pose, reach, clock, -toast);
    else gl.uniform4f(u.tablePose, pose, pose === 1 ? 1 : 0, reach, 0);
    if (part.elements) {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, part.elements);
      gl.drawElements(gl.TRIANGLES, part.count, gl.UNSIGNED_SHORT, 0);
    } else gl.drawArrays(gl.TRIANGLES, 0, part.count);
  }
  function render(p: Walker, t: number) {
    const dx = Math.sin(p.angle),
      dz = Math.cos(p.angle);
    const range = Math.max(0.05, Math.min(
      4.42 * (p.distanceScale ?? 1),
      8.3 / Math.max(0.001, 0.204 + p.tilt * 0.746),
      dx > 0 ? (31.93 - p.x) / dx : dx < 0 ? (-31.93 - p.x) / dx : Infinity,
      dz > 0 ? (barZ + 3 - p.z) / dz : dz < 0 ? (cameraWall(exit) - p.z) / dz : Infinity,
    ));
    const cx = p.x + dx * range,
      cz = p.z + dz * range;
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0.11, 0.04, 0.09, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(shader.pr);
    gl.uniform3f(u.camera, cx, 1.19 + range * (0.204 + p.tilt * 0.746), cz);
    gl.uniform3f(u.walker, p.x, 0, p.z);
    gl.uniform1f(u.clock, t);
    gl.uniform1f(u.orbit, p.angle);
    gl.uniform1f(u.tilt, p.tilt);
    gl.uniform1f(u.aspect, gl.drawingBufferWidth / gl.drawingBufferHeight);
    gl.uniform1f(u.room, 1);
    draw(room, 0, 0, 0, 0);
    gl.uniform1f(u.room, 0);
    if (cz < 24) door(p, (part, x, z, yaw, size) => draw(part, x, 0, z, yaw, size));
    if (cz < 24.2 || cz > 26.45) {
      draw(fan, 0, 0, 25);
      draw(fan, 0, 0, 25.6, 0);
    }
    function visible(x: number, z: number, r: number) {
      const depth = (cx - x) * dx + (cz - z) * dz;
      return (
        depth > -r &&
        depth < 42 &&
        Math.abs((cx - x) * dz - (cz - z) * dx) <
          ((depth * gl.drawingBufferWidth) / gl.drawingBufferHeight) * 0.76 + 2 * r
      );
    }
    const behind = (x: number, z: number, r: number) =>
      (x - p.x) * dx + (z - p.z) * dz > 1.16 && Math.abs((x - p.x) * dz - (z - p.z) * dx) < r;
    for (let i = 0; i < 6; i++)
      for (let k = -2; k <= 2; k++) {
        const x = k * 10,
          z = 5.5 + i * 13;
        if (visible(x, z, 2) && Math.hypot(x - cx, z - cz) < 31 && (k || (i > 1 && z !== chandelierZ)))
          draw(crystals, x, 0, z);
      }
    for (const side of [-1, 1])
      for (const z of arcadeZ) {
        const x = side * 9.65;
        if (visible(x, z, 1.3) && !behind(x, z, 1.18)) draw(pillar, x, 0, z);
      }
    if (visible(0, fountainZ, 3) && !behind(0, fountainZ, 2.7)) {
      gl.uniform1f(u.room, 2);
      draw(fountain, 0, 0, fountainZ);
      gl.uniform1f(u.room, 0);
    }
    if (visible(0, chandelierZ, 9)) draw(grand, 0, 0, chandelierZ);
    if (visible(prizeX, prizeZ, 4)) {
      if (!behind(prizeX, prizeZ, 2.9)) draw(car, prizeX, 0, prizeZ, Math.PI - 0.22);
      prizeGuards.forEach(({ x, z, yaw }, i) => {
        if (!behind(x, z, 0.72)) draw(guardsMesh[i], x, 0, z, yaw, 0.45, 0, 2, 0.57);
      });
    }
    guards.forEach((x, i) => {
      if (visible(x, 3, 1) && !behind(x, 3, 0.62))
        draw(guardsMesh[i], x, 0, 3, Math.PI + Math.sign(x) * 0.42, 0.425, 0, 2, 0.48);
    });
    if (p.z < 26)
      deskX.forEach((x, i) => {
        const talk = 0.5 + 0.32 * Math.sin(t * 2.1 + i);
        if (visible(x, 0, 2)) {
          draw(clerks[i], x, 0, -0.88, 0.07 * Math.sin(t + i), 0.415, 0, 2, talk);
          if (i)
            draw(
              regulars[i % regulars.length].person,
              x,
              0,
              1.19,
              Math.PI + 0.09 * Math.cos(t + i),
              0.395,
              0,
              2,
              1 - talk,
            );
        }
        if (visible(-x, 0, 2) && i % 2 === 0) draw(servers[i / 2], -x, 0, -0.88, 0, 0.41, 0, 2, talk);
      });
    if (p.z > 29 && !behind(0, barZ, 8.7)) {
      draw(bar, 0, 0, barZ);
      skyGuests.forEach(({ x, z, yaw }, i) => {
        if (!visible(x, z, 1) || behind(x, z, 0.53) || p.z < 54) return;
        const { sip, lift, clock } = barBeat(t, i);
        draw(regulars[i].person, x, 0, z, yaw, 0.36, 0, -6, sip, clock, lift);
        draw(regulars[i].glass, x, 0, z, yaw, 0.36, 0, -7, sip, clock, lift);
      });
      servers.forEach((staff, i) => {
        const x = (i - 1) * 4.5;
        draw(staff, x, 0, barZ + 0.96, Math.PI, 0.395, 0, 2, 0.44 + 0.32 * Math.cos(t + i));
        draw(trays[i], x, 1.09, barZ - 0.36);
      });
    }
    stations.forEach((s, i) => {
      const { x, z, slot } = s;
      if (
        (slot && Math.hypot(x - cx, z - cz) < 2.53) ||
        s.kind === 'Bar' ||
        !visible(x, z, 2.3) ||
        behind(x, z, slot ? 2.85 : 2.94)
      )
        return;
      const dist = Math.hypot(cx - x, cz - z);

      const at = (
        part: Part,
        u: number,
        y: number,
        v: number,
        size = 1,
        rotation = 0,
        pose = 0,
        reach = 0,
      ) => {
        const pt = local(s, u, v);
        draw(part, pt.x, y, pt.z, s.yaw + rotation, size, 0, pose, reach);
      };
      draw(s.mesh, x, 0, z, s.yaw);
      if (slot) at(s.sign, 0, 3.02, 0, 0.516);
      else if (dist < 17) at(s.sign, 1.22, 1.51, -0.78, 0.47);
      if (dist < 16)
        at(plaques[s.number - 1], slot ? 0.58 : 1.22, slot ? 2.24 : 1.23, slot ? 0.54 : -0.78, 0.61);
      if (s.game === 'wheel') at(wheel, 0, 0, 0.57);
      if (dist < 20) {
        const wave = 0.37 + 0.33 * Math.sin(t * 2.3 + i);
        if (!slot) at(dealers[(i + s.bank) % 5], 0, 0, -1.33, 0.38, 0, 2, wave);
        if (dist < 15 && (!slot || (i + seed) % 3 === 0)) {
          const side = (i + seed) % 2 ? 1 : -1;
          at(guests[(i * 3 + seed) % 8], slot ? 0 : side * 1.15, 0.049, 1, 0.356, Math.PI, 1, wave);
          if (!slot && i % 3)
            at(guests[(i * 3 + seed + 3) % 8], -side * 1.15, 0.049, 1, 0.36, Math.PI, 1, 0.65 - wave * 0.5);
        }
      }
    });
    let service = false;
    for (let i = 0; i < servers.length; i++) {
      const { x, z, face } = serverAt(i, t);
      if (Math.hypot(p.x - x, p.z - z) < 2.65) service = true;
      if (!visible(x, z, 1) || behind(x, z, 0.69)) continue;
      draw(servers[i], x, 0, z, face, 0.38, Math.sin(z * 3.51) * 0.69, 3, 0.51);
      draw(
        trays[i],
        x + 0.27 * Math.cos(face) + 0.36 * Math.sin(face),
        0.768,
        z + 0.36 * Math.cos(face) - 0.27 * Math.sin(face),
        face,
      );
    }
    for (let i = 0; i < 6; i++) {
      const a = t * 0.1 + 2.33 * i,
        z = 40 + 23 * Math.sin(a),
        x = (i % 2 ? 1 : -1) * Math.max(aisleWidth(z), 2.68 + (i % 3) * 0.52);
      if (visible(x, z, 1) && !behind(x, z, 0.55) && Math.abs(z - cz) < 17)
        draw(
          guests[(seed + i) % 8],
          x,
          0,
          z,
          Math.cos(a) > 0 ? 0 : Math.PI,
          0.347,
          Math.sin(z * 3.41) * 0.66,
        );
    }
    carrying = p.drink !== undefined && !p.bike && !p.emote;
    rider(p, player);
    if (carrying && p.drink !== undefined) {
      const c = Math.cos(p.yaw),
        s = Math.sin(p.yaw);
      draw(glasses[p.drink], p.x + 0.27 * c + 0.35 * s, 0.58, p.z + 0.35 * c - 0.27 * s, p.yaw);
    }
    gl.endFrameEXP?.();
    return service;
  }
  return {
    render,
    dispose() {
      for (const p of parts) {
        gl.deleteBuffer(p.buffer);
        if (p.elements) gl.deleteBuffer(p.elements);
      }
      gl.deleteProgram(shader.pr);
    },
  };
}
