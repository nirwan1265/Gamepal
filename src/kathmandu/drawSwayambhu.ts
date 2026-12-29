import { dashMonkey } from './playSigns';
import { altar,altarTop,niche,nicheTop,brickwork,bunting,fittings,masonry,pedestals,perches } from './stairway';
import { grove,hillside,valleyRoofs } from './grove';
import { approach,courtyard } from './district';
import { houses } from './sukraShops';
import { market,marketBrick } from './hillMarket';
import { banners,courtBrick,courtTimber,pavingDetails,prayerCloth } from './templeCourt';
import { shikhara,votiveMesh } from './chaityas';
import { rightRim,rearRim,redHalls,shopRows,sculptures,pagodas,whiteTemples,displays,parasols,leftRim,lions,towers,votives,vajraSite,votiveSizes } from './summit';
import { galleries,sanctuaries,summitClear,center,pavilionWheels,run,top,wheels } from './hill';
import { shopMesh,shopMasonry } from './summitShops';
import { sculpture,steppedTemple } from './shrineGarden';
import { parasol,display } from './courtStalls';
import { vajra } from './statues';
import { gildedShrine } from './gildedShrine';
import { bronzeWheel,gallery } from './wheelGallery';
import { prayerWheel,stupa } from './temple';
import type { Frame, Scene } from './scene';

