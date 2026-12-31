// The models behind the pictures in icons.ts. Only tools/nepville-icons.ts uses this.
import { goods } from './goods';
import { goodsMesh, hasGoodsMesh } from './goodsMesh';
import { animalOf } from './animals';
import { buildings, decor, type DecorId } from './buildings';
import { crops, trees, type CropId, type TreeId } from './crops';
import { decorMesh } from './decorMesh';
import { homeMesh } from './homeMesh';
import { homes, type HomeId } from './homes';
import { buildingMesh } from './houses';
import { fieldMesh, gathered } from './ground';
import { cropMesh, treeMesh } from './plants';
import { turned, villageMesh, type V } from './shapes';
import { stationMesh, wheelMesh, wheelSpot } from './stationMesh';
import { stations, type StationId } from './stations';

export const iconModels: Record<string, { mesh: () => Float32Array; turn?: number; tilt?: number }> = {};
for (const id of [...Object.keys(goods), 'waterDrop', 'hungry']) if (hasGoodsMesh(id)) iconModels[id] = { mesh: () => goodsMesh(id), turn: 0.5, tilt: 0.62 };
for (const [kind, b] of Object.entries(buildings)) {
  const styles = 'styles' in b ? Object.keys(b.styles) : [undefined];
  for (const style of styles) iconModels[style ? kind + '.' + style : kind] = { mesh: () => buildingMesh(kind as keyof typeof buildings, style), tilt: 0.42 };
}
for (const kind of Object.keys(stations)) iconModels[kind] = { mesh: () => stationMesh(kind as StationId), tilt: 0.42 };
iconModels.watermill = {
  tilt: 0.42,
  mesh: () => {
    // The wheel turns from facing +z to facing +x.
    const wheel = wheelMesh();
    for (let i = 0; i < wheel.length; i += 11) for (const k of [i, i + 3]) [wheel[k], wheel[k + 2]] = [wheel[k + 2], -wheel[k]];
    return gathered([{ mesh: stationMesh('watermill'), x: 0, z: 0 }, { mesh: wheel, ...wheelSpot }]);
  },
};
for (const kind of Object.keys(homes) as HomeId[]) {
  iconModels[kind] = { mesh: () => homeMesh(kind), tilt: 0.42 };
  iconModels[homes[kind].animal] = { mesh: animalOf[kind].mesh, tilt: 0.2 };
}
for (const kind of Object.keys(decor) as DecorId[]) iconModels[kind] = { mesh: () => decorMesh(kind), tilt: 0.42 };
for (const id of Object.keys(trees) as TreeId[]) iconModels['tree.' + id] = { mesh: () => treeMesh(id, true), tilt: 0.3 };
iconModels.field = { mesh: () => fieldMesh(false), tilt: 0.6 };
iconModels.coin = {
  turn: 0,
  tilt: 1.2,
  mesh: () => {
    const m = villageMesh(true);
    turned(m, 0, 0, [[0, 0.96], [0.05, 1], [0.16, 1], [0.21, 0.96]], '#f0a81e', 28);
    turned(m, 0, 0, [[0.215, 0.78], [0.22, 0.02]], '#ffd84a', 28);
    m.box(0, 0.22, 0, 0.62, 0.05, 0.16, '#b8720f');
    m.box(0, 0.22, 0, 0.16, 0.05, 0.62, '#b8720f');
    return m.vertices();
  },
};
iconModels.star = {
  turn: 0,
  tilt: 0,
  mesh: () => {
    const m = villageMesh(true);
    const p = (i: number): V => [(i % 2 ? 0.45 : 1) * Math.sin((i * Math.PI) / 5), (i % 2 ? 0.45 : 1) * Math.cos((i * Math.PI) / 5), 0];
    for (let i = 0; i < 10; i++) m.tri(p(i + 1), p(i), [0, 0, 0.35], i % 2 ? '#ffc21e' : '#ffe15a');
    return m.vertices();
  },
};
