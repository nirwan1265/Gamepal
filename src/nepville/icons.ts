// Which picture is where. The two sheets in assets/nepville are drawn from the 3D models by
// tools/nepville-icons.ts; after adding anything here or in the lists, draw them again
// (steps in docs/NEPVILLE_ART.md).
import { buildings, decor } from './buildings';
import { trees } from './crops';
import { goods } from './goods';
import { homes } from './homes';
import { stations } from './stations';

/** Pictures in a row, and pixels for one. */
export const sheetColumns = 12,
  iconPixels = 160;
const styled = Object.entries(buildings).flatMap(([kind, b]) => ('styles' in b ? Object.keys(b.styles).map((s) => kind + '.' + s) : [kind]));
export const sheets = {
  goods: [...Object.keys(goods), 'waterDrop', 'hungry', 'coin', 'star'],
  farm: [...styled, ...Object.keys(stations), ...Object.keys(homes), ...Object.values(homes).map((h) => h.animal), ...Object.keys(decor), ...Object.keys(trees).map((t) => 'tree.' + t), 'field'],
};
export const iconAt: Record<string, { sheet: keyof typeof sheets; index: number }> = {};
for (const sheet of ['goods', 'farm'] as const) sheets[sheet].forEach((id, index) => (iconAt[id] = { sheet, index }));
/** The picture for something in the shop or on the farm. */
export function iconOf(kind: string, detail?: string) {
  if (kind === 'tree') return 'tree.' + (detail ?? 'apple');
  const b = (buildings as Record<string, { styles?: Record<string, unknown> }>)[kind];
  return b?.styles ? kind + '.' + (detail ?? Object.keys(b.styles)[0]) : kind;
}
