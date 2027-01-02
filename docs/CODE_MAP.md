# Code map

Find the file for a change here, then open only that file. For anything not listed, search `src/` by name; many files start with a comment saying what they hold.

**Layout:** `app/` screens and routes · `src/games/` rules and computer players, no UI · `src/components/` game UI · the other `src/` folders are one world or feature each · tests sit beside the code as `*.test.ts` · `old_files/` is replaced code, never used.

## Every world

| To change | Open |
| --- | --- |
| Top bar, bottom buttons, their popups | `src/world/useWorld.tsx`, `src/world/WorldTop.tsx` ([how to add a world](WORLDS.md)) |
| Running, slides, jumps, emotes, dances | `src/character/moves.ts` ([how to add a dance](WORLDS.md#moves-running-slides-emotes-and-dances)) |
| How bodies, clothes and wheels bend | `src/lounge/worldVertex.ts`, the one vertex shader all worlds share |
| Where you go when you leave a game | `src/world/wayBack.ts`; the Leave prompt is `src/components/useGameMenu.tsx` |
| Exit door of every building | `src/world/exitDoor.ts` ([how to add one](WORLDS.md#the-exit-door-of-a-building)) |
| Phone and its apps | `src/phone/Phone.tsx` |
| Friends: who they are, what they ask and pay | `src/phone/friends.ts`; the call screen is `src/phone/FriendCalls.tsx` |
| Taxi stops and fare | `src/phone/taxi.ts` |
| Phone camera and gallery | `src/phone/photos.ts`, `src/phone/PhotoMode.tsx` |
| How bikes ride, and cars later (`src/vehicles/`) | feel and top numbers `src/vehicles/specs.ts`, physics `src/vehicles/drive.ts`, drawing `src/vehicles/drawRide.ts` ([guide](WORLDS.md#vehicles-riding-and-driving)) |
| Bikes to rent or buy: names, prices, rental rules | `src/vehicles/garage.ts`, the button's panel `src/vehicles/GaragePanel.tsx` (shops: [Pangra Cycles](PAHIRAN.md#pangra-cycles), [Phatphate](PAHIRAN.md#phatphate)) |
| What bikes look like | one file each in `src/vehicles/models/`, built with `src/vehicles/models/parts.ts`, `bicycle.ts` and `motorbike.ts`; small pictures in `src/vehicles/BikePicture.tsx`; light traffic bikes in `src/lounge/cycles.ts` |
| Welcome tutorial, guide, ring and hand | `src/tutorial/lessons.ts` for steps and words ([TUTORIALS](TUTORIALS.md)) |
| Coins, cash, owned items | `src/arcade/WalletProvider.tsx`, `src/arcade/shop.ts` |
| Stars, wins, quests | `src/arcade/ProgressProvider.tsx`, `src/arcade/progress.ts` |

## Worlds

| World | Screen | Movement and layout | Drawing |
| --- | --- | --- | --- |
| Chautari | `app/lounge.tsx` | `src/lounge/ValleyStage.tsx`, places in `src/lounge/life.ts` | `src/lounge/stageRenderer.ts` |
| Kathmandu | `app/kathmandu.tsx` | see below | `src/kathmandu/render.ts` |
| Soltini Casino | `app/casino/index.tsx` | `src/casino/floor.ts` | `src/casino/renderer.ts` |
| Showroom (Durbar Mall) | `app/showroom.tsx` | `src/showroom/gallery.ts` | `src/showroom/renderer.ts` |
| Rosie | `app/rosie.tsx` | `src/rosie/room.ts` | `src/rosie/renderer.ts` |
| Nepville | `app/nepville.tsx` | see below | `src/nepville/renderer.ts` |
| Pahiran, Gamepal Clothing, Jewellery, Pangra Cycles, Phatphate | `src/pasal/StoreScreen.tsx`, goods in `src/pasal/useClothes.tsx` and `src/pasal/useBikes.tsx` | rooms in `src/pasal/room.ts`, `src/pasal/gamepal.ts`, `src/pasal/jewellery.ts`, `src/pasal/pangra.ts`, `src/pasal/phatphate.ts` | `src/pasal/renderer.ts` |

Indoor walking, camera and zoom: `src/lounge/IndoorControls.tsx` and `src/lounge/indoor.ts`. Casino game rules: `src/casino/round.ts`; tables: `src/casino/Salon.tsx`; slots: `src/casino/SlotMachine.tsx`. Chautari mini-games: `src/lounge/challenges.ts`, `src/lounge/gallop.ts`, `src/lounge/derby.ts`, `src/lounge/fishing.ts`.

## Nepville (`src/nepville/`)

| Thing | File |
| --- | --- |
| Every move and what it does, levels, storage, saving | `src/nepville/farm.ts`; old saves `src/nepville/oldFarm.ts` |
| Lists to add to, with prices, times and levels | crops and trees `src/nepville/crops.ts`, animal homes `src/nepville/homes.ts`, mills and food `src/nepville/stations.ts`, house styles and decorations `src/nepville/buildings.ts`, fences `src/nepville/fences.ts` |
| Land, tiles, what fits where | `src/nepville/grid.ts` |
| Orders | `src/nepville/orders.ts` |
| Camera, walking, taps | `src/nepville/FarmStage.tsx`, `src/nepville/plot.ts` |
| Menus | `src/nepville/ui/` (shared look `src/nepville/ui/parts.tsx`) |
| Models and pictures | [NEPVILLE_ART](NEPVILLE_ART.md) |
| Farms of players who are not on this device | `src/nepville/neighbour.ts` |

## Kathmandu (`src/kathmandu/`)

A place usually has a `…Path.ts` (coordinates, walking, stops) and a mesh file.

| Place | Files |
| --- | --- |
| Swayambhu | `drawSwayambhu.ts`, `ascent.ts`, `stairway.ts`, `summit.ts`, `hill.ts` |
| Bus park, Dallu | `drawBusPark.ts`, `transit.ts`, `drawDallu.ts`, `dallu.ts` |
| Basantapur | `drawBasantapur.ts`, `northCourt.ts`, `maruCourt.ts`, `temples.ts`, `bhairav.ts` |
| Ganga Path | `gangaPath.ts`, `gangaBuildings.ts`, `gangaRight.ts` |
| New Road | `newRoadPath.ts`, `newRoadStreet.ts`; statue `juddha.ts`; older junction side `newRoad.ts` |
| Kanti Path | `kantiPath.ts`, `kantiPathStreet.ts`, `kantiBend.ts`, `mahankal.ts`, `armyGate.ts` |
| Sukra Path, Indra Chowk | `sukraPath.ts`, `sukraShops.ts`, `indraChowk.ts`, `akashBhairav.ts` |
| Janbahal, Ason | `janbahal.ts`, `janbahalPath.ts`, `ason.ts`, `asonPath.ts`, `asonMarket.ts`, `asonTemples.ts` |
| Jamal, lakeside | `jamal.ts`, `jamalPath.ts`, `jamalMarket.ts`, `jamalJunction.ts`, `lakeside.ts`, `lakesidePath.ts` |
| Mayalu and palace roundabouts | `roundabouts.ts` (positions, lanes, collision), `roundaboutMeshes.ts` (island, brick house, police post, flag poles) |
| Durbar Marg | `drawDurbarMarg.ts`, `avenue.ts`, `boulevard.ts`, `shops.ts`, `retail.ts`, `soltini.ts`, `durbarMall.ts` |

| Across the city | File |
| --- | --- |
| Where you can walk, ground height | `oldTown.ts` |
| Traffic | `cityTraffic.ts` (lanes), `renderTraffic.ts` (drawing) |
| People and pigeons | `renderPeople.ts` |
| Places map | `CityMap.tsx` |
| Paving, shadows, night light | `cityShader.ts` |
| PLAY signs | `playSigns.ts` |
| Phatphate, the bike shop in Ason | street front `phatphateFront.ts`, door `phatphateDoor.ts` |
| Kathmandu Dash | rules and speed `src/games/run/engine.ts`, route `src/games/run/route.ts`, drawing `renderDash.ts`, screen `src/components/RunHud.tsx` |
| New Skate Park | rules `src/games/skate/engine.ts`, trick lists `src/games/skate/tricks.ts` and `src/games/skate/specials.ts`, how tricks look `src/games/skate/pose.ts`, how-to pages `src/components/SkateGuide.tsx`, layout `src/games/skate/park.ts`, drawing `renderSkate.ts`, screen `src/components/SkateHud.tsx` |

New place: follow [Add a new place](KATHMANDU_HANDOFF.md#add-a-new-place). [KATHMANDU_HANDOFF](KATHMANDU_HANDOFF.md) and [MAPS](MAPS.md) are long, so search them for the place's name.

## Characters, clothes, shops

| To change | Open |
| --- | --- |
| Character studio screen | `app/character.tsx`, choices in `src/character/catalog.ts` |
| Body types (slim, curvy, muscular...) | `src/character/body.ts`: one row of numbers each; names shown in the studio are `buildLabel` in `catalog.ts` |
| Eye glitter, lip shimmer, hair shine | `src/character/lighting.ts` (the `STUDIO` parts) |
| Small pictures in the studio | `tools/render-character.cjs` ([how to run](VISUAL_ASSETS.md#character-studio)) |
| Body, face, hair, hats | `src/character/model.ts`, `head.ts`, `face.ts`, `haircuts.ts`, `hats.ts` |
| Special outfits and shoes | `src/character/special.ts` |
| Necklaces, earrings, bracelets | `src/character/jewels.ts`, `bracelets.ts` |
| Items for sale and prices in the walk-in shops | `src/pasal/catalog.ts` ([PAHIRAN](PAHIRAN.md)) |
| The 16 computer players' looks | `src/character/tableCast.ts` |

## Games

Every game has a screen in `app/play/`, rules in `src/games/<folder>/engine.ts` and usually a `computer.ts` beside it. Read its rules doc before changing rules; most end with "Agent notes" on code and owner decisions.

| Game | `src/games/` folder | Preset | Rules |
| --- | --- | --- | --- |
| Marriage | `marriage/` | `bhoos-pagat-v1` | [MARRIAGE](MARRIAGE_RULESET.md) |
| Flash/Faras | `flash/` | | [FLASH](FLASH_RULESET.md) |
| Kitti | `kitti/` | | [KITTI](KITTI_RULESET.md) |
| Call Break | `callbreak/` | `nepali-call-break-v1` | [CALL_BREAK](CALL_BREAK_RULESET.md) |
| 29 | `twenty-nine/` | `nepali-twenty-nine-v1` | [TWENTY_NINE](TWENTY_NINE_RULESET.md) |
| Joker | `joker/` | `owner-joker-v1` | [JOKER](JOKER_RULESET.md) |
| In Between | `inbetween/` | | [IN_BETWEEN](IN_BETWEEN_RULESET.md) |
| Dhumbal, Jutpatti | `drawpairs/` | | [DRAW_PAIR](DRAW_PAIR_RULESETS.md) |
| Ludo | `ludo/` | `nepali-ludo-v1`, `gamepal-six-arm-v1` | [LUDO](LUDO_RULESET.md) |
| Carrom | `carrom/` | | [CARROM](CARROM_RULESET.md), [physics](CARROM_PHYSICS.md) |
| Snakes & Ladders | `snakes/` | `gamepal-nine-boards-v3` | [SNAKES](SNAKES_AND_LADDERS_RULESET.md) |
| Baghchal | `baghchal/` | `nepali-baghchal-v1` | [BAGHCHAL](BAGHCHAL_RULESET.md) |
| Chess | `chess/` | `gamepal-chess-v1` | [CHESS](CHESS_RULESET.md) |
| Football | `football/` | | [FOOTBALL](FOOTBALL_RULESET.md) |
| Volleyball | `volleyball/` | | [VOLLEYBALL](VOLLEYBALL_RULESET.md) |
| Table Tennis | `table-tennis/` | | [TABLE_TENNIS](TABLE_TENNIS_RULESET.md) |
| Snooker, pool (rules in `frame.ts`), darts | `cue/`, `darts/` | | [ROSIE](ROSIE.md) |

| Shared by games | Open |
| --- | --- |
| Game list and catalog | `app/catalog.tsx`, `src/data/games.ts` |
| Card table, your hand, results | `src/components/CardTable.tsx`, `TableHand.tsx`, `TableResult.tsx` ([SHARED_UI](SHARED_UI.md)) |
| Shuffle, cut, deal | `src/games/deckPrep.ts`, `src/components/DeckPrep.tsx` ([DECK_PREPARATION](DECK_PREPARATION.md)) |
| Dealers and tips | `src/components/DealerCharacter.tsx`, `TableScenery.tsx` |
| Settings | `src/components/GameSettings.tsx`, `app/settings.tsx` |
| Tutorial and How to play pages of each game | `src/data/tutorials.ts`, `src/data/pictureGuides.ts` |
| Sports stick and buttons | `src/components/sports/Stick.tsx`, `src/components/sports/GamePad.tsx`, `src/hooks/useJoystick.ts` |
| Shop and star training | `src/arcade/ShopModal.tsx`, `src/arcade/GameShop.tsx`, `src/arcade/training.ts` |

## Other

Accounts pilot (local only): `src/account/`, [ACCOUNT_PILOT](ACCOUNT_PILOT.md). Pictures and sounds: `assets/`, [VISUAL_ASSETS](VISUAL_ASSETS.md), [NEPVILLE_ART](NEPVILLE_ART.md). Rule sources and open questions: [GAME_RULES](GAME_RULES.md).
