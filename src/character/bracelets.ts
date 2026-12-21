import { metals, stones, type Look } from './catalog';
import { Model, tau, tone, type Point } from './geometry';

const { sin, cos } = Math;
const leather = '#482636';
export function bracelet(m: Model, l: Look, x: number, r: number, side: number) {
  const h = l.bangles,
    metal = metals[l.wristMetal],
    stone = stones[l.wristStone];
  const size = { Small: 0.76, Medium: 1, Large: 1.18 }[l.wristSize];
  const center = l.outfit === 'Lab coat' ? 1.855 : 1.92;
  const height = (l.outfit === 'Lab coat' ? 0.55 : 1) * size;
  const thick = Math.sqrt(r / 0.18) * size;
  // Rings follow the taper and tilt of the forearm. A larger size changes
  // the band width and bead scale without loosening the fit.
  function at(a: number, y = 0, offset = 0): Point {
    const dy = y * height,
      shift = center + dy - 1.92,
      rad = r * (0.93 + 0.71 * shift) + 0.01 + offset;
    return [x - 0.175 * side * shift + rad * sin(a), center + dy, 0.081 - 0.19 * shift + rad * cos(a)];
  }
  function wire(color: string, width: number, path: (a: number) => number = () => 0, offset = 0, steps = 24) {
    m.surface(
      color,
      steps,
      (b, i) => {
        const a = (tau * i) / steps;
        return at(a, path(a) - width * sin(b), offset + width * thick * cos(b));
      },
      6,
      0.54,
    );
  }
  function band(color: string, width: number, dy = 0, offset = 0) {
    const rows = [
      [-0.5, -0.014],
      [-0.5, 0.009],
      [-0.425, 0.016],
      [0.425, 0.016],
      [0.5, 0.009],
      [0.5, -0.014],
    ];
    m.surface(
      color,
      rows.length - 1,
      (a, i) => at(a, dy + rows[i][0] * width, offset + rows[i][1]),
      24,
      0.38,
    );
  }
  function bead(color: string, a: number, y: number, s: number, ratio = 1, offset = 0.017, n = 7) {
    const width = s * thick;
    m.ball(color, ...at(a, y, offset), width, width * ratio, width, 0, n, 0.62);
  }
  function bezel(a: number, s: number, ratio = 1) {
    bead(metal, a, 0, s, ratio, 0.021, 8);
    bead(stone, a, 0, s * 0.769, ratio, 0.021 + s * thick * 0.42, 7);
  }
  function face(color: string, w: number, dy: number, ht: number, z = 0.024) {
    m.ball(color, ...at(0, dy, z), w * thick, ht * height, 0.025, 0, 10, 0.55);
  }
  function series(n: number, run: (a: number, i: number) => void) {
    for (let i = 0; i < n; i++) run((tau * i) / n, i);
  }
  switch (h) {
    case 'Butterfly': {
      wire(metal, 0.012);
      const [cx, cy, cz] = at(0, 0, 0.042);
      for (const d of [-1, 1]) {
        m.ball(
          stone,
          cx + d * 0.059 * thick,
          cy + 0.031 * height,
          cz,
          0.042 * thick,
          0.077 * height,
          0.024,
          -d * 0.751,
          9,
          0.53,
        );
        m.ball(
          stone,
          cx + d * 0.043 * thick,
          cy - 0.039 * height,
          cz,
          0.033 * thick,
          0.046 * height,
          0.022,
          d * 0.59,
          8,
          0.47,
        );
      }
      face(metal, 0.019, 0, 0.079, 0.054);
      break;
    }
    case 'Ring clasp': {
      const [cx, cy, cz] = at(0, 0, 0.029);
      m.surface(
        metal,
        26,
        (b, i) => at(0.42 + (i * (tau - 0.84)) / 26, -0.012 * sin(b), 0.015 + 0.012 * cos(b)),
        6,
        0.48,
      );
      m.surface(
        metal,
        20,
        (b, i) => {
          const a = (tau * i) / 20,
            radius = 0.081 + 0.014 * cos(b);
          return [cx + radius * thick * sin(a), cy + radius * height * cos(a), cz + 0.014 * sin(b)];
        },
        6,
        0.55,
      );
      for (const d of [-1, 1]) bead(stone, d * 0.42, 0, 0.028, 1, 0.023);
      break;
    }
    case 'Laurel':
      wire(metal, 0.015);
      series(8, (a) => {
        for (const d of [-1, 1])
          m.ball(stone, ...at(a, d * 0.042, 0.012), 0.025 * thick, 0.063 * height, 0.028, d * 0.851, 7, 0.42);
      });
      break;
    case 'Tie cord':
      for (const d of [-1, 1]) {
        wire(stone, 0.013, () => d * 0.021);
        m.stroke(
          stone,
          [
            [...at(0, 0, 0.035), 0.014],
            [...at(d * 0.192, -0.056, 0.043), 0.013],
            [...at(d * 0.317, -0.109, 0.047), 0.012],
          ],
          6,
        );
        bead(metal, d * 0.317, -0.11, 0.026, 1, 0.047);
      }
      bead(metal, 0, 0, 0.044, 1.2, 0.029);
      break;
    case 'Mosaic':
      band(metal, 0.126);
      series(10, (a, i) => {
        const [cx, cy, cz] = at(a, 0, 0.025);
        m.rings(
          i % 2 ? stone : tone(stone, 0.69),
          [
            [cy - 0.052 * height, 0, 0, cz, cx],
            [cy - 0.051 * height, 0.061 * thick, 0.049 * thick, cz, cx],
            [cy + 0.051 * height, 0.061 * thick, 0.049 * thick, cz, cx],
            [cy + 0.052 * height, 0, 0, cz, cx],
          ],
          6,
          0.47,
        );
      });
      break;
    case 'Tennis':
    case 'Orbit':
    case 'Candy':
    case 'Rosary':
    case 'Twin beads':
    case 'Pearl trio':
      wire(metal, 0.013);
      if (h === 'Twin beads') {
        wire(metal, 0.011, () => 0.07);
        series(12, (a, i) => {
          bead(i % 3 ? stone : metal, a, 0, 0.042, 1, 0.017, 6);
          bead(metal, a, 0.07, 0.028, 1, 0.022, 5);
        });
      } else if (h === 'Orbit') {
        series(6, (a) => bezel(a, 0.049, 1.27));
      } else if (h === 'Pearl trio') {
        for (const i of [-1, 0, 1]) bead(stone, i * 0.625, 0, i ? 0.049 : 0.079, 1, 0.019, 11);
      } else if (h === 'Tennis') {
        band(metal, 0.077);
        series(16, (a) => bead(stone, a, 0, 0.033, 1, 0.026, 6));
      } else if (h === 'Candy') {
        series(12, (a, i) => bead(i % 2 ? metal : stone, a, 0, i % 2 ? 0.035 : 0.061));
      } else {
        series(14, (a, i) => bead(i % 3 === 0 ? metal : stone, a, 0, i === 0 ? 0.077 : 0.04, 1.12));
      }
      break;
    case 'Twist':
    case 'Braid':
    case 'Crisscross':
    case 'Wave':
    case 'Double wrap':
      for (const d of [-1, 1]) {
        const freq = h === 'Braid' ? 6 : h === 'Twist' ? 4 : h === 'Crisscross' ? 2 : 1;
        wire(
          d === 1 ? metal : stone,
          h === 'Braid' ? 0.024 : 0.019,
          (a) =>
            d *
            (h === 'Double wrap'
              ? 0.041 + 0.023 * cos(3 * a)
              : h === 'Twist'
                ? 0.027 * cos(freq * a)
                : 0.059 * sin(freq * a)),
          0.015 + d * 0.008,
          40,
        );
      }
      if (h === 'Braid') wire(metal, 0.017, () => 0, -0.002);
      if (h === 'Wave' || h === 'Crisscross') bezel(0, 0.049);
      break;
    case 'Spiral':
    case 'Five wires':
      series(h === 'Spiral' ? 3 : 5, (a, i) => {
        const count = h === 'Spiral' ? 3 : 5;
        wire(
          metal,
          0.01,
          (b) => (i - (count - 1) / 2) * 0.039 + (h === 'Spiral' ? 0.038 * sin(a + b) : 0),
          0.004,
          22,
        );
        bead(
          stone,
          a,
          (i - (count - 1) / 2) * 0.039 + (h === 'Spiral' ? 0.038 * sin(a * 2) : 0),
          0.027,
          1,
          0.019,
        );
      });
      break;
    case 'Open cuff':
      m.surface(
        metal,
        28,
        (b, i) => {
          const a = 0.49 + ((tau - 0.98) * i) / 28;
          return at(a, -0.034 * sin(b), 0.014 + 0.018 * cos(b));
        },
        8,
        0.47,
      );
      for (const d of [-1, 1]) bezel(d * 0.49, 0.053);
      break;
    case 'Signet':
    case 'Rivets':
    case 'Royal cuff':
    case 'Medallions':
    case 'Enamel':
      band(h === 'Enamel' ? stone : metal, 0.169);
      for (const d of [-1, 1])
        wire(h === 'Enamel' ? metal : tone(metal, 0.72), 0.012, () => d * 0.084, 0.016, 20);
      if (h === 'Medallions') series(6, (a) => bezel(a, 0.062, 1.59));
      if (h === 'Rivets') series(16, (a, i) => bead(stone, a, i % 2 ? 0.031 : -0.031, 0.019, 1, 0.025, 5));
      if (h === 'Signet') bezel(0, 0.101, 1.14);
      if (h === 'Royal cuff') {
        series(8, (a, i) => bead(stone, a, 0, i % 2 ? 0.026 : 0.057, 1.3, 0.032, 6));
        for (const d of [-1, 1]) wire(metal, 0.012, (a) => d * (0.057 + 0.019 * cos(8 * a)), 0.026, 32);
      }
      if (h === 'Enamel') series(8, (a) => bead(metal, a, 0, 0.033, 1, 0.017));
      break;
    case 'Chevron':
    case 'Diamond cuff':
      band(metal, 0.184);
      for (const d of [-1, 1])
        wire(
          stone,
          0.013,
          (a) => (h === 'Chevron' ? d * 0.034 + 0.043 * cos(7 * a) : d * 0.064 * cos(4 * a)),
          0.022,
          56,
        );
      if (h === 'Diamond cuff') series(8, (a) => bead(stone, a, 0, 0.026, 1, 0.023, 5));
      break;
    case 'Fine chain':
    case 'Raindrops':
      wire(metal, 0.012);
      series(h === 'Fine chain' ? 9 : 7, (a, i) => {
        if (h === 'Raindrops') {
          bead(metal, a, -0.029, 0.013, 2, 0.015, 5);
          bead(stone, a, -0.077, 0.027, 1.54, 0.024);
        } else bead(i % 2 ? metal : stone, a, 0, 0.026);
      });
      break;
    case 'Heart charm':
    case 'Star charm': {
      wire(metal, 0.017);
      bead(metal, 0, -0.025, 0.019, 1.5, 0.029);
      const [cx, cy, cz] = at(0, -0.093, 0.043);
      m.surface(
        stone,
        2,
        (a, i) => {
          const f = 1 - 0.4999 * i;
          if (h === 'Heart charm')
            return [
              cx - 0.064 * thick * f * sin(a) ** 3,
              cy + height * f * 0.004 * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)),
              cz + i * 0.011,
            ];
          const radius = Math.round((a * 10) / tau) % 2 ? 0.035 : 0.072;
          return [cx - sin(a) * radius * thick * f, cy + cos(a) * radius * f * height, cz + i * 0.011];
        },
        h === 'Heart charm' ? 24 : 10,
        0.58,
      );
      break;
    }
    case 'Sunburst':
    case 'Flower':
      wire(metal, 0.022);
      series(h === 'Sunburst' ? 10 : 6, (a) => {
        const [cx, cy, cz] = at(0, 0, 0.036);
        m.ball(
          h === 'Sunburst' ? metal : stone,
          cx + 0.062 * thick * sin(a),
          cy + 0.066 * height * cos(a),
          cz,
          0.024 * thick,
          0.052 * height,
          0.022,
          -a,
          7,
          0.48,
        );
      });
      face(h === 'Sunburst' ? stone : metal, 0.051, 0, 0.05, 0.057);
      break;
    case 'ID band':
    case 'Leather cord':
    case 'Buckle':
      band(h === 'ID band' ? metal : leather, h === 'Leather cord' ? 0.061 : 0.112);
      if (h === 'Leather cord') bezel(0, 0.048);
      else {
        face(metal, 0.125, 0, 0.064);
        face(stone, h === 'Buckle' ? 0.077 : 0.103, 0, 0.039, 0.035);
        if (h === 'Buckle') face(metal, 0.018, 0, 0.059, 0.047);
      }
      break;
    case 'Solitaire':
      wire(metal, 0.016);
      bezel(0, 0.069);
      break;
  }
}
