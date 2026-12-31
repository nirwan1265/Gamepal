// Draws the farm. Every model is built once, kept while it is in use, and shared by copies.
import type { ExpoWebGLRenderingContext as GL } from 'expo-gl';
import type { Look } from '../character/catalog';
import { withMoves, type Steps } from '../character/moves';
import { athlete, program } from '../components/sports/athletes';
import { focal } from '../lounge/terrain';
import { busMesh } from '../lounge/market';
import { vertex } from '../lounge/worldVertex';
import { animalOf } from './animals';
import { bubbleMesh } from './bubbles';
import { buildings, decor, type BuildingId, type DecorId } from './buildings';
import { decorMesh } from './decorMesh';
import { growth, level, stage, wants, type Farm, type Thing } from './farm';
import { fenceMesh } from './fenceMesh';
import { across, land, middle, plotsAcross, sizeOf, touching, type Spot } from './grid';
import { fieldMesh, gathered, landSign, lawnMesh, markMesh, outlineMesh, plotMiddle, wildMesh } from './ground';
import { homeMesh } from './homeMesh';
import { homes, type HomeId } from './homes';
import { buildingMesh } from './houses';
import { cropMesh, treeMesh } from './plants';
import { animalSpot, bubbleAt, type Camera, type Point } from './plot';
import { villageMesh } from './shapes';
import { stationMesh, wheelMesh, wheelSpot } from './stationMesh';
import { stations, type StationId } from './stations';
import { valleyMesh } from './valley';

const fragment = `
precision highp float;
varying vec3 world;
varying vec3 col;
varying float distanceFog;
uniform float shadowPlane, surface; // surface: 1 grass, 2 soil, 0 plain, -1 see-through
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
 if(shadowPlane>0.){gl_FragColor=vec4(.09,.08,.11,.27);return;}
 vec3 c=col;
 if(surface>0.){
   vec2 uv=world.xz+world.y*vec2(.94,.51);
   float variation=.6*noise(uv*1.3)+.4*noise(uv*29.);
   if(surface>1.5)c*=.82+.38*variation;
   else{
     c*=.91+.19*variation;
     if(world.y<.02)c*=.88+.2*noise(uv*.46);
   }
 }
 c=mix(c,vec3(.78,.89,1.),min(.88,distanceFog*1.3));
 gl_FragColor=vec4(c,surface<0.?.5:1.);
}`;

export type Farmer = Point & Steps & { yaw: number; work: number };
/** Something being placed or moved. `moving` is the thing it stands in for. */
export type Ghost = { kind: string; what?: string; at: Spot; ok: boolean; moving?: number };
export type FarmScene = {
  camera: Camera;
  farmer: Farmer;
  farm: Farm;
  /** The clock for growing, and seconds of animation (0 when motion is reduced). */
  now: number;
  time: number;
  /** A visit shows the farm without its bubbles. */
  visiting?: boolean;
  selected?: number;
  ghost?: Ghost;
  bursts: (Point & { y: number; age: number })[];
};

/** The model for a thing that stands on the farm. Crops and animals are drawn apart. */
function thingMesh(kind: string, detail?: string) {
  if (Object.hasOwn(buildings, kind)) return buildingMesh(kind as BuildingId, detail);
  if (Object.hasOwn(homes, kind)) return homeMesh(kind as HomeId);
  if (Object.hasOwn(stations, kind)) return stationMesh(kind as StationId);
  return decorMesh(kind as DecorId);
}
/** What to show in the bubble over a thing. */
export function bubbleOf(t: Thing, now: number): string | undefined {
  const need = wants(t, now);
  if (need === 'water') return 'waterDrop';
  if (need === 'feed') return 'hungry';
  if (need !== 'collect') return;
  if (t.kind === 'well') return 'waterDrop';
  return t.plant?.what ?? t.what ?? (t.animals ? homes[t.kind as HomeId].gives : t.jobs?.[0].what);
}

