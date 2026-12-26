import { cycleMesh } from '../lounge/cycles';
import { vehicles, type Vehicle } from '../lounge/rentals';
import { weather } from '../lounge/life';
import { beds, circleZ, gateZ, palaceZ, parking, shops, trees, treeX } from './avenue';
import { homes, monument, street, saloon } from './boulevard';
import { garden, palace, parterre } from './palace';
import { hotel } from './soltini';
import { retailFront } from './retail';
import { arcade, glazing, storefront } from './shops';
import type { ExpoWebGLRenderingContext as GL } from 'expo-gl';
import type { Look } from '../character/catalog';
import { tableCast } from '../character/tableCast';
import { athlete, program } from '../components/sports/athletes';
import { busMesh } from '../lounge/riverside';
import { vertex } from '../lounge/worldVertex';
import { approach, courtyard, landscape, tree } from './district';
import { center, ground, rise, run, shrines, tau, top, tread, wheels, type Point } from './hill';
import { buddha, macaque } from './statues';
import { chaitya, prayerWheel, stupa } from './temple';

const fragment = `
precision highp float;
varying vec3 world, col;
varying float distanceFog;
uniform float surface,night;
varying float luminous;
uniform vec3 camera, origin, walker;
float noise(vec2 p){
  vec3 a=fract(vec3(p.xyx)*.1031);
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
void main(){
  vec3 c=col;
  const float gate=${gateZ.toFixed(1)};
  float dist=length(world-camera);
  vec3 eye=normalize(camera-world);
  if(surface>2.5){
    float flare=sin(world.z*1.4-world.y*1.1+eye.z*3.);
    float highlight=smoothstep(.91,.99,flare);
    vec3 reflection=mix(vec3(.6,.8,.94),vec3(.92,.72,.57),night);
    gl_FragColor=vec4(reflection,.067+highlight*.083+.15*abs(eye.z));
    return;
  }
  if(surface>0.5){
    vec2 uv=world.xz+world.y*vec2(.94,.51);
    c*=.965+.065*noise(floor(uv*54.));
    if(surface<1.5){
      // Polished black marble on the shopping pavements and planter faces.
      if(world.z>=254. && world.z<gate && abs(world.x)>9.08 && abs(world.x)<14.01 && world.y>.06 && world.y<.77 && col.b>col.r*1.46){
        vec2 slab=world.xz+vec2(.47,1.36)*world.y;
        vec2 tile=slab*vec2(.8,1.18);
        vec2 seam=abs(fract(tile)-.5);
        float vein=sin(slab.y*4.7+slab.x*6.+.74*sin(slab.x*9.+slab.y*3.)+.28*sin(slab.y*21.));
        float gloss=pow(1.-abs(eye.y),3.);
        float fleck=noise(floor(slab*65.));
        c=vec3(.082,.094,.122)+noise(floor(tile))*.042;
        c+=.085*smoothstep(.965,1.,vein);
        c+=vec3(.24,.31,.4)*gloss*(.6+.4*sin(slab.x*3.+eye.z*5.));
        c+=smoothstep(.973,1.,fleck)*(.28+.44*abs(sin(eye.x*6.+fleck*500.)))*(1.-smoothstep(4.,17.,dist));
        if(max(seam.x,seam.y)>.491)c*=.36;
      }
      vec3 foot=world-walker;
      if(abs(foot.y)<.21)c*=.57+.43*smoothstep(.1,.5,length(foot.xz));
      vec3 p=world-origin;
      if(abs(p.y)<.001 && world.z<14.){
        vec2 tile=p.xz*vec2(.83,1.55);
        tile.x+=.5*mod(floor(tile.y),2.);
        vec2 seam=abs(fract(tile)-.5);
        c*=.935+.125*noise(floor(tile));
        if(max(seam.x,seam.y)>.487)c*=.78;
        if(origin.y>1.)c*=.72+.28*smoothstep(10.4,13.,length(p.xz-vec2(1.,-.6)));
      }
      if(world.z<0. && world.z>-${run.toFixed(3)} && abs(world.x)<4.){
        c*=.74+.26*smoothstep(0.,.085,mod(world.z,.36));
        c*=.93+.07*noise(vec2(floor(world.x),floor(world.z/.36)));
      }
    }
  }
  float fog=min(.93,distanceFog*.59+.24*smoothstep(100.,260.,dist));
  if(world.z>14.) {
    fog*=.65;
    if(world.y<.09 && world.z<gate){
      float edge=abs(world.x);
      if(edge>9.&&world.z<246.){
        vec2 joint=abs(fract(world.xz*vec2(1.,1.4))-.5);
        c*=1.-.13*step(.478,max(joint.x,joint.y));
        c*=.67+.33*smoothstep(1.,4.,length(vec2(edge-9.4,mod(world.z+5.,10.)-5.)));
      }
    }
  }
  if(world.z>239.&&world.z<gate&&abs(world.x)>13.2){
    if(abs(col.b-2.449*col.r)<.002&&abs(col.g-1.796*col.r)<.002){
      float streak=.5+.5*sin(eye.z*8.+world.z*.42-world.y*.22);
      c=mix(c,vec3(.57,.78,.89),(.2+streak*.13)*smoothstep(-.3,.6,-eye.y));
      c+=vec3(.074,.084,.088)*smoothstep(.92,.97,streak);
    }
    if(world.x< -14.&&world.z>280.&&world.z<320.){
      if(col.r>col.g*1.95&&col.g>col.b*1.4){
        vec2 t=vec2((world.x+world.z)*2.4,world.y*5.1);
        t.x+=.5*mod(floor(t.y),2.);
        if(fract(t.y)<.07||fract(t.x)<.05)c=mix(c,vec3(.89,.72,.56),.32);
      }
      if(col.b>col.r*5.&&world.y<.27)c+=.048*sin(world.z*6.+sin(world.x*4.))*sin(world.x*6.+cos(world.z*9.));
    }
  }
  if(night>0.){
    vec3 light=surface<.5?vec3(.66,.69,.84):vec3(.24,.32,.52);
    if(world.z>16. && world.z<gate){
      float dz=world.z>258.?mod(world.z,20.)-10.:mod(world.z,16.)-8.;
      float lamp=length(vec2(abs(world.x)-3.46,dz*.84));
      if(abs(world.z-248.)>8.)light+=vec3(.72,.67,.53)*(1.-smoothstep(0.,6.8,lamp));
      float island=length(world.xz-vec2(0.,250.));
      light+=vec3(1.13,.83,.47)*(1.-smoothstep(3.,9.,island));
      if(world.z>260.)light+=vec3(.76,.57,.42)*smoothstep(8.,14.,abs(world.x))*(1.-smoothstep(3.,9.,world.y));
    }
    if(world.z>=gate)light+=vec3(.71,.48,.26)*smoothstep(gate+31.,gate+52.,world.z);
    if(world.z>239.&&world.z<gate&&abs(world.x)>13.){
      if(world.x< -14.&&world.z>280.&&world.z<320.)light+=vec3(.44,.36,.26);
      else if(world.y<3.58)light+=vec3(.42,.39,.32);
    }
    if(world.z>gate&&world.z<gate+43.){
      float path=length(vec2(abs(world.x)-3.64,mod(world.z+2.5,5.)-2.5));
      light+=vec3(.81,.61,.23)*(1.-smoothstep(.2,3.7,path));
    }
    c=mix(c,c*light,night);
    if(world.z>14.&&world.z<240.&&abs(world.x)>13.6&&world.y>.7&&col.r<.15&&col.b>.14){
      float window=step(.52,noise(vec2(floor(world.z*.3),floor(world.y*.38))));
      c=mix(c,vec3(1.,.74,.39),night*window*.92);
    }
    c=mix(c,col*1.48,night*luminous);
  }
  gl_FragColor=vec4(mix(c,mix(vec3(.79,.88,.96),vec3(.052,.079,.165),night),fog),1.);
}`;

