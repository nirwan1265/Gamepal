import { court, skateStop } from '../games/skate/park';
import { playSigns,pinMesh, playSignMesh } from './playSigns';
import { rightShops } from './gangaRight';
import { newRoadShops } from './newRoad';
import {
pathShops,endShops
} from './gangaPath';
import { rickshaw } from './maruMarket';
import { broadleaf } from './grove';
import { guardian } from './guardians';
import { sleepingDog,microbus,fronts,streetscape } from './streetscape';
import { pasal } from './pasal';
import { squareX,squareZ,inSquare } from './oldTown';
import { cycleMesh,cycleTrim } from '../lounge/cycles';
import { vehicles,type Vehicle } from '../lounge/rentals';
import { weather } from '../lounge/life';
import {
margX,
margStart,
inMarg,palaceZ
} from './avenue';
import { saloon } from './boulevard';
import { uniforms as officerLooks } from '../lounge/uniforms';
import { StreetContact } from '../games/streetContact';
import type { ExpoWebGLRenderingContext as GL } from 'expo-gl';
import type { CastLook } from '../character/model';
import type { Look } from '../character/catalog';
import { tableCast } from '../character/tableCast';
import { athlete,program } from '../components/sports/athletes';
import { busMesh } from '../lounge/market';
import { vertex } from '../lounge/worldVertex';
import { landscape } from './district';
import {
center,
ground,run
} from './hill';
import { pigeon } from './courtLife';
import { buddha } from './buddha';
import { macaque } from './statues';
import { chaitya } from './temple';

import { fragment } from './cityShader';
import type { Camera,Frame,Part,Player,Scene } from './scene';
import { trafficRenderer } from './renderTraffic';
import { inKantiArea } from './kantiPath';
import { peopleRenderer } from './renderPeople';
import { skateRenderer } from './renderSkate';
import { dashRenderer } from './renderDash';
import { swayambhuRenderer } from './drawSwayambhu';
import { busParkRenderer } from './drawBusPark';
import { dalluRenderer } from './drawDallu';
import { basantapurRenderer } from './drawBasantapur';
import { newRoadRenderer } from './drawNewRoad';
import { bazaarRenderer } from './drawBazaar';
import { durbarMargRenderer } from './drawDurbarMarg';

