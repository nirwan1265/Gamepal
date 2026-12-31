// The two roundabouts on the way to the palace, and the lanes that go round them.
//
//   Mayalu   a planted island in front of the long brick house, where Jamal meets Durbar Marg.
//   Palace   a traffic police post at the top of Durbar Marg, in front of the palace gate.
//
// Everyone keeps left and nobody's path crosses anybody else's:
//   - From Jamal you turn left up Durbar Marg, go round the police post and come back down.
//   - From Durbar Marg you go round the Mayalu island and along the front of the house to Jamal.
//   - A few vehicles circle the house itself, always with the house on their left. So next to the
//     house traffic only ever drives away: left beside it, or right toward Jamal.
//
// Positions are metres from Durbar Square, like everything else at Jamal and Mayalu.
// The meshes are in roundaboutMeshes.ts and the vehicles in cityTraffic.ts.
type P = [number, number];

/** The brick house: 44 m wide, facing +z. `x` is its middle and `front` its front wall. */
export const house = { x: -577, front: 24, half: 22, pavement: 26.8 };
// Its edges miss the metre grid that guided walks follow, so routes pass on every side.
export const mayaluIsland = { x: -578, z: 41, half: 3.5, corner: 5.4 };
/** The wedge of planting where the Jamal road divides: a point at `tip`, widening toward the island. */
export const fork = { tip: -527, z: 31, length: 14, half: 5 };
/** The rounded pavement corner between Jamal and Durbar Marg. */
export const cornerPavement = { x: -559, z: 59.5, radius: 13 };
/** The middle of Durbar Marg, and the police post in the middle of its top end. */
export const margMiddle = -580;
export const policePost = { x: margMiddle, z: 276, kerb: 2.2 };
/** The rows of flag poles behind the palace railing: distance inside it, and from the middle. */
export const flags = { inside: 1.7, middle: 10.1, half: 3.6, count: 6 };
/** Motorbikes parked on the pavement along the house: x, z and heading. */
export const houseBikes = Array.from({ length: 11 }, (_, i) => [
  -593 + i * 1.3 + (i > 5 ? 11 : 0),
  25.9,
  0.35 + 0.12 * Math.sin(i * 2.3),
]);

const reach = 0.4; // how close a walker's middle gets to a kerb
export function onMayaluIsland(x: number, z: number) {
  const u = Math.abs(x - mayaluIsland.x),
    v = Math.abs(z - mayaluIsland.z);
  return Math.max(u, v) < mayaluIsland.half + reach && u + v < mayaluIsland.corner + reach * 1.4;
}
export function onFork(x: number, z: number) {
  const d = fork.tip - x;
  return d >= 0 && d <= fork.length + reach && Math.abs(z - fork.z) < 0.55 + (Math.min(d, fork.length) * fork.half) / fork.length + reach;
}
export const onPolicePost = (x: number, z: number) =>
  Math.hypot(x - policePost.x, z - policePost.z) < policePost.kerb + reach;

// ---------------------------------------------------------------------------
// Lanes, as points in driving order.
const smooth = (t: number) => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};
/** Part of a circle, from one angle to another. Angle 0 is +x and a quarter turn is +z. */
function arc(x: number, z: number, r: number, from: number, to: number): P[] {
  const n = Math.ceil((Math.abs(to - from) * r) / 0.8);
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return [x + r * Math.cos(a), z + r * Math.sin(a)];
  });
}
/** A smooth line through points. */
function through(points: P[], steps = 12): P[] {
  const at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))];
  return points.slice(1).flatMap((_, i) =>
    Array.from({ length: steps }, (_, j): P => {
      const t = (j + 1) / steps;
      const mix = (k: 0 | 1) => {
        const [a, b, c, d] = [at(i - 1)[k], at(i)[k], at(i + 1)[k], at(i + 2)[k]];
        return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
      };
      return [mix(0), mix(1)];
    }),
  );
}
const quarter = Math.PI / 2;
const statue = 110,
  turning = 5.2; // the police post's turning circle
/** Distance from the middle of Durbar Marg: wider round the statue and the police post. */
function margOffset(z: number) {
  const t = Math.max(-1, Math.min(1, (z - statue) / 16));
  return 4 + 3.1 * (1 - t * t) ** 2 + (turning - 4) * smooth((z - policePost.z + 16) / 14);
}
const margLane = (side: 1 | -1): P[] =>
  Array.from({ length: 109 }, (_, i) => {
    const z = 60 + (i * (policePost.z - 60)) / 109;
    return [margMiddle + side * margOffset(z), z];
  });

const jamalEnd = -405,
  out = 34.5,
  outer = 42; // the lane leaving Jamal, and where it reaches Mayalu
const leaving: P[] = Array.from({ length: 72 }, (_, i) => {
  const x = jamalEnd - 2 - i * 2.1;
  return [x, out + (outer - out) * smooth((-x - 513) / 36)];
});
const arriving: P[] = Array.from({ length: 52 }, (_, i) => {
  const x = -509 + i * 2.05;
  return [x, 27 + 3.65 * (1 - smooth((-x - 407) / 24))];
});
/** Jamal to Durbar Marg, round the police post, back down, round the island and out to Jamal. */
export const upAndBack: P[] = [
  ...leaving,
  ...arc(-559, outer + 17, 17, -quarter, -2 * quarter),
  ...margLane(1),
  ...arc(policePost.x, policePost.z, turning, 0, 2 * quarter),
  ...margLane(-1).reverse(),
  ...through([[-584, 60], [-585.7, 51.5], [-586.4, 45], [-585.4, 38.6], [-582.2, 34.6], [-577.5, 33.2], [-570, 33.4], [-560, 33.2], [-551, 29.2], [-542.5, 23.9], [-533, 23.1], [-520, 26], [-509, 27]]),
  ...arriving.slice(1),
];
/** Round the long brick house, starting and ending out of sight behind it. */
const west = -603.5,
  east = -550,
  lane = 29.4,
  back = 0.5,
  bend = 6.5;
export const roundTheHouse: P[] = [
  [house.x, back],
  ...arc(west + bend, back + bend, bend, -quarter, -2 * quarter),
  ...arc(west + bend, lane - bend, bend, 2 * quarter, quarter),
  ...arc(east - bend, lane - bend, bend, quarter, 0),
  ...arc(east - bend, back + bend, bend, 0, -quarter),
  [house.x, back],
];
