import { residentCount } from './ambient';
import { choices, palettes, shuffleLook, type Look } from '../character/catalog';
import { shuffled } from '../character/roster';
import { crowdSize } from './sportsCircles';

// Deal wardrobe combinations without replacement. Even across different
// streets, two extras never share the same outfit and fabric combination.
export function villageCrowd(reserved:readonly Look[]) {
  const key=(look:Pick<Look,'fabric'|'outfit'>)=>look.outfit+'/'+look.fabric;
  const occupied=new Set(reserved.map(key));
  const clothes=shuffled(choices.outfit.flatMap(outfit=>palettes.fabric.map(fabric=>({outfit,fabric}))))
    .filter(pair=>!occupied.has(key(pair)));
  return clothes.slice(0,crowdSize+residentCount).map((pair,i)=>({...shuffleLook(i%2?'Male':'Female'),...pair}));
}