export function farmRenderer(gl: GL, look: Look) {
  const shader = program(gl, '#define FARM\n' + vertex, fragment);
  const attrs = [shader.attr('pos', 3, 11, 0), shader.attr('normal', 3, 11, 3), shader.attr('pigment', 3, 11, 6), shader.attr('joint', 1, 11, 10)];
  const u = Object.fromEntries(
    ['camera', 'aspect', 'orbit', 'tilt', 'origin', 'yaw', 'sizing', 'stride', 'body', 'motion', 'dive', 'tending', 'shadowPlane', 'surface', 'breeze', 'emerging'].map((k) => [k, shader.loc(k)]),
  );
  function upload(data: Float32Array) {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return { buffer, count: data.length / 11 };
  }
  type Part = ReturnType<typeof upload>;
  const player = athlete(gl, look, true);
  const valley = upload(valleyMesh()),
    bus = upload(busMesh());
  const parts = new Map<string, Part>();
  const used = new Set<string>();
  function model(key: string, build: () => Float32Array) {
    used.add(key);
    if (!parts.has(key)) parts.set(key, upload(build()));
    return parts.get(key)!;
  }
  // The ground is one mesh, made again only when land, paths or beds change.
  const pieces = new Map<string, Float32Array>();
  const piece = (key: string, build: () => Float32Array) => {
    if (!pieces.has(key)) pieces.set(key, build());
    return pieces.get(key)!;
  };
  const shoots = new Map<number, { stage: number; start: number }>();

  function draw(part: Part, x = 0, y = 0, z = 0, scale = 1, yaw = 0, stride = 0, shadow = 0) {
    gl.bindBuffer(gl.ARRAY_BUFFER, part.buffer);
    for (const bind of attrs) bind();
    gl.uniform3f(u.origin, x, y, z);
    gl.uniform1f(u.sizing, scale);
    gl.uniform1f(u.yaw, yaw);
    gl.uniform1f(u.stride, stride);
    const paint = () => {
      if (part === player) {
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, player.elements);
        gl.drawElements(gl.TRIANGLES, part.count, gl.UNSIGNED_SHORT, 0);
      } else gl.drawArrays(gl.TRIANGLES, 0, part.count);
    };
    if (shadow) {
      gl.uniform1f(u.shadowPlane, shadow);
      gl.enable(gl.BLEND);
      paint();
      gl.disable(gl.BLEND);
      gl.uniform1f(u.shadowPlane, 0);
    }
    paint();
  }
  function drawGround(f: Farm, hidden?: number) {
    const lv = level(f.xp);
    const open = (plot: number) => land[plot].level <= lv && touching(f.land, plot);
    const wild = Array.from({ length: plotsAcross ** 2 }, (_, i) => i).filter((i) => !f.land.includes(i));
    const paths = f.things.filter((t) => t.kind === 'path' && t.id !== hidden);
    const grassKey = 'ground ' + f.land + ' ' + wild.map((p) => +open(p)) + ' ' + paths.map((t) => t.x + across * t.z);
    gl.uniform1f(u.surface, 1);
    draw(
      model(grassKey, () =>
        gathered([
          ...f.land.map((p) => ({ mesh: piece('lawn', lawnMesh), ...plotMiddle(p) })),
          ...wild.map((p) => ({ mesh: piece('wild' + (p % 3), () => wildMesh(p % 3)), ...plotMiddle(p) })),
          ...paths.map((t) => ({ mesh: piece('path', () => decorMesh('path')), y: 0.012, ...middle('path', t) })),
        ]),
      ),
    );
    draw(model('fence ' + f.fence + ' ' + f.land, () => fenceMesh(f.land, f.fence)));
    return { wild, open };
  }
  function drawBeds(f: Farm, now: number, hidden?: number) {
    const beds = f.things.filter((t) => t.kind === 'field' && t.id !== hidden);
    const wet = (t: Thing) => {
      if (!t.plant) return false;
      const g = growth(t.plant, now);
      return t.plant.drinks > 0 && !g.thirsty;
    };
    gl.uniform1f(u.surface, 2);
    if (beds.length)
      draw(
        model('beds ' + beds.map((t) => t.x + across * t.z + (wet(t) ? 'w' : '')), () =>
          gathered(beds.map((t) => ({ mesh: piece(wet(t) ? 'wet' : 'dry', () => fieldMesh(wet(t))), y: 0.012, ...middle('field', t) }))),
        ),
      );
  }

  return {
    draw({ camera: cam, farmer, farm: f, now, time: t, visiting, selected, ghost, bursts }: FarmScene) {
      used.clear();
      const w = gl.drawingBufferWidth,
        h = gl.drawingBufferHeight;
      gl.viewport(0, 0, w, h);
      gl.clearColor(0.54, 0.81, 0.97, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(shader.pr);
      gl.uniform3f(u.camera, cam.x, cam.y, cam.z);
      gl.uniform1f(u.tilt, cam.tilt);
      gl.uniform1f(u.orbit, cam.angle);
      gl.uniform1f(u.aspect, w / h);
      const [c, s] = [Math.cos(cam.angle), Math.sin(cam.angle)];
      /** Leave out what is behind the camera or off to the side. */
      const seen = (x: number, z: number, r = 4) => {
        const ahead = -(x - cam.x) * s - (z - cam.z) * c,
          side = (x - cam.x) * c - (z - cam.z) * s;
        return ahead > -r && Math.abs(side) < r + ((ahead + cam.y) * (w / h)) / focal;
      };

      gl.uniform1f(u.surface, 1);
      draw(valley);
      const { wild, open } = drawGround(f, ghost?.moving);
      drawBeds(f, now, ghost?.moving);
      gl.uniform1f(u.surface, 0);
      for (const p of wild) {
        const at = plotMiddle(p);
        if (seen(at.x, at.z)) draw(model('sign ' + p + open(p), () => landSign(p, open(p))), at.x, 0.014, at.z, 1.25, cam.angle, 0, 0.03);
      }
      drawBus(t);

      // Crops, trees, buildings and animals.
      const things = f.things.filter((q) => q.id !== ghost?.moving && q.kind !== 'path');
      for (const q of things) {
        const { x, z } = middle(q.kind, q);
        if (!seen(x, z)) continue;
        if (q.kind === 'field') drawCrop(q, x, z, now, t, Math.hypot(x - cam.x, z - cam.z) < 17);
        else drawThing(f, q, x, z, now, t);
      }
      for (const id of [...shoots.keys()]) if (!things.some((q) => q.id === id && q.plant)) shoots.delete(id);

      // The outline of the chosen thing, and the thing in the player's hand.
      const chosen = things.find((q) => q.id === selected);
      if (chosen) {
        const [tw, td] = sizeOf(chosen.kind, chosen.turn),
          m = middle(chosen.kind, chosen);
        draw(model('line ' + tw + ' ' + td, () => outlineMesh(tw, td)), m.x, chosen.kind === 'field' ? 0.1 : 0.05, m.z);
      }
      if (ghost) {
        // Always in sight, even behind the barn.
        gl.clear(gl.DEPTH_BUFFER_BIT);
        const m = middle(ghost.kind, ghost.at),
          [tw, td] = sizeOf(ghost.kind, ghost.at.turn);
        const copy: Thing = { ...(f.things.find((q) => q.id === ghost.moving) ?? { id: -1, what: ghost.what as Thing['what'] }), kind: ghost.kind, x: ghost.at.x, z: ghost.at.z, turn: ghost.at.turn };
        if (ghost.kind === 'field' || ghost.kind === 'path') {
          gl.uniform1f(u.surface, 2);
          draw(model('hand ' + ghost.kind, () => (ghost.kind === 'field' ? fieldMesh(false) : decorMesh('path'))), m.x, 0.05, m.z);
          gl.uniform1f(u.surface, 0);
          if (copy.plant) drawCrop(copy, m.x, m.z, now, t);
        } else drawThing(f, copy, m.x, m.z, now, t);
        gl.enable(gl.BLEND);
        gl.depthMask(false);
        gl.uniform1f(u.surface, -1);
        draw(model('mark ' + tw + ' ' + td + ghost.ok, () => markMesh(tw, td, ghost.ok ? '#7dff5a' : '#ff3b2a')), m.x, 0.24, m.z);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
        gl.uniform1f(u.surface, 0);
        draw(model('edge ' + tw + ' ' + td + ghost.ok, () => outlineMesh(tw, td, ghost.ok ? '#ffffff' : '#ff3b2a')), m.x, 0.24, m.z);
      }
      for (const b of bursts) {
        const k = b.age / 0.7;
        for (let i = 0; i < 12; i++) {
          const a = i * 2.4,
            r = 0.3 + 0.8 * k;
          draw(model('spark', sparkMesh), b.x + r * Math.sin(a), b.y + (2 + (i % 4)) * k * (1.1 - k), b.z + r * Math.cos(a), 1.7 * (1 - k));
        }
      }
      if (t === 0 || t >= 5) {
        gl.uniform1f(u.tending, farmer.work);
        withMoves(gl, u, farmer, t, () => draw(player, farmer.x, 0.012, farmer.z, 0.36, farmer.yaw, farmer.stride, 0.03));
        gl.uniform1f(u.tending, 0);
      }
      if (!visiting && !ghost) {
        // Bubbles are never hidden behind a roof or a tree.
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.uniform1f(u.dive, -cam.tilt);
        for (const q of things) {
          const what = bubbleOf(q, now);
          const { x, z } = middle(q.kind, q);
          if (!what || !seen(x, z)) continue;
          const { y, size } = bubbleAt(q.kind);
          draw(model('bubble ' + what, () => bubbleMesh(what)), x, y + (t ? 0.07 * Math.sin(t * 2.4 + q.id) : 0), z, size, cam.angle);
        }
        gl.uniform1f(u.dive, 0);
      }
      for (const [key, part] of parts)
        if (!used.has(key)) {
          gl.deleteBuffer(part.buffer);
          parts.delete(key);
        }
      gl.endFrameEXP?.();
    },
    dispose() {
      for (const part of [player, valley, bus, ...parts.values()]) gl.deleteBuffer(part.buffer);
      gl.deleteBuffer(player.elements);
      gl.deleteProgram(shader.pr);
    },
  };

  /** The bus comes out of the tunnel, waits at the stop, turns round and leaves. */
  function drawBus(t: number) {
    const phase = t === 0 ? 7 : t % 38;
    if (phase >= 30) return;
    const angle = Math.PI * Math.max(0, Math.min(1, (phase - 14) / 4));
    const x = -33 + 1.4 * Math.cos(angle);
    const z = phase < 5 ? -23 + (26 * phase) / 5 : phase < 11 ? 3 : phase < 14 ? 3 + (phase - 11) * 2 : phase < 18 ? 9 + 1.4 * Math.sin(angle) : 9 - (phase - 18) * 3;
    draw(bus, x, 0.035, z, 0.73, Math.PI / 2 + angle);
  }
  /** Shadows under crops only close by: from far away they cost a lot and show little. */
  function drawCrop(q: Thing, x: number, z: number, now: number, t: number, shadow = true) {
    if (!q.plant) return;
    const { what } = q.plant,
      n = stage(growth(q.plant, now).done);
    const before = shoots.get(q.id);
    if (!before || before.stage !== n) shoots.set(q.id, { stage: n, start: before ? t : t - 1 });
    const age = t - shoots.get(q.id)!.start;
    const small = n === 1 ? 0.08 : n === 2 ? 0.34 : 0.75;
    gl.uniform1f(u.breeze, t);
    // A new stage grows up out of the last one.
    gl.uniform1f(u.emerging, t > 0 && age < 0.85 ? 1 - (1 - small) * (1 - age / 0.85) ** 3 : 1);
    draw(model('crop ' + (n < 2 ? '' : what) + n, () => cropMesh(what, n)), x, 0.11, z, 1, q.id % 2 ? Math.PI : 0, 0, shadow ? 0.19 : 0);
    gl.uniform1f(u.emerging, 0);
    gl.uniform1f(u.breeze, 0);
  }
  function drawThing(f: Farm, q: Thing, x: number, z: number, now: number, t: number) {
    const yaw = ((q.turn ?? 0) * Math.PI) / 2;
    if (q.kind === 'tree') {
      const ripe = q.until !== undefined && now >= q.until,
        thirsty = q.until === undefined;
      gl.uniform1f(u.breeze, t);
      draw(model('tree ' + q.what + ripe + thirsty, () => treeMesh(q.what!, ripe, thirsty)), x, 0, z, 1, q.id * 1.7, 0, 0.03);
      gl.uniform1f(u.breeze, 0);
      return;
    }
    const style = Object.hasOwn(buildings, q.kind) ? f.style[q.kind as BuildingId] : undefined;
    const flat = Object.hasOwn(decor, q.kind) && 'flat' in decor[q.kind as DecorId];
    draw(model(q.kind + ' ' + (style ?? ''), () => thingMesh(q.kind, style)), x, 0.012, z, 1, yaw, 0, flat ? 0 : 0.03);
    if (q.kind === 'watermill') {
      const [cy, sy] = [Math.cos(yaw), Math.sin(yaw)];
      gl.uniform4f(u.motion, 0, 0, 0, q.jobs?.length && t ? (t * 0.9) % (Math.PI * 2) : 0.2);
      draw(model('wheel', wheelMesh), x + wheelSpot.x * cy + wheelSpot.z * sy, wheelSpot.y, z - wheelSpot.x * sy + wheelSpot.z * cy, 1, yaw + Math.PI / 2);
      gl.uniform4f(u.motion, 0, 0, 0, 0);
    }
    if (!q.animals) return;
    const { mesh, size } = animalOf[q.kind as HomeId];
    q.animals.forEach((_, i) => {
      const a = animalSpot(q, i, t);
      const flying = q.kind === 'beehives';
      draw(model('animal ' + q.kind, mesh), a.x, flying ? 1 + 0.2 * Math.sin(t * 3 + i * 2) : 0.03, a.z, size, a.yaw, flying ? 0 : a.stride, flying ? 0 : 0.045);
    });
  }
}
function sparkMesh() {
  const m = villageMesh(true);
  m.crown(0, 0, 0, 0.06, '#ffda69');
  return m.vertices();
}
