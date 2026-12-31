// Gamepal Clothing, the boutique on Durbar Marg by the statue. One floor after
// the owner's reference: wine walls with gold mouldings, framed paintings,
// crystal chandeliers over a red rug, terracotta urns, and stepped platforms
// with women's sets on the left and men's on the right.
import { villageMesh, type V, type VillageMesh } from "../lounge/mesh";
import { gap, type Exit } from "../world/exitDoor";
import { garments, type GarmentName } from "./catalog";
import { letters, type Display, type Store } from "./room";

const bounds = { left: -8, right: 8, back: -16, front: 2, height: 4.6 };
const exit: Exit = { z: bounds.front - 0.05, side: 1, to: "Durbar Marg" };
const spawn = { x: 0, z: -1.4, yaw: Math.PI };
const keeper = { x: 0.9, z: -14.9, yaw: 0 };
const counter = { x: 0, z: -14, w: 3.8, d: 0.9, h: 1.0 };
const urns = [
  { x: -6.9, z: 0.9 },
  { x: 6.9, z: 0.9 },
];
// Gamepal Clothing's reception stands by the entrance, facing into the shop. The
// glass cases of the cash collection line the back wall in two rows: women on the
// floor, men raised on a step behind, staggered so both rows show.
const reception = { x: 5.3, z: 0.4, w: 2.6, d: 0.8, h: 1.0 };
const receptionist = { x: 5.3, z: 1.25, yaw: Math.PI };
const doorUrns = [urns[0]];
const glass = { w: 0.98, plinth: 0.22, top: 2.72, riser: 0.8 };
const cases = [
  ...[-4.4, -2.2, 0, 2.2, 4.4].map((x) => ({
    x,
    z: -14.4,
    y: 0,
    who: "Women" as const,
  })),
  ...[-5.5, -3.3, -1.1, 1.1, 3.3].map((x) => ({
    x,
    z: -15.42,
    y: glass.riser,
    who: "Men" as const,
  })),
];
const riser = { z0: -14.92, z1: -16, x: 6.3 };
// Platforms run along each side wall: a low step by the aisle, a high step behind.
const edge = 4.6,
  split = 5.95,
  low = 0.24,
  high = 0.52;
const platforms = [
  { from: -0.9, to: -4.9 },
  { from: -5.5, to: -9.5 },
  { from: -10.1, to: -13.9 },
];

function place(who: "Women" | "Men", counts: number[]) {
  const side = who === "Women" ? -1 : 1;
  const sets = garments.filter((g) => g.store === "Gamepal" && g.who === who);
  const out: Display[] = [];
  let k = 0;
  platforms.forEach((p, i) => {
    const n = counts[i];
    for (let j = 0; j < n; j++) {
      const upper = j % 2 === 1;
      const z = p.from + ((p.to - p.from) * (j + 0.5)) / n;
      out.push({
        kind: "garment",
        name: sets[k++].name as GarmentName,
        x: side * (upper ? 6.85 : 5.25),
        z,
        yaw: -side * (Math.PI / 2 - 0.3),
        y: upper ? high : low,
      });
    }
  });
  return out;
}
const cased = (who: "Women" | "Men"): Display[] => {
  const spots = cases.filter((c) => c.who === who);
  return garments
    .filter((g) => "cased" in g && g.who === who)
    .map((g, i) => ({
      kind: "garment" as const,
      name: g.name as GarmentName,
      x: spots[i].x,
      z: spots[i].z,
      yaw: 0,
      y: spots[i].y + glass.plinth,
    }));
};
const inCase = (d: Display) => d.z < -14;
const displays = [
  ...place("Women", [4, 3, 3]),
  ...place("Men", [3, 3, 2]),
  ...cased("Women"),
  ...cased("Men"),
];