// Builds the Kathmandu scene. Each place draws itself in a draw*.ts file
// (drawSwayambhu, drawDurbarMarg, ...); features that cross places live in
// renderTraffic, renderPeople, renderSkate and renderDash; the fragment shader
// is in cityShader. This file builds the shared meshes and calls everything in
// a fixed order each frame: keep that order, since StreetContact and the
// shader uniforms depend on it. To add a place, see docs/KATHMANDU_HANDOFF.md.
export function cityRenderer(gl: GL, look: Look) {
  const shader = program(gl, '#define CITY\n#define SOLTINI\n' + vertex, fragment);
  const attrs = [
    shader.attr('pos', 3, 11, 0),
    shader.attr('normal', 3, 11, 3),
    shader.attr('pigment', 3, 11, 6),
    shader.attr('joint', 1, 11, 10),
  ];
  const u = Object.fromEntries(
    [
      'origin',
      'skating',
      'dashPose',
      'skateGrab',
      'skateFeet',
      'skateStunt',
      'bowlRiders',
      'streetRiders',
      'sizing',
      'yaw',
      'stride',
      'orbit',
      'tilt',
      'camera',
      'aspect',
      'surface',
      'frontage',
      'walker',
      'reach',
      'riding',
      'tablePose',
      'motion',
      'night',
      'showTime',
    ].map((k) => [k, shader.loc(k)]),
  );
  const parts: Part[] = [];
  function upload(data: Float32Array, indices?: Uint16Array) {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const part: Part = { buffer, count: data.length / 11 };
    if (indices) {
      part.elements = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, part.elements);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
      part.count = indices.length;
    }
    parts.push(part);
    return part;
  }
  const playSign = upload(playSignMesh()), visitSign = upload(playSignMesh(true));
  const pin = upload(pinMesh());
  const paving = streetscape();
  // Meshes below are shared by several places or by traffic and crowds, and
  // reach the place files through scene.kit. A mesh only one place uses
  // belongs in that place's draw*.ts file.
  const dog = upload(sleepingDog()),
    minivan = upload(microbus()),
    taxi = upload(saloon('#fbf6e4', true));
  const stone = upload(paving.stone),
    centerLines = upload(paving.paint),
    asphalt = upload(paving.asphalt),
    fixtures = upload(paving.fixtures);
  const shopKinds = new Set([
    ...fronts.map((f) => f.kind),
    ...pathShops,
    ...rightShops.map((s) => s.kind),
    ...newRoadShops.map((s) => s.kind),
    ...endShops.map(([, kind]) => kind),
  ]);
  const pasals = new Map([...shopKinds].map((k) => [k, upload(pasal(k))]));
  const cab = upload(rickshaw());
  const city = upload(landscape());
  const jacaranda = upload(broadleaf(3, false));
  const flying = Array.from({ length: 7 }, (_, i) => upload(pigeon(false, false, -1.12 + i * 0.37)));
  const pigeons = [false, true].map((white) => [upload(pigeon(white, false)), upload(pigeon(white, true))]);
  const figure = buddha(),
    statue = upload(figure.vertices, figure.indices),
    shrine = upload(chaitya());
  const guardians = {
    buddha: statue,
    lion: upload(guardian('lion')),
    snow: upload(guardian('snow')),
    elephant: upload(guardian('elephant')),
    garuda: upload(guardian('garuda')),
  };
  const woodland = [0, 1, 2].map((i) => ({
    near: upload(broadleaf(i, false)),
    far: upload(broadleaf(i, true)),
  }));
  const bus = upload(busMesh()),
    monkey = upload(macaque());
  const paints = ['#f7eee0', '#3a7184', '#c74434', '#4a515b'];
  const cars = paints.map((c) => upload(saloon(c)));
  const closeCars = paints.map((c) => upload(saloon(c,false,true)));
  const uniforms = officerLooks.map(look => athlete(gl,look,true));
  let closeTaxi: Part | undefined;
  const taxiAt = (distance: number) => distance < 19
    ? (closeTaxi ??= upload(saloon('#fbf6e4', true, true))) : taxi;
  const trims = new Map<boolean,Part>();
  function trim(motor:boolean,x:number,y:number,z:number,size:number,yaw:number) {
    if (!trims.has(motor)) trims.set(motor,upload(cycleTrim(motor)));
    draw(trims.get(motor)!,x,y,z,size,yaw);
  }
  const bikes = new Map<Vehicle, Part>();
  const bikeMesh = (kind: Vehicle) => {
    if (!bikes.has(kind)) bikes.set(kind, upload(cycleMesh(kind)));
    return bikes.get(kind)!;
  };
  const locals = tableCast.slice(4, 7).map((q) => athlete(gl, q.look, true));
  const player = athlete(gl, look, true);
  const people = tableCast.slice(0, 4).map((p) => athlete(gl, p.look, true));
  const pilgrims = ['#932039', '#c64620'].map((fabric, i) => {
    const look: CastLook = {
      ...tableCast[0].look,
      signature: 'shawl',
      hat: 'None',
      hair: 'Bald',
      outfit: 'Chuba',
      fabric,
      trim: i ? '#8e2130' : '#ff9925',
    };
    return athlete(gl, look, true);
  });
  parts.push(...uniforms,player, ...people, ...pilgrims, ...locals);
  const residents = [...people, ...locals];
  const contact=new StreetContact();
  const bodies=new Set<Part>([...residents,...pilgrims,...uniforms]);
  let playerY=0;
  function draw(part: Part, x: number, y: number, z: number, size = 1, yaw = 0, stride = 0, tracked = false) {
    if (!tracked && bodies.has(part) && Math.abs(y-playerY)<1) contact.add({x,z});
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
  const fleet = { minivan, taxi, taxiAt, cars, closeCars, bus, cab };
  const scene: Scene = {
    gl, u, look, draw, upload, bikeMesh, trim, contact,
    cast: { player, people, locals, residents, pilgrims },
    kit: { woodland, jacaranda, pigeons, monkey, statue, shrine, guardians, dog, pasals, uniforms, fleet },
  };
  /** A friend from the phone, waving under a floating pin until the player arrives. */
  function meeting({ spot, who, met }: NonNullable<Player['friend']>, p: Player, cam: Camera, time: number) {
    const distance = Math.hypot(spot.x - cam.x, spot.z - cam.z);
    if (distance > 260) return;
    const y = ground(spot.z, spot.x);
    const near = Math.hypot(spot.x - p.x, spot.z - p.z) < 16;
    const yaw = near ? Math.atan2(p.x - spot.x, p.z - spot.z) : spot.yaw;
    if (distance < 70) {
      const model = people[tableCast.findIndex((c) => c.id === who)] ?? people[0];
      if (met) gl.uniform4f(u.motion, 1, 0, 0, 0);
      else gl.uniform4f(u.motion, 0, 2.38 + 0.45 * Math.sin(time * 9), 0, 0);
      draw(model, spot.x, y, spot.z, 0.36, yaw);
      gl.uniform4f(u.motion, 0, 0, 0, 0);
    }
    if (met) return;
    gl.uniform1f(u.surface, 12);
    draw(pin, spot.x, y + 2.35 + 0.12 * Math.sin(time * 3), spot.z, Math.min(5, Math.max(1, distance * 0.055)), cam.angle);
    gl.uniform1f(u.surface, 0);
  }
  // Places, one file each. Add a new place's renderer here and call it below.
  const swayambhu = swayambhuRenderer(scene);
  const busPark = busParkRenderer(scene);
  const dallu = dalluRenderer(scene);
  const basantapur = basantapurRenderer(scene);
  const newRoad = newRoadRenderer(scene);
  const bazaar = bazaarRenderer(scene);
  const marg = durbarMargRenderer(scene);
  const traffic = trafficRenderer(scene, fleet);
  const crowd = peopleRenderer(scene, { pigeons, flying });
  const skating = skateRenderer(scene, { woodland, monkey });
  const dash = dashRenderer(scene);
  return {
    contact,
    draw(cam: Camera, p: Player, angles: number[], time: number, lighting?: number) {
      playerY=ground(p.z,p.x,p.deck);
      contact.begin(time,p,!!p.bike);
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
      gl.uniform3f(u.walker, p.x, ground(p.z, p.x, p.deck), p.z);
      gl.uniform1f(u.reach, 0);
      gl.uniform1f(u.surface, 1);
      gl.uniform1f(u.showTime, time);
      const nearMarg = Math.abs(cam.x - margX) < 110 && cam.z > margStart - 100 && cam.z < palaceZ + 80;
      const facing = (x: number, z: number, pad: number) =>
        (cam.x - x) * Math.sin(cam.angle) + (cam.z - z) * Math.cos(cam.angle) > -pad || cam.y > 10;
      const frame: Frame = { cam, p, time, playerY, nearMarg, facing, angles };
      marg.road(frame);
      swayambhu.approach(frame);
      gl.uniform1f(u.surface, 2);
      draw(city, 0, 0, 0);
      marg.street(frame);
      // New Road runs past world z 0 east of the hill.
      if ((p.z > -60 || p.x > 300) && cam.x > -90) {
        basantapur.lane(frame);
        bazaar.streets(frame);
        newRoad.street(frame);
        basantapur.square(frame);
        gl.uniform1f(u.surface, 2.41);
        draw(asphalt, 0, 0, 0);
        gl.uniform1f(u.surface, 2.48);
        draw(stone, 0, 0, 0);
        gl.uniform1f(u.surface, 2);
        draw(fixtures, 0, 0, 0);
        if (!p.race) draw(centerLines, 0, 0, 0);
        dallu.street(frame);
        basantapur.houses(frame);
      }
      swayambhu.summit(frame);
      gl.uniform1f(u.surface, 0);
      busPark.terminal(frame);
      swayambhu.monkeys(frame);
      gl.uniform1f(u.surface, 0);
      crowd.court(frame);
      if (!p.race && p.z > -16) {
        // Walkers use the same curve as the kerbs. Keep a passing lane clear
        // in each galli and turn back before the dwellings at either end.
        crowd.lanes(frame);
        traffic.dallu(frame);
      }
      if (!p.race && (nearMarg || (Math.abs(cam.z - squareZ + 29) < 139 && cam.x > squareX - 625) || (cam.x > squareX + 20 && cam.z < squareZ - 60) || inKantiArea(cam.x - squareX, cam.z - squareZ))) {
        crowd.sukra(frame);
        traffic.jamal(frame);
        bazaar.birds(frame);
      }
      crowd.squares(frame);
      crowd.promenades(frame);
      const arm = p.x * Math.cos(p.yaw) - (p.z - center) * Math.sin(p.yaw);
      if (Math.hypot(p.x, p.z - center) < 12 && Math.abs(arm) > 6) gl.uniform1f(u.reach, -Math.sign(arm));
      const y = ground(p.z, p.x, p.deck);
      skating.park(frame);
      if (p.race) dash(p, y, time);
      else if (p.skate) skating.rider(p, time);
      else if (p.bike) {
        const model = bikeMesh(p.bike);
        gl.uniform3f(u.riding, 0, p.travel / 0.32, p.travel / 0.89);
        draw(model, p.x, y, p.z, 1, p.yaw);
        trim(vehicles[p.bike].motor,p.x,y,p.z,1,p.yaw);
        gl.uniform3f(u.riding, vehicles[p.bike].motor ? 2 : 1, 0, p.travel / 0.89);
        draw(player, p.x, y + 0.246, p.z, 0.36, p.yaw);
        gl.uniform3f(u.riding, 0, 0, 0);
      } else if (
        (p.z > -run && p.x < squareX && !inSquare(p) && !inMarg(p)) ||
        Math.hypot(cam.x - p.x, cam.z - p.z) > 1.05
      ) {
        const dance = p.emote === 'Dance';
        if (p.emote) {
          gl.uniform4f(u.motion, Number(p.emote === 'Namaste'), p.emote === 'Wave' ? 2.38 + .45*Math.sin(time*11) : 0,
            Number(p.emote === 'Salute'), dance ? .16*Math.sin(time*8) : 0);
          if (dance) gl.uniform4f(u.tablePose, 0, 0, 0, .6 + .36*Math.sin(time*8));
        }
        draw(player, p.x, y, p.z, 0.36, p.yaw, p.stride);
        if (p.emote) gl.uniform4f(u.motion, 0, 0, 0, 0);
        if (dance) gl.uniform4f(u.tablePose, 0, 0, 0, 0);
      }
      if (p.friend && !p.race) meeting(p.friend, p, cam, time);
      marg.glass(frame);
      // Face the viewer, retaining depth tests so buildings hide distant signs.
      gl.uniform1f(u.surface, 12);
      for (const sign of playSigns) {
        const distance = Math.hypot(cam.x - sign.x, cam.z - sign.z);
        if (
          (sign.z === skateStop.z && (p.skate || p.x > court.left)) ||
          distance > sign.reach ||
          distance < 1 ||
          cam.y > sign.y + 6.5
        )
          continue;
        const size = Math.min(2.1, Math.max(0.83, distance * 0.093));
        draw(sign.visit ? visitSign : playSign, sign.x, sign.y + 0.065 * Math.sin(time * 2), sign.z, size, cam.angle);
      }
      gl.uniform1f(u.surface, 0);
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
