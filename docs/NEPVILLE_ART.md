# Nepville artwork

Everything on the farm is a 3D model made in code, and the pictures in the menus are drawn from the same models, so they always match. All designs and names are our own.

| What | File in `src/nepville/` |
| --- | --- |
| Crops at each stage, fruit trees | `plants.ts` |
| Mills and food stations | `stationMesh.ts` |
| Animal homes; ducks, pigs, buffaloes, sheep, bees | `homeMesh.ts`, `animals.ts` (hens, cows, goats and yaks are in `src/lounge/livestock.ts`) |
| House, barn, silo, tank, well, order board | `houses.ts` |
| Decorations, fences | `decorMesh.ts`, `fenceMesh.ts` |
| Goods and dishes | `goodsMesh.ts`; the bubbles over the farm use them too (`bubbles.ts`) |
| Soil, lawn, grey land and its signs | `ground.ts` |
| Road, river, forest and mountains | `valley.ts` |
| Roofs, awnings, signs, pots and wheels to build with | `shapes.ts` |

Models are centred on 0, 0 with the front toward +z, one tile is 1.15 m, and colours are six-digit hex. A test checks that every model fits its tiles and has a picture.

## Drawing the picture sheets again

Do this after adding or changing a model that has a picture. The order of the pictures comes from the lists in the game (`icons.ts`), so a new crop moves the ones after it.

1. Bundle the tool: `npx esbuild tools/nepville-icons.ts --bundle --tsconfig=tsconfig.json --define:__DEV__=false --loader:.png=empty --outfile=/tmp/icons/icons.js`
2. Open a page with `<script src="icons.js"></script>` in Chrome.
3. In the console, `await drawSheet('goods')` and `await drawSheet('farm')` give each sheet as a PNG data URL. `drawAll(160, ['momo'])` draws single pictures to look at.
4. Reduce each to 256 colours and save it as `assets/nepville/goods.png` and `assets/nepville/farm.png`.

The fence pictures in `assets/nepville/previews/` are older renders and are still in use. The first painted sheets and their prompts are in `old_files/nepville/art/`.