function nearest(x: number, z: number) {
  let best = -1,
    dist = Infinity;
  displays.forEach((d, i) => {
    // At the back you browse the glass cases by where you stand along the wall; elsewhere, that side's platforms.
    const back = z < -12.4 && Math.abs(x) < 6.2;
    if (inCase(d) !== back) return;
    if (!back && (Math.sign(d.x) !== Math.sign(x) || Math.abs(d.x - x) > 4.2))
      return;
    // Along the platform the browse spot is mostly set by z, so the high row is reachable from the aisle.
    const r = back
      ? Math.hypot(d.x - x, (d.z - z) * 0.6)
      : Math.hypot((d.x - x) * 0.15, d.z - z);
    if (r < (back ? 1 : 1.1) && r < dist) {
      best = i;
      dist = r;
    }
  });
  return best;
}

function clear(x: number, z: number) {
  return (
    x > bounds.left + 0.45 &&
    x < bounds.right - 0.45 &&
    z < bounds.front - 0.3 &&
    z > bounds.back + 0.75 &&
    !(Math.abs(x) > edge - 0.3 && z < -0.6 && z > -14.2) &&
    !(
      Math.abs(x - reception.x) < reception.w / 2 + 0.32 &&
      Math.abs(z - reception.z) < reception.d / 2 + 0.32
    ) &&
    cases.every(
      (c) =>
        Math.abs(x - c.x) > glass.w / 2 + 0.3 ||
        Math.abs(z - c.z) > glass.w / 2 + 0.3,
    ) &&
    z > riser.z0 + 0.3 &&
    doorUrns.every((u) => Math.hypot(x - u.x, z - u.z) > 0.75) &&
    Math.hypot(x - receptionist.x, z - receptionist.z) > 0.6
  );
}

const wine = "#5e1f27",
  wallDark = "#4a171e",
  gold = "#c99a45",
  walnut = "#3e2418",
  ivory = "#d9ccb4";

/** Wall, ceiling and furniture colours that set one boutique apart from another. */
export type Palette = { wall: string; wallDark: string; ceiling: string };
export const boutique = { bounds, exit, spawn, keeper, counter, urns };

export function round(m: VillageMesh) {
  const { quad, tri } = m;
  const disc = (
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    c: string,
    top = c,
    n = 28,
  ) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2,
        b = ((i + 1) / n) * Math.PI * 2;
      const p: V = [x + r * Math.sin(a), y, z + r * Math.cos(a)],
        q: V = [x + r * Math.sin(b), y, z + r * Math.cos(b)];
      quad(p, q, [q[0], y + h, q[2]], [p[0], y + h, p[2]], c);
      tri([x, y + h, z], [p[0], y + h, p[2]], [q[0], y + h, q[2]], top);
    }
  };
  return disc;
}

