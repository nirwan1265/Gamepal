# Gamepal visual assets

The catalog illustrations and board textures were generated with the built-in ImageGen tool. The atlases were split into individual JPEGs for the app.

## Catalog art

The tile images live in `assets/catalog/`. Filenames match the game route slugs. The artwork is decorative. The catalog and game engines define the player counts and rules.

Chess uses a separate ImageGen tile at `assets/catalog/chess.jpg` with walnut and ivory pieces on a wooden board in warm window light.

29 uses `assets/catalog/twenty-nine.jpg`, an ImageGen still life with a jack, nine, and face-down card on green felt.

```text
Use case: product-mockup. Asset type: one atlas for Gamepal mobile catalog tiles. Make one landscape image divided into EXACTLY four equal-width columns and three equal-height rows, 12 abutting rectangular panels edge to edge, no gutters, no margins or decorative frames. Each panel is a separate cohesive overhead studio still life in tactile materials with warm soft lighting. Place every subject wholly inside the center 70% of its panel so edges can be cropped; all panel dividers perfectly aligned to the 1/4 width and 1/3 height grid. Panel order left to right, top to bottom: Marriage, a fan of three cards in a same-suit sequence on dark green felt; Flash Faras, three playing cards with stacks of red and gold chips on red felt; Kitti, three distinct groups of three face-down cards on plum felt; Call Break, four playing cards in a trick with a prominent black spade on indigo felt; Joker, an original colorful jester playing card peeking through fanned face-down cards on teal felt; In Between, an open gap between two playing cards with a third card sliding between them on amber felt; Dhumbal Jhyap, a modest deck and discard pile with two low-value playing cards on olive felt; Joot Paati Jutpatti, three clearly separated matching card pairs on violet felt; Baghchal, a 5x5 lined painted-timber board with tiny carved tiger and goat pieces; Ludo, a colorful printed cross-track board with four simple pawns and a die; Carrom, a polished warm wooden square board with four dark corner pockets, arranged round discs and red queen; Snakes and Ladders, a colorful printed yellow checkerboard with one illustrated green snake and wooden ladder. No text, titles, branding, lettering, inter-panel overlaps, or UI. Standard suit symbols on cards are welcome.
```

## Board surfaces

`assets/boards/painted-wood.jpg` is the Baghchal surface. `assets/boards/polished-maple.jpg` is the Carrom surface. Board lines, hit targets, pieces and animation are drawn separately.

```text
Use case: product-mockup. Asset type: two background surfaces used behind markings on interactive tabletop-game boards. One landscape atlas split into EXACTLY two equal square halves, a perfectly straight vertical divide at 50% width, edge to edge, no border, gutter or margin. Macro flat overhead scan, very low contrast, diffuse even light, nothing casting shadows, no objects or markings. Left half: muted pale sage green hand-painted wood, broad subtle horizontal brush marks and very faint grain visible through the paint, with gentle imperfections but uniformly light. Right half: warm pale golden maple finished with a smooth satin polish, delicate long horizontal wood grain, evenly illuminated, pale tan overall. No text, designs, knots, joins, or extreme dark areas. Both panels are quiet textures so dark board lines and playing pieces will stay easy to read.
```

## Sound cues

`assets/sounds/` contains four short synthesized WAV clips for cards, chips, dice and board pieces. `src/components/GameFeedback.tsx` loads them and applies the two device-local preferences.

## Card table scenery and player icons

`assets/backgrounds/mountains.jpg` and `assets/backgrounds/ocean.jpg` are original images made with the built-in ImageGen tool. Register new backgrounds in `src/components/TableScenery.tsx` so they appear in Settings. The Seen eye and maal chip remain in `assets/icons/`.

`assets/boards/card-table-rail.png` is the shared landscape card-table surface. Its original outline combines a green felt inset, a wide rail textured from `polished-maple.jpg`, and a transparent dealer recess. `CardTable.tsx` places seats and measures the playable felt independently of the artwork.

## Player avatars

Four original Nepali-inspired portraits live in `assets/avatars/`. Each `.svg` is an editable Inkscape source with named Background, Hair, Body and clothing, Face, and Headwear and accessories layers. The matching 160×160 `.png` is the app asset. After editing a source in Inkscape, export its page to the matching PNG filename at 160×160 pixels. Settings equips an avatar for any of the 17 numbered seats, and the choice is stored on the device. The seat images appear at card tables, on Ludo seats, and in the turn panels for the other board games.

**Mountains prompt**

```text
Original landscape game background, 16:9 wide, available as a full-bleed backdrop behind an interactive Nepali card table. Painterly yet realistic view over a Himalayan foothill valley with distant snow-dusted peaks, evergreen slopes and blue-green atmospheric haze. Soft morning light, warm highlights, uncluttered lower valley; peaks in upper third. No people, furniture, buildings, cards, chips, letters, framing, symbols or interface.
```

**Ocean prompt**

```text
Original landscape game background, 16:9 wide, available as a full-bleed backdrop behind an interactive card table. Painterly yet realistic elevated view across a warm turquoise ocean from a remote seaside terrace, horizon near upper third, soft clouds, distant island at far right and a few subdued palms at edges. Relaxed late-afternoon daylight, rich teal, blue and tan. Lower half simple subdued water and shore; no foreground furniture, table, people, cards, chips, text, framing, symbols or interface.
```
