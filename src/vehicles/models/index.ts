// The detailed model of each bike that people can rent or buy. (Traffic uses the light ones in
// lounge/cycles.ts.)
import type { Vehicle } from '../garage';
import { aandhiMesh } from './aandhi';
import { bijuliMesh } from './bijuli';
import { gaidaMesh } from './gaida';
import { gaida220Mesh } from './gaida220';
import { hawaMesh } from './hawa';
import { jhilkeMesh } from './jhilke';
import { raniMesh } from './rani';

const makers: Record<Vehicle, () => Float32Array> = {
  rani: raniMesh,
  hawa: hawaMesh,
  gaida: gaidaMesh,
  bijuli: bijuliMesh,
  aandhi: aandhiMesh,
  jhilke: jhilkeMesh,
  gaida220: gaida220Mesh,
};
const made = new Map<Vehicle, Float32Array>();
export function bikeModel(bike: Vehicle) {
  if (!made.has(bike)) made.set(bike, makers[bike]());
  return made.get(bike)!;
}
