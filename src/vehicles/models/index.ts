// The detailed model of each bike that people can rent or buy. (Traffic uses the light ones in
// lounge/cycles.ts.)
import type { Vehicle } from '../garage';
import { gaidaMesh } from './gaida';
import { hawaMesh } from './hawa';
import { raniMesh } from './rani';

const makers: Record<Vehicle, () => Float32Array> = { rani: raniMesh, hawa: hawaMesh, gaida: gaidaMesh };
const made = new Map<Vehicle, Float32Array>();
export function bikeModel(bike: Vehicle) {
  if (!made.has(bike)) made.set(bike, makers[bike]());
  return made.get(bike)!;
}