/** The shared boutique: walls, ceiling, paintings, urns, counter, sign and chandeliers at (x, z). */
export function shell(
  m: VillageMesh,
  p: Palette,
  chandeliers: [number, number][],
  desk = counter,
  face = 1,
  jars = urns,
) {
  const { box, quad, branch, crown } = m;
  const { left, right, back, front, height } = bounds;
  const disc = round(m);

  // Dark coffered ceiling with gold lines.
  quad(
    [left, height, front],
    [right, height, front],
    [right, height, back],
    [left, height, back],
    p.ceiling,
  );
  for (let x = -6; x <= 6; x += 3)
    box(
      x,
      height - 0.06,
      (front + back) / 2,
      0.08,
      0.06,
      front - back,
      "#8a6a3a",
    );
  for (let z = 0; z > back; z -= 3)
    box(0, height - 0.06, z, right - left, 0.06, 0.08, "#8a6a3a");

  // Wine walls with a walnut wainscot, gold rails and moulded panels.
  for (const [x, w, d, z] of [
    [left + 0.05, 0.1, front - back, (front + back) / 2],
    [right - 0.05, 0.1, front - back, (front + back) / 2],
    [0, right - left, 0.1, back + 0.05],
  ] as const) {
    box(x, 0, z, w, height, d, p.wall);
    box(x, 0, z, w + 0.04, 1.0, d + 0.04, walnut);
    box(x, 1.0, z, w + 0.06, 0.05, d + 0.06, gold);
    box(x, height - 0.25, z, w + 0.06, 0.08, d + 0.06, gold);
  }
  for (const side of [-1, 1]) {
    const w = (right - left) / 2 - gap.half;
    box(side * (gap.half + w / 2), 0, front - 0.05, w, height, 0.1, p.wall);
    box(side * (gap.half + w / 2), 0, front - 0.05, w, 1.0, 0.14, walnut);
  }
  box(0, gap.height, front - 0.05, gap.half * 2, height - gap.height, 0.1, p.wall);

  // Framed paintings above the platforms, and moulded panels between them.
  const art = [
    "#2b3a4a",
    "#4a3a2a",
    "#2a3a2e",
    "#3a2a3e",
    "#4a2a22",
    "#22303e",
  ];
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const z = -1.6 - i * 2.2,
        x = side * (right - 0.12);
      const big = i % 2 === 0;
      const h = big ? 1.05 : 0.75,
        w = big ? 0.85 : 0.62,
        y = big ? 2.05 : 2.35;
      box(x, y, z, 0.06, h + 0.12, w + 0.12, gold);
      box(
        x - side * 0.035,
        y + 0.06,
        z,
        0.02,
        h,
        w,
        art[(i + (side > 0 ? 3 : 0)) % art.length],
      );
      // A portrait suggested by a face and shoulders.
      box(x - side * 0.05, y + h * 0.55, z, 0.01, h * 0.2, w * 0.26, "#c9a080");
      box(
        x - side * 0.05,
        y + 0.06,
        z,
        0.01,
        h * 0.42,
        w * 0.6,
        art[(i + 2) % art.length],
      );
      box(x, 1.2, z, 0.04, 0.5, 1.6, p.wallDark);
      box(x, 1.2, z, 0.05, 0.02, 1.6, gold);
      box(x, 1.68, z, 0.05, 0.02, 1.6, gold);
    }
  for (let i = 0; i < 5; i++) {
    const x = -5 + i * 2.5;
    box(x, 2.1, back + 0.12, 1.3, 1.2, 0.04, gold);
    box(x, 2.16, back + 0.15, 1.18, 1.08, 0.02, art[i % art.length]);
  }

  // Terracotta urns by the door.
  for (const u of jars) {
    disc(u.x, 0, u.z, 0.32, 0.2, "#9a4a2a", "#9a4a2a", 20);
    disc(u.x, 0.2, u.z, 0.5, 0.7, "#b25a34", "#b25a34", 20);
    disc(u.x, 0.9, u.z, 0.38, 0.25, "#a8522f", "#a8522f", 20);
    disc(u.x, 1.15, u.z, 0.26, 0.12, "#9a4a2a", "#3a1a10", 20);
  }

  // Walnut counter with a brass top edge, and a tall mirror behind.
  box(desk.x, 0, desk.z, desk.w, desk.h - 0.05, desk.d, walnut);
  box(
    desk.x,
    desk.h - 0.05,
    desk.z,
    desk.w + 0.1,
    0.05,
    desk.d + 0.1,
    "#d8b46a",
  );
  const panels = Math.max(2, Math.floor(desk.w / 0.62));
  for (let i = 0; i < panels; i++)
    box(
      desk.x - ((panels - 1) * 0.6) / 2 + i * 0.6,
      0.15,
      desk.z + face * (desk.d / 2 + 0.01),
      0.4,
      0.6,
      0.02,
      "#5a3424",
    );
  box(
    desk.x - desk.w * 0.29,
    desk.h,
    desk.z - face * 0.1,
    0.5,
    0.07,
    0.35,
    "#e8e2d6",
  );
  box(desk.x + desk.w * 0.29, desk.h, desk.z, 0.22, 0.22, 0.22, "#d8c8a8");
  crown(desk.x + desk.w * 0.29, desk.h + 0.42, desk.z, 0.2, "#f4c4d0");
  box(-2.6, 0.2, back + 0.14, 1.1, 2.8, 0.06, gold);
  box(-2.6, 0.26, back + 0.18, 0.98, 2.68, 0.02, "#a8b8c0");
  box(0, 3.35, back + 0.14, 4.6, 0.6, 0.06, "#1d1416");
  box(0, 3.33, back + 0.12, 4.7, 0.64, 0.04, gold);
  letters(m, "GAMEPAL", 0, 3.43, back + 0.19, 0.055, "#e8c27a");

  // Three crystal chandeliers down the aisle: brass frame, small shades, drops.
  for (const [cx, z] of chandeliers) {
    const y = height - 1.25;
    branch([cx, height, z], [cx, y + 0.35, z], 0.02, 0.02, "#a8823a");
    disc(cx, y, z, 0.12, 0.4, "#c99a45", "#c99a45", 12);
    for (const [r, h, n] of [
      [0.7, 0.05, 8],
      [0.45, 0.42, 6],
    ] as const)
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + h;
        const x = cx + r * Math.sin(a),
          dz = r * Math.cos(a);
        branch(
          [cx, y + 0.12 + h, z],
          [x, y + h, z + dz],
          0.012,
          0.012,
          "#c99a45",
        );
        disc(x, y + h, z + dz, 0.035, 0.06, "#d8b060", "#d8b060", 8);
        disc(x, y + h + 0.06, z + dz, 0.11, 0.13, "#f6e2b2", "#fff3cf", 10);
        for (let k = 0; k < 2; k++)
          box(
            x + (k - 0.5) * 0.08,
            y + h - 0.12 - k * 0.04,
            z + dz,
            0.025,
            0.08,
            0.025,
            "#fff4d8",
          );
      }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      box(
        cx + 0.5 * Math.sin(a),
        y - 0.18 - 0.05 * (i % 3),
        z + 0.5 * Math.cos(a),
        0.02,
        0.12,
        0.02,
        "#fff4d8",
      );
    }
  }
}

