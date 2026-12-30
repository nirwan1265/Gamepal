import { villageMesh } from '../lounge/mesh';
import type { Runner } from '../games/run/engine';
export function dashProp(kind: Runner['kind'] | 'stripe' | 'pole' | 'dust') {
  const { box, crown, branch, vertices } = villageMesh(true);
  const gold = '#ffbe54',
    red = '#c53532',
    dark = '#342136',
    cream = '#fff4bf';
  if (kind === 'pole') box(0, 0, 0, 2, 0.065, 0.08, '#9c5231');
  else if (kind === 'dust') crown(0, 0, 0, 1, '#a39b92');
  else if (kind === 'stripe') {
    box(0, 0, 0, 0.075, 0.012, 0.86, gold);
    box(0, 0, 0.58, 0.075, 0.013, 0.13, cream);
  } else if (kind === 'Pottery') {
    for (const x of [-0.25, 0.23]) {
      const h = x < 0 ? 0.6 : 0.45;
      const clay = x < 0 ? '#ce542c' : '#ec7939';
      branch([x, 0, 0], [x, h * 0.47, 0], 0.13, 0.24, clay);
      branch([x, h * 0.47, 0], [x, h * 0.57, 0], 0.24, 0.24, cream);
      branch([x, h * 0.57, 0], [x, h * 0.88, 0], 0.24, 0.115, clay);
      branch([x, h * 0.88, 0], [x, h, 0], 0.115, 0.154, gold);
      branch([x, h, 0], [x, h - 0.045, 0], 0.154, 0.01, dark);
    }
  } else if (kind === 'Marigolds' || kind === 'Oranges' || kind === 'Porter') {
    for (let i = 0; i < 6; i++)
      branch(
        [0, i * 0.067, 0],
        [0, (i + 1) * 0.067, 0],
        0.22 + i * 0.028,
        0.248 + i * 0.028,
        i % 2 ? '#ac5622' : '#ffc75e',
      );
    for (let i = 0; i < 10; i++)
      crown(
        0.29 * Math.cos(i * 0.63),
        0.42,
        0.29 * Math.sin(i * 0.63),
        0.117,
        kind === 'Oranges' ? '#ff7321' : i % 2 ? gold : red,
      );
    crown(0, 0.47, 0, 0.24, kind === 'Oranges' ? '#ff9438' : gold);
  } else if (kind === 'Goat') {
    // Bamboo litter, blanket, hooves, horns and a little bell.
    box(0, 1.07, 0, 1.66, 0.09, 0.63, red);
    box(0, 1.14, 0, 1.64, 0.035, 0.64, gold);
    for (const s of [-1, 1]) {
      for (const t of [-1, 1])
        branch([s * 0.33, 1.17, t * 0.12], [s * 0.25, 1.54, t * 0.12], 0.048, 0.074, dark);
      crown(s * 0.15, 1.57, 0, 0.37, cream);
      branch([0.47, 2, s * 0.09], [0.33, 2.22, s * 0.12], 0.05, 0.012, dark);
      crown(0.55, 1.94, s * 0.154, 0.032, dark);
      branch([0.41, 1.96, s * 0.11], [0.31, 1.82, s * 0.26], 0.074, 0.024, '#8e5744');
    }
    branch([-0.42, 1.6, 0], [-0.64, 1.83, 0], 0.076, 0.04, cream);
    branch([0.26, 1.57, 0], [0.46, 1.97, 0], 0.2, 0.13, cream);
    crown(0.5, 1.95, 0, 0.215, cream);
    crown(0.68, 1.88, 0, 0.103, dark);
    crown(0.54, 1.74, 0, 0.065, gold);
  } else if (kind === 'Garlands') {
    for (let i = -5; i <= 5; i++) crown(i * 0.18, 1.12 + 0.01 * i * i, 0, 0.141, i % 2 ? gold : red);
  }
  return vertices();
}