/** Swayambhu: the eastern stairs and base, the summit court around the stupa, and its monkeys. */
export function swayambhuRenderer({ gl, u, draw, upload, kit: { woodland, jacaranda, pigeons, monkey, statue, shrine, guardians } }: Scene) {
  // The house on the lot the skate park left when it moved to New Road. Fronts face -X.
  const lotHouse = upload(houses(['MONKEY CAFE', 'HIMALAYAN TEA'], 6, 4));
  const plaza = upload(approach()),
    stairs = upload(masonry()),
    earth = upload(hillside()),
    rooftops = upload(valleyRoofs()),
    brick = upload(brickwork()),
    rails = upload(fittings()),
    flags = upload(bunting()),
    square = upload(courtyard());
  const wares = upload(market()),
    shopWalls = upload(marketBrick()),
    tower = upload(shikhara()),
    courtWalls = upload(courtBrick()),
    woodwork = upload(courtTimber()),
    offerings = upload(pavingDetails()),
    standards = upload(banners()),
    streamers = upload(prayerCloth());
  const stepped = upload(steppedTemple()),
    umbrella = upload(parasol());
  const figures = new Map(
    [...new Set(sculptures.map((s) => s.finish))].map((k) => [k, upload(sculpture(k))]),
  );
  const stalls = new Map([...new Set(displays.map((s) => s.kind))].map((k) => [k, upload(display(k))]));
  const storefronts = new Map(
    [...new Set(shopRows.map((s) => s.style))].map((k) => {
      const walls = shopMasonry(k);
      return [k, { facade: upload(shopMesh(k)), walls: walls && upload(walls) }];
    }),
  );
  const shrinesByKind = new Map(
    Object.keys(votiveSizes).map((key) => [key, upload(votiveMesh(key as keyof typeof votiveSizes))]),
  );
  const dome = upload(stupa()),
    thunderbolt = upload(vajra()),
    goldDoor = upload(gildedShrine()),
    bays = galleries.slice(0, 2).map((q) => upload(gallery(q.end - q.start))),
    bronze = upload(bronzeWheel()),
    wheel = upload(prayerWheel());
  return {
    approach({ cam, p }: Frame) {
      if (Math.hypot(cam.x - 18, cam.z - 3) < 160 && cam.x < 300) draw(lotHouse, 14.2, 0, 3, 1, -Math.PI / 2);
      if (p.z < 160 && cam.x < 96) {
        draw(plaza, 0, 0, 0);
        draw(square, 0, top, center);
        gl.uniform1f(u.surface, -1);
        draw(stairs, 0, 0, 0);
        gl.uniform1f(u.surface, -2);
        draw(brick, 0, 0, 0);
        gl.uniform1f(u.surface, -3);
        draw(earth, 0, 0, 0);
        gl.uniform1f(u.surface, -4);
        draw(flags, 0, 0, 0);
        gl.uniform1f(u.surface, 2);
        draw(rails, 0, 0, 0);
        gl.uniform1f(u.surface, 2.25);
        draw(dome, 0, top, center);
        gl.uniform1f(u.surface, 2);
        for (const q of pedestals) {
          if (Math.abs(q.z - cam.z) > 79) continue;
          const angle = q.kind === 'snow' || q.kind === 'buddha' ? -q.side * 0.21 : Math.PI + q.side * 0.23;
          draw(guardians[q.kind], q.x, q.y, q.z, q.scale, angle);
        }
        if (Math.abs(p.z + altar.end) < 82) {
          draw(statue, niche.x, nicheTop, -niche.end + 0.72, 0.6);
          draw(shrine, altar.x, altarTop, -altar.start - 2.37, 0.91);
        }
        if (cam.z < -112) draw(rooftops, 0, 0, 0);
        gl.uniform1f(u.surface, -5);
        for (const q of grove) {
          if (q.x > 11 && q.z > -45) continue;
          const d = Math.hypot(q.x - cam.x, q.z - cam.z);
          if (d > 110 || (d < 2.3 && cam.y > q.y + 3)) continue;
          if ((cam.x - q.x) * Math.sin(cam.angle) + (cam.z - q.z) * Math.cos(cam.angle) < -10) continue;
          const mesh = woodland[q.type];
          draw(d < 33 ? mesh.near : mesh.far, q.x, q.y, q.z, q.size, q.angle);
        }
      }
    },
    summit({ cam, p, time, angles }: Frame) {
      if (p.z < -run + 63 && p.x < 300) {
        gl.uniform1f(u.surface, 1);
        draw(offerings, 0, top, center);
        gl.uniform1f(u.surface, -2);
        draw(courtWalls, 0, top, center);
        draw(shopWalls, 0, top, center);
        const sx = Math.sin(cam.angle),
          sz = Math.cos(cam.angle);
        const inFront = (x: number, z: number, pad = 5) =>
          cam.y > top + 10 || (cam.x - x) * sx + (cam.z - center - z) * sz > -pad;
        // Cut away small freestanding objects crossing the camera boom,
        // keeping a steady following distance in the narrow aisles.
        const bx = cam.x - p.x,
          bz = cam.z - p.z;
        function visible(q: (typeof lions)[number]) {
          const dx = q.x - p.x,
            dz = center + q.z - p.z;
          const t = Math.min(1, (dx * bx + dz * bz) / Math.max(0.01, bx * bx + bz * bz));
          return !(
            t > 0 &&
            q.h > 0.94 + t * (cam.y - top - 1.32) &&
            Math.abs(dx - t * bx) < q.w * 0.44 + 0.14 &&
            Math.abs(dz - t * bz) < q.d * 0.44 + 0.14
          );
        }
        for (const q of shopRows) {
          const walls = storefronts.get(q.style)!.walls;
          if (walls && inFront(q.x, q.z)) draw(walls, q.x, top, center + q.z, 1, q.yaw);
        }
        gl.uniform1f(u.surface, -4);
        draw(streamers, 0, top, center);
        gl.uniform1f(u.surface, 2);
        draw(woodwork, 0, top, center);
        draw(standards, 0, top, center);
        draw(wares, 0, top, center);
        for (const q of shopRows)
          if (inFront(q.x, q.z)) draw(storefronts.get(q.style)!.facade, q.x, top, center + q.z, 1, q.yaw);
        for (const q of displays)
          if (inFront(q.x, q.z, 2)) draw(stalls.get(q.kind)!, q.x, top, center + q.z, 1, q.yaw);
        if (Math.hypot(p.x - 16, p.z - center - 5) < 32) {
          for (let i = 0; i < 16; i++) {
            const a = i * 2.4,
              phase = time * 1.43 + a;
            const x = 15.8 + 0.78 * Math.sin(a) + 0.11 * Math.sin(phase),
              z = 3.25 + 1.58 * Math.cos(a) + 0.1 * Math.cos(phase);
            if (
              !inFront(x, z, 1) ||
              Math.hypot(x - p.x, z + center - p.z) < 0.34 ||
              !summitClear(x, z + center)
            )
              continue;
            draw(
              pigeons[i % 4 === 0 ? 1 : 0][Math.sin(phase * 2) > 0.32 ? 1 : 0],
              x,
              top,
              center + z,
              0.87 + (i % 3) * 0.061,
              a + 0.31 * Math.cos(phase),
            );
          }
        }
        for (const hall of redHalls) {
          if (!inFront(hall.x, hall.z) || Math.hypot(hall.x - p.x, hall.z + center - p.z) > 30) continue;
          for (let i = 0; i < 5; i++)
            draw(
              pigeons[i === 2 ? 1 : 0][0],
              hall.x - 2.31 + i * 0.63,
              top + 6.08,
              center + hall.z + 4.45,
              1,
              i * 2.31 + 0.35 * Math.sin(i + time),
            );
        }
        for (const q of whiteTemples) draw(stepped, q.x, top, center + q.z);
        for (const q of sculptures)
          if (inFront(q.x, q.z, 1) && visible(q))
            draw(figures.get(q.finish)!, q.x, top, center + q.z, 1, q.yaw);
        for (const q of parasols) if (visible(q)) draw(umbrella, q.x, top, center + q.z);
        for (const q of pagodas.slice(1))
          for (const s of [-1, 1])
            draw(
              guardians.lion,
              q.x + 2.96,
              top + 0.22,
              center + q.z + s * 1.42,
              0.41,
              Math.PI / 2 - s * 0.13,
            );
        gl.uniform1f(u.surface, -6);
        for (const q of parasols)
          if (visible(q))
            draw(monkey, q.x + 0.74, top + 2.38, center + q.z, 0.72, 1.45 + Math.sin(time * 0.43 + q.z));
        gl.uniform1f(u.surface, 2);
        for (const q of towers) {
          // Cut away only the near tower as the orbit passes behind its tip.
          if (cam.orbitStupa && q.x * sx + q.z * sz > 0 && Math.abs(q.x * sz - q.z * sx) < 7.4) continue;
          draw(tower, q.x, top, center + q.z);
        }
        for (const q of votives) {
          if (!inFront(q.x, q.z, 2.5) || !visible(q)) continue;
          draw(shrinesByKind.get(q.kind)!, q.x, top, center + q.z, q.size);
          if (q.kind === 'lime' || (q.kind === 'tower' && q.size === 1)) {
            gl.uniform1f(u.surface, -6);
            if (q.kind === 'lime')
              draw(monkey, q.x + 1.02, top + 0.33, center + q.z + 1.32, 0.76, 0.8 + 0.3 * Math.sin(time));
            else draw(monkey, q.x + 1.28, top + 0.16, center + q.z + 0.7, 0.78, 1.24);
            gl.uniform1f(u.surface, 2);
          }
        }
        lions.forEach(
          (q, i) => visible(q) && draw(guardians.lion, q.x, top, center + q.z, 0.79, i ? -0.17 : 0.17),
        );
        pavilionWheels.forEach((w, i) =>
          draw(wheel, w.x, top + 0.164, w.z, 0.82, w.angle + angles[wheels.length + i]),
        );
        gl.uniform1f(u.surface, -5);
        if (Math.hypot(cam.x - leftRim + 1.5, cam.z - center - 1) > 6)
          draw(jacaranda, leftRim - 1.5, top - 3, center + 1, 1.5);
        for (let i = 0; i < 11; i++) {
          const x = i < 6 ? leftRim - 5 - (i % 2) * 3 : -38 + (i - 6) * 5.65;
          const z = i < 6 ? -21 + i * 8.8 : 33.6;
          if (Math.hypot(cam.x - x, cam.z - center - z) < 6) continue;
          draw(woodland[i % 3].near, x, top - 7.2 - (i % 3), center + z, 1.23 + (i % 4) * 0.185, i);
        }
        for (let i = 0; i < 23; i++) {
          const x = i < 10 ? rightRim + 4 + (i % 3) : i < 20 ? -37 + 8 * (i - 10) : 10 + (i - 20) * 10;
          const z = i < 10 ? -36 + i * 7.7 : i < 20 ? rearRim - 4 - (i % 3) : 33;
          if (!inFront(x, z, 7) || Math.hypot(cam.x - x, cam.z - center - z) < 6) continue;
          const tree = woodland[i % 3];
          draw(
            Math.hypot(p.x - x, p.z - center - z) < 31 ? tree.near : tree.far,
            x,
            top - 6.5,
            center + z,
            1.26 + (i % 4) * 0.19,
            i,
          );
        }
        gl.uniform1f(u.surface, 2);
        if (visible(vajraSite)) draw(thunderbolt, 0, top, center + vajraSite.z, vajraSite.size);
        for (const q of sanctuaries)
          if (inFront(q.x, q.z, 2)) draw(goldDoor, q.x, top, center + q.z, 1, q.angle);
        for (const q of galleries) draw(bays[q.short ? 0 : 1], 0, top, center, 1, q.angle);
        wheels.forEach((w, i) => {
          if (!inFront(w.x, w.z - center, 1)) return;
          draw(bronze, w.x, top, w.z, 1, w.angle + angles[i]);
          if ((i % 7 === 3 || i % 7 === 4) && i % 19 !== 6)
            draw(pigeons[i % 4 === 0 ? 1 : 0][0], w.x, top + 2.14, w.z, 0.84, i + 0.32 * Math.sin(time + i));
        });
        gl.uniform1f(u.surface, -6);
        for (let i = 6; i < wheels.length; i += 19) {
          const w = wheels[i];
          draw(monkey, w.x, top + 2.14, w.z, 0.64, w.angle + 0.38 * Math.sin(time * 0.56 + i));
        }
      }
    },
    monkeys({ cam, p, time }: Frame) {
      gl.uniform1f(u.surface, -6);
      perches.forEach((q, i) => {
        if (Math.abs(q.z - p.z) < 37) {
          const glance = 0.49 * Math.sin(0.81 * time + i) + 0.19 * Math.sin(time * 2 + i);
          draw(monkey, q.x, q.y, q.z, q.size, -q.side * 1.32 + glance);
        }
      });
      if (p.z < -run + 24 && p.x < 300) {
        draw(monkey, -23.91, top, center + 19.43, 0.67, 0.62);
        if (cam.z < center + 26 || Math.abs(cam.x + 6.3) > 3 || cam.y > top + 4) {
          draw(monkey, dashMonkey.x, dashMonkey.y, dashMonkey.z, 1.12, 1.2 + Math.sin(time) * 0.4);
          draw(monkey, -6.87, top + 0.75, center + 26.7, 0.78, 2.1);
        }
      }
    },
  };
}