function clothingRoom() {
  const m = villageMesh();
  const { box, crown, branch } = m;
  const { right, height } = bounds;
  const disc = round(m);
  shell(
    m,
    { wall: wine, wallDark, ceiling: "#2a1a16" },
    [
      [0, -2.6],
      [0, -7.4],
      [0, -12.2],
    ],
    reception,
    -1,
    doorUrns,
  );
  // Glass cases: a walnut plinth, a gold frame and a lit cap. The light strip glows from above.
  // The step for the upper row, walnut with a gold nosing.
  box(
    0,
    0,
    (riser.z0 + riser.z1) / 2,
    riser.x * 2,
    glass.riser - 0.03,
    riser.z0 - riser.z1,
    walnut,
  );
  box(
    0,
    glass.riser - 0.03,
    (riser.z0 + riser.z1) / 2,
    riser.x * 2 + 0.06,
    0.03,
    riser.z0 - riser.z1 + 0.06,
    "#d8b46a",
  );
  for (let i = 0; i < 12; i++)
    box(
      -riser.x + 0.55 + i * ((riser.x * 2 - 1.1) / 11),
      0.15,
      riser.z0 + 0.01,
      0.6,
      0.48,
      0.02,
      "#4d2e1f",
    );
  for (const c of cases) {
    {
      const gx = c.x,
        gz = c.z,
        w = glass.w;
      const lift = c.y;
      box(gx, lift, gz, w + 0.08, 0.06, w + 0.08, "#d8b46a");
      box(gx, lift + 0.06, gz, w, glass.plinth - 0.06, w, walnut);
      box(
        gx,
        lift + glass.plinth - 0.012,
        gz,
        w - 0.04,
        0.012,
        w - 0.04,
        "#f2e6cc",
      );
      for (const cx of [-1, 1])
        for (const cz of [-1, 1])
          box(
            gx + (cx * (w - 0.03)) / 2,
            lift + glass.plinth,
            gz + (cz * (w - 0.03)) / 2,
            0.03,
            glass.top - glass.plinth,
            0.03,
            "#e2c27a",
          );
      for (const y of [lift + glass.plinth, lift + glass.top - 0.03])
        for (const c of [-1, 1]) {
          box(gx + (c * (w - 0.03)) / 2, y, gz, 0.03, 0.03, w, "#e2c27a");
          box(gx, y, gz + (c * (w - 0.03)) / 2, w, 0.03, 0.03, "#e2c27a");
        }
      // Faint reflections on the glass faces.
      for (const c of [-1, 1]) {
        box(
          gx + (c * (w - 0.01)) / 2,
          lift + 0.9,
          gz - 0.18,
          0.004,
          1.2,
          0.03,
          "#cfe3ec",
        );
        box(
          gx - 0.2,
          lift + 1.1,
          gz + (c * (w - 0.01)) / 2,
          0.03,
          1.0,
          0.004,
          "#cfe3ec",
        );
      }
      box(gx, lift + glass.top, gz, w + 0.06, 0.16, w + 0.06, "#2a1a16");
      box(gx, lift + glass.top + 0.16, gz, w + 0.08, 0.02, w + 0.08, "#d8b46a");
      box(
        gx,
        lift + glass.top - 0.012,
        gz,
        w - 0.14,
        0.02,
        w - 0.14,
        "#fff2cc",
      );
    }
  }
  // Stepped platforms: ivory tops with gold nosing over walnut risers.
  for (const side of [-1, 1])
    for (const p of platforms) {
      const z = (p.from + p.to) / 2,
        d = p.from - p.to;
      const lowX = side * ((edge + split) / 2),
        highX = side * ((split + right) / 2);
      box(lowX, 0, z, split - edge, low - 0.03, d, walnut);
      box(lowX, low - 0.03, z, split - edge, 0.03, d, ivory);
      box(side * (edge + 0.02), low - 0.04, z, 0.05, 0.05, d, gold);
      box(highX, 0, z, right - split, high - 0.03, d, walnut);
      box(highX, high - 0.03, z, right - split, 0.03, d, ivory);
      box(side * (split + 0.02), high - 0.04, z, 0.05, 0.05, d, gold);
      // A small brass lamp over each platform.
      branch(
        [side * 6.2, height, z],
        [side * 6.2, height - 0.6, z],
        0.012,
        0.012,
        "#8a6a3a",
      );
      disc(side * 6.2, height - 0.82, z, 0.22, 0.22, "#e9d3a2", "#fff1c8", 16);
    }

  // Red rug with a patterned border down the aisle.
  box(0, 0.003, -7, 6.2, 0.012, 12.4, "#7a1e22");
  box(0, 0.016, -7, 5.6, 0.004, 11.8, "#c8a060");
  box(0, 0.021, -7, 5.2, 0.004, 11.4, "#8a2428");
  for (let i = 0; i < 9; i++) {
    const z = -2 - i * 1.25;
    box(0, 0.026, z, 0.5, 0.003, 0.5, "#d8b46a");
    box(0, 0.029, z, 0.28, 0.003, 0.28, "#2a3a5a");
  }
  for (let i = 0; i < 26; i++) {
    const z = -1.1 - i * 0.46;
    for (const s of [-1, 1])
      box(s * 2.7, 0.026, z, 0.16, 0.003, 0.16, i % 2 ? "#2a3a5a" : "#e2c27a");
  }

  return m.vertices();
}

export const gamepalStore: Store = {
  key: "gamepal",
  title: "Gamepal Clothing",
  kicker: "DURBAR MARG · WOMEN LEFT · MEN RIGHT",
  exit,
  style: 1,
  bounds,
  spawn,
  keeper: receptionist,
  keeperName: 'STYLIST · GAMEPAL CLOTHING',
  displays,
  nearest,
  clear,
  mesh: clothingRoom,
  hint: "Platforms: women left, men right. The glass cases at the back hold the cash collection",
  greeting: "Welcome to Gamepal Clothing. Every set here can be tried on.",
};
