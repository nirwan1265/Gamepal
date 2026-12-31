import { inCameraPath } from './jamalPath';
import { microbus } from './streetscape';
import { policeBikes,policeVans,margX,hotelZ,mallZ,beds,circleZ,gateZ,palaceZ,parking,shops,trees,treeX,avenueTree } from './avenue';
import { homes,monument,street } from './boulevard';
import { garden,palace,parterre } from './palace';
import { hotel,waterShow } from './soltini';
import { retailFront } from './retail';
import { arcade,glazing } from './shops';
import { mallGlass } from './durbarMall';
import { brickHouse, palaceFlags, policeCircle } from './roundaboutMeshes';
import { flags, policePost } from './roundabouts';
import { squareZ } from './oldTown';
import { directTraffic, setPose } from '../character/moves';
import { tree } from './district';
import type { Frame, Part, Scene } from './scene';

/** Durbar Marg: the avenue, palace gardens, statue island, Soltini, Durbar Mall, shopfronts and window glass. */
export function durbarMargRenderer({ gl, u, draw, upload, bikeMesh, kit: { woodland, uniforms, fleet: { cars, closeCars } } }: Scene) {
  const pine = upload(tree());
  const road = upload(street()),
    king = upload(monument()),
    palaceMesh = upload(palace()),
    park = upload(garden()),
    flowers = upload(parterre());
  const houses = Array.from({ length: 6 }, (_, i) => upload(homes(i)));
  // Build the more detailed window displays only as their block comes into view.
  const boutiques = shops.map((shop) => ({ ...shop, mesh: undefined as Part | undefined }));
  const ochreHall = upload(brickHouse()),
    glassCorner = upload(mallGlass()),
    patrol = upload(microbus(true));
  const hotelMesh = upload(hotel()),
    jets = upload(waterShow()),
    circle = upload(policeCircle()),
    flagRows = upload(palaceFlags()),
    arcades = ['DURBAR MARG', 'KINGS WAY'].map((name) => upload(arcade(name))),
    glass = upload(glazing());
  return {
    road({ nearMarg }: Frame) {
      if (nearMarg) draw(road, margX, 0, 0);
    },
    street({ cam, p, time, nearMarg, facing }: Frame) {
      if (nearMarg) {
        draw(king, margX, 0, circleZ);
        if (facing(margX, gateZ + 31, 55)) {
          draw(palaceMesh, margX, 0, 0);
          gl.uniform1f(u.surface, 1);
          draw(park, margX, 0, 0);
          gl.uniform1f(u.surface, 2);
          beds.forEach((b) => draw(flowers, margX + b.x, 0, b.z));
          for (const s of [-1, 1]) {
            for (let i = 0; i < 11; i++)
              draw(pine, margX + s * (38 + (i % 2) * 2), 0, gateZ - 4 + i * 6, 1.32 + (i % 3) * 0.22, i);
            for (let i = 4; i < 7; i++)
              draw(pine, margX + s * (7 + i * 5.3), 0, palaceZ - 5, 1 + (i % 3) * 0.21, i);
          }
        }
        const postZ = squareZ + policePost.z;
        if (Math.abs(cam.z - postZ) < 150 && facing(margX, postZ, 10)) {
          draw(circle, margX, 0, postZ);
          draw(flagRows, margX, 0, gateZ + flags.inside);
          // The officer stands on the kerb in front of the post, facing up the avenue and turning a little.
          gl.uniform1f(u.surface, 0);
          setPose(gl, u, directTraffic(time));
          draw(uniforms[0], margX, 0.2, postZ - 1.45, 0.36, Math.PI + 0.5 * Math.sin(time * 0.35));
          setPose(gl, u);
          gl.uniform1f(u.surface, 2);
        }
        for (const shop of boutiques) {
          if (Math.abs(cam.z - shop.z) > 148 || !facing(margX + 20 * shop.side, shop.z, shop.width / 2 + 9))
            continue;
          shop.mesh ??= upload(retailFront(shop));
          draw(shop.mesh, margX + 14 * shop.side, 0, shop.z, 1, (-shop.side * Math.PI) / 2);
        }
        draw(ochreHall, margX - 14, 0, 164, 1, Math.PI / 2);
        draw(houses[4], margX - 14, 0, 191, 1, Math.PI / 2);
        for (const side of [-1, 1]) {
          draw(arcades[side > 0 ? 0 : 1], margX + 24.3 * side, 0, circleZ + 4.16, 1, Math.PI);
          for (let j = 0; j < 2; j++)
            draw(houses[j + (side > 0 ? 0 : 3)], margX + side * (19.2 + 10 * j), 0, circleZ - 4.64);
        }
        if (facing(margX + 31, hotelZ, 31)) {
          draw(hotelMesh, margX + 14, 0, hotelZ, 1, -Math.PI / 2);
          if (Math.abs(cam.z - hotelZ) < 90) {
            gl.uniform1f(u.surface, 4);
            draw(jets, margX + 14, 0, hotelZ, 1, -Math.PI / 2);
            gl.uniform1f(u.surface, 2);
          }
        }
        if (Math.abs(cam.z - mallZ) < 85) {
          for (const z of policeVans) draw(patrol, margX - 7.3, 0, z, 1.04, Math.PI);
          for (const z of policeBikes) draw(bikeMesh('street'), margX - 7.3, 0, z, 1, 1.27);
          gl.uniform1f(u.surface,0);
          for (const [i, d] of [-16, -13, -8, -6, -3, 2, 4, 10, 12, 15, 17].entries()) {
            const x = margX - (i % 3 === 1 ? 11.02 : 12.77),
              z = mallZ + d;
            draw(uniforms[i % uniforms.length], x, 0.075, z, 0.36, Math.PI / 2 + 0.67 * Math.sin(3 * i));
          }
        }
        gl.uniform1f(u.surface,2);
        for (const car of parking) {
          const x = margX + car.x,
            d = Math.hypot(cam.x - x, cam.z - car.z);
          if (d > 2.4 && d < 95 && !inCameraPath(cam, p, x, car.z, 1.2))
            draw((d<19?closeCars:cars)[car.paint], x, 0, car.z, 1, car.x > 0 ? 0 : Math.PI);
        }
        gl.uniform1f(u.surface, -5);
        for (const s of [-1, 1])
          for (const [i, z] of trees.entries()) {
            if (!avenueTree(s,z)) continue;
            const x = margX + treeX(z) * s;
            if (!facing(x, z, 9) || Math.abs(cam.z - z) > 126) continue;
            const type = woodland[i % 3],
              d = Math.hypot(cam.x - x, cam.z - z);
            draw(
              d < 32 ? type.near : type.far,
              x,
              z > circleZ ? 0.72 : 0.37,
              z,
              0.64 + (i % 4) * 0.077,
              z * s,
            );
          }
        gl.uniform1f(u.surface, 2);
      }
    },
    glass({ cam, nearMarg, facing }: Frame) {
      if (nearMarg) {
        gl.uniform1f(u.surface, 3);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        for (const shop of boutiques) {
          if (
            !shop.mesh ||
            shop.sign === 'TRAFFIC POLICE' ||
            Math.abs(shop.z - cam.z) > 75 ||
            !facing(margX + 14 * shop.side, shop.z, shop.width / 2 + 4)
          )
            continue;
          const mall = shop.sign === 'DURBAR MALL';
          gl.uniform1f(u.frontage, mall ? 0 : shop.width / 20);
          draw(mall ? glassCorner : glass, margX + 14 * shop.side, 0, shop.z, 1, (-shop.side * Math.PI) / 2);
        }
        gl.uniform1f(u.frontage, 0);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
      }
    },
  };
}
