import { watch, glassCases } from './watches';
import { indoorRider, type IndoorPose } from '../lounge/indoor';
import type { ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { athlete, program } from '../components/sports/athletes';
import { vertex } from '../lounge/worldVertex';
import { villageMesh } from '../lounge/mesh';
import type { Look } from '../character/catalog';
import { tableCast } from '../character/tableCast';
import { couture, fittingHead } from './couture';
import { cabin } from './cabin';
import type { Model } from '../character/geometry';
import { lineup, staff, type Level } from './gallery';
import { hall, liftSign } from './hall';
import { vehicle } from './vehicles';

const fragment = `
precision highp float;
varying vec3 col,world,surfaceNormal;
uniform vec3 camera,walker;
uniform float mode,level;
varying vec4 cloth;
void main(){
 vec3 c=col;
 vec2 p=world.xz;
 float d=length(world-camera);
 float ceiling=mod(p.y+3.,8.)-4.;

 bool inspection=walker.y>.5;
 bool bike=level>1.5;
 bool watches=level>2.5;
 bool boutique=level<.5||watches;
 if(mode>5.5){
   vec3 ray=normalize(world-camera);
   vec3 centre=walker-camera;
   centre.y=(watches?1.48:1.)-camera.y;
   float light=pow(max(0.,dot(normalize(centre),ray)),18.);
   vec3 backdrop=watches?vec3(.041,.05,.087):vec3(.155,.105,.136);
   gl_FragColor=vec4(backdrop+light*(watches?vec3(.235,.261,.339):vec3(.61,.528,.448)),1.);
   return;
 }
 if(mode>4.5){
   vec3 v=normalize(camera-world);
   float fresnel=pow(1.-abs(dot(v,normalize(surfaceNormal))),3.);
   float glint=smoothstep(.96,1.,sin(6.*(world.x+world.z*.75+world.y*.53)));
   gl_FragColor=vec4(.7,.9,1.,.068+.27*fresnel+.095*glint);return;
 }
 vec2 offset=inspection?p-walker.xz:vec2(p.x-sign(p.x)*5.4,ceiling);
 if(boutique&&!inspection)offset=vec2(abs(p.x)-3.6,mod(p.y+8.25,4.5)-2.25);
 float pool=length(offset);
 float radius=boutique?1.25:bike?1.91:3.;
 if(mode<.5){
   vec2 t=abs(fract(p*.74)-.5);
   float tile=smoothstep(.491,.5,max(t.x,t.y))*(1.-smoothstep(4.,18.,d));
   c=vec3(.091,.097,.121)+vec3(.11,.105,.102)*exp(-.21*p.x*p.x);
   if(boutique){
     float marble=sin(4.9*p.x+1.72*p.y+.45*sin(p.y*5.1)+.33*sin(2.7*p.x+3.2*p.y));
     c=watches?vec3(.87,.821,.736):vec3(.846,.74,.665);
     c-=.045*pow(abs(marble),17.)+.026*sin(p.y*1.65+p.x*.63);
     tile*=.245;
     if(inspection)c*=.33+.67*smoothstep(.04,.54,pool);
   }
   if(!boutique&&p.y< -3. && p.y> -27. && (walker.y<.5 || distance(p,walker.xz)<3.6)){
     float glow=1.-smoothstep(.6,radius+1.4,pool);
     c+=vec3(.38,.375,.37)*glow;
     if(pool<radius) {
       float a=(inspection?walker.y>1.5:p.x>0.)?2.59:.55;
       vec2 local=mat2(cos(a),-sin(a),sin(a),cos(a))*offset;
       float shadow=length(local/(bike?vec2(1.29,.53):vec2(2.62,1.2)));
       c*=.12+.88*smoothstep(.55,1.14,shadow);
       vec2 tire=abs(local)-(bike?vec2(.84,0.):vec2(1.61,.94));
       c*=.28+.72*smoothstep(.04,.38,length(tire));
       tile=0.;
     }
     if(abs(pool-radius)<.021)c=vec3(1.,.81,.54);
     if(abs(pool-radius-.09)<.021)c=vec3(.78,.82,.9);
   }
   if(inspection&&boutique){
     c=(watches?vec3(.085,.093,.142):vec3(.213,.154,.183));
     c+=vec3(.38,.29,.24)*exp(-pool*pool*.32)*(watches?.35:1.);
     c*=.35+.65*smoothstep(.09,.54,pool);
     tile=0.;
   }
   c*=1.-tile*.52;
   if(walker.y<.5)c*=.46+.54*smoothstep(.08,.53,length(p-walker.xz));
   gl_FragColor=vec4(c,boutique?.73:.84);return;
 }
 if(mode<1.5){
   if(boutique){
     c*=1.18;
     if(watches&&world.y>3.36&&world.y<4.44&&abs(p.x)<1.5&&col.r>col.b*1.7){
       float z=p.y< -18.8?-23.:p.y< -10.?-14.6:-5.9;
       vec2 grid=fract(vec2(atan(p.x,p.y-z)*8.276+floor(world.y*8.)*.5,world.y*8.))-.5;
       c=mix(c,vec3(1.,.979,.858),1.-smoothstep(.29,.38,length(grid)));
     }
   }else{
   c*=.56+.56*(1.-smoothstep(1.,5.,pool));
   if(col.r>.6)c=col*1.38;
   if(col.r>.21&&col.r>col.b*1.25)c+=vec3(.21,.13,.07)*pow(.5+.5*cos(world.y*1.12-.5),4.);
   }
 }else if(mode<2.5){
   vec3 v=normalize(camera-world);
   vec3 n=normalize(surfaceNormal);
   if(dot(n,v)<0.) n=-n;
   vec3 r=reflect(-v,n);
   float edge=pow(1.-max(0.,dot(n,v)),3.);
   float shine=smoothstep(.68,.85,r.y);
   float strip=smoothstep(.958,.998,cos(16.*r.y+1.7*r.x+world.x*.36));
   float rim=smoothstep(.965,1.,cos(9.*r.x+1.6*r.y));
   c=col*(.63+.56*max(n.y,0.)+.31*abs(n.z));
   c+=vec3(.64,.73,.88)*(.11*shine+.24*edge+.36*strip*smoothstep(-.14,.44,r.y));
   c+=vec3(1.,.82,.58)*(.23*rim+.18*strip)*smoothstep(.05,.68,r.y);
   c-=.63*max(vec3(0.),c-.81);
   if(col.g>.73&&col.b>.75)c*=1.34;
   if(watches){
     float flare=pow(.5+.5*cos(17.*r.x+7.*r.y+2.*cloth.y),6.);
     float grain=.017*sin(490.*cloth.y+sin(cloth.x*243.));
     float angle=atan(cloth.x,cloth.y);
     c*=.88+.15*cos(21.*r.y-4.*r.x)+.33*flare;
     c+=col*(grain+.112*cos(5.*angle)*step(length(cloth.xy),.42));
     c+=vec3(.91,.932,.95)*(.21*flare+.23*edge)*smoothstep(.085,.47,col.r);
     if(abs(cloth.y)>.59&&col.r>.45)c*=.8+.2*cos(68.295*(abs(cloth.y)-.42));
   }
 }else if(mode>3.5){
   vec3 n=normalize(surfaceNormal), v=normalize(camera-world);
   float edge=pow(1.-abs(dot(n,v)),2.);
   float shine=pow(abs(dot(n,normalize(v+vec3(.55,.83,.36)))),14.);
   vec2 uv=vec2(cloth.x+cloth.z*.64,cloth.y);
   float kind=floor(cloth.w+.5);
   c*=1.12;
   if(kind==1.)c+=vec3(1.,.76,.86)*(.36*shine+.095*edge);
   if(kind==2.||kind==4.||kind==7.){
     vec2 b=fract(uv*vec2(6.,5.)+vec2(.28*sin(uv.y*16.),.15*sin(uv.x*24.)))-.5;
     float petal=.26+.103*cos(atan(b.y,b.x)*5.);
     float flower=1.-smoothstep(.025,.073,abs(length(b)-petal));
     if(kind==2.){
       if((abs(cloth.x)>.55||cloth.y<1.2)&&length(b)>petal+.01&&abs(b.x*b.y)>.018)discard;
       c+=vec3(.13,.09,.14)*(flower+.28*edge);
     }else if(kind==4.)c+=vec3(.29,.25,.17)*(flower-.33+.69*shine);
     else c*=.78+.6*smoothstep(.12,.72,sin(37.*uv.y+8.*sin(7.*uv.x)));
   }
   if(kind==3.||kind==8.){
     vec2 b=fract(uv*9.)-.5;
     float facet=dot(normalize(vec3(b,.19)),v);
     float flash=pow(abs(cos(13.*facet)),16.);
     if(kind==3.)c*=.58+.3*facet+.35*step(.3,abs(b.x)+abs(b.y));
     c+=vec3(.95,.95,1.)*(flash*.77+shine*.41);
   }
   if(kind==5.)c+=vec3(.125,.09,.13)*(edge+.55*shine);
   if(kind==6.)c*=1.+.037*sin(240.*uv.x)*cos(224.*uv.y);
 }else c*=1.12;
 gl_FragColor=vec4(c*(1.-.62*smoothstep(8.,51.,d)),1.);
}`;

export type Pose = IndoorPose & {
  level: Level;
  interior: boolean;
  focus: number;
  zoom: number;
};
type Part = {
  buffer: ReturnType<GL['createBuffer']>;
  elements?: ReturnType<GL['createBuffer']>;
  count: number;
};
export function showroom(gl: GL, look: Look) {
  const shader = program(gl, '#define CITY\n#define GALLERY\n' + vertex, fragment);
  const attrs = [
    shader.attr('pos', 3, 11, 0),
    shader.attr('normal', 3, 11, 3),
    shader.attr('pigment', 3, 11, 6),
    shader.attr('finish', 1, 11, 9),
    shader.attr('joint', 1, 11, 10),
  ];
  const u = Object.fromEntries(
    [
      'aspect',
      'camera',
      'walker',
      'mode',
      'level',
      'mirror',
      'lens',
      'orbit',
      'tilt',
      'origin',
      'yaw',
      'sizing',
      'stride',
      'riding',
      'motion',
      'dive',
      'body',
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
  const levels = new Map<Level, { room: Part; sign: Part }>(),
    glass = upload(glassCases()),
    floorMesh = villageMesh();
  floorMesh.quad([-10, 0, 4], [10, 0, 4], [10, 0, -28], [-10, 0, -28], '#171822');
  const floor = upload(floorMesh.vertices());
  // Use a seamless surround behind the fitting mirror and watch close-ups.
  const backdrop = villageMesh();
  backdrop.box(0, -10, -15, 24, 20, 24, '#141820');
  const studio = upload(backdrop.vertices());
  function garment(m: Model): Part {
    const part: Part = upload(new Float32Array(m.vertices));
    part.elements = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, part.elements);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.indices), gl.STATIC_DRAW);
    part.count = m.indices.length;
    return part;
  }
  // Lazily upload displays and fitting-room meshes only when seen.
  const exhibits = new Map<number, Part>(),
    fitted = new Map<number, Part>(),
    cabins = new Map<number, Part>();
  let face: Part | undefined;
  function exhibit(i: number) {
    const item = lineup[i];
    if (!exhibits.has(i))
      exhibits.set(
        i,
        item.level === 0
          ? garment(couture(i))
          : upload(item.level === 3 ? watch(item.watchId) : vehicle(item, item.bike)),
      );
    return exhibits.get(i)!;
  }
  const player = athlete(gl, look, true);
  const agents = staff.map(({ cast }, i) =>
    athlete(
      gl,
      {
        ...tableCast[cast].look,
        hat: 'None',
        outfit: 'Gala',
        fabric: '#161823',
        trim: '#fff6e2',
        height: 170,
        necklace: 'None',
        bangles: 'None',
        ...(i === 0 ? { hair: 'Waves', hairColor: '#c2905a' } : {}),
      },
      true,
      undefined,
      undefined,
      false,
      'idle',
    ),
  );
  parts.push(player, ...agents);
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
  function render(p: Pose) {
    const target = lineup[p.focus],
      aspect = gl.drawingBufferWidth / gl.drawingBufferHeight;
    const sin = Math.sin(p.angle),
      cos = Math.cos(p.angle);
    // Use the centre of the room for a full orbit clear of walls and reception.
    const { x, z } = target ? { x: 0, z: -15 } : p;
    const fitting = target?.level === 0,
      timepiece = target?.level === 3;
    const inside = p.interior && target?.level === 1;
    const range = target
      ? (timepiece ? 3.32 : fitting ? 3.2 * Math.max(1, look.height / 170) : target.bike ? 3.15 : 5.5) *
        Math.cos(p.tilt)
      : Math.min(
          4.22 * (p.distanceScale ?? 1),
          3.82 / Math.max(0.001, Math.tan(p.tilt)),
          sin > 0 ? (9.58 - x) / sin : sin < 0 ? (-9.58 - x) / sin : Infinity,
          cos > 0 ? (3.76 - z) / cos : cos < 0 ? (-27.7 - z) / cos : Infinity,
        );
    const cx = x + sin * range,
      cz = z + cos * range;
    const cy =
      (target
        ? timepiece
          ? 1.48
          : fitting
            ? (0.99 * look.height) / 170
            : target.bike
              ? 0.58
              : target.type === 'Heritage'
                ? 0.87
                : 0.64
        : 1.17) +
      Math.tan(p.tilt) * range;
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0.036, 0.038, 0.052, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(shader.pr);
    if (inside) gl.uniform3f(u.camera, 0.43, 1.19, z + 0.18);
    else gl.uniform3f(u.camera, cx, cy, cz);
    gl.uniform3f(u.walker, x, target ? (target.x > 0 ? 2 : 1) : 0, z);
    gl.uniform1f(u.level, p.level);
    gl.uniform1f(u.orbit, p.angle);
    gl.uniform1f(u.tilt, p.tilt);
    gl.uniform1f(u.aspect, aspect);
    gl.uniform1f(
      u.lens,
      inside
        ? 1.36 * p.zoom
        : timepiece || fitting
          ? 2.32 * p.zoom
          : target
            ? Math.min(target.bike ? 2.48 : 2.45, aspect * (target.bike ? 1.84 : 1.48)) * p.zoom
            : 1.4,
    );
    function displays(reflected: boolean) {
      gl.uniform1f(u.mirror, reflected ? -1 : 1);
      gl.uniform1f(u.mode, 2);
      if (inside) return;
      if (target) {
        if (fitting) {
          if (!fitted.has(p.focus)) fitted.set(p.focus, garment(couture(p.focus, look)));
          gl.uniform1f(u.mode, 4);
          draw(fitted.get(p.focus)!, x, z, 0, 0.37);
          gl.uniform1f(u.mode, 3);
          face ??= garment(fittingHead(look));
          draw(face, x, z, 0, 0.37);
        } else if (timepiece) draw(exhibit(p.focus), x, z, 0, 1, 0, 1.48);
        else draw(exhibit(p.focus), x, z, target.yaw);
        return;
      }
      lineup.forEach((q, i) => {
        if (q.level !== p.level) return;
        const ahead = (cx - q.x) * sin + (cz - q.z) * cos;
        if (ahead < -3 || (reflected && ahead > 19)) return;
        if (q.level === 3) {
          for (const k of [-1, 0, 1]) {
            const yaw = q.yaw + Math.sign(q.yaw) * k * 0.28;
            draw(exhibit(i), q.x, q.z + k * 1.16, yaw, 0.244, 0, 1.395);
          }
          return;
        }
        if (
          q.level !== 0 &&
          ahead < range &&
          Math.abs((cx - q.x) * cos - (cz - q.z) * sin) < (q.bike ? 1.28 : 2.46)
        )
          return;
        if (q.level === 0) {
          gl.uniform1f(u.mode, 4);
          draw(exhibit(i), q.x, q.z, q.yaw, 0.493, 0, 0.218);
        } else draw(exhibit(i), q.x, q.z, q.yaw);
      });
    }
    // Reflected silhouettes show through the polished floor, which writes depth
    // before the actual displays. There is no offscreen framebuffer on phones.
    if (!levels.has(p.level))
      levels.set(p.level, { room: upload(hall(p.level)), sign: upload(liftSign(p.level)) });
    const { room, sign } = levels.get(p.level)!;
    displays(true);
    if (!target && (p.level === 0 || p.level === 3)) {
      gl.uniform1f(u.mode, 1);
      draw(room);
    }
    gl.uniform1f(u.mirror, 1);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1f(u.mode, 0);
    draw(floor);
    gl.disable(gl.BLEND);
    gl.uniform1f(u.mode, 1);

    if (fitting || timepiece) {
      gl.uniform1f(u.mode, 6);
      draw(studio);
    } else {
      draw(room);
      draw(sign, 0, 3.68, Math.PI);
    }
    if (inside) {
      if (!cabins.has(p.focus)) cabins.set(p.focus, upload(cabin(target)));
      gl.uniform1f(u.mode, 3);
      draw(cabins.get(p.focus)!, 0, z);
    }
    displays(false);
    if (!target) {
      gl.uniform1f(u.mode, 3);
      staff.forEach((q, i) => {
        const dx = p.x - q.x,
          dz = p.z - q.z;
        const turn = Math.atan2(dx, dz) - q.yaw;
        const attention = Math.min(1, Math.max(0, (4 - Math.hypot(dx, dz)) / 2));
        const angle = q.yaw + attention * Math.atan2(Math.sin(turn), Math.cos(turn));
        draw(agents[i], q.x, q.z, angle, 0.38);
      });
      if (range > 1.24)
        rider(p, player);
    }
    if (p.level === 3 && !target) {
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      gl.uniform1f(u.mode, 5);
      draw(glass);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    gl.endFrameEXP?.();
  }
  return {
    render,
    dispose() {
      for (const part of parts) {
        gl.deleteBuffer(part.buffer);
        if (part.elements) gl.deleteBuffer(part.elements);
      }
      gl.deleteProgram(shader.pr);
    },
  };
}
