import { rightMarket,rightLodge,rightShops } from './gangaRight';
import { juddhaShamsher } from './juddha';
import { newRoadShops,potteryRow,newRoadBazaar,newRoadJunction,shopScale,shopWidth } from './newRoad';
import { junction,cornerTrees } from './gangaPath';
import { squareX,squareZ } from './oldTown';
import type { Frame, Scene } from './scene';

/** New Road and the Ganga Path right-hand market: pottery row, bazaar, junction, Juddha Shamsher statue and shops. */
export function newRoadRenderer({ gl, u, draw, upload, bikeMesh, kit: { woodland, jacaranda, pasals } }: Scene) {
  const metalcraft = upload(rightMarket()),
    lodges = upload(rightLodge());
  const pottery = upload(potteryRow()),
    bazaar = upload(newRoadBazaar()),
    crossroads = upload(newRoadJunction()),
    shalik = upload(juddhaShamsher());
  return {
    street({ cam, facing }: Frame) {
      const dx = cam.x - squareX - junction.x,
        dz = cam.z - squareZ;
      if (Math.abs(dx) < 120 && dz < 140) {
        if (Math.abs(dz - 24) < 118 && facing(squareX + 100, squareZ + 24, 21))
          draw(pottery, squareX, 0.075, squareZ);
        if (Math.abs(dz + 21) < 137 && facing(squareX + 101, squareZ - 21, 42)) {
          draw(bazaar, squareX, 0.075, squareZ);
          draw(jacaranda, squareX + 92, 0.075, squareZ - 16.4, 0.77);
        }
        if (dz < 94 && facing(squareX + 102, squareZ - 78, 65)) {
          draw(crossroads, squareX, 0.075, squareZ);
          draw(shalik, squareX + junction.x, 0.075, squareZ + junction.z, 1, Math.PI);
          cornerTrees.forEach(([x, z], i) =>
            draw(i ? jacaranda : woodland[1].near, squareX + x, 0.238, squareZ + z, i ? 0.87 : 0.79),
          );
        }
        if (facing(squareX + 119, squareZ + 4, 39)) {
          draw(metalcraft, squareX, 0.075, squareZ);
          if (Math.abs(dz - 3) < 40) draw(bikeMesh('city'), squareX + 115.12, 0.075, squareZ + 3, 0.91);
        }
        if (facing(squareX + 120, squareZ - 47, 67)) {
          draw(lodges, squareX, 0.075, squareZ);
          // The old tree line past the corner gave way to New Skate Park.
        }
        gl.uniform1f(u.frontage, shopWidth);
        for (const shop of rightShops) {
          const x = squareX + shop.x,
            z = squareZ + shop.z;
          if (facing(x, z, 5) && Math.hypot(x - cam.x, z - cam.z) < 52)
            draw(pasals.get(shop.kind)!, x, 0.075, z, shopScale, -Math.PI / 2);
        }
        for (const shop of newRoadShops) {
          const x = squareX + shop.x,
            z = squareZ + shop.z;
          if (facing(x, z, 5) && Math.hypot(x - cam.x, z - cam.z) < 52)
            draw(pasals.get(shop.kind)!, x, 0.075, z, shopScale, Math.PI / 2);
        }
        gl.uniform1f(u.frontage, 0);
      }
    },
  };
}
