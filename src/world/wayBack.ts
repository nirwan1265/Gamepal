// Leaving a game puts you back in the world you came from, exactly where you were standing.
// The world is still open underneath the game list and the game, so we only close what is on top.
import { useCallback } from 'react';
import { useNavigation, useRouter, type Href } from 'expo-router';

/** Every walkable world, by its route, with the name to show on a "Back to …" button. */
export const worldNames: Record<string, string> = {
  index: 'Chautari',
  lounge: 'Chautari',
  kathmandu: 'Kathmandu',
  casino: 'Soltini Casino',
  showroom: 'Durbar Mall',
  pahiran: 'Pahiran',
  pangra: 'Pangra Cycles',
  phatphate: 'Phatphate',
  gamepal: 'Gamepal Clothing',
  jewellery: 'Gamepal Jewellery',
  rosie: 'Rosie',
  nepville: 'Nepville',
};

/** The nearest world under the screen at `index`, and how many screens to close to reach it. */
export function worldBelow(routes: readonly { name: string }[], index: number) {
  for (let i = index - 1; i >= 0; i--) {
    const place = worldNames[routes[i].name];
    if (place) return { place, close: index - i };
  }
}

/** Where leaving this screen goes. Opened from a link there is no world underneath: use `fallback`. */
export function useWayBack(fallback: Extract<Href, string> = '/', fallbackPlace = 'Chautari') {
  const navigation = useNavigation();
  const router = useRouter();
  const find = useCallback(() => {
    // The casino has its own small stack inside the main one, so look outward too.
    for (let nav: typeof navigation | undefined = navigation; nav; nav = nav.getParent()) {
      const stack = nav.getState();
      const below = stack && worldBelow(stack.routes, stack.index ?? stack.routes.length - 1);
      if (below) return { ...below, nav, stack: stack.key };
    }
  }, [navigation]);
  const goBack = useCallback(() => {
    const below = find();
    if (below) below.nav.dispatch({ type: 'POP', payload: { count: below.close }, target: below.stack });
    else router.replace(fallback);
  }, [find, router, fallback]);
  return { place: find()?.place ?? fallbackPlace, goBack };
}
