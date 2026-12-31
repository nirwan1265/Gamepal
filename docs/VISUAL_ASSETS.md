# Gamepal visual assets

The catalog illustrations and board textures were generated with the built-in ImageGen tool. The atlases were split into individual JPEGs for the app.

## Swayambhu Buddha

`tools/blender/swayambhu_buddha.py` sculpts the statue on the Swayambhu stairs and saves `swayambhu_buddha.blend`. Running it again overwrites hand edits to that file. Colours, soft contact shade and the gold sheen are painted on the mesh in the `Pigment` attribute, so the city shader needs no texture. After changing the model, run both from the repository root with Blender 5.2:

```bash
Blender -b --factory-startup -P tools/blender/swayambhu_buddha.py -- tools/blender/swayambhu_buddha.blend
```

```bash
Blender -b tools/blender/swayambhu_buddha.blend -P tools/blender/export_statue.py -- src/kathmandu/buddhaMesh.ts
```

Skip the first command to export hand edits. `src/kathmandu/buddha.ts` unpacks the mesh, and `stairway.test.ts` checks that it fits the plinths, flag poles and upper niche.

## Football

Run `node tools/render-football.cjs` with `@napi-rs/canvas` available to regenerate the original rooftop court and catalog tile in `assets/arcade/`. The generator, renderer and engine share the pitch projection and bench positions in `src/games/football/pitch.json`. Regenerate the court after changing those dimensions. The turf image and GL scene share a single camera transform driven by `src/components/football/camera.ts`. Keep the scoreboard and controls outside this transform. `src/components/football/entrance.ts` supplies the opening poses at the central tunnel. The game uses compact versions of the studio meshes for fourteen players. Football and Volleyball share the GL helpers and joint shader in `src/components/sports/athletes.ts`.

## Table Tennis

Run `node tools/render-tennis.cjs` with `@napi-rs/canvas` available to generate the stadium, catalog tile and two paddles under `assets/arcade/`. The perspective table, net, bounce markers and animated rally are in `src/components/table-tennis/Table.tsx`.

## Volleyball

Run `node tools/render-volleyball.cjs` with `@napi-rs/canvas` available to generate the illustrated valley panorama and volleyball tile under `assets/arcade/`. The court and net are scalable SVG. The game renderer in `src/components/volleyball/render.ts` uploads four or six studio meshes per lineup and uses the limb ranges in `src/character/model.ts` to pose each athlete. The trajectory, contact markers and spinning ball share the court projection.

## Character studio

The profile opens `app/character.tsx`. Under `src/character/`, `catalog.ts` defines presets, palettes and the saved look. `geometry.ts`, `head.ts`, `wardrobe.ts` and `model.ts` build original triangle meshes for the character, facial hair, outfits and jewelry. `render.ts` shades the model and animates blinking and breathing. `Stage.tsx` handles rotation, camera framing and Reduce Motion. The guest or test account stores one editable look under `gamepal.character.v1`. The profile, home and first player seat use the saved studio character. Other seats use rendered studio presets.

The Body and Face tabs share a frame selector that preserves other edits. The head uses its own 90–110% scale. `head.ts` blends blush and eye shadow into the mesh in head-local coordinates, adds separate upper and lower lashes, and applies glitter and lip finishes. `haircuts.ts` builds the layered cuts, including the mullet, two block and comma. Older saves load with a 100% head, bare lower lashes and satin lips.

The eleven facial profiles in `face.ts` define separate brow, temple, cheek, jaw and chin measurements. The eyes, lips and beard follow the same surface. The studio and sports scenes use `lighting.ts` with highlights from the gloss value at vertex offset 9. The studio adds a separate strand buffer for the close-up hair highlights. Swept layers in `haircuts.ts` follow the part and the temple. Match renderers keep the same silhouettes without the extra buffer. Football uses compact geometry. Keep every model under 65,536 vertices for the 16-bit index buffer.

The Gear tab uses `accessories.ts` for eyewear, earrings and necklaces. Transparent lenses leave the eyes visible through the rims and add a reflection. Shades fill the same outline. The numbered jewelry designs share charm shapes and use separate saved metals, stones and sizes for ears and neck. Gear tiles show the isolated designs in sample finishes. The live preview shows the selected finishes.

Gear also opens Hats and Wrist. `headwear.ts` defines the default fabric and trim colors for 48 hats. `hats.ts` builds their meshes, and `head.ts` fits hair under closed hats. The original hairstyle is still saved when equipping a hat. Choosing a new haircut removes a closed hat. `wardrobe.ts` places the 39 bracelets inside the animated arm ranges, with the three classic designs and 36 customizable designs in `bracelets.ts`. The avatar's left wrist is on the viewer's right in front view. The thumbnail renderer tilts the isolated hats and bracelets to show their profiles.

