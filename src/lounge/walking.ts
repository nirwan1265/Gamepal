import { onTrailBridge, lakeRadius } from './highlands';
import { overWater } from './east';
import { river } from './life';
import { atTennisTable } from './sportsCircles';
import { blockPaths } from '../games/playerContact';
import { babaSeat, floorHeight, travel, tree, clamp, type GroundPoint } from './terrain';
import { atGathering } from './gatherings';
import { bounds, onBuilding } from './village';

export const avatarDiameter = .91;
export type Walker = GroundPoint & { vx: number; vz: number; bumped: boolean };

// Clip each intended stride to the terrain and to the other people's bodies
// before moving anyone. Stationary guests keep their position.
export function moveWalkers(walkers: Walker[], dt: number) {
  if (dt <= 0) return;
  blockPaths(walkers, 0, walkers.length, { playerDiameter: avatarDiameter, contactBraking: 32 }, dt, p => {
    const end = travel(p, p.vx * dt, p.vz * dt);
    p.bumped ||= end.bumped;
    p.vx = (end.x - p.x) / dt;
    p.vz = (end.z - p.z) / dt;
  });
  for (const p of walkers) {
    p.x += p.vx * dt;
    p.z += p.vz * dt;
  }
}

// A large party or a visit from the directory may arrive at an occupied spot.
export function freeSpot(home: GroundPoint, occupied: GroundPoint[]): GroundPoint {
  for (let ring = 0; ; ring++) {
    const points = Math.max(1, 8 * ring);
    for (let i = 0; i < points; i++) {
      const angle = 2 * Math.PI * i / points;
      const x = clamp(home.x + ring * Math.cos(angle), bounds.west, bounds.east);
      const z = clamp(home.z + ring * Math.sin(angle), bounds.north, bounds.south);
      if(overWater(x,z) || lakeRadius(x,z)<1.01)continue;
      if (z>river.near && z<river.far && !onTrailBridge(x) && Math.abs(x)>river.width/2-.24)continue;
      if (Math.hypot(x-babaSeat.x,z-babaSeat.z)>.8 && !atTennisTable(x,z) && !atGathering(x,z) && !onBuilding(x,z,.3) && Math.hypot(x-tree.x,z-tree.z) > tree.radius+.3 &&
          Math.abs(floorHeight(x,z)-floorHeight(home.x,home.z)) < .21 &&
          occupied.every(p => Math.hypot(x-p.x,z-p.z) >= avatarDiameter+.04)) return { x,z };
    }
  }
}
