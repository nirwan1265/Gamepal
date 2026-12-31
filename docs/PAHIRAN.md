# Shops: Pahiran, Gamepal Clothing, Gamepal Jewellery, Pangra Cycles and Phatphate

Three walk-in shops sell special sets and jewellery, and two sell and rent bikes. They share one screen and renderer (`src/pasal/StoreScreen.tsx`, `src/pasal/renderer.ts`); each shop is a `Store` with its own room, displays and collision, plus a hook that says what is sold (`useClothes` or `useBikes`).

| Shop | Where | Room file | Route |
| --- | --- | --- | --- |
| Pahiran | Chautari | `src/pasal/room.ts` | `app/pahiran.tsx` |
| Gamepal Clothing | Durbar Marg, west side by the statue (z 214) | `src/pasal/gamepal.ts` | `app/gamepal.tsx` |
| Gamepal Jewellery | Durbar Marg, next door (z 234) | `src/pasal/jewellery.ts` | `app/jewellery.tsx` |
| Pangra Cycles | Chautari, next to Pahiran | `src/pasal/pangra.ts` | `app/pangra.tsx` |
| Phatphate | Ason Chowk, the old brass shop corner | `src/pasal/phatphate.ts` | `app/phatphate.tsx` |

## Pahiran

Pahiran is the walk-in clothing and shoe shop in Chautari. It replaces the separate Clothing and Shoes houses. Basic outfits stay free in the character studio. Special sets and shoes are bought here with play coins and worn everywhere: in Chautari, Kathmandu, Rosie, Soltini and the studio. Play coins have no real-world value.

### What is sold

| Item | For | Coins |
| --- | --- | --- |
| Velvet Coin Set | Women | 10,000 |
| Phulbutta Shawl Set | Women | 9,500 |
| Velvet Cholo Set | Women | 8,500 |
| Dhaka Wrap Set | Women | 4,500 |
| Black Daura Suruwal | Men | 7,500 |
| Dhaka Border Daura | Men | 6,000 |
| Taupe Border Daura | Men | 5,000 |
| Linen Daura Set | Men | 3,500 |
| Velvet Slippers | Men | 1,500 |
| Beaded Sandals | Women | 3,200 |
| Soontara Runner | Men | 2,200 |
| Dhaka Slippers | Women | 1,800 |
| Soontara Dhaka | Women | 2,800 |

Prices follow the amount of embroidery and handwork, as the owner asked (3,500 to 10,000 for sets). Shoe prices are provisional. Soontara is the shop's own fictional shoe brand. Anyone can wear any item; "Women" and "Men" only place the display in the shop.

## Gamepal Clothing

One floor after the owner's reference photo: wine walls with gold mouldings, framed paintings, three crystal chandeliers over a red rug, a round ottoman, terracotta urns by the door, and stepped platforms along each wall. Women's sets stand on the left platforms (4, 3, 3), men's on the right (3, 3, 2), alternating low and high steps. Prices follow the order of the owner's photos.

| Item | For | Coins |
| --- | --- | --- |
| Red Wrap Lungi Set | Women | 4,500 |
| Maroon Piped Cholo | Women | 4,500 |
| Turquoise Brocade Set | Women | 7,000 |
| Velvet Phul Shawl | Women | 5,500 |
| Silver Coin Shawl Set | Women | 5,500 |
| White Print Fariya | Women | 5,500 |
| Brocade Apron Dress | Women | 10,000 |
| Green Handloom Set | Women | 4,500 |
| Red Border Patasi | Women | 5,500 |
| Diamond Blouse Set | Women | 5,500 |
| Striped Daura Suruwal | Men | 7,500 |
| Embroidered Black Shirt | Men | 5,500 |
| White Dhaka Daura | Men | 4,500 |
| Daura with Blazer | Men | 8,500 |
| Pink Linen Daura | Men | 3,500 |
| Red Daura Waistcoat | Men | 4,500 |
| Kachhad Tartan Set | Men | 6,000 |
| Kachhad Waistcoat Set | Men | 6,500 |

### Glass-case collection (cash)

Ten formal sets in lit glass cases along the back wall: women on the floor row, men on a raised row behind, staggered. They are priced in cash (`currency: 'cash'`, `cased: true` in the catalog); `buyItem` spends cash for them. The reception now stands by the entrance, facing into the shop.

| Women | Cash | Men | Cash |
| --- | --- | --- | --- |
| Tiered Black Gown | 50 | Cream Shawl Daura | 50 |
| Pink Floral Cholo Set | 150 | Black Cape Daura | 200 |
| Maroon Wrap Tunic | 250 | Ivory Sherwani Set | 300 |
| Silver Scallop Shawl Set | 350 | Sherpa Chuba Set | 400 |
| Red Velvet Crown Set | 500 | Royal Velvet Cape Set | 500 |