After changing presets or geometry, run `node tools/render-character.cjs` from the repository root with Chrome installed and Playwright and esbuild available to Node. Those are offline tooling requirements only. `body.ts` holds the body types: widths, limb thickness and the curves of the chest, seat, belly and back. `sculpt()` bends the finished torso with its clothes on, so outfits, belts and necklaces follow the body. Hair locks are bundles of fine strands (`lock` in `geometry.ts`). A mesh can hold 65,535 points; under a heavily embroidered outfit the head is built again with fewer strands until it fits. Eye glitter and shimmer lipstick are drawn by the studio shader. Sports share the same shader without the `STUDIO` parts, and `lighting.test.ts` keeps the two apart.

The script renders 160×160 PNGs in `assets/character/` and rewrites `src/character/previews.ts` with static asset imports so the selection grid needs no additional GL contexts. Each outfit uses the first starter wearing it, or falls back to fitting it on the first female starter.

## Arcade catalog and Violet

`assets/arcade/` contains 14 transparent game icons named by slug, a quest chest, a trophy and the football stadium. The built-in ImageGen tool produced the atlas, stadium and Violet poses. Jimp split the atlas at x = 314, 621, 936 and y = 314, 628, 943 and packaged the stadium as JPEG. The gloss and rays are reusable translucent shading textures. The app loads Lilita One through Expo Font. See `assets/licenses/Lilita-One.txt` for the font license.

`assets/dealers/violet-idle.png` and `violet-deal.png` are 459×480 poses. The dealing card is at about 35% across and 90% down. These original poses are retained as art references. Live tables and the dealer picker now use the articulated studio character models in `src/components/DealerCharacter.tsx`.

**Game icon atlas prompt**

```text
A single professional 2048x2048 square transparent sprite atlas for a fun premium casual mobile games lobby. EXACTLY 4 columns by 4 rows, sixteen individual separate game illustrations on a TRANSPARENT background, in precisely equal square cells with NO visible boxes. Every sprite centered in its own cell, each sprite occupies about 80 percent of its own cell. Wide clear transparent gaps. Art direction: gorgeous polished chunky dimensional cartoon game icons, vibrant candy colors, glossy edge highlights and deep purple rim shadows, playful sculpted rounded shapes, lively characters with joyful expressive faces and gestures, dramatic slightly tilted compositions. Consistent strong dark indigo silhouette outline and soft bright rim lighting. Legible at tiny sizes. No backgrounds behind the objects, no UI, no lettering, no captions. All original characters. Each icon a single tight cluster.
ROW ONE left to right: 1. Marriage: romantic happy King and Queen of hearts playing-card royal couple at their wedding, two crowned faces nuzzling, white bridal veil and pink hearts. 2. Flash: fan of three aces rising from golden red lightning and fiery burst. 3. Kitti: a mischievous orange kitten holding a fan of playing cards. 4. Call Break: shiny black spade wearing a golden crown in front of a few cards with spades.
ROW TWO left to right: 1. 29: giant gold numerals "29" with red heart playing cards. 2. Joker: original laughing playful red purple medieval jester in floppy bell hat bursting through a tilted white Joker playing card, no superhero. 3. In Between: two facing playing cards flanking a stack of colorful chips and gold coin. 4. Dhumbal: laughing chunky red panda wearing a red patterned Nepali topi holding cards.
ROW THREE left to right: 1. Jutpatti: two matching red heart playing cards high-fiving like best friends. 2. Ludo: glossy colorful ludo pawns and tumbling white dice. 3. Carrom: small tilted maple square carrom board with black, white and red queen discs flying. 4. Snakes and Ladders: bright cute turquoise snake wrapped around a wooden ladder.
ROW FOUR left to right: 1. Baghchal: cartoon orange tiger and a cheeky white goat face off. 2. Chess: white knight horse in front of black king and tiny chessboard. 3. Quests: purple and gold treasure chest bursting open with golden stars. 4. Stats: golden victory trophy with a star and blue ribbons. Equal 4x4 spacing, no cut-offs.
```

**Stadium prompt**

