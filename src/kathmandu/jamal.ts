import { jamalBusStop } from './busPark';
import { jamalShelter } from './transit';
import { addLakeside } from './lakeside';
import type { Place } from './janbahal';
import type { Shop } from './ason';
import { bags, tallShop, umbrella } from './asonMarket';
import { shawls, shoeRack, utensils } from './yogbirShops';
import { broadleaf } from './grove';
import { island, police, whiteShrine, bridgeZ } from './jamalPath';
import {
  verticalShirts,
  brickArcade,
  policePost,
  postSide,
  forkHouses,
  cables,
  woodGallery,
  copperRail,
  bhotahityShrine,
  stoneVotive,
  streetSign,
  saffronHouse,
  sports,
  bookshop,
} from './jamalMarket';
import { addPhatphate } from './phatphateFront';
import { whiteHall, skybridge, bridgeSign, divider, roadway } from './jamalJunction';

type Mesh = () => Float32Array;
export function addJamal(put: Place, shop: Shop, pans: Mesh, shirts: Mesh, sari: Mesh, brocade: Mesh) {
  const left = Math.PI,
    across = left / 2;
  put(roadway, 0, 0, 91, 0, 0, 89, -366, -80);
  put(cables, 0, 0, 53, 0, 0, 57, -322, -76);
  // Two pairs of houses frame the narrow flagged galli and the wider right exit.
  put(tallShop, -285, -54.5, 8, across);
  // The corner house: Phatphate, the bike shop. The other half of the corner is in ason.ts.
  shop(-285, -60.5, across, 0);
  addPhatphate(put);

  put(forkHouses, -286, -71.9, 9, across);
  put(policePost, police.x, police.z, 3, across);
  put(postSide, police.x, police.z, 3, left, 0, 45);
  shop(-285, -86.5, across, 5, shawls, sari);
  shop(-285, -92.5, across, 0, bags);
  shop(-289, -76.2, left, -1, bags, shirts);
  put(() => streetSign('CHITTADHAR MARG', 'चित्तधर मार्ग'), -286.8, -77.21, 2, across, 0, 41);
  for (const [i, x] of [-288, -294, -300, -306, -312].entries()) {
    if (i > 0)
      shop(
        x - 1,
        -76.2,
        left,
        [0, 3, 2, 0, 4][i],
        [bags, shoeRack, shawls, bags, shoeRack][i],
        [sari, shirts, brocade, shirts, sari][i],
      );
    if (i < 3) put(woodGallery, x, -83.5, 7);
    shop(
      x,
      -83.5,
      0,
      [-1, -1, -1, 0, 5][i],
      [shawls, shoeRack, utensils, pans, bags][i],
      i === 2 ? copperRail : i === 4 ? shirts : undefined,
    );
  }
  for (const [i, x] of [-318, -324, -330].entries()) {
    shop(x, -72, left, [2, 5, 0][i], [shawls, shoeRack, bags][i], i === 0 ? sari : brocade);
    shop(x, -84.5, 0, [1, 4, 3][i], [shawls, bags, utensils][i], i ? undefined : shirts);
  }
  put(verticalShirts, -298, -77.45, 3, across + 0.34, 0, 37);
  put(tallShop, -325, -66.51, 9, left);
  put(bhotahityShrine, whiteShrine.x, whiteShrine.z, 4, across);
  put(stoneVotive, whiteShrine.x, -74.3, 2);
  put(() => streetSign('BHOTAHITY', 'भोटाहिटी'), -328.62, -75.21, 2, across + 0.2);
  put(saffronHouse, -333, -74.5, 9, across);
  shop(-333, -74.5, across, -1, shawls);
  shop(-336, -77.5, left, -1, bags, sari);
  for (const [i, x] of [-336, -342, -348, -354, -360, -366, -372, -378].entries()) {
    if (i > 0 && i < 6)
      shop(
        x,
        -77.5,
        left,
        [0, 0, 2, 3, 4, 1][i],
        [bags, shawls, shawls, shoeRack, () => bookshop(true), shawls][i],
        [sari, sari, brocade, shirts, undefined, shirts][i],
      );
    if (!i) {
      put(brickArcade, x, -85.6, 7);
      continue;
    }
    shop(
      x,
      -85.6,
      0,
      [3, 1, 0, 2, 3, 5, 4, 5][i],
      [bags, pans, shoeRack, shawls, utensils, () => bookshop(false), shawls, shoeRack][i],
      [brocade, shirts, shirts, undefined, sari, undefined, sari, shirts][i],
    );
  }
  put(sports, -348, -85.6, 5, 0, 0, 51);
  put(() => streetSign('PATAAN GALLI', 'पता गल्लि'), -358, -84.86, 2, across, 0, 43);
  put(whiteHall, 0, 0, 32, 0, 0, 87, -378, -59);
  put(() => umbrella(true), -372, -72.18, 2);
  put(skybridge, 0, 0, 22, 0, 0, 125, -393, bridgeZ);
  put(bridgeSign, -393, bridgeZ - 1.824, 6, left, 5.35);
  put(divider, island.x, island.z, 7, across);
  const trees = [0, 1, 2].map((n) => () => broadleaf(n, true));
  put(trees[1], -382, -77.36, 7);
  put(jamalBusStop, jamalShelter.x, jamalShelter.z, 5, Math.PI);
  for (let i = 0; i < 7; i++) {
    put(trees[i % 3], -402 - i * 5.73, -94 + Math.cos(i) * 1.5, 8);
    put(trees[(i + 1) % 3], -402 - i * 5.64, -66 + Math.sin(i), 8);
    put(trees[i % 3], -409, -96 - i * 5.15, 8);
    put(trees[(i + 2) % 3], -412 - (i % 2) * 3, -96 - i * 5.03, 8);
  }
  addLakeside(put, trees);
}