Prices within 50–500 cash are provisional; the owner gave the range, not each price. Shawls use `stole()`: one closed, two-layer piece from the front end over the shoulder and down the back (optionally crossing the chest), so none stops short. Capes use `cape()`.

- The garments are recipes in the "Gamepal Clothing" section of `src/character/special.ts`: a spec (colours, sleeve and hem lengths), woven patterns, and a `build` that adds skirts, kachhad, shawls, sashes, collars and beads through a small kit.
- Walk into the glass door from Durbar Marg or press "Enter Gamepal Clothing". `gamepalDoor` and `enteringGamepal` in `src/kathmandu/avenue.ts` hold the door; a VISIT sign in `src/kathmandu/playSigns.ts` marks it.

## Gamepal Jewellery

The clothing boutique's shell (walls, paintings, chandeliers, counter; `shell()` in `src/pasal/gamepal.ts`) in the shop's green. Three displays: a glass island down the centre with the necklaces on black velvet busts (six facing each aisle), and wall cases with eleven earring pairs on velvet bars (left) and eight bracelets on velvet wrist forms (right). Case displays are drawn larger than life (0.5 against the busts' 0.37) so they read from the aisle.

| Necklace | Coins |
| --- | --- |
| Rose Heart Pendant | 5,000 |
| Emerald Cascade Collar | 15,000 |
| Golden Vine Necklace | 8,000 |
| Pearl Ribbon Pendant | 7,000 |
| Sapphire Teardrop | 7,500 |
| Vintage Peace Medallion | 3,000 |
| Wooden Peace Cord | 1,500 |
| Painted Bead Layers | 4,500 |
| Murano Glass Strand | 1,000 |
| Turquoise Fringe Bib | 1,500 |
| Tibetan Silver Collar | 2,000 |
| Spiked Leather Choker | 5,000 |

| Earrings | Coins | Bracelet | Coins |
| --- | --- | --- | --- |
| Turquoise Clover Studs | 3,000 | Lapis Heishi Bracelet | 1,000 |
| Pearl Huggie Drops | 1,000 | Garden Charm Stack | 6,500 |
| Pink Petal Drops | 7,000 | Love Letter Stack | 2,500 |
| Emerald Line Drops | 5,000 | Big Bead Stack | 1,200 |
| Enamel Swirl Hoops | 1,000 | Diamond Tennis Bracelet | 11,000 |
| Briolette Cascade | 1,000 | Amethyst Leaf Cuff | 7,500 |
| Carved Leaf Drops | 3,500 | Peace Wood Wrap | 850 |
| Rainbow Gem Line | 8,000 | Ember Seed Coil | 1,450 |
| Silver Rain Tassels | 12,000 | | |
| Amethyst Moon Chandeliers | 2,000 | | |
| Mandala Fringe Hoops | 1,500 | | |

- The necklaces are built in `src/character/jewels.ts` on the avatar's neckline, so they fit every body and go over any outfit, special sets included. `Look.jewel`, `Look.earJewel` and `Look.wristJewel` hold the worn pieces (`jewelSlot` maps a kind to its field). Each replaces its studio counterpart: earrings at both lobes (drawn 1.75 times larger to suit the cartoon head), bracelets on the left wrist inside the arm so they move with it. Choosing a studio necklace, earrings or bangles takes the piece off. Owned pieces appear under the matching gear tab in the studio. Stacked bead strands are one tube whose radius swells per bead (`strandRing`), which keeps them light.
- Stones and glass use a finish of 0.885 or more; the shop shader gives those a sweeping highlight and twinkling facets (`glint`). Elsewhere they are simply glossy.
- Durbar Marg doors: `boutiqueDoors` and `enteringBoutique` in `src/kathmandu/avenue.ts`. Each door gets a VISIT sign and an "Enter" button. The Ason bike shop's door is in the same list. Add the next shop there.

## Pangra Cycles

The bike shop in Chautari, in place of the old rental stand (owner request). *Pangra* means wheel. Look closely at a bike, sit on it, rent it for 6 hours or buy it, then ride straight out.

| Bike | Kind | Rent, 6 hours | Buy | Feel |
| --- | --- | --- | --- | --- |
| Phirphire Rani | City bicycle | 10 | 2,500 | Quick start, tight turns, short drifts that charge fast |
| Phirphire Hawa | Road bicycle | 15 | 3,000 | Faster, wider corners, long drifts and boosts |
| Gaida 125 | Motorbike | 40 | 10,000 | Strong, heavy, the longest drifts |

- Prices are the owner's. The names are invented: *phirphire* is a paper pinwheel and *gaida* a rhino. At most three brands in the whole game (owner decision), and all three are taken: Phirphire, Gaida and Cheel. Never use a real maker's name, logo or model name.
- To add a bike, see [WORLDS](WORLDS.md#vehicles-riding-and-driving).
- `src/vehicles/garage.ts` has the names, prices and rules, `Wallet.garage` the bought bikes. The street front is `src/lounge/pangraFront.ts`. Furniture both bike shops use (stages, price cards, helmet rack, workbench) is in `src/pasal/bikeShop.ts`.

## Phatphate

The faster bike shop, in the corner of Ason Chowk where the brass shop was (owner request). *Phatphate* is the sound of a motorbike. Inside is an old brick and timber house.

| Bike | Kind | Top speed | Rent, 6 hours | Buy | Feel |
| --- | --- | --- | --- | --- | --- |
| Cheel Bijuli | Electric bicycle | 45 km/h | 40 | 8,000 | Quickest bicycle off the line, grippy, short drifts that charge fast |
| Cheel Aandhi | Racing bicycle | 50 km/h | 50 | 10,000 | Fastest bicycle, light, long drifts and the longest boost |
| Gaida Jhilke | Street motorbike | 61 km/h | 80 | 30,000 | Hardest pull, quick to turn, easy drifts |
| Gaida 220 | Sport motorbike | 68 km/h | 80 | 30,000 | Highest top speed, wide turns, the longest slides |

- Prices and rents are the owner's. The owner asked for two real motorbikes and sent photos of two real bicycles; these are our own designs of the same kinds, with invented names. *Cheel* is a kite (the bird), *bijuli* electricity, *aandhi* a storm and *jhilke* flashy.
- The street front (a door and a window with real bikes) is `src/kathmandu/phatphateFront.ts`; the door's place is in `src/kathmandu/phatphateDoor.ts`, used by walking, the VISIT sign and Places. "Ride out" starts you outside the door.

## How it works

- `src/pasal/catalog.ts`: names, prices, descriptions, the `store` each garment belongs to, and the hats that come with a set (black topi, dhaka topi).
- `src/character/special.ts`: the garments and shoes, built on the shared avatar body. Woven patterns are vertex colours on dense fabric meshes; embroidery, borders, sashes and jewellery are geometry. Cuffs and trouser hems are built inside the limb so they move with it.
- `src/character/model.ts`: `Look.special` replaces the studio outfit; `Look.shoes` replaces the default trainer. A `mannequin` cast look draws a smooth display head. If a heavily accessorised look passes 65,535 vertices, the model falls back to the lighter mesh.
- `src/arcade/shop.ts`: `Wallet.wardrobe` lists owned items; `buyItem` spends coins once per item.
- `src/pasal/room.ts`: the interior, after the owner's reference photo, plus collision and the display the player stands at. `src/pasal/renderer.ts` draws either shop; `src/pasal/StoreScreen.tsx` is the screen.
- `src/lounge/market.ts`: the Chautari storefront. `src/lounge/life.ts` places it at (36, 10) and `storeHalf` gives each shop's width.
- `app/character.tsx`: owned special sets and shoes appear under Style. Choosing a studio outfit takes off a special set.

## Add an item

1. Add it to `garments` (with its `store`) or `footwear` in `src/pasal/catalog.ts`.
2. Add it in `src/character/special.ts`: a `pahiranSpecs` entry or a Gamepal `recipes` entry for a garment, a `shoe` case for footwear. Optionally pair a mannequin shoe in `src/pasal/renderer.ts` (default trainers otherwise).
3. Garments take the next free plinth in their shop (`room.ts` for Pahiran, the platform counts in `gamepal.ts` for Gamepal Clothing). Shoes join Pahiran's table.
4. Run `npm test`: `src/pasal/catalog.test.ts` checks prices, purchases, saved looks, every item's mesh size with heavy accessories, and that each display in both shops can be reached.

## Open items

- Playtest the close-up camera and the 4.2 m/s walking speed on phones.
- The checks, prints and dhaka are painted per vertex; very close studio views show some softness.
- Add jewellery: an entry in the `necklaces`, `earrings` or `bracelets` list in `src/pasal/catalog.ts` and a builder of the same name in `src/character/jewels.ts`. The shop places it automatically; a wall case holds about eleven.
- Gamepal Clothing: mannequin hats sit slightly large on the display head; check the topi sets on a phone.
