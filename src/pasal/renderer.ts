import type { ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { athlete, program } from '../components/sports/athletes';
import { vertex } from '../lounge/worldVertex';
import { villageMesh } from '../lounge/mesh';
import { indoorRider, type IndoorPose } from '../lounge/indoor';
import type { Look } from '../character/catalog';
import type { CastLook } from '../character/model';
import { shoePair } from '../character/special';
import { jewelDisplay } from '../character/jewels';
import { tableCast } from '../character/tableCast';
import { item, jewelKind, jewelSlot, setHats, type GarmentName, type JewelName, type ShoeName } from './catalog';
import { bikeModel } from '../vehicles/models';
import { rideDrawer } from '../vehicles/drawRide';
import { cameraWall, exitDoor } from '../world/exitDoor';
import { vehicles, type Vehicle } from '../vehicles/garage';
import type { Clothing, Store } from './room';

const fragment = `
precision highp float;
varying vec3 col,world,surfaceNormal;
varying vec4 cloth;
uniform vec3 camera,walker;
uniform float mode,style,glint;
uniform vec3 pools[4]; // light on the floor under each bike: x, z and how narrow it is
void main(){
  vec3 c=col;
  vec2 p=world.xz;
  float d=length(world-camera);
  if(mode>5.5){
    // Soft studio surround for close-ups.
    vec3 ray=normalize(world-camera);
    vec3 centre=normalize(vec3(walker.x,1.,walker.z)-camera);
    float glow=pow(max(0.,dot(centre,ray)),10.);
    gl_FragColor=vec4(vec3(.24,.17,.12)+glow*vec3(.42,.31,.2),1.);
    return;
  }
  bool parquet=abs(style-1.)<.5;
  float lit=0.;
  if(mode<.5&&style>1.5)for(int i=0;i<4;i++){vec2 q=(p-pools[i].xy)*vec2(.6,pools[i].z);lit+=exp(-dot(q,q));}
  if(mode<.5&&style>2.5){
    // Old clay tiles, laid corner to corner, each fired a little differently.
    vec2 q=vec2(p.x+p.y,p.x-p.y)*1.25,tile=abs(fract(q)-.5);
    float tone=fract(sin(dot(floor(q),vec2(12.98,78.2)))*43758.5);
    float wear=.5+.5*sin(p.x*9.+2.*sin(p.y*7.))*sin(p.y*11.+2.*sin(p.x*5.));
    c=mix(vec3(.47,.24,.17),vec3(.60,.33,.23),tone)-.03*wear;
    c*=1.-.42*smoothstep(.465,.485,max(tile.x,tile.y));
    c*=.8+.42*lit;
    if(walker.y<.5)c*=.5+.5*smoothstep(.1,.5,length(p-walker.xz));
    gl_FragColor=vec4(c*(1.-.3*smoothstep(10.,24.,d)),1.);
    return;
  }
  if(mode<.5&&style>1.5){
    // Polished workshop floor: large pale slabs, soft pools of light, a few scuffs.
    vec2 slab=abs(fract(p/2.2)-.5);
    float tone=fract(sin(dot(floor(p/2.2),vec2(12.98,78.2)))*43758.5);
    float scuff=.5+.5*sin(p.x*7.+3.*sin(p.y*5.))*sin(p.y*9.+2.*sin(p.x*4.));
    c=mix(vec3(.50,.52,.53),vec3(.57,.585,.59),tone)-.025*scuff;
    c*=1.-.28*smoothstep(.488,.497,max(slab.x,slab.y));
    c*=.84+.34*lit;
    if(walker.y<.5)c*=.5+.5*smoothstep(.1,.5,length(p-walker.xz));
    gl_FragColor=vec4(c*(1.-.3*smoothstep(10.,24.,d)),1.);
    return;
  }
  if(mode<.5&&parquet){
    // Dark herringbone parquet under warm chandelier pools.
    vec2 q=p*2.2;
    float row=floor(q.y),k=mod(row,2.);
    vec2 r=vec2(q.x+q.y*(k>.5?1.:-1.),q.y);
    float plank=fract(r.x*.5);
    float tone=fract(sin(floor(r.x*.5)*12.98+row*78.2)*43758.5);
    c=mix(vec3(.24,.14,.09),vec3(.36,.22,.14),.5*tone+.3*smoothstep(.0,.5,plank));
    c*=.82+.18*smoothstep(0.,.04,plank)*smoothstep(0.,.04,fract(q.y));
    vec2 cell=vec2(mod(p.x+12.,8.)-4.,mod(p.y+20.,6.)-3.);
    c*=.75+.5*exp(-dot(cell,cell)*.12);
    if(walker.y<.5)c*=.5+.5*smoothstep(.1,.5,length(p-walker.xz));
    gl_FragColor=vec4(c*(1.-.35*smoothstep(10.,24.,d)),1.);
    return;
  }
  if(mode<.5){
    // Light grey wood planks, staggered, with grain and pooled light.
    vec2 q=vec2(p.x*4.2,p.y*.55+floor(p.x*4.2)*.37);
    float seam=smoothstep(0.,.05,fract(q.x))*smoothstep(1.,.95,fract(q.x))*smoothstep(0.,.02,fract(q.y));
    float tone=fract(sin(floor(q.x)*12.9898+floor(q.y)*78.233)*43758.5453);
    float grain=.5+.5*sin(p.y*23.+3.*sin(p.x*17.+tone*6.));
    c=mix(vec3(.6,.58,.555),vec3(.7,.685,.655),.35*tone+.3*grain);
    c*=.8+.2*seam;
    vec2 cell=vec2(mod(p.x+5.1,3.4)-1.7,mod(p.y+1.6+1.8,3.6)-1.8);
    c*=.86+.22*exp(-dot(cell,cell)*.5);
    if(walker.y<.5)c*=.5+.5*smoothstep(.1,.5,length(p-walker.xz));
    gl_FragColor=vec4(c*(1.-.3*smoothstep(10.,24.,d)),1.);
    return;
  }
  vec3 n=normalize(surfaceNormal), v=normalize(camera-world);
  if(dot(n,v)<0.)n=-n;
  if(world.y>3.55&&col.b>.735&&abs(col.r-col.b)<.02){gl_FragColor=vec4(1.,.98,.92,1.);return;}
  // Chandelier bulbs and crystals glow.
  if(parquet&&world.y>2.7&&col.r>.8&&col.g>.7&&col.b>.5&&mode<1.5){gl_FragColor=vec4(1.,.93,.72,1.);return;}
  if(mode<1.5){
    // Warm interior bounce from the pine, or candle-warm light in the boutique.
    c*=parquet?1.08+.1*smoothstep(0.,4.,world.y):1.06+.12*smoothstep(0.,3.5,world.y);
    c+=(parquet?vec3(.07,.035,.0):vec3(.05,.03,.01))*max(0.,n.y);
  }else{
    float key=max(dot(n,normalize(vec3(.35,.82,.45))),0.);
    float rim=pow(1.-max(dot(n,v),0.),3.);
    vec3 h=normalize(v+normalize(vec3(.2,1.,.35)));
    float shine=pow(max(dot(n,h),0.),24.)*cloth.w;
    c=col*(.9+.28*key)+col*.28*rim+vec3(1.,.92,.78)*shine*.9;
    // Cut stones and glass (finish .885 and above) flash: a sweeping light and twinkling facets.
    if(cloth.w>.885){
      vec3 sweep=normalize(v+normalize(vec3(sin(glint*.9),.85,.55+.4*cos(glint*.7))));
      float rnd=fract(sin(dot(floor(world*140.),vec3(12.9898,78.233,37.719)))*43758.5453);
      float twinkle=pow(max(0.,sin(glint*2.6+rnd*40.)),30.)*step(.72,rnd);
      c+=col*.35*rim+vec3(1.,.98,.94)*(pow(max(dot(n,sweep),0.),70.)*2.2+pow(max(dot(n,h),0.),90.)*1.4+twinkle*1.6*(.35+.65*key));
    }
  }
  gl_FragColor=vec4(c*(1.-.3*smoothstep(10.,24.,d)),1.);
}`;

/** `aside` moves a close-up to the right, in metres, clear of the card on short screens. */
export type Pose = IndoorPose & { focus: number; trying: boolean; zoom: number; aside?: number };
type Part = { buffer: ReturnType<GL['createBuffer']>; elements?: ReturnType<GL['createBuffer']>; count: number };

/** The mannequin look for a garment: a smooth white figure in the set. */
export function mannequin(name: GarmentName, frame: Look['frame'], base: Look): CastLook {
  const shoes: Partial<Record<GarmentName, ShoeName>> = {
    'Velvet Coin Set': 'Beaded Sandals',
    'Phulbutta Shawl Set': 'Dhaka Slippers',
    'Velvet Cholo Set': 'Beaded Sandals',
    'Dhaka Wrap Set': 'Soontara Dhaka',
    'Black Daura Suruwal': 'Velvet Slippers',
    'Dhaka Border Daura': 'Velvet Slippers',
    'Taupe Border Daura': 'Soontara Runner',
    'Linen Daura Set': 'Soontara Runner',
    'Turquoise Brocade Set': 'Velvet Slippers',
    'Velvet Phul Shawl': 'Beaded Sandals',
    'White Print Fariya': 'Beaded Sandals',
    'Green Handloom Set': 'Dhaka Slippers',
    'Diamond Blouse Set': 'Velvet Slippers',
    'Embroidered Black Shirt': 'Soontara Runner',
    'Cream Shawl Daura': 'Velvet Slippers',
    'Red Velvet Crown Set': 'Beaded Sandals',
  };
  const hat = setHats[name];
  return {
    ...base,
    frame,
    build: 'Regular',
    height: frame === 'Male' ? 174 : 166,
    headSize: 100,
    skin: '#eee8df',
    hair: 'Bald',
    beard: 'None',
    earrings: 'None',
    necklace: 'None',
    bangles: 'None',
    glasses: 'None',
    tattoo: 'None',
    hat: (hat?.hat ?? 'None') as Look['hat'],
    hatColor: hat?.hatColor ?? 'Original',
    hatTrim: hat?.hatTrim ?? 'Original',
    special: name,
    shoes: shoes[name] ?? 'Default',
    mannequin: true,
  };
}

/** Displays are modelled from y 2.3 (their base). Busts are life size; earring and bracelet stands larger so they read from the aisle. */
const displaySize = (name: string) => (jewelKind(name) === 'Necklace' ? 0.37 : 0.5);

export function pahiran(gl: GL, look: Look, store: Store) {
  const { bounds, displays, keeper } = store;
  const shader = program(gl, '#define CITY\n#define GALLERY\n' + vertex, fragment);
  const attrs = [
    shader.attr('pos', 3, 11, 0),
    shader.attr('normal', 3, 11, 3),
    shader.attr('pigment', 3, 11, 6),
    shader.attr('finish', 1, 11, 9),
    shader.attr('joint', 1, 11, 10),
  ];
  const u = Object.fromEntries(
    ['aspect', 'camera', 'walker', 'mode', 'style', 'pools', 'glint', 'mirror', 'lens', 'orbit', 'tilt', 'origin', 'yaw', 'sizing', 'stride', 'riding', 'motion', 'dive', 'body'].map(
      (k) => [k, shader.loc(k)],
    ),
  );
  // At most four bikes are lit; spare lights are parked far away.
  const pools = new Float32Array([0, 1, 2, 3].flatMap((i) => {
    const d = displays[i];
    return d?.kind === 'bike' ? [d.x, d.z, vehicles[d.name].motor ? 0.6 : 0.8] : [999, 999, 1];
  }));
  const parts: Part[] = [];
  function upload(data: Float32Array) {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const part = { buffer, count: data.length / 11 };
    parts.push(part);
    return part;
  }
  function indexed(m: { vertices: number[]; indices: number[] }): Part {
    const part: Part = upload(new Float32Array(m.vertices));
    part.elements = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, part.elements);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.indices), gl.STATIC_DRAW);
    part.count = m.indices.length;
    return part;
  }
  const room = upload(store.mesh());
  const door = exitDoor(upload, store.exit);
  const floorMesh = villageMesh();
  floorMesh.quad([bounds.left, 0, bounds.front], [bounds.right, 0, bounds.front], [bounds.right, 0, bounds.back], [bounds.left, 0, bounds.back], '#9a958c');
  const floor = upload(floorMesh.vertices());
  const surround = villageMesh();
  surround.box(0, -0.05, 0, 30, 0.05, 30, '#3a2c22');
  for (const s of [-1, 1]) {
    surround.box(0, 0, s * 12, 30, 45, 0.2, '#2a2018');
    surround.box(s * 12, 0, 0, 0.2, 45, 30, '#2a2018');
  }
  const studio = upload(surround.vertices());
  const disc = villageMesh();
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2, b = ((i + 1) / 40) * Math.PI * 2;
    const r = 0.75;
    disc.quad([r * Math.sin(a), 0, r * Math.cos(a)], [r * Math.sin(b), 0, r * Math.cos(b)], [r * Math.sin(b), 0.04, r * Math.cos(b)], [r * Math.sin(a), 0.04, r * Math.cos(a)], '#d8ad4a');
    disc.tri([0, 0.04, 0], [r * Math.sin(a), 0.04, r * Math.cos(a)], [r * Math.sin(b), 0.04, r * Math.cos(b)], '#b07b45');
  }
  const plinth = upload(disc.vertices());
  const shopkeeper = athlete(gl, { ...tableCast[2].look, hat: 'Dhaka Topi', outfit: 'Daura', fabric: '#2a4d6e', trim: '#efe3c6', height: 168, ...store.keeperLook }, true, undefined, undefined, false, 'idle');
  let player = athlete(gl, look, true);
  parts.push(shopkeeper, player);
  // Mannequins, shoes and try-on avatars are built when first seen.
  const figures = new Map<number, Part>(),
    pairs = new Map<number, Part>(),
    fittings = new Map<string, Part>();
  function figure(i: number) {
    if (!figures.has(i)) {
      const d = displays[i] as Clothing;
      const who = item(d.name).who === 'Men' ? 'Male' : 'Female';
      const part = athlete(gl, mannequin(d.name as GarmentName, who, look), false);
      parts.push(part);
      figures.set(i, part);
    }
    return figures.get(i)!;
  }
  // Velvet busts wearing each necklace, at the avatar's scale.
  const busts = new Map<number, Part>();
  function bust(i: number) {
    if (!busts.has(i)) busts.set(i, indexed(jewelDisplay(displays[i].name as JewelName)));
    return busts.get(i)!;
  }
  function pair(i: number) {
    if (!pairs.has(i)) pairs.set(i, indexed(shoePair(displays[i].name as ShoeName)));
    return pairs.get(i)!;
  }
  function fitting(i: number, base: Look) {
    const d = displays[i] as Clothing;
    const worn: Look =
      d.kind === 'garment'
        ? { ...base, special: d.name as GarmentName, ...(setHats[d.name as GarmentName] as Partial<Look> | undefined) }
        : d.kind === 'jewel'
          ? ({ ...base, [jewelSlot[jewelKind(d.name)!]]: d.name } as Look)
          : { ...base, shoes: d.name as ShoeName };
    const key = JSON.stringify(worn);
    if (!fittings.has(key)) {
      const part = athlete(gl, worn, false);
      parts.push(part);
      fittings.set(key, part);
    }
    return fittings.get(key)!;
  }
  const bikes = new Map<number, Part>();
  function bike(i: number) {
    if (!bikes.has(i)) bikes.set(i, upload(bikeModel(displays[i].name as Vehicle)));
    return bikes.get(i)!;
  }
  // Sitting on a bike in a close-up, with the wheels turning on the spot.
  const sit = rideDrawer<Part>(gl, u, upload, (part, x, y, z, size, yaw) => draw(part, x, z, yaw, size, 0, y));
  const rider = indoorRider<Part>(gl, u, upload, (part, x, y, z, size, yaw, stride) => draw(part, x, z, yaw, size, stride, y));
  function draw(part: Part, x = 0, z = 0, yaw = 0, size = 1, stride = 0, y = 0) {
    gl.bindBuffer(gl.ARRAY_BUFFER, part.buffer);
    for (const bind of attrs) bind();
    gl.uniform3f(u.origin, x, y, z);
    gl.uniform1f(u.yaw, yaw);
    gl.uniform1f(u.sizing, size);
    gl.uniform1f(u.stride, stride);
    if (part.elements) {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, part.elements);
      gl.drawElements(gl.TRIANGLES, part.count, gl.UNSIGNED_SHORT, 0);
    } else gl.drawArrays(gl.TRIANGLES, 0, part.count);
  }
  function render(p: Pose, wearing: Look) {
    const target = displays[p.focus];
    const aspect = gl.drawingBufferWidth / gl.drawingBufferHeight;
    const sin = Math.sin(p.angle),
      cos = Math.cos(p.angle);
    const shoeView = target?.kind === 'shoe' && !p.trying;
    const jewelView = target?.kind === 'jewel' && !p.trying;
    const bikeView = target?.kind === 'bike';
    // Close-up framing for each kind of jewellery: [display range, display aim, try-on range, try-on aim].
    const frame = { Necklace: [0.64, 0.2, 1.45, 1.12], Earrings: [0.46, 0.2, 0.95, 1.38], Bracelet: [0.5, 0.16, 1.0, 0.72] }[
      (target?.kind === 'jewel' && jewelKind(target.name)) || 'Necklace'
    ];
    const centre = target ? { x: target.x, z: target.z } : p;
    const range = target
      ? (bikeView ? (p.trying ? (p.aside ? 3.2 : 2.75) : 2.15) : shoeView ? 0.9 : jewelView ? frame[0] : target.kind === 'jewel' ? frame[2] : target.kind === 'shoe' ? 1.5 : 2.6) * Math.cos(p.tilt)
      : Math.max(0.05, Math.min(
          4 * (p.distanceScale ?? 1),
          3.6 / Math.max(0.001, Math.tan(p.tilt)),
          sin > 0 ? (bounds.right - 0.35 - centre.x) / sin : sin < 0 ? (bounds.left + 0.35 - centre.x) / sin : Infinity,
          cos > 0 ? (cameraWall(store.exit) - centre.z) / cos : cos < 0 ? (bounds.back + 0.4 - centre.z) / cos : Infinity,
        ));
    const lookY = target
      ? bikeView
        ? p.trying ? 0.92 : 0.54
        : shoeView
        ? target.y + 0.035
        : jewelView
          ? target.y + frame[1]
          : target.kind === 'jewel'
            ? frame[3]
            : target.kind === 'shoe'
              ? 0.32
              : 0.8
      : 1.15;
    const aside = bikeView ? (p.aside ?? 0) : 0;
    const cx = centre.x + sin * range - cos * aside,
      cz = centre.z + cos * range + sin * aside,
      cy = lookY + Math.tan(p.tilt) * range;
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0.16, 0.12, 0.09, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(shader.pr);
    gl.uniform3f(u.camera, cx, cy, cz);
    gl.uniform3f(u.walker, centre.x, target ? 1 : 0, centre.z);
    gl.uniform1f(u.orbit, p.angle);
    gl.uniform1f(u.tilt, p.tilt);
    gl.uniform1f(u.aspect, aspect);
    gl.uniform1f(u.mirror, 1);
    gl.uniform1f(u.style, store.style);
    gl.uniform3fv(u.pools, pools);
    gl.uniform1f(u.glint, (Date.now() % 600000) / 1000);
    gl.uniform1f(u.lens, target ? Math.min(shoeView ? 2.1 : 1.9, aspect * 1.05) * p.zoom : 1.45);
    if (target) {
      // A turntable close-up: the display, or your own avatar trying it on.
      gl.uniform1f(u.mode, 6);
      draw(studio, centre.x, centre.z);
      gl.uniform1f(u.mode, 2);
      draw(plinth, centre.x, centre.z, 0, jewelView ? 0.42 : bikeView ? 1.4 : 1, 0, shoeView ? target.y - 0.065 : jewelView ? target.y - 0.04 : 0);
      if (target.kind === 'bike') {
        const turn = Date.now() % 600000 / 1000;
        if (p.trying) sit({ ...centre, yaw: Math.PI / 2, bike: target.name, travel: turn * 2.4 }, 0.055, player, 0.36, turn);
        else draw(bike(p.focus), centre.x, centre.z, Math.PI / 2, 1, 0, 0.055);
      } else if (p.trying) draw(fitting(p.focus, wearing), centre.x, centre.z, 0, 0.37);
      else if (target.kind === 'garment') draw(figure(p.focus), centre.x, centre.z, 0, 0.37);
      else if (target.kind === 'jewel') draw(bust(p.focus), centre.x, centre.z, 0, displaySize(target.name), 0, target.y - 2.3 * displaySize(target.name));
      else draw(pair(p.focus), centre.x, centre.z, 0.5, 0.42, 0, target.y - 0.02);
      gl.endFrameEXP?.();
      return;
    }
    gl.uniform1f(u.mode, 0);
    draw(floor);
    gl.uniform1f(u.mode, 1);
    draw(room);
    door(p, draw);
    gl.uniform1f(u.mode, 2);
    displays.forEach((d, i) => {
      const ahead = (cx - d.x) * sin + (cz - d.z) * cos;
      if (ahead < -2.5) return;
      if (d.kind === 'bike') draw(bike(i), d.x, d.z, d.yaw, 1, 0, d.y);
      else if (d.kind === 'garment') draw(figure(i), d.x, d.z, d.yaw, 0.37, 0, d.y);
      else if (d.kind === 'jewel') draw(bust(i), d.x, d.z, d.yaw, displaySize(d.name), 0, d.y - 2.3 * displaySize(d.name));
      else draw(pair(i), d.x, d.z, d.yaw, 0.42, 0, d.y);
    });
    gl.uniform1f(u.mode, 3);
    const dx = p.x - keeper.x,
      dz = p.z - keeper.z;
    const attention = Math.min(1, Math.max(0, (6 - Math.hypot(dx, dz)) / 3));
    draw(shopkeeper, keeper.x, keeper.z, keeper.yaw + attention * Math.atan2(dx, dz), 0.37);
    if (range > 1.2) rider(p, player);
    gl.endFrameEXP?.();
  }
  return {
    render,
    /** Rebuild the walking avatar after the player wears something new. */
    dress(next: Look) {
      gl.deleteBuffer(player.buffer);
      if (player.elements) gl.deleteBuffer(player.elements);
      parts.splice(parts.indexOf(player), 1);
      player = athlete(gl, next, true);
      parts.push(player);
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
