import { addJamal } from './jamal';
import type { Place } from './janbahal';
import { annapurna, balkumari, smallTemple, parasols, planters, waterCart } from './asonPath';
import { annapurnaTemple, annapurnaGate, companionTemple, gildedLion } from './asonTemples';
import {
  asonBoard,
  bags,
  balkumariShrine,
  flowerShrine,
  bricks,
  lane,
  planter,
  tallShop,
  timberArcade,
  umbrella,
  waterDelivery,
  yitachapa,
} from './asonMarket';
import { shawls, shoeRack, utensils } from './yogbirShops';

type Mesh = () => Float32Array;
export type Shop = (x: number, z: number, yaw: number, style: number, display?: Mesh, rail?: Mesh) => void;

export function addAson(put: Place, shop: Shop, pans: Mesh, shirts: Mesh, sari: Mesh, brocade: Mesh) {
  const left = Math.PI,
    across = left / 2;
  put(lane, 0, 0, 57, 0, 0, 87, -238, -71);
  const near = -67.85,
    far = -74.5;
  shop(-188, near, left, 3, shawls, sari);
  shop(-194, near, left, 2, shoeRack, shirts);
  shop(-200, near, left, 1, pans);
  shop(-206, near, left, 3, utensils);
  shop(-188, far, 0, 1, bags, brocade);
  shop(-194, far, 0, 4, shawls, sari);
  shop(-200, far, 0, 2, utensils, shirts);
  shop(-206, far, 0, 0, bags);
  put(timberArcade, balkumari.x, near, 7, left);
  put(balkumariShrine, balkumari.x, balkumari.z, 7);
  put(flowerShrine, balkumari.x, balkumari.z, 4, 0, 0, 52);
  shop(-220, near, left, 4, shoeRack);
  shop(-226, near, left, 0, shawls, shirts);
  shop(-232, near, left, 2, pans, brocade);
  shop(-238, near, left, 3, utensils);
  shop(-244, near, left, 1, shawls, shirts);
  put(tallShop, -250, near, 8, left);
  shop(-250, near, left, -1, shawls);
  shop(-220, far, 0, 1, utensils, brocade);
  shop(-226, far, 0, 3, shawls, sari);
  shop(-232, far, 0, 5, bags);
  shop(-238, far, 0, 0, shoeRack, shirts);
  put(yitachapa, -247, far, 9);
  // The ends of the two rows turn outwards to frame the entrance to the chowk.
  shop(-253, -64.84, -across, 4, shawls);
  shop(-253, -77.5, -across, 1, utensils);
  for (const [i, x] of [-256, -262, -268, -274, -280].entries()) {
    // The last house on this side is the window of Phatphate, the bike shop (phatphateFront.ts).
    shop(x, -57.5, left, [3, 2, 5, 1, 0][i], [shawls, bags, shoeRack, pans, undefined][i]);
    shop(x, -84.5, 0, [1, 5, 3, 2, 4][i], [shoeRack, utensils, shawls, bags, pans][i]);
  }
  addJamal(put, shop, pans, shirts, sari, brocade);
  // Short glimpses of side lanes between the corners and the back rows.
  shop(-248.5, -83, -across, 2, bags);
  shop(-248.5, -59.1, -across, 3, shoeRack);
  put(tallShop, -263, -89, 9);
  put(tallShop, -274, -90, 9);
  put(tallShop, -256, -89.4, 8);
  put(tallShop, -280, -88.6, 8);
  put(annapurnaTemple, annapurna.x, annapurna.z, 7);
  put(annapurnaGate, annapurna.x, annapurna.z, 5, 0, 0, 49);
  for (const s of [-1, 1]) put(gildedLion, annapurna.x + s * 1.211, annapurna.z + 2.757, 1, 0, 0.34, 35);
  put(companionTemple, smallTemple.x, smallTemple.z, 5, across);
  put(waterDelivery, waterCart.x, waterCart.z, 3, 0, 0, 48);
  put(asonBoard, -260, -65.7, 2, across);
  put(bricks, -261.1, -65.7, 2);
  for (const [x, z] of planters) put(planter, x, z, 2);
  const rainbow = () => umbrella(false),
    pink = () => umbrella(true);
  parasols.forEach(([x, z], i) => put(i ? rainbow : pink, x, z, 2));
}