```text
Wide horizontal 16:9 sunny cartoon football (soccer) stadium landscape background illustration for a premium mobile game. Beautiful open airy, joyous, light and bright. Composition viewed from midfield across the pitch, wide angle, symmetric, low stands curving at sides, grass pitch in bottom third with crisp white center circle and halfway line visible in perspective. Midground empty cobalt and periwinkle blue stadium seats dotted with bright colorful confetti dots, two tall floodlight towers and little pennants at far left and right edges, a small goal at far end; distant soft lavender Himalayan snow peaks like Kathmandu valley. Vast bright cyan sky with soft fluffy ivory cartoon clouds, subtle sunbeams in the top half. Mint-aqua and light lime alternating grass stripes, blue dominates. Polished stylized 3D casual sports video game key art, soft bounce light, soft gradients with clean shapes, cheerful pastel lighting. The center should be quiet for game tiles to be added later. No people or characters, no prominent ball, no text, signs, logos, letters, UI or watermarks.
```

**Violet prompt**

```text
Transparent PNG sprite sheet, wide aspect ratio 2:1. EXACTLY TWO isolated matching comic book cutouts of the SAME original glamorous beautiful Nepali adult woman playing card dealer age 30, standing waist up. Left half is resting pose, right half is dealing. Each in its own perfectly equal square with transparent margins. The art style is hand-inked vintage American adventure comic illustration, confident black brush lines, solid black shadow shapes, flat vibrant CMYK color, small halftone dots, clear bold silhouette matching vintage comic book game avatars. No realism. Alluring confident smile, arched eyebrows, red lipstick, softly waved dark chin-length side parted brunette bob, tiny gold earrings. Fitted sexy deep violet tailored waistcoat with gold trim over a crisp white open-collar blouse, sleeves rolled up to elbows. Front-facing, leaning forward slightly. LEFT: smiling at viewer with BOTH hands resting spread apart on an invisible table edge at her waist, empty hands. RIGHT: same exact adult woman same outfit, leaning forward extending her right hand towards viewer offering a SINGLE RED BACKED CARD at the lower center of her own panel at waist height, other hand holding a small deck close to her chest. Show complete heads and hands. NO table, no scenery, no actual surface. No text, no watermark, no framing. Transparent background, transparent gap between cutouts. Both figures centered in their respective halves, the same scale and aligned to same baseline.
```

## Previous catalog art

The previous tile images live in `assets/catalog/`. Filenames match the game route slugs. The artwork is decorative. The catalog and game engines define the player counts and rules.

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

`assets/tables/` holds nine original transparent 1440 × 660 surfaces and their 360 × 165 picker previews. Classic Maple is the default. Walnut Hex, Prism Hex and Himalaya share a six-sided outline. The other designs are Black Onyx, Moonlit Pines, Neon Jazz, Koi Garden and Royal Velvet. The original flat rail remains at `assets/boards/card-table-rail.png` for reference.

`tools/render-tables.cjs` draws the rails, grain, highlights, lights and illustrations offline. Run these commands from the repository root to rebuild the images without adding runtime dependencies.

```sh
tools_dir=$(mktemp -d)
npm install --prefix "$tools_dir" --no-audit --no-fund --ignore-scripts @napi-rs/canvas@0.1.80 sharp@0.34.5
NODE_PATH="$tools_dir/node_modules" node tools/render-tables.cjs
```

`tools/render-shop.cjs` draws the storefront, gold C coin, cash bundles, pack tiers and card backs under `assets/shop/`. Use the same offline setup above and run `NODE_PATH="$tools_dir/node_modules" node tools/render-shop.cjs`. The shop and playing cards use the same sprites from `src/arcade/shopArt.ts`. Chess previews use the actual board colors from `src/arcade/shop.ts`.

Keep the dealer recess centered on the upper edge. `CardTable.tsx` measures hands, seats and drop targets independently of the decorative surface. Register each surface and preview in `TableScenery.tsx` so `TableDesignPicker.tsx` can show it with the current background and dealer in Settings and card-game Shops. The device saves one choice across the nine games under `gamepal.table.design`.

**Mountains prompt**

```text
Original landscape game background, 16:9 wide, available as a full-bleed backdrop behind an interactive Nepali card table. Painterly yet realistic view over a Himalayan foothill valley with distant snow-dusted peaks, evergreen slopes and blue-green atmospheric haze. Soft morning light, warm highlights, uncluttered lower valley; peaks in upper third. No people, furniture, buildings, cards, chips, letters, framing, symbols or interface.
```

**Ocean prompt**

```text
Original landscape game background, 16:9 wide, available as a full-bleed backdrop behind an interactive card table. Painterly yet realistic elevated view across a warm turquoise ocean from a remote seaside terrace, horizon near upper third, soft clouds, distant island at far right and a few subdued palms at edges. Relaxed late-afternoon daylight, rich teal, blue and tan. Lower half simple subdued water and shore; no foreground furniture, table, people, cards, chips, text, framing, symbols or interface.
```

