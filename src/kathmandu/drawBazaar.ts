import { annapurna } from './asonPath';
import { sukraScene } from './sukraPath';
import { junction } from './gangaPath';
import { squareX,squareZ } from './oldTown';
import type { Frame, Part, Scene } from './scene';

/** The bazaar chain built by sukraScene: Sukra Path, Indra Chowk, Janbahal, Ason, Jamal and the lakeside, plus their pigeons. */
export function bazaarRenderer({ draw, upload, kit: { pigeons } }: Scene) {
  const sukra = sukraScene();
  const streetMeshes = new Map<(typeof sukra)[number]['build'], Part>();
  return {
    streets({ cam, facing }: Frame) {
      const dx = cam.x - squareX - junction.x,
        dz = cam.z - squareZ;
      if (((dz > -267 && dz < 141 && dx < 145) || (dz > -460 && dx > -200 && dx < 260)) && dx > -774) {
        // Repeated bays and railings share one GPU buffer per mesh. Defer
        // construction until the corresponding stretch of street is visible.
        for (const { build, x, z, y, cx, cz, radius, range, yaw } of sukra) {
          const u = squareX + cx,
            v = squareZ + cz;
          if (!facing(u, v, radius) || Math.hypot(cam.x - u, cam.z - v) > range + radius) continue;
          let part = streetMeshes.get(build);
          if (!part) {
            part = upload(build());
            streetMeshes.set(build, part);
          }
          draw(part, squareX + x, 0.075 + y, squareZ + z, 1, yaw);
        }
      }
    },
    birds({ cam, facing }: Frame) {
      const nearby = (x: number, z: number, range: number) =>
        facing(x, z, 3) && Math.hypot(x - cam.x, z - cam.z) < range;
      if (nearby(squareX + annapurna.x, squareZ + annapurna.z, 30)) {
        for (let i = 0; i < 6; i++)
          draw(
            pigeons[i % 2][0],
            squareX + annapurna.x - 2.9 + 0.64 * i,
            3.586,
            squareZ + annapurna.z + 3.54,
            0.91,
            2.05 * i,
          );
      }
      if (nearby(squareX - 53, squareZ - 58, 26)) {
        for (let i = 0; i < 8; i++)
          draw(
            pigeons[i % 2][0],
            squareX - 51 - i * 0.61,
            0.075,
            squareZ - 58 + Math.sin(i * 4.1),
            1,
            i * 2.1,
          );
      }
    },
  };
}
