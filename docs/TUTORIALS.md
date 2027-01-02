# Tutorials

The guide (Dolma) teaches by doing: she says one thing, a gold ring and a moving hand show where, and the step ends when the player has really done it. Code is in `src/tutorial/`.

| To change | Open |
| --- | --- |
| The steps and words | `lessons.ts` |
| Who sees it, going on and back between screens, saving | `state.ts`, `TutorialProvider.tsx` |
| How the words, ring and hand look | `Coach.tsx` |
| The ground arrow and the way it takes in Chautari | `GuideArrow.tsx`, `way.ts` |
| The Flash hand you always win | `flashLesson.ts` |

## The welcome

For players with no save at all. Anyone who has played before never sees it unless they press "Play the welcome tutorial again" in Settings. Order (owner decision): walk, run, look, zoom, VISIT the tea shop, PLAY a winning hand of Flash, phone, map, gift of 500 coins. The gift is given once, and skipping gives none. The practice hand is not counted in the stats. Friends do not call while a tutorial is on. Chautari has no jump, so none is taught.

## Add a step

1. Write it in `lessons.ts`. `need` is the name of what finishes it.
2. Where that happens, call `did('that name')` from `useTutorial()`. For amounts such as metres, pass the amount each time. It is cheap enough for every frame.
3. To put the ring on something, give it `ref={target('name')}` (shared buttons have a `mark` prop) and use the name as `at`.
4. `on` is the screen: `chautari` or a route. On any other screen the tutorial waits quietly.
5. In a practice game, `only` lists the moves that work during the step; the game asks `allows(move)`.

## Plan

Agreed with the owner, in this order: welcome (done), Nepville, Kathmandu and the sports, carrom and Rosie, cards and boards, then casino, shops and small games. Each plays once, can be skipped, and can be replayed.
