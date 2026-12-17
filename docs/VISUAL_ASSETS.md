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
- `assets/dealers/` contains two male dealers, Navy and Burgundy. Each has transparent 320×320 idle and deal poses. Keep the outgoing card near 42% across and 90% down the dealing pose so the hand lines up with the flight origin in `CardTable.tsx`.
- Settings stores the dealer independently from the 17 numbered seat choices. All six previous portrait IDs still work on card tables, Ludo seats and other board games’ turn panels. The first dealer is Navy by default.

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
