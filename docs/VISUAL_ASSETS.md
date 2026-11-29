# Gamepal visual assets

The catalog illustrations and board textures were generated with the built-in ImageGen tool. The atlases were split into individual JPEGs for the app.

## Catalog art

The tile images live in `assets/catalog/`. Filenames match the game route slugs. The artwork is decorative. The catalog and game engines define the player counts and rules.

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
