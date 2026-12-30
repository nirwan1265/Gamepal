import { barPose, barGlass, barBeat } from '../lounge/barGuests';
import type { ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { athlete, program } from '../components/sports/athletes';
import { withMoves, type Steps } from '../character/moves';
import { vertex } from '../lounge/worldVertex';
import { hall, roomProps, restingCue } from './mesh';
import { clubCast, clubPose } from './cast';
import { cabinet, pubDart } from './dartLane';
import { cameraFor, guests, players, companions, throwers } from './room';
import { readLook } from '../character/catalog';
import type { entrance } from './room';

const fragment = `
precision highp float;
varying vec3 world,col;
varying float luminous;
uniform vec3 camera,walker;
uniform float sizing;
void main(){
  vec3 c=col;
  vec2 p=world.xz;
  float x=abs(p.x);
  vec2 uv=vec2(x-3.85,p.y+4.+5.4*clamp(floor((-p.y-1.3)/5.4),0.,4.));
  float light=exp(-.52*dot(uv*vec2(.59,1.),uv*vec2(.59,1.)));
  float bar=exp(-.45*abs(p.y+30.7));
  float wall=exp(-1.5*length(vec3(11.-x,world.y-2.2,abs(uv.y)-2.7)));
  float lane=exp(-1.85*abs(2.7-abs(uv.y)))*smoothstep(6.,10.,x);
  float dist=length(world-camera);
  if(world.y>2.25 && dist<1.1 && sizing==1.)discard;
  if(world.y<.005){
    vec2 plank=fract(vec2(p.x*3.7,p.y*.54+floor(p.x*3.7)*.41));
    c=vec3(.39,.253,.19)*(.87+.088*sin(p.x*82.+2.*sin(p.y*4.))-.27*step(.965,max(plank.x,plank.y)));
    vec2 edge=vec2(2.64,1.99)-abs(uv);
    float border=min(edge.x,edge.y);
    if(border>0.){
      float weave=abs(sin(uv.x*13.)+cos(uv.y*13.));
      vec3 cream=vec3(.94,.72,.45);
      c=mix(vec3(.46,.133,.112),vec3(.66,.35,.192),.55+.42*cos(uv.x*6.)*cos(uv.y*6.));
      if(border<.34)c=vec3(.12,.163,.17);
      if(abs(border-.08)<.022||abs(border-.32)<.023||border<.022)c=cream;
      vec2 f=fract(uv*1.4)-.5;
      float petal=length(f)-.28-.09*cos(atan(f.y,f.x)*6.);
      if(abs(petal)<.038 || weave>1.85)c=mix(c,cream,.83);
      c*=.47+.53*smoothstep(.71,1.56,length(uv*vec2(.52,1.)));
    }
  }
  if(world.y<.005){
    float shade=length(p-walker.xz);
    if(p.y< -28.15)shade=min(shade,length(vec2(mod(x+.57,1.14)-.57,p.y+28.78)));
    c*=.38+.62*smoothstep(.08,.53,shade);
  }
  float entry=exp(-.43*length(vec3(min(abs(x-2.2),abs(x-6.9)),world.y-2.,p.y-1.65)));

  c*=vec3(1.1,.92,.765)*(.52+.84*light+.92*bar+.85*wall+entry+.56*lane);
  if(world.y>4.605 && world.y<4.615){
    float aisle=exp(-1.3*length(vec2(x,uv.y)));
    float edge=min(2.7-abs(uv.y),min(abs(x-1.29),min(abs(x-6.41),abs(x-11.33))));
    float bounce=.46+.36*light+.8*aisle+.28*lane+.28*bar;
    c=vec3(.65,.35,.165)*bounce*(.5+.5*smoothstep(.28,.85,abs(edge)));
    // Smoked glass over each fixture. Project the view ray onto the brass rail
    // and shades for moving, softened reflections without a second scene pass.
    vec2 pane=abs(uv);
    if(pane.x<2.05 && pane.y<1.24){
      vec2 ray=(world.xz-camera.xz)/max(.1,world.y-camera.y);
      vec2 rail=uv+ray*1.44;
      vec2 shade=uv+ray*2.0;
      float span=p.x<0.?.9472:1.2224;
      shade.x-=span*clamp(floor(shade.x/span+.5),-1.,1.);
      float glint=exp(-12.*abs(rail.y)-6.*max(0.,abs(rail.x)-span));
      c=vec3(.105,.099,.085)+vec3(.6,.35,.11)*glint
        +vec3(.53,.064,.045)*exp(-9.*dot(shade,shade))
        +vec3(.15,.105,.055)*(.5+.5*cos(rail.x*3.+rail.y*2.));
      float seam=min(abs(pane.x-1.025),pane.y);
      float border=min(2.05-pane.x,1.24-pane.y);
      if(seam<.036||border<.085)c=vec3(.24,.105,.052);
      if(abs(seam-.036)<.009||abs(border-.085)<.012)c=vec3(.66,.405,.2);
    }
  }
  if(world.y>.78&&world.y<.905&&light>.32)c*=vec3(1.04,1.25,1.14);
  if(sizing<.5)c=mix(c,col*vec3(1.1,1.,.94),.69);
  if(world.z>2.2)c=col*1.18;
  if(luminous>.5)c=col*1.52;
  c+=vec3(.5,.23,.062)*(.55*wall+.17*light+.11*bar);
  gl_FragColor=vec4(mix(c,vec3(.083,.052,.061),.33*smoothstep(5.,34.,dist)),1.);
}`;
export function roomRenderer(gl: GL, look = readLook(null)) {
  const shader = program(
    gl,
    '#define BAR_GUESTS\n#define CITY\n#define ROSIE\n' + vertex + clubPose + barPose,
    fragment,
  );
  const attrs = [
    shader.attr('pos', 3, 11, 0),
    shader.attr('normal', 3, 11, 3),
    shader.attr('pigment', 3, 11, 6),
    shader.attr('joint', 1, 11, 10),
  ];
  type Part = {
    buffer: ReturnType<GL['createBuffer']>;
    count: number;
    elements?: ReturnType<GL['createBuffer']>;
  };
  const cast = clubCast(gl, look);
  const parts: Part[] = [cast.player, cast.staff, ...cast.patrons, ...cast.shooters];
  function mesh(data: Float32Array) {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const part = { buffer, count: data.length / 11 };
    parts.push(part);
    return part;
  }
  const regulars = guests.map(({ look, drink }) => {
    const person = athlete(
      gl,
      look,
      true,
      undefined,
      undefined,
      false,
      look.frame === 'Male' ? 'idle' : undefined,
    );
    parts.push(person);
    return { person, glass: mesh(barGlass(drink)) };
  });
  const room = mesh(hall()),
    props = roomProps();
  const door = mesh(props.door),
    left = mesh(props.left),
    right = mesh(props.right);
  const cue = mesh(props.cue),
    glass = mesh(props.glass),
    white = mesh(props.white),
    red = mesh(props.red);
  const boards = throwers.map((q) => mesh(cabinet(q.t.number))),
    dart = mesh(pubDart());
  const rest = mesh(restingCue());
  const { loc } = shader;
  const origin = loc('origin'),
    size = loc('sizing'),
    yaw = loc('yaw'),
    stride = loc('stride'),
    pose = loc('tablePose'),
    walker = loc('walker'),
    moves = { body: loc('body'), motion: loc('motion') };
  const camera = loc('camera'),
    orbit = loc('orbit'),
    tilt = loc('tilt'),
    aspect = loc('aspect');
  function paint(
    part: Part,
    x = 0,
    y = 0,
    z = 0,
    angle = 0,
    scale = 1,
    walk = 0,
    role = 0,
    phase = 0,
    time = 0,
    toast = 0,
  ) {
    gl.bindBuffer(gl.ARRAY_BUFFER, part.buffer);
    for (const bind of attrs) bind();
    gl.uniform3f(origin, x, y, z);
    gl.uniform1f(size, scale);
    gl.uniform1f(yaw, angle);
    gl.uniform1f(stride, walk);
    gl.uniform4f(pose, role, phase, time, -toast);
    if (part.elements) {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, part.elements);
      gl.drawElements(gl.TRIANGLES, part.count, gl.UNSIGNED_SHORT, 0);
    } else gl.drawArrays(gl.TRIANGLES, 0, part.count);
  }
  return {
    draw(p: typeof entrance, time = 0, facing = p.angle + Math.PI, steps: Steps = { stride: 0 }) {
      gl.useProgram(shader.pr);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.enable(gl.DEPTH_TEST);
      gl.clearColor(0.08, 0.05, 0.06, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const eye = cameraFor(p);
      gl.uniform3f(camera, eye.x, eye.y, eye.z);
      gl.uniform3f(walker, p.x, 0, p.z);
      gl.uniform1f(orbit, p.angle);
      gl.uniform1f(tilt, eye.tilt);
      gl.uniform1f(aspect, gl.drawingBufferWidth / gl.drawingBufferHeight);
      paint(room);
      paint(door, 0, 0, 1.86, Math.PI);
      const slide = Math.min(1.34, Math.max(0, 2.7 - 1.52 * Math.hypot(p.x, p.z - 1.55)));
      paint(left, slide, 0, 1.29, Math.PI);
      paint(right, -slide, 0, 1.29, Math.PI);
      const visible = (x: number, z: number) =>
        (eye.x - x) * Math.sin(p.angle) + (eye.z - z) * Math.cos(p.angle) > -0.4;
      players.forEach(({ t, sign, x, z }, i) => {
        if (!visible(x, z)) return;
        const a = sign === 1 ? 0 : Math.PI;
        const clock = (time + i * 1.19) % 5;
        const pull =
          clock < 1.7
            ? -0.17 + 0.15 * Math.cos(7 * clock)
            : clock < 1.84
              ? -0.32 + (clock - 1.7) * 3.2
              : Math.max(-0.16, 0.128 - (clock - 1.84) * 0.45);
        paint(cast.shooters[(i + (sign < 0 ? 1 : 0)) % 3], x, 0, z, a, 0.36, 0, -1, pull / 0.36);
        const axis = t.x - 0.71;
        paint(cue, axis, 0.83, z + sign * pull, a);
        const travel = Math.max(0, clock - 1.81);
        const hit = 0.43 + t.half * 0.53 - 0.924;
        const run = Math.min(hit, travel * 1.38);
        paint(white, axis, 0.825, z + sign * (0.924 + run));
        const outgoing = Math.max(0, travel - hit / 1.38);
        paint(red, axis, 0.825, t.z + sign * (0.068 + 0.5 * (1 - Math.exp(-outgoing * 2.6))));
      });
      companions.forEach(({ x, z, yaw }, i) => {
        if (!visible(x, z)) return;
        const angle = yaw + 0.09 * Math.sin(time + i * 1.4);
        paint(cast.patrons[(i + 2) % 4], x, 0, z, angle, 0.36, 0, -5, 0, time + i);
        paint(
          rest,
          x + 0.306 * Math.cos(angle) + 0.29 * Math.sin(angle),
          0,
          z + 0.29 * Math.cos(angle) - 0.306 * Math.sin(angle),
          angle,
        );
      });
      throwers.forEach(({ x, z, t }, i) => {
        const side = t.side,
          angle = (side * Math.PI) / 2;
        if (visible(side * 10.94, t.z)) paint(boards[i], side * 10.94, 0, t.z, -angle);
        if (!visible(x, z) && !visible(side * 10.94, t.z)) return;
        const clock = (time + i * 1.31) % 3.9;
        const reach = Math.min(1, Math.max(0, (clock - 1.08) * 6), Math.max(0, (2.95 - clock) * 1.4));
        paint(cast.shooters[(i + 1) % 3], x, 0, z, angle, 0.36, 0, -4, reach, time + i);
        const u = Math.min(1, Math.max(0, (clock - 1.245) / 0.26));
        const hand = x + side * (0.77 + 1.37 * reach) * 0.36;
        const height = (3.93 - 0.31 * reach) * 0.36;
        const y = height + (1.78 + 0.19 * Math.sin(i * 7) - height) * u + 0.33 * u * (1 - u);
        paint(
          dart,
          hand + (side * 10.94 - hand) * u,
          y,
          z - side * 0.36 * (0.76 - 0.04 * reach) + 0.11 * u * Math.cos(i * 2),
          angle,
        );
      });
      if (visible(0, -29.5)) {
        guests.forEach(({ x, z, yaw }, i) => {
          if (!visible(x, z) || p.z > -10) return;
          const { sip, lift, clock } = barBeat(time, i);
          paint(regulars[i].person, x, 0, z, yaw, 0.36, 0, -6, sip, clock, lift);
          paint(regulars[i].glass, x, 0, z, yaw, 0.36, 0, -7, sip, clock, lift);
        });
        const cycle = time * 1.06;
        const serve = Math.max(0, Math.cos(cycle));
        const x = 1.17 * Math.cos(cycle * 0.5);
        paint(cast.staff, x, 0.39, -31.14, 0, 0.36, 0, -3, serve, time);
        paint(
          glass,
          x + 0.36 * (0.52 - 0.24 * serve),
          0.39 + 0.36 * (3.64 - 0.76 * serve),
          -31.14 + 0.36 * (0.9 + 1.23 * serve),
        );
        for (const u of [-4.4, -2.6, 2.6, 4.4]) paint(glass, u, 1.285, -30);
      }
      withMoves(gl, moves, steps, time, () =>
        paint(cast.player, p.x, 0, p.z, facing, 0.36, steps.stride),
      );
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