type Player = Point & { yaw: number; stride: number; travel: number; bike?: Vehicle };
type Camera = Point & { y: number; angle: number; tilt: number };
type Part = { buffer: ReturnType<GL['createBuffer']>; count: number; elements?: ReturnType<GL['createBuffer']> };

export function cityRenderer(gl: GL, look: Look) {
  const shader = program(gl, '#define CITY\n' + vertex, fragment);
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
      'yaw',
      'stride',
      'orbit',
      'tilt',
      'camera',
      'aspect',
      'surface',
      'walker',
      'reach',
      'riding',
      'night',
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
  const city = upload(landscape()),
    stairs = upload(approach()),
    square = upload(courtyard());
  const dome = upload(stupa()),
    wheel = upload(prayerWheel()),
    statue = upload(buddha()),
    shrine = upload(chaitya());
  const pine = upload(tree()),
    bus = upload(busMesh()),
    monkey = upload(macaque());
  const road = upload(street()),
    king = upload(monument()),
    palaceMesh = upload(palace()),
    park = upload(garden()),
    flowers = upload(parterre());
  const cars = ['#f7eee0', '#3a7184', '#c74434', '#4a515b'].map((c) => upload(saloon(c)));
  const houses = Array.from({ length: 6 }, (_, i) => upload(homes(i)));
  const boutiques = shops
    .filter((s) => !s.name.startsWith('Soltini'))
    .map((shop) => ({
      ...shop,
      mesh: upload(shop.name.startsWith('Gamepal') ? storefront(shop) : retailFront(shop)),
    }));
  const hotelMesh = upload(hotel()),
    arcades = ['DURBAR MARG', 'KINGS WAY'].map((name) => upload(arcade(name))),
    glass = upload(glazing());
  const bikes = new Map<Vehicle, Part>();
  const player = athlete(gl, look, true);
  const people = tableCast.slice(0, 4).map((p) => athlete(gl, p.look, true));
  parts.push(player, ...people);
  function draw(part: Part, x: number, y: number, z: number, size = 1, yaw = 0, stride = 0) {
    gl.bindBuffer(gl.ARRAY_BUFFER, part.buffer);
    for (const bind of attrs) bind();
    gl.uniform3f(u.origin, x, y, z);
    gl.uniform1f(u.sizing, size);
    gl.uniform1f(u.yaw, yaw);
    gl.uniform1f(u.stride, stride);
    if (part.elements) {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, part.elements);
      gl.drawElements(gl.TRIANGLES, part.count, gl.UNSIGNED_SHORT, 0);
    } else gl.drawArrays(gl.TRIANGLES, 0, part.count);
  }
  return {
    draw(cam: Camera, p: Player, angles: number[], time: number, lighting?: number) {
      const width = gl.drawingBufferWidth,
        height = gl.drawingBufferHeight;
      gl.viewport(0, 0, width, height);
      const night = lighting ?? (1 - weather(time).day) / 0.84;
      gl.clearColor(0.52 - 0.48 * night, 0.788 - 0.723 * night, 0.975 - 0.84 * night, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(shader.pr);
      gl.uniform3f(u.camera, cam.x, cam.y, cam.z);
      gl.uniform1f(u.tilt, cam.tilt);
      gl.uniform1f(u.night, night);
      gl.uniform1f(u.orbit, cam.angle);
      gl.uniform1f(u.aspect, width / height);
      gl.uniform3f(u.walker, p.x, ground(p.z, p.x), p.z);
      gl.uniform1f(u.reach, 0);
      gl.uniform1f(u.surface, 1);
      if (p.z > -160) draw(road, 0, 0, 0);
      if (p.z < 160) {
        draw(stairs, 0, 0, 0);
        draw(square, 0, top, center);
        gl.uniform1f(u.surface, 2);

        draw(dome, 0, top, center);
        for (const s of [-1, 1]) {
          if (p.z > -48) draw(statue, s * 5.6, 0, 1.91, 1, s * -0.21);
          for (let j = 0; j < 5; j++) {
            const n = j * 72 + 28;
            draw(shrine, s * 5.23, n * rise + 0.31, -n * tread, 1.21);
          }
          for (let i = 2; i < 47; i++) {
            const z = -i * 2.72;
            const x = 8.55 + ((i * 7) % 9);
            if (Math.hypot(x * s - cam.x, z - cam.z) < 6.4) continue;
            draw(pine, x * s, ground(z) - 0.3 * (x - 4) ** 1.31, z, 1.03 + (i % 5) * 0.095, i);
          }
        }
      }
      gl.uniform1f(u.surface, 2);
      draw(city, 0, 0, 0);
      if (p.z > 0) draw(king, 0, 0, circleZ);
      const facing = (x: number, z: number, pad: number) =>
        (cam.x - x) * Math.sin(cam.angle) + (cam.z - z) * Math.cos(cam.angle) > -pad || cam.y > 10;
      if (p.z > 55) {
        draw(palaceMesh, 0, 0, 0);
        for (const shop of boutiques)
          if (Math.abs(cam.z - shop.z) < 150 && facing(20 * shop.side, shop.z, 16))
            draw(shop.mesh, 14 * shop.side, 0, shop.z, 1, (-shop.side * Math.PI) / 2);
        for (const side of [-1, 1]) {
          draw(arcades[side > 0 ? 0 : 1], 24.3 * side, 0, 254.16, 1, Math.PI);
          for (let j = 0; j < 2; j++) draw(houses[j + (side > 0 ? 0 : 3)], side * (19.2 + 10 * j), 0, 245.36);
        }
        if (facing(-31, 300, 31)) draw(hotelMesh, -14, 0, 300, 1, Math.PI / 2);
      }
      if (p.z > 185 && facing(0, gateZ + 31, 55)) {
        gl.uniform1f(u.surface, 1);
        draw(park, 0, 0, 0);
        gl.uniform1f(u.surface, 2);
        beds.forEach((b) => draw(flowers, b.x, 0, b.z));
        for (const s of [-1, 1]) {
          for (let i = 0; i < 11; i++)
            draw(pine, s * (38 + (i % 2) * 2), 0, gateZ - 4 + i * 6, 1.32 + (i % 3) * 0.22, i);
          for (let i = 4; i < 7; i++) draw(pine, s * (7 + i * 5.3), 0, palaceZ - 5, 1 + (i % 3) * 0.21, i);
        }
      }
      for (const car of parking) {
        const d = Math.hypot(cam.x - car.x, cam.z - car.z);
        if (d > 2.4 && d < 95) draw(cars[car.paint], car.x, 0, car.z, 1, car.x > 0 ? 0 : Math.PI);
      }
      for (const s of [-1, 1]) {
        for (let i = 0; i < 23; i++) {
          const z = 20 + i * 10;
          if (Math.abs(cam.z - z) < 153 && facing(18 * s, z, 10))
            draw(houses[(i * 5 + 3 + s * 2) % 6], 14 * s, 0, z, 1, (-s * Math.PI) / 2);
        }
        for (const z of trees)
          if (
            !(cam.y > 12 && cam.z > 280 && s < 0 && z === 304) &&
            facing(treeX(z) * s, z, 9) &&
            Math.abs(cam.z - z) < 117 &&
            Math.hypot(cam.x - treeX(z) * s, cam.z - z) > 2.1
          )
            draw(pine, s * treeX(z), z > circleZ ? 0.54 : 0, z, 0.72 + (z % 3) * 0.04, z * s);
      }
      if (p.z < -run + 63) {
        for (let i = 0; i < 48; i++) {
          const a = (i * tau) / 48;
          if (Math.cos(a) > 0.94) continue;
          const r = 26.4 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))) + 4;
          if (cam.y < top + 9 && Math.hypot(r * Math.sin(a) - cam.x, center + r * Math.cos(a) - cam.z) < 6)
            continue;
          draw(pine, r * Math.sin(a), top - 7.3, center + r * Math.cos(a), 1.05 + (i % 4) * 0.19, i);
        }
        shrines.forEach((q) => draw(shrine, q.x, top, q.z, 1.29));
        wheels.forEach((w, i) => draw(wheel, w.x, top, w.z, 1, w.angle + angles[i]));
      }
      gl.uniform1f(u.surface, 0);
      draw(bus, -6, 0.02, 10.42, 0.87);
      for (let i = 0; i < 7; i++) {
        const side = i % 2 ? 1 : -1,
          z = -(5 + i * 19);
        if (Math.abs(p.z - z) < 36)
          draw(monkey, side * 4.1, (-z * rise) / tread + 0.61, z, 1.12, -side * 1.32 + 0.38 * Math.sin(time + i));
      }
      if (p.z < -run + 24) {
        draw(monkey, -5.8, top + 0.75, center + 26.7, 1.12, 1.2 + Math.sin(time) * 0.4);
        draw(monkey, -6.87, top + 0.75, center + 26.7, 0.78, 2.1);
      }
      people.forEach((part, i) => {
        if (p.z > 175) {
          const phase = time * 0.083 + i * 2.1;
          for (const [mid, radius, angle] of [
            [289, 29, phase],
            [360, 38, phase + 1.2],
          ]) {
            const shopZ = mid + radius * Math.sin(angle);
            if (Math.abs(shopZ - p.z) > 65) continue;
            draw(
              part,
              (i % 2 ? 1 : -1) * (11.34 + i * 0.38),
              0.075,
              shopZ,
              0.33,
              Math.cos(angle) > 0 ? 0 : Math.PI,
              Math.sin(shopZ * 3.35) * 0.64,
            );
          }
        }
        const a = i * 1.71 - time * 0.129;
        if (p.z < -run + 45)
          draw(
            part,
            14 * Math.sin(a),
            top,
            center + 14 * Math.cos(a),
            0.33,
            a - Math.PI / 2,
            Math.sin(time * 7 + i) * 0.69,
          );
        const z = -run / 2 + (run / 2 - 2) * Math.sin(time * 0.031 + i * 1.75);
        if (Math.abs(p.z - z) < 45)
          draw(
            part,
            i % 2 ? 2.96 : -2.96,
            ground(z),
            z,
            0.33,
            Math.cos(time * 0.031 + i * 1.75) > 0 ? 0 : Math.PI,
            Math.sin(z * 3.75) * 0.7,
          );
      });
      const arm = p.x * Math.cos(p.yaw) - (p.z - center) * Math.sin(p.yaw);
      if (Math.hypot(p.x, p.z - center) < 12 && Math.abs(arm) > 6) gl.uniform1f(u.reach, -Math.sign(arm));
      const y = ground(p.z, p.x);
      if (p.bike) {
        let model = bikes.get(p.bike);
        if (!model) {
          model = upload(cycleMesh(p.bike));
          bikes.set(p.bike, model);
        }
        gl.uniform3f(u.riding, 0, p.travel / 0.32, p.travel / 0.89);
        draw(model, p.x, y, p.z, 1, p.yaw);
        gl.uniform3f(u.riding, vehicles[p.bike].motor ? 2 : 1, 0, p.travel / 0.89);
        draw(player, p.x, y + 0.246, p.z, 0.36, p.yaw);
        gl.uniform3f(u.riding, 0, 0, 0);
      } else draw(player, p.x, y, p.z, 0.36, p.yaw, p.stride);
      if (p.z > 180) {
        gl.uniform1f(u.surface, 3);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        for (const shop of boutiques)
          if (shop.sign !== 'SHERPA MALL' && Math.abs(cam.z - shop.z) < 75 && facing(20 * shop.side, shop.z, 16)) {
            draw(glass, 14 * shop.side, 0, shop.z, 1, (-shop.side * Math.PI) / 2);
            if (shop.sign === 'PETER ENGLAND')
              draw(glass, 14 * shop.side, 4.94, shop.z, 1, (-shop.side * Math.PI) / 2);
          }
        gl.depthMask(true);
        gl.disable(gl.BLEND);
      }
      gl.endFrameEXP?.();
    },
    dispose() {
      for (const part of parts) {
        gl.deleteBuffer(part.buffer);
        if (part.elements) gl.deleteBuffer(part.elements);
      }
      gl.deleteProgram(shader.pr);
    },
  };
}