## Player avatars and card dealers

The built-in ImageGen tool generated two sheets of original comic illustrations. The game bundles individual PNGs so it can load a single choice. The generated sheets were split and resized with macOS `sips`.

- `assets/avatars/comic/` contains twelve 256×256 player portraits. Row order is topi, cholo, shawl, jacket, glasses, sari, beanie, ribbons, hoodie, denim, tika, cap. Each portrait uses the central 334×334 square of its panel.
- `assets/dealers/` also contains Navy and Burgundy. Each has transparent 320×320 idle and deal poses. Keep the outgoing card near 42% across and 90% down the dealing pose so the hand lines up with the flight origin in `CardTable.tsx`.
- Settings stores the dealer independently from the 17 numbered seat choices. All six previous portrait IDs still work on card tables, Ludo seats and other board games’ turn panels. Violet is the default for new installations.

**Comic portrait sheet prompt**

```text
Use case: stylized-concept. A single game portrait sprite sheet, 1536x1024 landscape, EXACTLY FOUR COLUMNS and THREE ROWS of 12 equal size panels. Each tile contains one centered CLOSE-UP head and shoulders avatar of a different original Nepali character. Vertical divisions at exactly 25%,50%,75%, horizontal divisions at exactly one third and two thirds. All panels run edge to edge no gaps. No frames, names, lettering, numbers, signatures or captions anywhere. Keep the head CENTERED in each cell for later circular crops, mostly face, visible shoulders at bottom. Background of each tile a different bright flat spot color with Ben Day dots.
The style of a gorgeously hand-inked vintage American superhero comic, expressive 1960s and 1970s Marvel style brushwork on newsprint, loose black dry brush and confident graphic contour, flat saturated limited CMYK colors, dramatic black shadow shapes, irregular ink hatching, halftone shadows, slight print misregistration. Appealing and charismatic with real character and human imperfections. No digital painting, no glowy soft gradients, no plastic CGI, no anime, no 3D, no smooth vector icons. Everyday authentic festive Nepal clothing. No superheroes, celebrities, costumes, or licensed characters. Strong variety of skin tone, facial structure, age, angle and expression: from handsome to weathered to cute.
Top row in order: bold smiling young Nepali man with patterned red and cream Dhaka topi and teal vest on yellow; laughing young Nepali woman in red gunyu cholo with jasmine in bun, gold earrings, tika on turquoise; weathered kind Himalayan grandma with silver twin braids and a striped indigo shawl and turquoise beads on poppy red; windswept young Himalayan mountain guide in bright yellow jacket on sky blue.
Second row: older man with big white mustache, glasses and black Nepali topi on mint; poised dark-skinned woman in green sari with gold nose stud on golden orange; playful little boy with crooked grin and blue knit beanie on red; schoolgirl with twin pigtails and red ribbons, white collared shirt on blue.
Third row: cheeky teenage girl with round glasses, short black bob and orange hoodie on pink; young man with dark skin, curly hair and denim jacket on orange-red; middle aged lady with red edged white shawl over her head, red bindi and big gold earrings on lime; stocky middle aged man with short black beard and maroon wool cap on turquoise. Each face is unique. One single full bleed sheet of 12 headshots.
```

**Dealer sheet prompt**

```text
Use case: stylized-concept. A transparent PNG game sprite sheet, square canvas, EXACT 2 by 2 grid. FOUR ISOLATED cutouts of original Nepali adult male playing card dealers. Two DIFFERENT men, each in two distinct poses. Hand drawn vintage American adventure comic book illustration. Brush ink outlines, solid black shadows, bold flat CMYK colors, screen print halftone highlights, crisp readable at 90 pixels. No gray cast. Each of the four sprites consists of a man facing the viewer from waist up, standing behind an INVISIBLE gaming table, centered in his own quadrant, cut off horizontally at waist where table edge would be. NO table, no surface, no shadows outside figures, no text, no chips, no borders. ALL four cutouts have clear transparent padding on ALL sides. Heads are fully in frame. Leave a transparent gap between all sprites, never touching. Keep the figures big and tightly composed, same size, same head position in every cell. White long sleeved dress shirts with black bow ties, tailored vests.
Top LEFT: Dealer A is a handsome young Nepali adult man with medium brown skin, black pompadour, clean shaven, smiling, midnight navy vest with gold trim. Resting pose facing front, both hands resting near his waist, forearms out left and right as if leaning lightly on an invisible table edge.
Top RIGHT: SAME exact Dealer A, IDENTICAL FACE hair outfit, now DEALING, leaning forward extending his right hand toward viewer holding ONE red backed playing card at the foreground toward lower center, other hand holding deck close to chest.
Bottom LEFT: Dealer B, distinguished older Nepali adult man, silver swept-back hair, strong black and grey mustache, warm deep brown skin, burgundy vest with gold trim, white shirt, black bow tie. Resting, facing front, both hands resting near his waist, forearms out left and right as if leaning on invisible table edge.
Bottom RIGHT: SAME exact Dealer B IDENTICAL FACE hair outfit, now DEALING, leaning forward extending his right hand toward viewer holding ONE red backed playing card at the foreground toward lower center, other hand holding deck close to chest. Expressive warm hosts. Absolutely no scenery. Sheet MUST have transparent background, standalone cutouts, all fingers inside each cell.
```

