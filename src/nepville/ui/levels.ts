// What a new level opens, with the picture for each.
import { buildings, decor } from '../buildings';
import { crops, trees } from '../crops';
import { goods } from '../goods';
import { homes } from '../homes';
import { iconOf } from '../icons';
import { stations } from '../stations';

export function opensAt(level: number): { id: string; name: string }[] {
  const at = (list: Record<string, { level: number; name: string }>, icon = (k: string) => iconOf(k)) => Object.entries(list).filter(([, v]) => v.level === level).map(([k, v]) => ({ id: icon(k), name: v.name }));
  const dishes = Object.values(stations).flatMap((q) => Object.keys(q.recipes).filter((id) => goods[id].level === level && q.level < level).map((id) => ({ id, name: goods[id].name })));
  return [...at(crops, (k) => k), ...at(trees, (k) => 'tree.' + k), ...at(homes), ...at(stations), ...at(buildings), ...at(decor), ...dishes];
}
