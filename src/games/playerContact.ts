// Resolve intended motion on the playing surface before integrating positions.
// Each player keeps their tangent speed. Only players moving into a contact
// brake, so a runner cannot shove a stationary or immobilized teammate.
type Runner = { x: number; z: number; vx: number; vz: number };

export function blockPaths<T extends Runner>(
  players: T[],
  start: number,
  count: number,
  { playerDiameter, contactBraking }: { playerDiameter: number; contactBraking: number },
  dt: number,
  constrain: (player: T, dt: number) => void,
) {
  const end = start + count;
  // Recheck contacts when a third player or a boundary closes a gap.
  const slidePasses = 8;
  for (let pass = 0; pass < slidePasses + count; pass++) {
    for (let i = start; i < end; i++) constrain(players[i], dt);
    let changed = false;
    for (let i = start; i < end; i++) {
      const a = players[i];
      for (let j = i + 1; j < end; j++) {
        const b = players[j];
        const dx = b.x - a.x,
          dz = b.z - a.z;
        const distance = Math.hypot(dx, dz);
        if (!distance) continue; // Already coincident, allow them to separate.
        const nx = dx / distance,
          nz = dz / distance;
        const towardA = a.vx * nx + a.vz * nz;
        const towardB = -b.vx * nx - b.vz * nz;
        const closing = towardA + towardB;
        if (closing <= 0) continue;

        // Brake over the final fraction of a step, with a hard no-crossing
        // limit even for two sprinting players or a committed dive.
        const gap = Math.max(0, distance - playerDiameter);
        const inwardA = Math.max(0, towardA),
          inwardB = Math.max(0, towardB);
        const inward = inwardA + inwardB;
        const deceleration = (contactBraking * inward) / Math.max(inwardA, inwardB);
        const allowed = gap < 1e-8 ? 0 : Math.min(gap / dt, Math.sqrt(2 * deceleration * gap));
        if (closing <= allowed + 1e-9) continue;
        // A sideline can repeatedly cancel a slide. Once wedged, shorten the
        // remaining step along its current direction and propagate stops back
        // through a queue. Scaling also preserves the court bounds.
        if (pass >= slidePasses) {
          if (closing * dt <= gap + 1e-10) continue;
          const scale = gap / (closing * dt);
          if (inwardA > 0) {
            a.vx *= scale;
            a.vz *= scale;
          }
          if (inwardB > 0) {
            b.vx *= scale;
            b.vz *= scale;
          }
          changed = true;
          continue;
        }
        const fraction = (closing - allowed) / inward;
        a.vx -= nx * inwardA * fraction;
        a.vz -= nz * inwardA * fraction;
        b.vx += nx * inwardB * fraction;
        b.vz += nz * inwardB * fraction;
        changed = true;
      }
    }
    if (!changed) return;
  }
}