### Previous portraits

The six 256×256 head-and-shoulders portraits in `assets/avatars/not-used/portraits/` were generated with the built-in ImageGen tool. The tile order is topi, cholo, shawl, jacket, glasses, sari. Each 512-pixel tile was trimmed by two pixels on each edge and exported at 256 pixels. The earlier editable SVGs and matching PNGs in `assets/avatars/` remain available separately.

**Portrait sheet prompt**

```text
Use case: stylized-concept. Create one high-quality 1536x1024 landscape game avatar sprite sheet. EXACT 3 columns by 2 rows, SIX equally sized edge-to-edge square tiles with clean straight boundaries at x=1/3 and 2/3 and y=1/2. No gutters, no borders, no frames, no circle masks, no text, no watermarks. Each square is its own full-bleed solid softly shaded color backdrop with one carefully art-directed, ORIGINAL Nepali adult character in CLOSE-UP, top of head to shoulders. Center each head precisely in its individual square with just 6% clearance above head including hat. Chins at 78%, shoulders cut off at bottom. Faces must fill the tile, eyes looking directly at player and readable as tiny circular icons. Use sculptural stylized 3D animated family feature film art direction like The Incredibles: appealing, distinctive silhouettes, bold simplified geometric forms, expressive brows, different nose and jaw shapes, beautifully lit dark brown eyes with highlights, strong personality, hand-shaped clumps of hair, warm soft skin shading, rich textile detail, elegant soft key light and glowing rim light. Avoid generic doll-like identical faces, avoid real people, celebrity likenesses or existing movie characters. Inspired by regional Nepali festive attire in the user's references.
Top LEFT: young Nepali man with deep brown skin, broad chin, thick black brows, one cocked up, jaunty grin, red cream black geometric woven Dhaka topi, dark teal waistcoat, warm golden apricot background.
Top MIDDLE: Nepali woman in crimson gunyu cholo, side-parted black bun with a red flower, tiny red tika, gold circular earrings, joyful laughing eyes and wide smile, soft mint green backdrop.
Top RIGHT: older Nepali Himalayan woman with silver-streaked black center-parted braids, round rosy cheeks, laugh lines, gentle closed-mouth smile, striped indigo maroon woven shawl, turquoise bead necklace, coral peach backdrop.
Bottom LEFT: young Nepali mountain guide in a saffron yellow high-collared puffer jacket, tousled windswept black hair, round face, playful asymmetric smirk, sky blue backdrop.
Bottom MIDDLE: older Nepali man with a trim sweeping white moustache, black Bhadgaunle topi, round brass glasses, wise amused eyes, grey waistcoat over ivory daura, soft lilac backdrop.
Bottom RIGHT: young Nepali woman with deep warm brown complexion, strong angular cheekbones, long black wavy hair swept over one shoulder, small gold nose stud, green sari with gold trim, confident kind smile, pastel rose background. No hands. Keep all six exactly aligned in a regular sprite grid.
```

## Ludo finishes and pieces

Run `node tools/render-ludo.cjs` from the project root with `@napi-rs/canvas` available to regenerate the six Palace yard inlays and eighteen transparent Crown, Pawn and Dharahara sprites in `assets/ludo/`. Slate and Original use native board views. Ludo setup saves the finish and piece separately within the device preference `gamepal.ludo.look.v1`.

## Dice cup

Run `node tools/render-dice.cjs` with `@napi-rs/canvas` available to draw the transparent cup and six red face textures in `assets/dice/`. The app projects the visible faces from the simulated die axes. The tray uses a fixed 120 Hz simulation with gravity, a damped floor bounce, wall reflections, angular drag and a short settling phase. The collision radius approximates the tumbling cube. The die keeps the same pip layout, position and orientation as it moves from the chamber into flight. The game samples its usual random result independently. During the tumble, the simulation blends in a rotation to land on that face.
