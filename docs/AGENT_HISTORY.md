# Archived agent history

Older entries retained verbatim; current status is in `AGENTS.md`.

### 2026-12-31T13:41:00-05:00 — Claude

- Two roundabouts (owner request, before the race). Mayalu has a planted island in front of the long brick house, which is rebuilt with brickwork, shutters and a rusty tin roof; nothing drives toward you beside the house any more, only away to the left or right. The palace end of Durbar Marg has a round traffic police post with an officer signalling, in place of the end of the hoop fence, and turquoise flag poles behind the railing.
- Durbar Marg traffic is now part of the Jamal lane instead of a separate crossing loop, at the city speed of 6 m/s (it was 8.46). Lanes, positions and collision are in `src/kathmandu/roundabouts.ts`. See [KATHMANDU_HANDOFF](docs/KATHMANDU_HANDOFF.md).
- Typecheck, all 1,149 tests and web export passed. In Chrome: guided walks from Mayalu past the statue and round the police post into the palace garden, with live traffic, at desktop size, and the palace end at phone size, no page errors. Riding was only checked by tests, and nothing was tried on a real phone. Next, when the owner says so: the New Road to Durbar Marg race.

### 2026-12-30T23:09:00-05:00 — Claude

- Phatphate, a second walk-in bike shop, replaces the brass shop corner in Ason Chowk (owner request): the Cheel Bijuli electric bicycle and Cheel Aandhi racing bicycle, the Gaida Jhilke and Gaida 220 motorbikes, all faster than Chautari's of the same kind. Prices and rents are the owner's; designs and names are our own, and all three bike brands are now used. See [PAHIRAN](docs/PAHIRAN.md#phatphate).
- Both bike shops share `src/pasal/bikeShop.ts`, and motorbikes share `src/vehicles/models/motorbike.ts`. The older bikes and Pangra Cycles came out identical, triangle for triangle.
- Typecheck, all 1,145 tests and web export passed. In Chrome: walked in from Ason, rented, bought, sat on the bikes, rode out and rode in the city, with the shop and bike list at desktop and phone size, no page errors. Not tried on a real phone. Names had only a quick web search. No engine or tyre sounds yet. Next: check the New Road to Durbar Marg route is rideable, then build the race.

### 2026-12-30T21:28:00-05:00 — Claude

- Character studio rework (owner request). Body types are now clearly different from the front and side, each with a picture tile; Hourglass shows as Curvy, Petite as Slim or Lean, Full as Plus size or Heavy (saved names unchanged). The numbers are in `src/character/body.ts`. Hair is made of fine strands, eye glitter is real flakes, shimmer lipstick is pearly, and ears and brows are more detailed. See [VISUAL_ASSETS](docs/VISUAL_ASSETS.md#character-studio).
- Typecheck, all tests and web export passed. Rendered every hairstyle, studio outfit and special set. In Chrome: the studio at desktop and phone size, all five sports, both open worlds, Rosie, Soltini, Nepville and the shops, with no page errors. Not tried on a real phone. Building one character takes about as long as before, except up to twice as long under the heaviest embroidered sets.
- Next, when the owner says so: the Ason bicycle shop, then the New Road race.

### 2026-12-30T20:25:00-05:00 — Claude

- Pangra Cycles, a walk-in bike shop in Chautari, replaces the rental stand (owner request): two Phirphire bicycles and the Gaida 125 motorbike, to rent for 6 hours or buy for good. Prices are the owner's and the names are invented; at most three bike brands in the game (owner decision). Each bike has its own detailed model and its own feel. See [PAHIRAN](docs/PAHIRAN.md#pangra-cycles).
- All vehicles now steer their front wheel, leave tyre marks, squash on landing and pull the view back in a boost. Riders sit on the saddle with their hands on the grips. The five old rental bikes are gone; a rental still running becomes the matching new bike.
- Typecheck, all 1,122 tests and web export passed. In Chrome at desktop and phone size: rented, bought, sat on, rode out, changed bike and ended a rental, rode in Chautari, inside the shop and on New Road, and opened Pahiran, with no page errors. Not tried on a real phone. Names had only a quick web search, not a trademark check. No engine or tyre sounds yet. Next, when the owner says so: the Ason bicycle shop with slightly stronger bicycles, then the New Road race.

### 2026-12-30T17:52:00-05:00 — Claude

- New ride physics for all five bikes in Kathmandu, Chautari and indoors: one `drive()` in `src/vehicles/`, one row of numbers per vehicle, ready for cars (owner request, first step of a New Road to Durbar Marg race). Owner decisions: arcade feel, not simulation; the race comes next, then a team shooter in Basantapur whose style is still open. See [WORLDS](docs/WORLDS.md#vehicles-riding-and-driving).
- Fixed a crash when opening Places in Kathmandu: ten stops added with New Road and Kanti Path had no label on the square map.
- Typecheck, all tests and web export passed. In Chrome: rode with speed-up, coasting, braking, reversing, drifting, kerbs and a guided ride on New Road, plus Chautari, the showroom, Gamepal Clothing and Soltini, with no page errors. Stick and Drift worked together with two simulated touches at phone size; not tried on a real phone. Next: check the whole race route is rideable, then build the race.

### 2026-12-30T12:20:00-05:00 — Claude

- One exit door for every building (owner decision), taken from Rosie: `src/world/exitDoor.ts` has the sliding doors, sign, street view and walk-out check. Rosie, Pahiran, Gamepal Clothing, Gamepal Jewellery and Soltini use it; Durbar Mall keeps its elevator. The shops had no working door before. See [WORLDS](docs/WORLDS.md#the-exit-door-of-a-building).
- Typecheck, all tests and web export passed. Rendered all five doors closed and open, and in Chrome walked out of each building with no page errors. Next: playtest on a phone.

### 2026-12-30T07:07:00-05:00 — Claude

- Leaving a game now returns to the world the player came from, at the same spot, instead of always Chautari (owner decision). One helper, `src/world/wayBack.ts`, serves every game, darts, cue and the casino exit; prompts and result screens say "Back to Kathmandu" (or wherever). Chautari party games keep Chautari open underneath. See [WORLDS](docs/WORLDS.md#leaving-a-game).
- Typecheck, all tests and web export passed. In Chrome: finished a friend's Snakes & Ladders from Mahankal and got the thank-you call back there; left Flash (setup screen) to Rosie, darts and a finished table tennis match to Kathmandu, a party volleyball game and the casino to Chautari, and a game opened by link to Chautari, with no page errors. The football, volleyball and card-game result buttons were not reached by playing. Next: playtest on a phone.

### 2026-12-30T06:20:00-05:00 — Claude

- All full-body moves now live in `src/character/moves.ts`: a new run (from the owner's six-frame drawing), the baseball slide, jump, fall and every emote; future dances go there too. Shift or a full stick runs in every world, now including the showroom, shops and Rosie. Kathmandu Dash starts at 23 km/h and rises to 36 km/h over three minutes (`kathmandu-dash-v2`). See [WORLDS](docs/WORLDS.md#moves-running-slides-emotes-and-dances).
- Typecheck, all 1,071 tests and web export passed. In Chrome: ran with Shift in Chautari, Kathmandu, the showroom, Pahiran, Soltini, Rosie and Nepville, and played Dash through a slide, a jump and being caught, with no page errors. Dash's later, faster minutes were not played. Next: playtest Dash speed and frame rate on a phone.
- Added [docs/CODE_MAP.md](docs/CODE_MAP.md), the index of which file to open, with a test that its files exist. The rules table moved there from this file.

### 2026-12-29T22:40:00-05:00 — Claude

- Phone step 2: four computer friends video call the player in every world and ask to play a game, visit a place or meet in Kathmandu, for 500 or 1,000 coins. New Friends app, missed-call badge, do not disturb, and the friend waits at the meeting spot under a gold pin. See [WORLDS](docs/WORLDS.md#friends-on-the-phone). The phone's Taxi now works from every world, including Chautari, and opens Kathmandu at the chosen stop. Group calls and real player calls are on hold until after publishing (owner decision).
- Typecheck, all tests and web export passed. In Chrome: received and made calls, met friends by taxi, was paid for two meetings and a casino visit; the game payout was checked with an edited save, not a full game; at desktop and phone sizes, with no page errors. Next: playtest on a phone, including the ringtone with Sound on.

### 2026-12-29T21:45:00-05:00 — Claude

- Rebuilt Mahankal temple from the owner's photos with a walk-in courtyard, added the army gate and parade ground, and joined Kanti Path to Jamal by a long tree-lined bend. Traffic is now two-way from New Road through Jamal to Mayalu, at the owner's request. New Road and Kanti Path gained the city's surface textures, shadows and night light. Places and a taxi stop added. See [Kathmandu handoff](docs/KATHMANDU_HANDOFF.md).
- Typecheck, all 1,059 tests and web export passed. There is no lint script or ESLint config in the repo, so lint was not run. In Chrome: viewed and walked at the temple, army gate and bend, with no page errors. Next: playtest frame rate on a phone.

### 2026-12-29T21:30:00-05:00 — Claude

- Past the New Road Gate, the gate road meets Kanti Path at a T, built from the owner's photos: turning left, a divided road with a planted divider and palms, the red lane of waiting tempos, microvans and taxis, the army hospital (arched-grille wall, colonnaded block, salmon and glass tower), the microvan park, the puja shop row and Mahankal temple with its red gate, golden lions, three-roofed pagoda and prayer flags, opposite an island with a big tree. Traffic keeps left, including moving tempos and microvans; the right-hand end is drawn but closed. Places and taxi stops added; the old one-way stub is gone. See [Kathmandu handoff](docs/KATHMANDU_HANDOFF.md). The owner will refine the New Road Gate's details.
- Typecheck, lint, 1,052 tests and web export passed. In Chrome: viewed the gate road, junction, hospital and temple, with no page errors. Next: bend Kanti Path toward Jamal (notes in the handoff) and playtest frame rate on a phone.

### 2026-12-29T18:30:00-05:00 — Claude

- New Road continues from the Juddha Shamsher statue to the New Road Gate, from the owner's street photos: Bishal Bazar's gate, the bank and jewellers, Pipal Bot with its sacred fig and shikhara, the glass tower, shop rows, the pink Newari house, Gate Market and the white gate with towers, lion faces and relief niches. Both kerbs have the red railings, with zebra crossings, lamps and cables; traffic keeps left and rounds the statue; a one-way stub beyond the gate waits to join Bhotahiti and Jamal. The skate park moved there as **New Skate Park**; Swayambhu got its Dallu shop row back and a corner house on the old lot. See [Kathmandu handoff](docs/KATHMANDU_HANDOFF.md). The hill rule for world z < 0 now applies only west of world x 300.
- Typecheck, lint, 1,045 tests and web export passed. In Chrome: viewed every New Road stop, walked through the gate, checked the skate park gate and the old Swayambhu lot, with no page errors. Next: playtest frame rate on a phone and connect the gate street to Bhotahiti and Jamal.

### 2026-12-29T13:40:00-05:00 — Claude

- Every world now gets its controls from one hook, `useWorld` (`src/world/`): the top bar (profile, shop, phone, settings, game list), the dock (places, bike, emotes, camera) and their popups. Chautari, Kathmandu, the showroom, Soltini Casino and the shops use all of it; Rosie and Nepville gained the top bar and phone. The phone works everywhere (Taxi only in Kathmandu) and looks less like an iPhone: purple case, a round front camera and a close button. Every photo goes to the Gallery. Old versions of `Dusk.tsx` and `IndoorControls.tsx` are in `old_files/lounge/`. How to add a world: [WORLDS](docs/WORLDS.md).
- Typecheck, lint, 1,041 tests and web export passed. In Chrome: opened all seven worlds and checked the top bar, dock, phone apps and emotes in each, with no page errors. Next: playtest on a phone.

### 2026-12-29T12:10:00-05:00 — Claude

- Kathmandu has a phone (top bar, beside Settings) with three apps. **Taxi** rides to ten drop-offs for a flat 100 coins, with a short ride screen. **Camera** is a button-free photo mode with a selfie flip. **Gallery** keeps the last 12 photos with their place and date, with delete and download on web. It replaces the old Take photo button. Code is in `src/phone/`; see [Kathmandu handoff](docs/KATHMANDU_HANDOFF.md#phone).
- Typecheck, lint, 1,038 tests and web export passed. In Chrome: opened the phone, took a taxi from the bus park to Gamepal Clothing (coins charged), took a normal photo and a selfie, and opened both in the Gallery. Open decisions: whether taxis should cost cash rather than coins. Next steps: friends and requests (step 2, needs networking approval).

### 2026-12-29T15:16:24+05:45 — Claude

- Replaced the three Buddhas on the Swayambhu stairs with a model made in Blender from supplied photos: the pair on the third landing and the copy in the upper niche. The third landing's plinths are now 5.2 m wide and 3.1 m deep, and its prayer flag poles stand outside them. The source and exporter are in `tools/blender/`; the game reads `src/kathmandu/buddhaMesh.ts`. The old code-built statue is in `old_files/`. See [Swayambhu Buddha](docs/VISUAL_ASSETS.md#swayambhu-buddha).
- Typecheck, 1,038 tests and web export passed; lint was not run. In the browser: checked all three statues from the front, the pair from behind and the upper one from the side. Next, check frame rate on a phone (34,692 triangles per statue, was 10,426).

### 2026-12-28T22:44:40-05:00 — Claude

- Gamepal Clothing gained a cash collection: ten formal sets (five women's, five men's, 50 to 500 cash, provisional within the owner's range) in lit glass cases along the back wall, women on the floor row and men raised behind. The reception moved beside the entrance, facing into the shop. New `stole()` builds whole shawls (front, over the shoulder, back, closed edges) and `cape()` full capes. Roulette has a rolling ball; Big Six lands on the drawn slice. See [PAHIRAN](docs/PAHIRAN.md).
- Typecheck, lint, 1,035 tests and web export passed. In Chrome: rendered all ten sets front and back, walked the new layout, and bought the Tiered Black Gown with cash. Next, confirm each price with the owner and playtest browsing the raised row on a phone.

### 2026-12-28T20:23:33-05:00 — Claude

- Kathmandu Dash now starts at the monkey at the top of the Swayambhu steps (PLAY sign, **Play Kathmandu Dash** button). The angry-monkey message shows at the summit, the monkey chases you down the steps, the run starts at their foot, and when you trip the monkey climbs on, flips and claims victory before a score card (distance, cleared, turns, session best). Every run ends back beside the monkey. The monkey hides during the run and appears when you trip, which now happens just short of the obstacle with a side camera; ↓ in mid-air drops into a slide and ↑ mid-slide jumps. Removed the old Dash button elsewhere and a stale "Browse jewellery" button at the jewellery shop. See [Kathmandu handoff](docs/KATHMANDU_HANDOFF.md).
- Typecheck, lint, 1,031 tests and web export passed. In Chrome: played the whole story from the message to the score card and back to the temple. Next, playtest the chase timing and the victory camera on a phone.

### 2026-12-28T19:28:15-05:00 — Claude

- Filled Gamepal Jewellery's wall cases: eleven earring pairs on velvet bars (left) and eight bracelets on velvet wrist forms (right), 850 to 12,000 coins in the order of the owner's photos. Each is a detailed mesh in `src/character/jewels.ts` and is worn through `Look.earJewel` (both lobes) and `Look.wristJewel` (left wrist), replacing studio earrings and bangles. The studio lists owned pieces under the earrings and bangles tabs. See [PAHIRAN](docs/PAHIRAN.md).
- Typecheck, lint, 1,030 tests and web export passed. In Chrome: rendered every piece on its display and several on the avatar, and bought the Ember Seed Coil. Next, playtest on a phone, especially long earrings against hair and bracelet stacks while walking.

### 2026-12-28T19:00:36-05:00 — Claude

- Opened Gamepal Jewellery on Durbar Marg beside Gamepal Clothing: the same boutique in the shop's green, with a glass centre island holding twelve necklaces on velvet busts (1,000 to 15,000 coins, in the order of the owner's photos) and empty wall cases left and right for the coming earrings and bracelets. Necklaces are detailed meshes (cut stones, chains, beads) in `src/character/jewels.ts`, worn over any outfit through `Look.jewel`, and sparkle in the shop. Durbar Marg boutique doors are now one list (`boutiqueDoors`). Kept the original Kathmandu renderer in `old_files/`. See [PAHIRAN](docs/PAHIRAN.md).
- Typecheck, lint, 1,030 tests and web export passed. In Chrome: rendered every necklace on its bust and three on the avatar, walked the store, bought and wore the Rose Heart Pendant, and checked the jewellery door and VISIT sign. Next, earrings for the left case, then bracelets.

### 2026-12-28T17:34:29-05:00 — Claude

- Opened Gamepal Clothing on Durbar Marg by the statue as a walk-in boutique after the owner's reference: chandeliers, wine walls, paintings, a red rug, and stepped platforms with ten women's sets on the left and eight men's on the right (3,500 to 10,000 coins, priced in the order of the owner's photos). Pahiran and Gamepal now share one `StoreScreen` and renderer; each shop is a `Store`. Walk into the glass door or press Enter. VISIT signs now use PLAY's letter size in Kathmandu, and Chautari places get the same board as game houses. See [PAHIRAN](docs/PAHIRAN.md).
- Typecheck, lint, all tests and web export passed. In Chrome: rendered all 18 sets, walked the boutique, tried on and bought the Red Wrap Lungi Set, and checked the Durbar Marg door and VISIT sign. Next, playtest on a phone, especially mannequin hats and platform browsing.

### 2026-12-28T14:55:20-05:00 — Claude

- Merged the Chautari Clothing and Shoes houses into Pahiran, one walk-in pine shop after the owner's reference photo. Eight special sets (four women's, four men's, 3,500 to 10,000 coins) stand on mannequins and five shoes, two of them Soontara, sit on the table. Items are bought with play coins, saved in `Wallet.wardrobe`, and worn everywhere through `Look.special` and `Look.shoes`. The studio lists owned items under Style. See [PAHIRAN](docs/PAHIRAN.md).
- Typecheck, 1,023 tests and web export passed. In Chrome: walked to the storefront from Places, browsed, tried on, bought the Velvet Coin Set (coins and wardrobe saved), and walked the shop wearing the Dhaka Border Daura. Shoe prices are provisional. Next, playtest the close-up camera and walking speed on phones.

### 2026-12-28T13:49:53-05:00 — Claude

- Split the per-place drawing out of src/kathmandu/render.ts, which is now about 330 lines. Each place has its own file: drawSwayambhu.ts, drawBusPark.ts, drawDallu.ts, drawBasantapur.ts, drawNewRoad.ts, drawBazaar.ts and drawDurbarMarg.ts. Meshes used by one place are built in that file. Shared meshes reach them through `scene.kit`. Added [Add a new place](docs/KATHMANDU_HANDOFF.md#add-a-new-place) as the checklist for the planned new places.
- Typecheck, 1,018 tests and web export passed. Twenty-one fixed scenes, including New Road, Indra Chowk, Ason, the Durbar Marg palace end and the Bishnumati bridge, rendered pixel-identical to the original code in headless Chrome. The exported app loaded the skate park, White Durbar and Dash without errors. Next, playtest on a phone before merging the branch.

### 2026-12-28T12:58:54-05:00 — Claude

- Split src/kathmandu/render.ts (1,992 lines) by feature with no behaviour change: cityShader.ts (fragment shader), renderTraffic.ts, renderPeople.ts, renderSkate.ts, renderDash.ts and shared types in scene.ts. render.ts is now about 1,100 lines and calls each module at its original point in the frame. Motorbike riders in Dallu and Jamal traffic share one helper. See [Kathmandu handoff](docs/KATHMANDU_HANDOFF.md#where-to-edit).
- Typecheck, 1,018 tests and web export passed. Fourteen fixed scenes (bus park, Dallu by day, night and bike, skate park, Dash, squares, Durbar Marg, Jamal lake traffic and the summit) rendered pixel-identical before and after in headless Chrome. The exported app loaded the skate park, White Durbar and Dash without errors. Next, playtest on a phone before merging the branch.

### 2026-12-28T09:52:33-05:00 — Codex

- Added [Kathmandu Dash](docs/KATHMANDU_HANDOFF.md) between Swayambhu and Jamal with seven obstacle types and two or three lanes. Reopened the motorbike cross street by Paila Cycles, added close vehicle details, doubled the skate charge requirement and added stick sweeps and a direct Walk button.
- Typecheck, 1,018 tests and web export passed. Simulated three full legs, checked route views and Walk in Chrome, and cleared the opening three obstacles with emulated touch. Pacing is provisional. Next, playtest turns, gestures and traffic frame times on physical phones.

### 2026-12-28T00:54:54-05:00 — Codex

- Durbar Mall now opens on Fashion with ten free temporary fittings. The lift serves Cars with driver views, Motorcycles and Watches with eight designs under glass. Sales staff can start previews. Prices and model names are fictional. Durbar Marg keeps close trees visible, adds nearby car details and blocks footpath motorbike rentals at Soltini. Slots charge per active line and roulette supports individual stakes. See [house rules](docs/GAME_RULES.md).
- Typecheck, 1,012 tests and web export passed. Checked the stores, sellers, elevator, vehicle views, street access, rental warning and mixed-stake spins in Chrome. Real brand use remains undecided. Next, profile the galleries and street traffic on physical phones.

### 2026-12-28T00:05:34-05:00 — Codex

- Soltini exchanges 1 coin for 1 chip or 1 cash for 10,000 chips. Returns keep the 1% fee and carry fractional credits separately. The yellow walkway splits around the colour-changing waterfall. The grand chandelier hangs by Sky Bar. Durbar Mall has a VISIT sign and an entrance lift connecting the street, ground-floor cars and upstairs motorcycles. Both interiors share bicycle, photo, emote and camera controls.
- Typecheck, 1,009 tests and web export passed. Checked both currencies, coin returns, floor navigation, rental reuse, the lift and vehicle inspection in Chrome. Indoor riding is bicycle-only. Next, test touch steering, left-handed controls and rendering performance on phones.

### 2026-12-27T23:53:55-05:00 — Codex

- Parked market bikes stay visible and solid. Tight spaces raise the third-person camera. Shoppers turn and step around players in front of them. Added walking routes in Janbahal, Yogbir Singh Marg, Sukra Path and New Road, plus marked asphalt and a Sukra Path stop. Manual motorbike riders get a brief notice at restricted paths. Guides still continue on foot.
- Typecheck, 1,002 tests and web export passed. Checked Bhotahity bike approaches, street crowds, crossings and both Swayambhu warnings in Chrome. Next, check the camera and passing space on a phone.

### 2026-12-27T23:42:22-05:00 — Codex

- Added motorbike speed and independent rental cancellation with no refund. Replaced the Soltini monuments and left wing with a garden and cascading fountain. The Durbar Mall crossing leads into a walkable gallery with staff, six cars, six motorcycles, orbit and zoom. Cash prices are provisional labels only.
- Typecheck, 997 tests and web export passed. Checked the walk in and out at 740 × 360, inspection, rental replacement, speed and courtyard lighting in Chrome. Next, profile gallery loading and reflections on physical phones and review prices before enabling purchases.

### 2026-12-27T23:10:25-05:00 — Codex

- Hold cycle to manage a bicycle and motorbike. Blocked traffic nudges idle players. Soltini adds a lit entrance, landmarks, fountains, reception and chip exchange. Removed duplicate Chautari tables from the casino. Solo chips persist locally with a provisional 100 chips per in-game cash and 1% return fee. Online play remains disabled.
- Typecheck, 993 tests and web export passed. Checked rentals, day and night frontage, reception, empty-stack entry, blackjack, reload and chip returns in Chrome. Next, playtest traffic nudges and lobby performance on phones.

### 2026-12-27T22:50:18-05:00 — Codex

- Aligned both sections of the school fence outside the pavement, restricted yellow night lighting to glass, and added fine follow distance controls to View. Game List returns to the originating world and adds six World shortcuts.
- Typecheck, 988 tests and web export passed. Checked school lighting, camera controls, both return paths and all six shortcuts in Chrome. Next, check the catalog layout and camera distances on phones.

### 2026-12-27T22:40:58-05:00 — Codex

- Added zoom and reset to Kathmandu and Chautari, revised the ridges and mountain shader, widened the school pavement and restricted motorbikes on footpaths. Jamal and lakeside crowds walk, shoppers sidestep, and Ason and Jamal use tighter parked bike collisions.
- Typecheck, 987 tests and web export passed. Checked the three controls in Chrome at the school, Jamal and Chautari bus stop. Next, playtest high-speed passing and shoulder clearance on phones.

### 2026-12-27T22:24:35-05:00 — Codex

- Added optional camera lock above the Kathmandu and Chautari sticks. Left and right steer while locked. Drag to look around and release to recenter. Trimmed hidden leg geometry under shorts and short dresses and closed the shorts at the hips.
- Typecheck, 983 tests and web export passed. Checked bicycle turns, rear clothing coverage, drag return and unlocked view in Chrome at Swayambhu. Next, test simultaneous touch input and more outfits on phones.

### 2026-12-27T22:21:33-05:00 — Codex

- Removed the striped shell and supports from the far bowl at Monkey Skate Park. Flips now animate the flick and catch, grabs use hand targets on the deck, and riders bend their knees on landing.
- Typecheck, 981 tests and web export passed. Reviewed the bowl and stepped through Kickflip, Indy and Method in Chrome. Next, check hand visibility with different character builds and on phones.

### 2026-12-27T22:05:34-05:00 — Codex

- Enlarged the stair rail and cleared the skate ramp channel. Added solid kerbs and wider Jamal pavements, a walkable Rani Pokhari bridge, marked Mayalu traffic behind the hall, shared police uniforms, moving shoppers and white market tiles. StreetContact stops traffic and walkers near the player. Guided walks slow through crowds. Chautari patrol and clinic staff also yield.
- Soltini practice roulette accepts multiple equal-stake selections and shows up to ten recent spins. Typecheck, 979 tests and web export passed. Checked the walk onto the bridge, Chautari, market, park, police and multi-bet roulette in Chrome. Next, playtest crowded crossings and rail clearance on phones.

### 2026-12-27T21:26:51-05:00 — Codex

- Rebuilt Chautari around walkable terraces. Facing downhill, the market, rentals, police and health centre are left, homes and sports right. The bus runs between the central tunnel and the gate steps. Play badges and nearby buttons open game menus. Former highland excursions are inactive.
- Monkey Skate Park now covers the side road and houses with a fourth bowl, mini ramp, rails and rebound wall. Dallu traffic loops by the bus park. Kathmandu has map, cycle, emote and photo shortcuts.
- Typecheck, 973 tests and web export passed. Checked Chautari, Play Marriage, skating and 740 × 360 shortcuts in Chrome. Layout follows the references by eye. Next, check performance, ramp timing and camera clearance on physical phones.

### 2026-12-27T21:00:57-05:00 — Codex

- Rebuilt Chautari home around an unnamed painted gate. src/lounge/foothills.ts supplies spawn, stairs, walkable pastures and homesteads. The market has card houses, tea, a tunnel bus, clothing and saved shoe colours. The residential green groups children’s games and four sports. Gamepal Jewellery opens on Durbar Marg. Fishing and horse riding remain in source for a future Pokhara.
- Typecheck, 971 tests and web export passed. Checked the gate, descent, herds, market, bus, Dandi Biyo, courts and shoe save in Chrome including 740 × 360. Layout is an interpretation of the supplied views. Next, check frame pacing and camera clearance on physical phones.

### 2026-12-27T20:17:35-05:00 — Codex

- Monkey Jam v3 uses arrows to move and W/A/S/D for Manual, Flip, Jump and Grab. Bank 2,000 points to unlock six specials through directional taps, Space or the glowing meter. Releasing forward on a fast bowl ascent gives more vertical lift. Pause lists the moves. Previous Jam bests carry over.
- Typecheck, 968 tests and web export passed. Verified the 900, Darkslide and a touch-triggered Handstand Manual in Chrome. Next, playtest the 350 ms inputs and balance on phones and revisit the 2,500-point Jam target now that specials score higher.

### 2026-12-27T20:00:00-05:00 — Codex

- Monkey Skate Park uses the football and volleyball GamePad. WASD or the stick selects tricks and balances. Arrow keys or four buttons handle jump, flip, grab and manual, including double taps, rail switches and reverts. Rail landings grind automatically. Pause lists the combinations. The v2 Jam reads the previous best.
- Typecheck, 952 tests and web export passed. Checked an automatic nosegrind, held Method, double kickflip with keyboard and emulated touch, trick chart and return to walking in Chrome. Next, tune stick thresholds and combo timing on phones.

### 2026-12-27T19:29:08-05:00 — Codex

- Added Monkey Skate Park past the Swayambhu momo stalls. Walk in, use Park view, or skate three bowls and the street section with the saved avatar. The solo 60s Jam and free skate share Kathmandu’s scene and src/games/skate. See docs/KATHMANDU_HANDOFF.md for controls.
- Typecheck, 918 tests and web export passed. Checked the walk from the bus, gate, park view, tricks, grind, full Jam, retry and saved best after reload in Chrome. The 2,500 target and park layout are provisional. Next, playtest steering, camera clearance and frame rate on phones.

### 2026-12-27T19:06:34-05:00 — Codex

- Gold PLAY badges mark game houses and activities in Chautari, Rosie and both Soltini entrances. Mint VISIT badges identify other Chautari destinations. Add future Kathmandu venues in src/kathmandu/playSigns.ts.
- Typecheck, 908 tests and web export passed. Previewed Chautari, Rosie and Soltini in Chrome and adjusted spacing and scale. Next, check small phone legibility.

### 2026-12-27T18:59:33-05:00 — Codex

- Rosie now has walnut ceiling coffers, brass fixtures, red pleated shades and aisle lights. The shader approximates lamp reflections in smoked glass.
- Typecheck, 908 tests and web export passed. Inspected aisle and side views in Chrome. Next, check reflections and frame pacing on phones.

### 2026-12-27T18:54:55-05:00 — Codex

- Walk into Rosie through the Jamal arch and leave Soltini through the Durbar Marg doors. Both transitions share their button handlers. Returning from Rosie places the avatar outside the entry trigger.
- Typecheck, 908 tests and web export passed. Verified Rosie entry and return and Soltini exit with keyboard movement in headless Chrome. Next, check angled joystick approaches on phones.

### 2026-12-27T18:49:43-05:00 — Codex

- Soltini’s Sky Bar and Rosie share eight evening guests in src/lounge/barGuests.ts. Four pairs chat, toast and sip from four styles of glass. Both counters keep the center aisle open.
- Typecheck, 906 tests and web export passed. Checked both bars in the browser. Next, check frame pacing and guest clearance on physical phones.

### 2026-12-27T18:40:45-05:00 — Codex

- Soltini reels cycle faster over 4.3 seconds. Pays toggles two diagonal lines, enabled by default. See [house multipliers](docs/GAME_RULES.md).
- Typecheck, 903 tests and web export passed. Verified the selector at 740 × 360 and a complete three-reel spin in the browser. Next, check reel speed on devices and review the three-match diagonal minimum.

### 2026-12-27T18:38:24-05:00 — Codex

- Soltini slots have recessed controls, staggered 3.28-second spins, moving lights and a net-win coin effect. Ruby Seven and Golden Peak use gold cabinets. Practice payouts and odds are unchanged.
- Typecheck, 900 tests and web export passed. Verified Golden Peak and Jade Star wins at 740 × 360 in the browser. Next, check five-reel performance, haptics and Reduce Motion on physical phones.

### 2026-12-27T18:22:40-05:00 — Codex

- [Rosie](docs/ROSIE.md) now models cloth slip, rolling, draw, follow, throw and cushion spin on each ball. Spin offers three cue elevations with a curved aiming guide. Dart orientation follows the flight velocity including jitter.
- Typecheck, 900 tests and web export passed. Tested elevated right spin, drag release and turn handoff in the browser. Equipment losses and swipe response remain provisional. Next, compare soft cuts, long draw and dart accuracy on physical phones.

### 2026-12-27T18:04:18-05:00 — Codex

- Widened Rosie for six dartboards, animated throwers and groups of two to four at occupied cue tables. Added [Darts](docs/ROSIE.md#darts) with swipe throws, three dart sets, nine-dart high score and 501 against a computer or for two to four local players.
- Typecheck, 885 tests and web export passed. Browser checks covered a full computer match, return to the same board and a four-player 501 handoff at 740 × 360. The quick format and dart tuning are house choices. Next, check touch sensitivity and club frame rate on physical phones.

### 2026-12-27T17:51:05-05:00 — Codex

- Rosie follows the saved avatar through a club with working exit doors, six animated players, eight bar guests and a bartender. Pull and release the cue or slider to shoot. Added visible ball rotation, textured rails and felt, and 20% smaller snooker pockets. See [Rosie](docs/ROSIE.md).
- Typecheck, 877 tests and web export passed. Verified the Jamal round trip, bar, pool break and computer reply, snooker power meter and local handoff in the browser. The house presets await owner review. Next, check cue pulls near rails and frame pacing on physical phones.

### 2026-12-27T17:23:05-05:00 — Codex

- Added Rosie at the Jamal arch. Five pool and five snooker tables open 8-ball or 15-red snooker against the computer or a second local player. Added Planck shots, spin, placement, guides, rules, results and replay.
- Typecheck, 871 tests and web export passed. Checked offline GL and SVG renders, routes, computer frames and simulated controls. Next, test live browser and phone input, frame pacing and the house rules in docs/ROSIE.md.

### 2026-12-27T16:36:33-05:00 — Codex

- The straight road from Swayambhu leads through Dallu to Basantapur. Durbar Marg turns left at Mayalu and runs past the statue, new shops and cafés, the shared Soltini hotel and casino entrance, Durbar Mall and Traffic Police to Narayanhiti. Updated Places, guides and traffic.
- Typecheck, 856 tests and web export passed. Checked offline renders, guided trips and casino entry on foot and with all five rentals. Distances follow the references by eye. Vehicle displays are scenery. Next, test camera clearance and frame rate on phones.

### 2026-12-27T15:32:53-05:00 — Codex

- Jamal Skybridge now has six sidewalk stairs, open landings and a raised follow camera shared by both bridges. Added direct Jamal turn buses and moved the Swayambhu stop across from the steps to a two-bay park beside the big tree. Durbar Marg remains unchanged.
- Typecheck, 855 tests and web export passed. Offline replays checked both travel modes, all six stairs, the east climb and descent, bus transfers and 380 street rides. Layout is estimated from the references. Next, check the boarding menu and camera turns on phones.

### 2026-12-27T13:11:17-05:00 — Codex

- The Mayalu ride exposed riverbank houses and rails crossing the fork. Extended Yatkha by 90 m, moved the square origin to (838, 90), adjusted the map and skyline, split long paving panels and kept pedestrians and traffic clear of the follow camera.
- Typecheck, 853 tests and web export passed. Ran 600 guided legs and separate keyboard, joystick and bridge checks through the screen’s frame loop offline. Reviewed walk and motorbike renders with approximate lighting. Live touch input and frame rate remain unverified. Next, check the turns and traffic on a phone.

### 2026-12-27T11:04:35-05:00 — Codex

- Extended Jamal under the first skybridge past Durbar High School and Rani Pokhari. The other Ason lane meets the climbable three-way bridge. The guide turns right past Bishwo Jyoti Mall and Mayalu Center, then left at the planted fork. Added Pond view and nine Places stops. Yatkha grew by 234 m for clearance.
- Typecheck, 809 tests and web export passed. Checked 272 routes, nine local links and ten fixed renders. Browser access was unavailable. The shortcut and distances are estimates. Next, test the ride on phones and continue from the merge toward the existing statue with new views.

### 2026-12-27T10:20:37-05:00 — Codex

- Opened the right fork at Ason through Chittadhar Marg and Bhotahity to the Jamal turn. Added the police post, clothing and brass shops, white shrine, bookstores, climbable skybridge and one-way traffic. Yatkha grew by 144 m to fit the junction.
- Typecheck, 803 tests and web export passed. Reviewed ten fixed renders and checked six local links. Browser access was unavailable. Spacing and the divider bust are estimates. Next, check the ride and bridge on phones and continue left from the junction with new references.

### 2026-12-27T01:05:10-05:00 — Codex

- Extended Yogbir Singh Marg from the pink house through Balkumari to Ason Chowk. Walking, riding and Places reach both sides of the square and the front of Annapurna. The lane ends at local x −282. Yatkha grew by 126 m to clear the new market. See [Kathmandu handoff](docs/KATHMANDU_HANDOFF.md) for recovery and coordinates.
- Typecheck, 799 tests and web export passed. Reviewed ten fixed mesh renders and confirmed the three local links returned HTTP 200. Browser access was unavailable. Spacing follows the references by eye. Next, check night lighting and phone controls, confirm the timber building and smaller temple names, and get references for the next exit.

### 2026-12-27T00:24:53-05:00 — Codex

- Opened Yogbir Singh Marg across the paving change at x −101 for walking and riding through Janbahal to x −184. Added Janbahal and Daura Suruwal stops in Places and the eye-level Janbahal link. The temple gate remains locked and the Ason junction is deferred.
- Typecheck, 797 tests and web export passed. The local link returned HTTP 200. Browser access was unavailable. Next, check the map pins and camera near the rickshaw on a phone.

### 2026-12-27T00:15:57-05:00 — Codex

- Extended the Yogbir Singh Marg scenery through Janbahal with copperware and textile stalls, timber galleries, the recessed temple, a three-tier Machindranath pagoda with a locked gate, and a pink house with Daura Suruwal and brass shops beside the lane toward Ason. Spacing follows the supplied views by eye.
- Typecheck, three scenery tests and web export passed. Reviewed fixed mesh renders. Movement was unchanged and untested by request. The playable lane still ends at local x −101. Next, review the art before extending the route.

### 2026-12-26T23:55:13-05:00 — Codex

- Cleared the backdrop hills from Sukra Path and Indra Chowk. Rebuilt the fork around the red pavilion, rickshaw rank and dark stone temple. Places now guides walkers and riders to Indra Chowk and the copperware shops past the scarves and shoes on Yogbir Singh Marg.
- Typecheck, 794 tests and web export passed. Walked from Basantapur in Chrome, rode through the fork and checked the eye-level view and 740 × 360 map. Dimensions are estimates from the photos. Next, continue toward Ason and check frame pacing on a physical phone.

### 2026-12-26T23:35:39-05:00 — Codex

- Extended the left turn at Juddha Shamsher along Sukra Path past New Road Mall, Bishal Bazar and two rows of ten shop houses. Added Indra Chowk, Akash Bhairav and the fork toward Ason. Dimensions and shop order are estimated from the supplied views. The raised footpaths and parking entrance are scenery.
- Typecheck and four focused geometry checks passed. Reviewed eight static renders with simplified lighting. In-game and movement checks remain on the [batch review checklist](docs/MAPS.md). Next, continue along the right lane toward Ason from the owner’s next references.

### 2026-12-26T22:16:49-05:00 — Codex

- Built the right side of Ganga Path with 26 shop bays, metalware, a garlanded pottery arcade, tea cart, overhead wires and lodge balconies. Infill and dimensions are estimated from the supplied views.
- Typecheck and two focused geometry tests passed. Inspected four static renders with simplified lighting. Movement was left untouched and untested. Next, review the in-game views in [MAPS.md](docs/MAPS.md).

### 2026-12-26T21:54:31-05:00 — Codex

- Extended Ganga Path’s left frontage to Juddha Shamsher with pottery stalls, shop houses, cables, a snack cart and the stepped stone monument. Positions and proportions follow the supplied views by eye. The plaque uses decorative strokes.
- Typecheck and two focused geometry tests passed. Inspected static renders only. The right side awaits references. Movement and in-game checks remain on the [batch review checklist](docs/MAPS.md).

### 2026-12-26T21:28:44-05:00 — Codex

- Rebuilt the market-facing colonnade, nine-storey Nautalle Durbar, brick wings and shop houses. Added a ticket booth and framed the forward-left opening. Dimensions follow the supplied photos and views by eye.
- Typecheck and 41 Kathmandu tests passed. The owner deferred the visual walkthrough. Use [docs/MAPS.md](docs/MAPS.md) for the batch review. The road beyond z 38 and statue await further references.

### 2026-12-26T20:56:48-05:00 — Codex

- Aligned Garuda, the stepped temple and Kasthamandap opposite White Durbar. Market walk turns left beside Kumari Ghar along the palace colonnade to the raised red stone handicraft market. See docs/KATHMANDU_HANDOFF.md for the stops and layout.
- Typecheck, 788 tests and web export passed. Checked the walk, railings, market arrival and map in the in-app browser. Dimensions are estimated from the supplied views. Stalls are decorative. Next, check mobile frame rate and camera clearance in the aisles.

### 2026-12-26T20:16:44-05:00 — Codex

- Moved the white Durbar past Shiva Parvati and opened the lane to the bell and the back of Kal Bhairav. Updated the white bell platform, map, collisions and guided walk. Extended Yatkha by 90 m to clear Pyaphal.
- Typecheck, 784 tests and web export passed. Checked the approach, shrine and maps in Chrome. Spacing is estimated from the supplied views. Next, test the ride and camera turns on a phone.

### 2026-12-26T19:43:06-05:00 — Codex

- Extended Basantapur to Kal Bhairav with a sculpted relief, lamps, guardians, Great Bell, royal pillar, climbable octagonal temple, Kasthamandap, shrines, market and white palace frontage. Bhairav walk and the bilingual map connect the courts.
- Typecheck, 783 tests and web export passed. Checked the walk, day and night views, Places and 740 × 360 controls in Chrome. Next, align the main Durbar Square using the owner’s next references. Spacing and some names remain provisional. Phone performance still needs playtesting.

### 2026-12-26T18:59:25-05:00 — Codex

- Basantapur’s Yatkha entrance now has five modeled temples and shrines, market stalls, rickshaws, pilgrims and pigeons. Temple walk climbs Maju Dega to the eye-level gallery. The map, steps and route share src/kathmandu/maruCourt.ts. Layout and descriptive labels follow the supplied views by eye. The white Durbar and further temple groups are deferred.
- Typecheck, 778 tests and web export passed. Checked the guided walk, return via Places, gallery sightlines and 740 × 360 controls in Chrome. Next, playtest frame pacing and camera transitions on physical phones.

### 2026-12-26T18:21:52-05:00 — Codex

- The Basantapur guide from Swayambhu follows Dallu, Bishnumati, Tengal, Damai Tol and Pyaphal to Yatkha Road. Walking, riding, the map and street labels share src/kathmandu/dallu.ts. Added bilingual pasals, overhead wiring, traffic and pedestrians. The route is compressed by eye with an inferred river crossing. The existing square moved as a unit to fit the approach. Durbar Marg stays in place.
- Typecheck, 775 tests and web export passed. Walked to Basantapur, rode to Hanuman Dhoka and checked the return to the bus at 740 × 360 in Chrome. Next, detail Basantapur from the owner's references and check frame rate and camera clearance on phones.

### 2026-12-26T13:22:59-05:00 — Codex

- Swayambhu’s Full court walk links the left courtyard, rear shrine garden, market and stair landing. Added the gold shrines, eight covered galleries with 96 spinning wheels, saffron dome markings, gilded spire, round vajra pedestal and pilgrims. View → Stupa view orbits the landmark. Layout and proportions follow the supplied screenshots by eye.
- Typecheck, 772 tests and web export passed. Checked the court route, clockwise lap, orbit and 740 × 360 controls in desktop Chrome. Next, playtest frame rate and camera clearance on physical phones.

### 2026-12-26T12:39:50-05:00 — Codex

- Expanded Swayambhu’s left courtyard with 18 shrine groups, a two-tier pagoda, fluted towers, lattice halls, 34 spinning pavilion wheels, flags, bells, benches and shop displays. The Left courtyard walk uses the footprints in src/kathmandu/summit.ts. Placement follows the screenshots by eye. The main stupa model is unchanged.
- Typecheck, 764 tests and web export passed. Checked the landing, shops, bell alley, clockwise circuit and return to the stairs in desktop Chrome. Next, check camera clearance and performance on phones. The owner will supply the main stupa references separately.

### 2026-12-26T12:06:47-05:00 — Codex

- Rebuilt Swayambhu’s east stairs as 33 flights with 365 steps, two lanes around the shrine, a wooded hillside, paired guardians, prayer flags and macaques. src/kathmandu/ascent.ts supplies the layout for rendering, movement, guided walks and the map. Dimensions follow the owner's screenshots by eye.
- Typecheck, 761 tests and web export passed. Checked the climb and descent in desktop Chrome, including a manual walk and resuming the guide near the shrine. Next, check frame pacing and camera clearance on phones.

### 2026-12-26T09:21:54-05:00 — Codex

- Kathmandu adds a searchable Places map (M on web), the Bishnumati crossing and a connected Basantapur square. src/kathmandu/oldTown.ts defines the compressed layout. The shrine models are interpretations based on public references including the [Nepal Tourism Board](https://ntb.gov.np/kathmandu-durbar-square). Soltini adds an illuminated hotel and water show, crystal chandelier, patterned floor and a guarded display car. No prize is awarded.
- Typecheck, 760 tests and web export passed. Checked the map, Nepali search, walk from the bus to Basantapur, return climb, aerial view, hotel at night and casino displays in Chrome. Next, compare temple details against measured references and test frame rates and map taps on physical phones.

### 2026-12-26T01:03:40-05:00 — Codex

- Soltini uses a nested stack in app/casino for full-screen games and a per-visit practice balance. Five slot themes have illustrated reels, a draggable lever, Spin, payouts and winning-line highlights. Tables use full-screen felt, chips and game-specific controls. The walkable floor adds a fountain, glass flowers, arched galleries, curved slot banks, side salons and a floor plan on larger screens.
- Typecheck, 757 tests and web export passed. Verified all 128 destinations by path search. Checked short and full pulls, payout carryover, table games, Marriage return and landscape layouts in Chrome. House payouts remain provisional. Next, test lever feel and GL performance on phones.

### 2026-12-26T00:39:47-05:00 — Codex

- Chautari buses offer a Soltini stop. Kathmandu links both bus stops, guides walkers and riders to Soltini, and opens the floor at the door or through Enter casino. Chautari, Kathmandu and the casino share the profile, coin and cash balances and header shortcuts. Kathmandu reuses the six-hour rentals and excludes riding from walking totals. Stairs and casino entry dismount the rider.
- Verified typecheck, 755 tests and web export. Checked both bus routes, manual door entry, Royal Enfield travel, exiting and remounting without a second charge, and a small landscape layout in Chrome. Next, check riding and touch controls on phones.

### 2026-12-26T00:20:16-05:00 — Codex

- Soltini Casino on Durbar Marg opens a separate walkable floor with 30 slots, six terminals, 91 numbered tables, roaming servers and Sky Bar. Each Gamepal card game has five tables that open existing solo play. The new arcade games share 500 local practice chips per visit, separate from the wallet. See src/casino and docs/GAME_RULES.md.
- Typecheck, 753 tests and web export passed. Checked hotel entry and exit, slot spin, roulette, blackjack, Marriage return, drinks and a narrow landscape layout in Chrome. House payouts remain provisional. Next, check crowd performance and touch targets on physical phones.

### 2026-12-25T23:55:41-05:00 — Codex

- Extended Durbar Marg to 160 m between King Mahendra’s roundabout and the palace gate. Eight new destinations in src/kathmandu/retail.ts have display exteriors. The shopping street has black marble paving and tree boxes, arched median fencing, and open zebra crossings.
- Typecheck, 744 tests and web export passed. Checked guided walks, both malls, the café guitar, day and night lighting, and the scrolling directory at phone width in Chrome. Next, check frame pacing on physical phones. Store interiors and purchases remain deferred.

### 2026-12-25T23:38:46-05:00 — Codex

- Kathmandu now connects Swayambhu to King Mahendra’s roundabout, Durbar Marg, Narayanhiti gardens and Soltini’s pool courtyard. Walking routes and collision boundaries live in `src/kathmandu/avenue.ts`. The four Gamepal boutiques and casino are display exteriors. Purchases and casino gameplay remain deferred.
- Typecheck, 742 tests and web export passed. Checked the guided run, statue, night lighting, clothing and shoe displays, hotel courtyard and palace garden in desktop Chrome. Next, verify rendering speed and touch navigation on phones.

### 2026-12-25T19:34:09-05:00 — Codex

- Kathmandu opens by bus from Chautari and Nepville. Swayambhunath has a walkable eastern approach with 365 steps, an optional guided climb and descent, a clockwise path with proximity-driven wheels, and a rotating hilltop view. The surrounding skyline is scenery. Site references include the [Nepal Tourism Board](https://ntb.gov.np/swayambhunath) and [eastern stair guide](https://www.thelongestwayhome.com/travel-guides/nepal/swayambhunath-monkey-temple.html).
- Typecheck, 737 tests and web export passed. Checked both bus connections, the stairs, hilltop view and wheel circuit in Chrome. Next, test frame pacing and joystick control on physical phones.

### 2026-12-25T18:53:00-05:00 — Codex

- Starting a race at the stables opens the separate two-lap Highland Derby oval with three local opponents, inside jumps, outside bypasses, earned bursts and a device-local best ghost.
- Verified typecheck, engine tests and Expo web export. Touch controls and difficulty need phone playtesting.

### 2026-12-25T18:28:56-05:00 — Codex

- The falls descend from a snowy mountain stream into the river. Three horses idle in separate roofed stalls beside the starting gate.
- Checked both scenes in Chrome. Typecheck, 733 tests and web export passed. The circuit design awaits owner feedback.

### 2026-12-25T18:18:49-05:00 — Codex

- Chungi uses single swipes through randomized concentric rings while the character juggles automatically. Targets shrink and expire sooner with each point. Typecheck, 733 tests and web export passed. Verified a mouse swipe, the next target, timeout and saved score in Chrome. Next, playtest touch difficulty on phones.

### 2026-12-25T18:09:30-05:00 — Codex

- The Nepville bus uses two lanes beyond the west fence and turns back toward the tunnel. Soil patches are 25% narrower and shorter. The bottom panels use model thumbnails for fences and two processing buildings. The grinder accepts wheat and rice. Fence purchases persist. Typecheck, 732 tests and web export passed. Checked the road, zoom, fence purchase and building panel in Chrome. Next, playtest on phones.

### 2026-12-25T17:33:58-05:00 — Codex

- Nepville soil patches join at the edges. Tapping soil opens planting. The farm has selectable fences, three processors, four storage house tiers and a bus stop. Profiles open farms and the local account pilot supports read-only visits between accepted friends. Checked planting, fences, mills, upgrading and the bus return in Chrome. Typecheck, 731 tests and web export passed. Next, exercise friend visits with two emulator accounts and playtest on phones.

### 2026-12-25T16:46:18-05:00 — Codex

- Nepville stores individual bed sites, routes farmers through aisles, and opens more land at levels 5, 15 and 30. Level 10 opens the fishing bank. Existing saves retain their bed order. Typecheck, 731 tests and web export passed. Verified boarding and individual placement in Chrome. Next, playtest dragging on a phone.

### 2026-12-25T16:21:59-05:00 — Codex

- Nepville travel now uses the Chautari bus stop. The bus waits during boarding and destination selection. The village lighting cycle has ten daylight minutes and two nighttime minutes. The station sign reads Police. Typecheck, 730 tests and web export passed. Next, playtest boarding on a phone.

### 2026-12-25T16:01:53-05:00 — Codex

- Replaced Nepville’s painted field with a walkable Expo GL farm. Chautari and Nepville share worldVertex.ts, the character rig and livestock models. All 25 crops grow in the soil through four stages derived from existing harvest deadlines. See src/nepville/plot.ts for bed positions, camera and picking.
- Typecheck, 730 tests and web export passed. Verified planting, all four stages, harvest, sale, zoom, walking and 25-bed expansion in Chrome. Next, check frame rate and touch targeting on physical phones. Growth timing remains open to tuning.

### 2026-12-25T15:49:06-05:00 — Codex

- The western road beside the police station and Places open Nepville. Each local wallet saves its expandable farm, stock, timers and XP. The farm adds 25 crops, four fruit trees, four animals and seven recipes. See [rules](docs/GAME_RULES.md) and [art](docs/NEPVILLE_ART.md). Cow, goat and yak pastures have larger sloping pens. Uphill travel slows walkers and riders. The fishing tail rotates around an inline SVG pivot.
- Typecheck, 726 tests and web export passed. Checked rod fishing, the gate on foot, pastures, planting, sales, returning, livestock and full expansion in Chrome. Next, test touch and sprite performance on physical phones and tune prices and timers after playtesting. Farms remain local.

### 2026-12-25T14:43:15-05:00 — Codex

- Expanded Chautari to five times its previous bounding area with two farm bridges, nine Highland stops, working fields, herds, a temple, a sandstone pass and a lake picnic. Free riding and the two-opponent sprint start at Horse race. See src/lounge/highlands.ts, gallop.ts and docs/GAME_RULES.md.
- Typecheck, 718 tests and web export passed. Checked the stops, picnic, riding, race results, replay and exit in landscape Chrome. The picnic basket lasts one visit. Race bests are device-local. Next, test frame pacing and hurdle timing on physical phones.

### 2026-12-25T12:25:09-05:00 — Codex

- Replaced the roadside shelter with a covered cycle rental stand. One six-hour rental per wallet, three bicycles and two motorbikes. The cycle shortcut mounts or dismounts and riding is excluded from walking totals. See src/lounge/rentals.ts and cycles.ts.
- Typecheck, 714 tests and web export passed. Tried Royal Enfield and mountain bike rentals, movement, dismount and reload in landscape Chrome. Next, check thumb steering and wheel clearance on phones. Racing is deferred.

### 2026-12-25T12:07:13-05:00 — Codex

- Added pier zebra stripes and independent bus timing. The driver brakes for walkers, waits with periodic horn cues and resumes when clear. Fishing SVGs now use standard scale transforms on web and native.
- Typecheck, 711 tests and web export passed. Verified the stop, visible horn cue, departure and rod SVG attributes in a Chrome fixture. Next, listen to horn volume and check braking on phones.

### 2026-12-25T11:57:42-05:00 — Codex

- Added a 16-variety rod and spear collection, featured catch, full-body profile, ranked game categories, weighted XP, start tracking, walking distance and local simulated friends. Real friend requests remain in the account pilot. The bus crosses a walkable road bridge to a hillside tunnel. Lanterns cast warm pools of light at night.
- Typecheck, 709 tests and web export passed. Inspected profiles, filters, adding a villager and the bridge in Chrome, including a fixed-night preview. Older saves lack exact start dates and finished fishing history. Next, check profile layout and lamp performance on phones.

### 2026-12-25T11:37:52-05:00 — Codex

- Rod fishing v2 charges five play coins for five minutes. Flick up at bubbles, then down on a bite. Silver and gold pay 5 and 25. Wallet saves the session, five-second cooldown and winnings. See docs/GAME_RULES.md.
- Typecheck, 706 tests and web export passed. Checked casting and reeling for a five-coin payout in landscape Chrome. Next, tune flick distance and rare fish timing on physical phones.

### 2026-12-25T11:28:53-05:00 — Codex

- Added the walkable Fishing pier opposite Volleyball, rod and basket fishers, paid 10-second rod casts and free 60-second spear rounds. See src/lounge/fishing.ts and docs/GAME_RULES.md for local odds and scoring. Pending casts persist in the play wallet.
- Typecheck, 705 tests and web export passed. Checked the pier, rod settlement and a complete spear round in landscape Chrome. Next, check timing, fish hit areas and frame rate on physical phones.

### 2026-12-25T10:50:06-05:00 — Codex

- Chautari street v2 adds first-person Dandi Biyo flicks and local two-player distance duels, a longer Guchha lane and two-thumb Chungi with tire loops and lateral recovery. The versioned records are separate from v1. Triple lanterns line the village streets.
- Typecheck, 700 tests and web export passed. Checked all three in landscape Chrome, including the Dandi Biyo handoff. Next, playtest simultaneous movement and kick timing on physical phones.

### 2026-12-25T09:43:10-05:00 — Codex

- Chautari now opens facing Clothing, Jewellery and Sports shop on the square. Market shortcuts lead Places. All five Board Garden houses and tables face the suspension bridge on the far bank.
- Typecheck, 696 tests and web export passed. Checked desktop and phone-sized Chrome views and walked into the Sports shop and Ludo. Next, check sign readability and touch targets on physical phones.

### 2026-12-25T09:30:46-05:00 — Codex

- Chautari’s west lane hosts Dandi Biyo, Guchha and Chungi as walk-up challenges with device-local records. See src/lounge/challenges.ts and docs/GAME_RULES.md for the arcade targets. The three sports now use stadium entrances across Falls bridge to the east.
- Typecheck, 695 tests and web export passed. Played all three in Chrome, checked scores after reload and inspected the new grounds. Tested the final gold strike window in Vitest. Next, tune touch timing and flick sensitivity on physical phones.

### 2026-12-25T09:09:30-05:00 — Codex

- Chautari trials Himalayan Dusk with floating profile and game controls, temporary movement tips, local speech bubbles and full-height right-side chat. Hiding chat restores the full village with an unread badge. On narrow screens chat covers the village.
- Typecheck, 689 tests and web export passed. Checked chat, sending and collapsing in Chrome at desktop and phone sizes. Next, test keyboard clearance on physical phones and review the palette before broader use.

### 2026-12-24T23:49:15-05:00 — Codex

- Chautari adds tea gifts, bus passengers, animals, weather and lighting, playground activities, daily Baba blessings, emotes and selfie previews, shops, a river crossing and police patrols. Guests remain local. The bus is scenery and sports powers remain unlocked.
- Typecheck, 689 tests and web export passed. Checked the bridge, shops, bus, tea, blessing, swing and selfie preview in Chrome. Next, test performance and camera capture on physical phones. Inter-village travel remains open.

### 2026-12-24T23:08:52-05:00 — Codex

- Added a police station exterior beyond Table Tennis, five officers, a parked van and walkable grass. The village directory offers a shortcut. Station layout and collisions live in src/lounge/station.ts.
- Verified the directory view in landscape Chrome, typecheck, 686 tests and web export. Next, check the walk from the sports lane on a phone.

### 2026-12-24T22:57:44-05:00 — Codex

- Rebuilt the tree platform in brick with a short east stair. Bishnu now has modeled crossed legs, bare feet and hands resting in his lap.
- Checked the scene in landscape Chrome. Typecheck, 685 tests and web export passed. Next, check the stair approach and pose on a phone.

### 2026-12-24T22:54:00-05:00 — Codex

- The central tree now has three walkable stone tiers. Bishnu occupies a fixed cross-legged seat in the shade and is excluded from the wandering guest pool.
- Typecheck, 684 tests and the web export passed. Checked the tree from the starting square in landscape Chrome. Physical-phone framing remains to playtest.

### 2026-12-24T22:19:49-05:00 — Codex

- Renamed the village Chautari. Every card, board and sports gathering draws distinct outfits per visit. The sports houses host a five-on-one rondo with shoe goalposts, a four-person volleyball circle with missed-ball retrieval, and a two-player table tennis rally. Shared choreography lives in `src/lounge/sportsCircles.ts`.
- Typecheck, all 684 tests and the web export passed. Visited all three houses in landscape Chrome. Next, check crowd rendering speed and ball visibility on a physical phone.

### 2026-12-24T22:07:46-05:00 — Codex

- Fourteen card and board houses have ambient 3D games outside. Studio-randomized locals sit or stand, take turns and celebrate. gatherings.ts sets seating and movement clearance, and tabletop.ts builds the boards, cards and pieces. These scenes run independently of playable matches.
- Verified typecheck, 680 tests and web export. Visited Ludo, Carrom and Marriage in desktop Chrome. Next, check crowd rendering speed and readability on physical phones.

### 2026-12-24T21:37:23-05:00 — Codex

- The app opens in Valley Lounge. Game list opens the catalog. Illustrated porch signs host invitations and walking through a doorway opens the game menu. Larger houses use raised porches for avatar footing. Movement uses the football sprint stick and shared player contact solver.
- Verified typecheck, 679 tests and web export. In desktop Chrome opened the catalog, hosted from the Football sign, sprinted into its options menu and returned to the porch. Next, playtest analog sprint and doorway clearance on physical phones.

### 2026-12-24T21:19:27-05:00 — Codex

- All 17 games have permanent houses on three streets in the expanded Valley Lounge. Marriage faces the starting square. Find a game house visits the selected porch. Locations, building footprints and districts live in src/lounge/village.ts. The upper terrace includes a small chorten and three stairways.
- Verified typecheck, 678 tests, web export, and desktop Chrome travel and host prompts for Marriage, Chess and Football. Next, playtest street navigation and house labels on phones.

### 2026-12-24T21:13:15-05:00 — Codex

- Valley Lounge now renders a walkable 3D courtyard. The shared stick, WASD/arrows and ground taps move the studio avatar. Drag to turn the camera. The terrace stairs, retaining wall and leaf-shedding tree use the terrain in src/lounge/terrain.ts.
- Verified typecheck, 677 tests and web export. In desktop Chrome, walked into the tree, confirmed falling leaves, climbed to the upper terrace and turned the camera. Next, check two-thumb controls and frame pacing on physical phones.

### 2026-12-24T20:41:16-05:00 — Codex

- The catalog opens Valley Lounge at /lounge. All 17 doors offer local invitations. Simulated cast members join the party, and a full party opens solo game setup with guest IDs and seat count. Lounge chat is device-local and lasts for the visit.
- Typecheck, 675 tests and web export passed. Verified hosting Chess through chat and accepting a Volleyball invitation at a host in landscape Chrome. Next, check walking, reading chat and selecting doors on a phone.

### 2026-12-24T20:15:09-05:00 — Codex

- Sports and Carrom use elapsed time across tab switches and mobile suspension. Card and board games schedule computer turns against deadlines. Hidden tables can settle card transfers and board moves without drawing their animations. Human choices still require input.
- Typecheck, 673 tests and web export passed. The clock test covers suspension, bounded catch-up and cancellation. Next, playtest app switching on physical phones.

### 2026-12-24T19:41:42-05:00 — Codex

- Reshaped the topi with two low points and a recessed, shaded lengthwise fold. Refreshed hat thumbnails and cast portraits.
- Typecheck, 672 tests and web export passed. Inspected front, side and elevated model renders. Next, check the crease on a physical phone.

### 2026-12-24T19:39:49-05:00 — Codex

- Added three Dhaka topi designs to Gear → Hats and updated the cast and picker portraits. The folded mesh uses woven textures in the studio and vertex colors in sports. Plain Topi remains available.
- Typecheck, 671 tests and web export passed. Checked selection and rotation in Chrome. Next, check fabric detail on phones during sports.

### 2026-12-24T19:28:01-05:00 — Codex

- Expanded the cast to 16 with nine new portraits and matching outfits. Solo cards, boards and sports randomize computer seats outside the simulation. Football draws distinct players across both teams.
- Typecheck, 670 tests and web export passed. Checked Football, Marriage and two solo Ludo lineups in landscape Chrome. Next, check costume detail and team visibility on physical phones.

### 2026-12-24T17:46:02-05:00 — Codex

- Football v24 adds tighter corner marking and defensive headers on high crosses. Timed Tackle (D) extends clearance reach and distance.
- Typecheck, 668 tests and web export passed. Next, check the timing cue and jump animation on phones.

### 2026-12-24T12:16:23-05:00 — Codex

- Football v23 adds Slide distance and Shot power, labels Pace and Finishing as Speed and Shot accuracy, and applies Speed to supporting runs. Existing profiles retain levels.
- Typecheck, 665 tests and web export passed. Next, playtest high-level slide distances and shot speeds on phones.

### 2026-12-24T11:20:48-05:00 — Codex

- Football v22 gives defense and pass 25 seconds each. Shot shares a 30-second timer with special finishes from Shoot for each team. Boosts inherit the equipped direction’s timer.
- Typecheck, 664 tests and web export passed. Next, playtest the longer waits in 90-second matches.

### 2026-12-24T11:09:16-05:00 — Codex

- Football v21 replaces pickups and the top Skills button with a saved Power picker. Swipe left, up or right (Q/W/E) for defense, pass or shot. All 22 choices are unlocked with independent 10 or 15 second timers per direction. Updated the illustrated guide.
- Typecheck, 662 tests and web export passed. Checked the picker, E, Tornado swipe and countdown in landscape Chrome. Next, test two-thumb gestures on phones. Shop pricing remains open.

### 2026-12-24T10:54:02-05:00 — Codex

- Football v20 adds three rotating boxes, two team slots (W/X), 22 weighted items, computer item use and animated effects. Skills moves to F. See docs/FOOTBALL_RULESET.md.
- Typecheck, 660 tests and web export passed. Checked pickups and both joystick layouts in phone-sized Chrome. Next, playtest item frequency, touch aiming and effect readability on physical phones.

### 2026-12-24T09:35:00-05:00 — Codex

- All 17 menus have a separate picture tutorial with real gameplay screenshots, focus boxes and tap-to-zoom. Marriage and Flash include worked card examples. Verified typecheck, 634 tests, web export and Marriage navigation in phone-sized Chrome. Next, check readability on physical phones.

### 2026-12-24T08:59:00-05:00 — Codex

- How to play in each of the 17 game menus now opens a self-paced tutorial with sample controls, outcomes and access to the full rules. Football reuses its live action icons. Typecheck, 634 tests and web export passed. Next, playtest the walkthrough with a first-time player on a phone.

### 2026-12-24T08:45:00-05:00 — Codex

- Table Tennis now supports tap and swipe returns, assisted footwork, a more forgiving Drive, named 3D opponents and revised on-table and menu instructions. Typecheck, 634 tests and web export passed. Next, check touch timing and avatar framing on a phone.

### 2026-12-24T00:14:36-05:00 — Codex

- Football adds complementary wide runs, inside cover, pressure on loose touches and three opponent styles preserved on rematch. Typecheck, 634 tests and web export passed. Next, playtest how clearly the three styles read on a phone.

### 2026-12-23T14:17:38-05:00 — Codex

- Named the seven cast members across solo seats and sports scoring, added character celebrations, one-tap board rematches and side swaps. Football and Volleyball Quick Match offer 3, 5 and 7 minutes. Timed volleyball resolves the rally before awarding the match to the leader.
- Verified TypeScript, 632 tests and web export. Checked live 3:00 volleyball and 7:00 football clocks in Chrome. Physical-phone celebration readability remains to playtest.

### 2026-12-23T13:17:00-05:00 — Codex

- All nine card tables use original animated Violet, Navy and Burgundy hosts with fixed outfits and individual reactions to a 10-coin tip. The local wallet counts tips across hosts and pays a 1,000-coin bonus at a randomly selected cumulative threshold. README covers the shared multiplayer proposal, reusable modules and new-workspace handoff.
- Verified TypeScript, 630 tests, web export and all three tip buttons, responses and persisted debits in landscape Chrome. Next, check dealer placement and touch targets on physical devices and confirm multiplayer pool economics before building a server.

### 2026-12-23T13:07:49-05:00 — Codex

- Added optional Marriage and Call Break hints, compact card results, a one-hand Auto shuffle pause, an illustrated Home control and a studio portrait dealer choice.
- Verified typecheck, 629 tests and web export. Played through Flash in Chrome with the avatar dealer, countdown pause, scores, pickup and next automatic deal. Next, check hint visibility and portrait fit on physical phones.

### 2026-12-22T14:59:31-05:00 — Codex

- All game routes offer Home with Keep playing and Go home choices. Confirming opens the catalog. Card preparation also offers Home.
- Verified typecheck, tests, web export and Chrome navigation across all seventeen game routes. Next, check native navigation on a phone.

### 2026-12-22T12:28:47-05:00 — Codex

- Card settings save independent Auto shuffle and Skip animations switches shared across the nine games. Both default off.
- Verified typecheck, 629 tests, web export and both switches across Marriage and In Between in Chrome. Next, check on physical phones.

### 2026-12-22T12:25:15-05:00 — Codex

- Added a centered Skip deal control for shared deals and In Between posts. Faro weaves end to end, Straight cuts slide across the felt and Charlier cuts pivot vertically.
- Verified typecheck, 629 tests, web export and tapping Skip deal in Marriage and In Between in Chrome. Next, check the motion on a phone.

### 2026-12-21T23:38:39-05:00 — Codex

- DeckPickupMotion gathers exposed cards at their measured positions and angles, then collects seat packets and turns the stack over before showing shuffle choices. Hidden cards stay face down. See docs/DECK_PREPARATION.md.
- Verified typecheck, 629 tests, web, iOS and Android exports, and phone-sized Chrome deals across all nine games. Checked end-of-round pickup in Joker, Flash and In Between. Next, check dense Marriage discards and pickup timing on physical phones.

### 2026-12-21T21:49:45-05:00 — Codex

- All nine card games offer shuffle choices on the felt. Next deal or View table → Pick up cards starts face-down pickup using seat IDs and measured card positions. DeckStage keeps CardTable in place through preparation. See docs/DECK_PREPARATION.md.
- Verified typecheck, 626 tests and web, iOS and Android exports. Chrome checks covered setup and dealing in all nine games, plus live pickup and replay in Flash and In Between. Next, check crowded tables and cut targets on physical phones.

### 2026-12-21T21:13:28-05:00 — Codex

- All nine games show slower pickup, shuffle and cut playback on the selected table. DeckPack uses staged packet paths from deckMotion.ts. CardDealMotion also slows and fans the shared seat deal. The actual deck order is unchanged.
- Verified typecheck, 626 tests, web, iOS and Android exports. Phone-sized Chrome checks covered all 14 moves in Marriage and Call Break and skipping in Flash. Next, check animation pacing on a physical phone.

### 2026-12-21T20:05:23-05:00 — Codex

- All nine card games share DeckPrep for face-down pickup, four to seven shuffle and cut moves, Auto and sequence reuse. See docs/DECK_PREPARATION.md for session scope and pickup choices when there is no single winner.
- Verified typecheck, 611 tests, web export and phone-sized Chrome deals across all nine games, including In Between replay. Next, check motion on devices and confirm tie and team pickup preferences.

### 2026-12-21T19:48:14-05:00 — Codex

- Football v18 replaces sideline rebounds and kick-ins with overhead throws. Aim and release Pass or Lob for a short or high throw. Orange restarts automatically. End-line rules stay unchanged.
- Verified TypeScript, 586 tests and web export. Next, check overhead hand placement and near-side control visibility on phones.

### 2026-12-21T15:04:33-05:00 — Codex

- Football v17 adds net recoil, directional free kicks and three-player walls within 22 units. Ground passes travel faster and receivers can play queued passes first time. D stops on front or side misses and A slides farther.
- Verified TypeScript, 582 tests and the Expo web export. Next, playtest wall distance, net visibility and the 260 ms one-two window on phones.

### 2026-12-21T14:52:00-05:00 — Codex

- Gear offers 48 hats with independent fabric and trim colors, and 39 bracelets with left, right or both wrists and a wrist close-up. The 36 new bracelets support separate metal, stone and size choices. All are unlocked. Style links to Hats.
- Verified typecheck, 574 tests, web, iOS and Android exports, 239 preview renders and Chrome checks for saving, reopening and resetting at phone and desktop sizes. Next, check wide brims and sleeve clearance on devices. Shop placement remains open.

### 2026-12-21T14:43:18-05:00 — Codex

- Bow and Sharp lips now share a closed seam. Character studio Gear offers 12 frame designs with clear or shaded lenses, 16 earring designs and 16 necklaces. All are unlocked. The jewelry slots save independent finishes, stones and sizes. See `src/character/accessories.ts`.
- Verified typecheck, 572 tests, web export, 152 rendered previews and Chrome save, reopen and reset checks at phone and desktop sizes. Next, check fit and performance on physical phones. Shop placement remains undecided.

### 2026-12-21T14:24:01-05:00 — Codex

- Both frames share 11 face shapes, six eye shapes, eight nose profiles and 14 lip contours. Eye spacing follows the temple width, and chin length sets the nose base and mouth height. Older saves default to the straight nose.
- Verified typecheck, 571 tests and web export. Rendered 108 thumbnails and inspected sample faces. Next, check feature readability on a phone.

### 2026-12-21T12:49:13-05:00 — Codex

- Football v16 assists passes and lobs toward the nearest teammate in the chosen direction. Tap to pass immediately, hold for a through ball and double-tap for a one-two. Untargeted passes can go out for kick-ins.
- Verified TypeScript, 570 tests and the web export. Next, playtest directional assistance on a phone.

### 2026-12-21T11:02:28-05:00 — Codex

- Football v15 lets you run with the keeper, dribble beyond the box and pass or lob. After distribution or a turnover the keeper sprints back around nearby players. Shoot queues a first-time finish throughout a cross, including its final drop and low passes into the attacking area.
- Verified TypeScript, 568 tests, web, iOS and Android exports and 80 seeded matches. Phone-sized Chrome checks covered tapping Shoot early for a header, a keeper sprint outside the area, passing and automatic recovery. Next, check timing and keeper return speed on physical phones.

### 2026-12-21T07:41:07-05:00 — Codex

- Football v14 adds keeper tracking and manual outlets, four first-time finishes, penalty kicks, formation-specific corners with marking, forward support decisions and larger Xtreme and CG mock boards. The corner taker recovers to the edge. In 3-2-1 four outfielders defend the box with the keeper, one holds the line and one counters.
- Verified TypeScript, 558 tests, web and native exports and 80 complete seeded matches. Chrome checks covered phone-sized layouts, a corner into a header, manual keeper passing and a penalty. Next, playtest cross timing and thumb visibility on physical phones and confirm the 3-2-1 split.

### 2026-12-20T22:44:35-05:00 — Codex

- Football v13 uses a two-speed stick, Shift to sprint and left-edge tactics icons. Tap Skills for a stepover or swipe for a body feint, nutmeg pass or ball roll. W/Q/E/R trigger the moves on web. Keepers dive toward the predicted contact point, gather central shots and parry wide or high saves into live play. See docs/FOOTBALL_RULESET.md.
- Verified TypeScript, 543 tests, web, Android and iOS exports, 80 simulated matches, 450 one-on-one attempts and Chrome keyboard and two-thumb input in both layouts. Next, check swipe reach, diving and rebound balance on physical phones.

### 2026-12-20T18:10:09-05:00 — Codex

- Football v12 and Volleyball v7 use seeded opponent powers by difficulty with independent team cooldowns. Added saved Football difficulty, charged computer finishes, double sprint duration, directional keeper dives, scaled goals and alternating Xtreme and CG concept boards.
- Verified TypeScript, 528 tests, all three exports, Chrome settings persistence, 80 Football matches and 360 Volleyball attacks. Next, playtest keeper reach and Hard spikes on phones. Sponsor artwork remains provisional.

### 2026-12-20T17:37:24-05:00 — Codex

- Football v11 expands the pitch to 82.5 × 48, enlarges both goals and draws rectangular boxes. The live Defend, Balance and Attack controls change support runs and preserve goal-side cover. In balanced 2-2-2 the preferred direction alternates after each completed pass. Fixed the web SVG rotation warning in ActionGear.
- Verified TypeScript, 521 tests, 80 seeded matches, web, iOS and Android exports, and Chrome with swapped controls and four landscape sizes. Next, playtest counterattacks and marking on physical phones.

### 2026-12-20T16:50:32-05:00 — Codex

- Football v10 uses hold and release for weighted ground and lofted through balls. Double-tap either button for a one-two and hold the second press to extend the run. Dotted targets preview the kick. Players can sprint while charging shots. The gear and bar reach 75% at 0.9 seconds and reset after one second.
- Verified TypeScript, 506 tests and web, iOS and Android exports. Chrome checks covered keyboard, simulated touch, swapped controls, passes, one-twos, moving shots and the power picker. Next, playtest the 180 ms tap threshold, 260 ms double tap and shot timing on phones.

### 2026-12-20T15:58:45-05:00 — Codex

- Football v9 prioritizes open finishes for computer midfielders and attackers. During live shot charging, the closest available opponent closes the lane and braces while teammates cover. Yellow and orange bibs, contrasting shorts, scoring labels and dugouts identify the teams.
- Verified TypeScript, 495 tests, 80 seeded matches, web and native exports, Chrome keyboard and simulated touch at 844×390 and 667×320. Next, playtest block timing and bib visibility on physical phones.

### 2026-12-20T15:36:16-05:00 — Codex

- Football v8 uses a repeating 2.5-second shot charge, facing-based aim with forward goal assistance, directional curl, loft and ground shots. Holding Shoot slows play and shows the meter and projected arc. Drag to choose a special shot.
- Verified TypeScript, 489 tests, web, iOS and Android exports, 80 seeded matches and Chrome keyboard and emulated touch controls including swapped sides and a Fire shot. Next, check meter timing and keeper balance on physical phones.

### 2026-12-20T10:39:52-05:00 — Codex

- Football v7 uses a 66 × 40 pitch, 7v7, six seats per dugout and four device-saved formations in match settings. tactics.ts handles marking, runs and pass choices. Double-tap Pass or Lob within 260 ms to lead the runner. Passing trains with stars.
- Verified TypeScript, 480 tests, all platform exports and 80 seeded matches across the four formations. Chrome checks covered live changes, reload, keyboard and emulated touch through balls. Next, check the tap window, pressing balance and 14-player performance on physical phones.

### 2026-12-20T10:16:33-05:00 — Codex

- Football v6 doubles the playable area to 55 × 32. Updated the turf, formations, entrance, passing and defensive spacing. The camera follows play, frames the goal for shots and pulls back for restarts. Reduce Motion keeps the full pitch visible.
- Verified TypeScript, 462 tests, web/iOS/Android exports and 75 seeded matches with passing. Chrome checks at 844 × 390 and 667 × 320 covered kickoff, keeper passes, shots, a wing run and a free kick. Next, check camera comfort and rendering speed on physical phones.

### 2026-12-20T09:53:15-05:00 — Codex

- Lowered the Football pitch, seated both dugouts against the far touchline and added a skippable team entrance through the central arch. Controls fade near the ball and hints sit under the clock. Pitch artwork and match positions share pitch.json.
- Verified TypeScript, 458 tests, web/iOS/Android exports and Chrome phone layouts including tunnel, kickoff, back-pass and seated penalty. Next, check near-side control visibility and entrance timing on physical phones.

### 2026-12-20T09:43:58-05:00 — Codex

- Football v5 adds aimed keeper back-passes, free kicks at the foul spot, green turf and two dugouts. The offender runs off, sits for 5 or 10 seconds of live play and re-enters through an open lane. The opposing keeper wears purple for contrast.
- Verified TypeScript, 457 tests, web/iOS/Android exports, Chrome keeper and dugout play, and 75 completed scripted matches. Next, check back-pass aiming and the restart pace on physical phones.

### 2026-12-20T09:32:06-05:00 — Codex

- Football v4 slows jogging and carries longer touches through sprint cuts. A slides feet first and D pokes while defending. The shared athlete shader uses a Football-only slide pose.
- Verified TypeScript, 451 tests, web and native exports, Chrome keyboard play and 75 seeded matches. Scripted attacks still favour blue. Next, test sprint cuts and tackle timing on phones.

### 2026-12-20T09:22:01-05:00 — Codex

- Football v3 adds rolling dribble touches, sprint exposure, directional slide tackles, per-player 5/10-second suspensions and five separate Football skills using outdoor stars. W sprints, A lobs or slides, S passes or switches and D shoots or presses.
- Verified TypeScript, 448 tests, web and native exports, Chrome skills and keyboard play, and 75 seeded matches. Scripted attacks still heavily favoured blue. Next, test sprint turns and slide timing on phones and tune computer defending.

### 2026-12-20T09:08:05-05:00 — Codex

- Football v2 uses a 5v5 diamond including the keeper. All ten players use Volleyball’s shared contact solver. Updated the pitch signage, formation, catalog and rules.
- Verified TypeScript, 438 tests, Expo web export, Chrome kickoff, passing and shooting at 844×390 and spacing across 40 seeded matches. The scripted attack outscored the computer 199–48. Next, playtest defender pressure and turning on phones.

### 2026-12-20T08:28:05-05:00 — Codex

- Volleyball v6 charges a special spike every 20 seconds of unpaused play. Normal hits and misses preserve charge. The meter shows percentage and seconds remaining.
- Verified TypeScript, 434 tests, Expo web export and the countdown through full charge in Chrome at 844×390. Next, check recharge balance during phone rallies.

### 2026-12-20T03:08:27-05:00 — Codex

- Volleyball v5 resolves player movement through `src/games/playerContact.ts` before ball contact. Teammates brake head-on and slide at an angle. Doubles setters clear the attack lane. Football does not use this yet.
- Verified TypeScript, 432 tests, web export, 120 seeded matches and a Chrome replay of a blocked run and sidestep. Next, check spacing and braking on phones before adapting contact for Football.

### 2026-12-20T02:59:32-05:00 — Codex

- Rebuilt the nine face contours, sculpted facial features, hair, beards, limbs and hands, and shared the lighting between the studio and sports. Reduced eye size and projection, reshaped lids and brows, swept the hair around the temples and added close-up strand shading. Re-rendered 76 thumbnails. Existing saved looks keep their choices.
- Verified TypeScript, 424 tests, web, iOS and Android exports, and phone-sized Chrome checks for editing, saving, reloading, Volleyball and Football. Next, verify appearance and frame rate on physical phones.

### 2026-12-20T00:44:02-05:00 — Codex

- Volleyball v4 adds local Quick Match, four repeatable drills, 8/16-team cups, seven venues and three AI levels. Reachable overhead spikes use free powers. Perfect hits earn double energy. Peak blocks angle away. Added Tornado, Meteor, Ghost Serve, rotation, calls and impact effects. Football keeps its own eight shots.
- Verified TypeScript, 420 tests, web and both native exports, 480 simulated matches during tuning, and phone-sized Chrome checks for venue selection, Ghost, practice spikes and the bracket. Online remains disabled. Next, playtest energy feedback and difficulty on phones. No spending rules yet.

### 2026-12-19T23:57:35-05:00 — Codex

- Volleyball allows airborne practice swings and a wider normal contact window. Powers still require centered timing. Human sets scale from a quick tap to full height after a one-second hold. Bots keep full sets.
- Verified TypeScript, 404 tests, Pages export and phone-sized Chrome checks for an off-ball swing, a Fire spike and the set meter at half and full charge. Next, playtest the timing on physical phones.

### 2026-12-19T23:44:49-05:00 — Codex

- Volleyball Shadow zigzags to a random spot and Thunder adds a decoy bolt. Both allow 1.5 seconds above court after the special phase. Fire burns the receiving defender’s hands and locks movement for two seconds. Updated shop descriptions and rules.
- Verified TypeScript, 400 tests, web export, Chrome replays of all three powers and 1,200 seeded attacks across both team sizes. Next, check bolt visibility and balance on physical phones.

### 2026-12-19T23:34:34-05:00 — Codex

- Raised all Volleyball sets for both teams and kept high arcs visible below the scoreboard. Verified TypeScript, 394 tests, web export and a Chrome 3v3 rally through a Fire spike. Next, check timing on physical phones.

### 2026-12-19T23:26:55-05:00 — Codex

- Slowed manual Volleyball running by 10%, softened partial stick movement and shortened ground braking. Verified TypeScript, 392 tests, web export and a Chrome stick approach to the yellow mark followed by a Fire spike. Next, check small thumb movements on physical phones.

### 2026-12-19T23:22:39-05:00 — Codex

- Removed the Volleyball ring lock, restored the previous jump approach and corrected standing third-touch bumps. Only centered, well-timed hits activate spike powers. Verified TypeScript, 391 tests, web export and Chrome 3v3 replays for a standing return and Fire spike. Next, check the tighter power window on phones.

### 2026-12-19T23:16:50-05:00 — Codex

- Added a device-local Volleyball running speed slider and automatic alignment on contact with the smaller set ring. Jump and spike timing remain manual. Verified TypeScript, 392 tests, web export and Chrome checks for slider persistence, reset and a timed Fire spike. Next, check assisted approaches and slider feel on physical phones.

### 2026-12-19T23:08:51-05:00 — Codex

- Removed the minimum Volleyball spike hold and sped up the human swing. Tap at contact or hold to aim. Verified TypeScript, 386 tests, web export and both Fire spike inputs in Chrome. Next, check tap timing on a phone.

### 2026-12-19T23:02:58-05:00 — Codex

- Volleyball keeps the human in a ready pose when jumping under a set. Holding Spike draws the arm back until release. Verified TypeScript, 385 tests, web export and a Chrome 3v3 replay comparing Jump alone with a released Fire spike. Next, check the windup on a physical phone.

### 2026-12-19T18:41:56-05:00 — Codex

- Volleyball now marks a teammate’s set at floor impact and guides a jump from the ring toward overhead contact. Verified TypeScript, 385 tests, web export, 160 simulated matches and a missed set and powered hit in an 844×390 Chrome preview. Next, check jump alignment on phones.

### 2026-12-19T18:35:43-05:00 — Codex

- Volleyball keeps the yellow takeoff ring fixed throughout a teammate’s set. Spike aim uses a separate cyan target. Verified TypeScript, 382 tests including a diagonal set through late contact, web export and an 844×390 Chrome rally through a Fire spike. Next, check ring visibility on phones.

### 2026-12-19T18:10:00-05:00 — Codex

- Unified joystick placement in main Settings. Volleyball v3 adds timed passes, mesh rebounds and airborne release-to-spike with powers on clean hits. Normal rallies run 9% faster. Revised the ball, forearm, set, takeoff, swing and landing poses and added knee flexion to running in Volleyball and Football.
- Verified TypeScript, 381 tests, web, Android and iOS exports and 320 seeded matches including runs with varied input timing. Chrome checks covered joystick placement in all three sports, 2v2 passing, setting and attacking, and 3v3 keyboard and two-thumb touch attacks. Next, test release timing and contact visibility on physical phones.

### 2026-12-19T17:36:07-05:00 — Codex

- Main Settings shows feedback and per-sport joystick sides. The shared useJoystick hook preserves existing preferences. Card setup and match settings have expandable card size, dealer, table and background controls. Seat avatars stay in card and board settings.
- Verified TypeScript, 375 tests and Pages export. Chrome checks covered all nine card setup routes, live Marriage, Ludo and joystick placement in all three sports. Next, check the layout with large text on phones.

### 2026-12-19T12:21:38-05:00 — Codex

- Added Football under Outdoor with a seeded 7v7 engine, a rooftop pitch, possession-based controls, eight shots, three kits and 25/10 stars for wins/losses. Football and Volleyball share the athlete renderer and power picker. The studio character starts as the striker.
- Verified TypeScript, 375 tests, web, iOS and Android exports and 75 seeded matches on the final balance settings. Chrome checks covered the shop, keyboard, emulated two-thumb shooting, swapping controls, quit cancellation, full time, stats, replay and a Volleyball serve. Next, check touch reach, frame rate and defender pressure on physical phones.

### 2026-12-19T11:06:36-05:00 — Codex

- Frost briefly freezes one random defender and Banana has a slower curve. Shadow crosses underground and resurfaces for a one-second arc. Thunder gives the player 1.5 seconds to steer a private marker. Both are in the shop and picker, with keys 7 and 8.
- Verified TypeScript, 362 tests, web and native exports, Chrome rally effects, emulated touch in both layouts and shop persistence. Simulated 600 attacks per power in each team size. Next, check balance and Thunder aiming on physical phones.

### 2026-12-19T10:44:23-05:00 — Codex

- Added Fire, Banana, Magic, Frost and Drop alongside Normal. Hold Spike and drag or use keys 1–6 to equip a default. Each game menu opens its shop, also available from Shop → Games. The wallet saves spike and equipment selections. All new powers are free.
- Verified TypeScript, 358 tests and Expo web, Android and iOS exports. Chrome checks covered live spike effects, saved selections, touch dragging with both control layouts and shop navigation. Next, test simultaneous aiming and selection on physical phones and tune power balance before pricing.

### 2026-12-19T09:47:05-05:00 — Codex

- Volleyball defaults to 3v3 with two helpers covering incoming shots and setting for the player. Choose 2v2 or 3v3 before the opening serve. Replays retain the selected format. Dives use directional reach and a timed push-off, landing, slide and recovery shared by humans and bots.
- Verified TypeScript, 353 tests, web export and Chrome at 844×390 including team selection, serving and dive poses. Ran 320 seeded simulations before the dive changes. Next, check difficulty and six-character performance on phones.

### 2026-12-19T09:18:10-05:00 — Codex

- Added Hourglass and Powerhouse builds, frame switching without losing edits, three face shapes, head sizing, seven hairstyles and a Makeup tab with lashes, shadow, glitter, blush and lip finishes. Scoped Hourglass to Female and Powerhouse to Male across editing, saved looks and shuffle. Regenerated the studio thumbnails. Updated seat portraits, Carrom layout and star exchanges. Existing saved characters load with defaults for new fields.
- Verified TypeScript, 348 tests and web export. iOS and Android exports passed before the frame-specific filter. Chrome checks covered editing, saving, reloading and phone-sized portrait and landscape layouts. Next, check lash visibility and hair framing on physical phones.

### 2026-12-19T01:45:21-05:00 — Codex

- Added four-way Volleyball movement, tap or hold-to-aim spikes, six trainable ratings, Table Tennis singles and shared outdoor stars in the profile progress save. The shop previews star packs without payments. Added eight studio outfits, six beard styles and jewelry. WASD triggers the action diamond and arrows steer both games. See docs/VOLLEYBALL_RULESET.md and docs/TABLE_TENNIS_RULESET.md.
- Verified TypeScript, 343 tests and web, iOS and Android exports. Chrome checks covered two-thumb spike aiming, Table Tennis, star rewards, training and saved looks. Ran 600 Table Tennis simulations. Next, check two-thumb reach and timing on phones and tune costs from playtests.

### 2026-12-19T01:09:19-05:00 — Codex

- Volleyball fills the screen with a translucent A/B/X/Y diamond on the left and a fading analog stick on the right. Settings swaps the sides. A/D steer, W jumps or blocks, S dives, J passes or serves and L spikes.
- Verified TypeScript, all 332 tests and web, iOS and Android exports. Chrome touch emulation covered simultaneous movement and actions, swapped controls across reload and keyboard play. Next, check native multi-touch and thumb reach on physical phones.

### 2026-12-19T00:57:12-05:00 — Codex

- Added Outdoor and local 2v2 Volleyball with a seeded engine, animated studio characters, dotted serve aim, switchable controls, keyboard support and solo stats. See docs/VOLLEYBALL_RULESET.md.
- Verified TypeScript, 329 tests, Pages and native exports. Chrome checks covered the saved character, simultaneous touch input, jump serve, dive, control persistence, quit confirmation, scoring through replay and stats. Video playback was unavailable. Next, test thumb reach, timing and graphics performance on physical iOS and Android phones.

### 2026-12-19T00:29:52-05:00 — Codex

- Added a profile character studio with 12 editable presets, a rotatable expo-gl model, appearance and outfit controls, and one saved look per player through the existing save store. Card and board games retain their comic seats. See docs/VISUAL_ASSETS.md for thumbnail generation.
- Verified TypeScript, 319 tests, all three platform exports and 49 generated thumbnails. Chrome checks covered phone and desktop layouts, rotation, save, reload, reset and unsaved exit. Next, check frame rate and garment fit on physical iOS and Android devices. Purchases and outdoor game integration remain future work.

### 2026-12-19T00:01:25-05:00 — Codex

- Enabled GitHub Pages and added a guest-only workflow for pushes to main. The README links to https://nirwan1265.github.io/Gamepal/. The Pages export sets the /Gamepal base path and copies the app shell to 404.html for nested links. Emulator accounts and remote play remain local development features.
- Verified TypeScript, 317 tests and the Pages export in Chrome, including a Chess move, a nested route reload, guest profile and Marriage deal. Next, check mobile touch and audio on the hosted site.

### 2026-12-18T23:53:17-05:00 — Codex

- Added guest profiles, XP and achievements. The opt-in local Firebase pilot supports verified test email, simulated web providers, ID-based friends, invitations, Chess with server-validated moves, save recovery, conflicts and deletion. See `docs/ACCOUNT_PILOT.md`.
- Verified TypeScript, 317 tests, Expo web/iOS/Android exports, the emulator integration test and two-session Chrome play through checkmate. Also checked simulated social logins, Google linking, fresh-browser recovery and deletion. Live credentials, secure production storage, real-device testing and store disclosures remain open. Next, playtest the local pilot with disposable accounts.

### 2026-12-18T23:20:20-05:00 — Codex

- Board player labels match piece colors. Joker waits for human pair selection on the deal and after matching draws. Drag or tap Discard to send pairs face up to scattered positions.
- Verified TypeScript, 315 tests including full manual local games, web export and Chrome checks of five board games and Joker at 844×390 and 568×320. Next, check pair drags on physical phones.

### 2026-12-18T22:51:08-05:00 — Codex

- All fourteen games share the Snakes & Ladders setup layout through `src/components/GameSetup.tsx`. Flash and In Between use a seat-count dropdown. Removed the separate landing button from Snakes & Ladders.
- Verified TypeScript, 312 tests and web, iOS and Android exports. Chrome checks covered solo and local starts across all games, a manual token tap and invalid In Between boot recovery. Next, check setup scrolling and drag comfort on physical phones.

### 2026-12-18T22:41:46-05:00 — Codex

- Kitti groups land directly on the table and fly to the winning seat’s stack. Removed routine hand reveal prompts from all nine card games, including shared-device play. Flash peeks, private side shows and Marriage’s Tiplu peek remain separate.
- Verified TypeScript, 312 tests, web and both native exports, all nine local openings and a full solo Kitti deal in Chrome. Next, check Kitti drops and immediate local handoffs on physical phones.

### 2026-12-18T22:34:16-05:00 — Codex

- Snakes & Ladders has separate setup, nine fixed layouts (100/250/500 × Easy/Medium/Hard), three SVG board themes, Ludo pieces, tappable seats and automatic turn tracking. Hard keeps moving heads. The app now depends on react-native-svg.
- Verified TypeScript, 312 tests including seeded races on all nine layouts, and Expo exports for web, Android and iOS. Chrome checks covered all three lengths, small landscape and portrait layouts, dice throws, automatic scrolling after a manual pan and a token drag. Next, check touch and scrolling on physical devices.

### 2026-12-18T22:19:39-05:00 — Codex

- Ludo and Snakes & Ladders share an instant Roll button and repeating Auto rolls. Manual cup throws keep their physics. Token selection and Auto-move are independent of rolling.
- Verified TypeScript, 312 tests, web and both native exports. Chrome checks covered one roll, repeated rolls, stopping Auto and shaking both cups. Next, test control spacing and touch on phones.

### 2026-12-18T22:14:21-05:00 — Codex

- All fourteen games use `useGameMenu` for Back and Settings. Quitting active play requires Yes. The menu pauses new computer turns and replaces in-play exit controls. Ludo token options and the Kitti and In Between pot splits are in Settings.
- Verified TypeScript, 312 tests and Expo exports for web, Android and iOS. Chrome touch checks covered Back, No and Settings → Quit game → Yes in all fourteen games, plus Ludo token positions and browser Back from a menu launch. Next, check native hardware Back and swipe navigation on phones.

### 2026-12-18T22:03:21-05:00 — Codex

- Replaced the Ludo and Snakes turn banners with seat highlights, a numeric roll and Auto. The die tumbles in the cup until release and carries its pose and pip layout into flight. Auto rolls for human seats and leaves piece selection and Snakes Auto-move unchanged.
- Verified TypeScript, 312 tests, web and both native exports. Chrome checks covered holding through a pause, release, manual moves, automatic rolling and switching it off. Next, check grip and readability on physical phones.

### 2026-12-18T21:54:07-05:00 — Codex

- Added tap and shake rolls to Ludo and Snakes & Ladders. A pause or lift releases the die. Speed and direction drive the tumble, wall rebounds and settling while each game keeps its original random draw.
- Verified TypeScript, 310 tests and web, iOS and Android exports. Chrome checks covered pause and lift, emulated touch and cancellation, landscape tap, reduced motion and Hard manual play. Next, check the release delay and haptics on physical phones.

### 2026-12-18T21:39:15-05:00 — Codex

- Raised the shared landscape card hand onto the lower rail. Call Break and 29 now place cards by relative seat directly on the theme and collect each trick into a face-down stack at the winner.
- Verified TypeScript, 306 tests and web, Android and iOS exports. Played Call Break through collection in Chrome and checked 568×320, 844×390 and 1280×680. Next, verify physical phone drags and 29 handoffs.

### 2026-12-18T21:31:11-05:00 — Codex

- Ludo setup saves Original, Palace or Slate and Round, Crown, Pawn or Dharahara independently. Removed visible token codes while retaining stack counts and accessibility labels.
- Verified TypeScript, 306 tests, web and native exports, phone-sized Chrome setup persistence, four- and six-player layouts and dice taps. Next, check piece visibility and dragging on physical phones.

### 2026-12-18T21:15:08-05:00 — Codex

- Set portrait orientation on phone board-game routes, retained landscape menus and card games, and allowed both orientations on tablet boards. Reduced portrait Ludo margins and moved the live Snakes & Ladders viewport above turn controls.
- Verified TypeScript, 306 tests and web, Android and iOS exports. Chrome checks covered five boards at 390×844 and 320×568 and both dice controls. Next, verify native rotation and return navigation on physical phones.

### 2026-12-18T20:52:34-05:00 — Codex

- Added manual maal cuts in Marriage. The first qualifying human picks one face-down stock card and privately sees the Tiplu. Computers still cut automatically.
- Verified TypeScript, 306 tests and Expo exports for web, Android and iOS. Chrome checked a five-seat cut, picking card 28 of 50 and returning to the matching Tiplu badge. Next, check stock scrolling on physical phones.

### 2026-12-18T19:02:23-05:00 — Codex

- Added three daily and three weekly quests with automatic play cash rewards. The latest saved daily counts seed the first week. Quest earnings remain available after each reset.
- Verified TypeScript, 305 tests and web, Android and iOS exports. Chrome checks covered five chess completions, daily and weekly payouts, switching tabs and a saved reward on reload. Next, review reward amounts against skin prices and check phone readability.

### 2026-12-18T16:54:43-05:00 — Codex

- Added the home wallet, Shop and currency shortcuts. One local profile starts with 10,000 coins and 20 cash. Card backs and chessboards can be bought with play currency and re-equipped for free. All existing tables stay free. Dollar packs are previews only.
- Verified TypeScript, 302 tests and Expo exports for web, iOS and Android. Chrome checks covered both pack menus, cancellation, spending, insufficient cash, reload, re-equipping, Flash, Chess, free tables and Quests. Next, review provisional prices and check shop controls on physical phones.

### 2026-12-18T16:35:31-05:00 — Codex

- Enlarged card-table actions and moved opposing seats toward the rails across nine games while retaining portrait sizes. Flash and In Between share a wager slider, numeric entry and shortcuts. Marriage shows labels where space allows.
- Verified TypeScript, 299 tests and Expo exports for web, Android and iOS. Chrome checks covered all nine games at 568×320 and 844×390, five-seat Marriage, Flash raises, calls and shows, and a 17-seat In Between chip drag. Next, check slider feel and seat spacing on physical phones.

### 2026-12-18T16:16:31-05:00 — Codex

- Added nine card tables with illustrated previews in Settings and card-game Shops. The device saves the table independently of the background, dealer and card size. See docs/VISUAL_ASSETS.md for the offline renderer. Improved pair and trick count contrast over illuminated rails.
- Verified TypeScript, 299 tests and Expo exports for web, iOS and Android. Chrome checks covered all nine games at 568×320, changing the table after drawing in Marriage, portrait Kitti, saved choices and fallback to Maple. Next, check rail and dealer alignment on physical phones.

### 2026-12-18T08:23:02-05:00 — Codex

- Added a stadium catalog, illustrated game menus, device stats, daily quests and Violet’s two comic dealer poses. Solo Marriage supports preparing and returning opening groups during computer turns. Skins and purchases remain out of scope.
- Verified TypeScript, 299 tests and Expo exports for web, Android and iOS. Chrome checks covered all fourteen menus, a local chess win advancing quests, a Faras loss recorded once across results and reload, and grouping and returning cards during a five-seat Marriage computer turn. Next, check touch targets and dealer scale on physical phones.

### 2026-12-16T23:48:48-05:00 — Codex

- Added twelve comic portraits and two selectable dealers with resting and dealing poses. Archived the six previous portraits in `assets/avatars/not-used/portraits/`. All nine card games deal on the live table. Marriage groups fly to individual stacks at the owning seat, including private edits during computer play.
- Verified TypeScript, 296 tests and Expo exports for web, Android and iOS. Browser checks covered all nine tables at 568×320, dealer persistence, five-seat Marriage including simultaneous group transfers, a 17-seat Faras deal, both 29 deals, portrait Kitti and 844×390 Marriage. Next, check motion timing and stack spacing on physical phones.

### 2026-12-16T23:07:58-05:00 — Codex

- Added a saved Small, Medium, or Large card size with Settings previews across the nine card games. Cards show the rank in both corners. Six new Nepali-inspired portraits preserve the four existing avatar IDs. See `docs/VISUAL_ASSETS.md` for the prompt.
- Verified TypeScript, 295 tests, Expo exports for web, iOS and Android, and browser play at 568×320 across all nine tables. Checked saved preferences on reload, all three sizes in one Marriage round, Marriage at 844×390, and Kitti grouping on Small. Next, check readability and touch comfort on a physical phone.

### 2026-12-12T17:37:18-05:00 — Codex

- Solo Joker prepares the next human turn automatically and keeps the human hand visible during computer play. Draws land in the hand from the next active seat’s avatar and face-down cards. Opening and in-play pairs fly together face up to the discard pile, where the latest pair stays visible.
- Verified TypeScript, 295 tests, and Expo exports for web, iOS, and Android. Browser checks at 568×320 covered tap and emulated-touch draws, a match appearing in hand and landing face up as a pair, the next solo turn, and private local handoffs. A wider browser check confirmed reordering and random draw. Physical-phone testing remains open.

### 2026-12-12T16:37:17-05:00 — Codex

- Put Call Break calls and 29 bidding and trump selection on the felt. Call Break also has an optional Calls summary. Faras and In Between put wagers on the felt, Dhumbal and Jutpatti put declarations beside the piles, and on-table handoff prompts preserve private hands. Optional controls open in a centered panel.
- Verified TypeScript, 295 tests, and Expo exports for web, iOS, and Android. Browser checks covered all nine card tables at 568×320, a full local Call Break deal through the next auction, the eight-button row at 844×390, and chip drags at 17-player Faras and In Between tables. Physical-phone verification remains open.

### 2026-12-12T16:21:01-05:00 — Codex

- Faras flips individual cards. The first peek activates seen stakes, and hand rank stays hidden until all three cards are face up. Side shows compare the requester and previous seen bettor privately after consent, then advance the turn.
- Verified TypeScript, 295 tests, and Expo exports for web, iOS, and Android. Browser checks at 568×320 covered one, two, and three peeks, the seen wager, both side-show responses, private handoffs, and continued betting. Physical-phone touch testing remains open.

### 2026-12-12T14:54:51-05:00 — Codex

- Kitti groups stay in the private hand and re-rank A to C as players build or undo their split. After committing, players drag or tap the highlighted group to play it on the live felt. Opponents play in seat order, and the first card and starting seat rotate one seat left each deal.
- Verified TypeScript, 292 tests, and Expo exports for web, iOS, and Android. Played full solo and local deals at 568×320, including live re-ranking, undo, mouse and emulated-touch group drops, private handoffs, settlement, and the next deal’s starter. Physical-phone touch testing remains open.

### 2026-12-10T14:32:01-05:00 — Codex

- Fast-forwarded this checkout to the avatar commit `51e1cae`. Reconciled the saved local edits with the new avatar provider, larger seat portraits, compact controls, and Dubli finish. Local edits are unstaged. The pre-pull stash is retained as a backup.
- Verified matching local and remote branch tips, no unresolved conflicts, TypeScript, 290 tests, and Expo web export. Browser play verified avatar persistence, Marriage’s portrait and Dubli control, Ludo’s portrait, and the Snakes & Ladders portrait and roll button at 568×320. Physical phone verification remains open.

### 2026-12-09T22:00:20+05:45 — Codex

- Pulled the latest main branch and resolved conflicts so the avatar feature works with the newer result overlays and larger Marriage seats. Kept the existing local Expo config edits out of the avatar commit.
- Verified strict TypeScript, 288 tests, and the Expo web export after the pull. Physical-phone portrait sizing remains open. Next, inspect the selected portraits during play on iOS and Android.

### 2026-12-08T22:32:30-05:00 — Codex

- Changed Marriage’s See maal icon to M and kept the Dubli diamond visible in both toggle states. Laying down the eighth pair on your turn now animates the pair and settles the round immediately. Loose cards stay in the hand for maal scoring.
- Verified TypeScript, 290 tests, and the Expo web export. Browser play at 568×320 checked the icons, Show pairs before drawing, and drops on the felt and Groups button after drawing. Each route showed the Dubli payout with the original discard still on the table. Physical phone verification remains open.

### 2026-12-07T09:53:23+05:45 — Codex

- Added four original Nepali-inspired portrait avatars as layered, Inkscape-editable SVGs with matching app PNGs. Settings equips one per numbered seat and stores choices locally. Card-table seats, Ludo seats, and the other board games' turn panels display the selected portrait.
- Verified strict TypeScript, all 276 tests, and the Expo web export. Browser checks covered the settings layout, equipping an avatar, persistence after reload, and changing seats. Physical-phone appearance and touch checks remain open. Next, try the portraits at actual seat size on iOS and Android.

### 2026-12-06T20:07:40-05:00 — Codex

- Increased landscape card faces, seat icons, labels, and rail actions across the nine card games. Marriage cards extend above the rail, and the stock stays centered in the playable felt clear of the hand. Call Break still fits 13 separately tappable cards. Increased board labels, player markers, and counts in the five board games.
- Verified strict TypeScript, 288 tests, and Expo exports for web, iOS, and Android. Checked all card tables at 568×320 and 844×390, all five boards at 568×320, Marriage touch draws and throws, Call Break drag to play, Flash wager drag, Kitti grouping, and the Snakes & Ladders roll control. Physical iPhone playtesting remains open.

### 2026-12-06T19:28:03-05:00 — Codex

- Enlarged the landscape Marriage hand and felt cards and returned the stock to the middle of the felt. The dealer stays in the top recess. Throws aimed over the stock land beside it.
- Centered hands and widened the other eight card tables to the same landscape frame. Common actions flank the hand and detailed choices open from the rail. Flash puts Look and Fold on the left and the wager on the right. Kitti keeps staged groups on the felt and Group or Commit on the right.
- Verified 288 tests, TypeScript, and Expo exports for web, iOS, and Android. Browser checks at 568×320 covered all nine tables, Marriage touch draws and discards, Flash wager editing and chip drag, Kitti grouping and commit, Call Break and 29 through complete deals, and turn or reveal controls in the other games. Physical iPhone playtesting remains open.

### 2026-12-06T19:04:10-05:00 — Codex

- Added an original recessed dealer seat, a wider maple hand rest, and smaller green felt to all nine landscape card tables. Player badges sit along the outside edge. Shared live navigation uses floating icons, and the phone layouts keep the trick, draw, and wager targets accessible.
- Verified 288 tests, TypeScript, and Expo exports for web, iOS, and Android. Checked all nine tables at 568×320, a 17-player Flash chip drop, Marriage touch gestures, Call Break and 29 through finished deals, and Dhumbal, Jutpatti, and Joker reveal overlays. Physical iPhone playtesting remains open.

### 2026-12-06T18:37:47-05:00 — Codex

- Expanded live landscape Marriage to nearly the full safe area. Replaced the navigation header and action banner with icon controls, put the compact hand on the felt, and moved the stock to the top-center dealer seat. Keep the tablet and phone landscape view usable with notches and gesture areas.
- Verified 288 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Landscape browser checks at 844×390 and 568×320 covered 21 cards, stock and discard drag draws, reordering after a draw, felt drops, group drops onto the felt and Groups icon, Spread/Fold, settings, and a Dubli declaration through the winner overlay and next round. Physical iPhone verification remains open.

### 2026-12-06T17:57:32-05:00 — Codex

- Put Marriage opponents at the corners with a virtual dealer marker centered above the stock, larger versions of the current player icons, and live play-money balances. The viewer stays beside the hand. Automatic throws follow the corner seats through local handoffs.
- Verified TypeScript, 288 tests, and Expo exports for web, iOS, and Android. Browser play checked five-seat landscape layouts, Marriage Dubli settlement and updated balances at 568×320, full Call Break and 29 deals, and Dhumbal, Jutpatti, and Joker reveals and results. Prior browser checks covered Flash, Kitti, and In Between. Physical-phone playtesting remains open.

### 2026-12-06T17:39:07-05:00 — Codex

- Added in-place game results and an original star celebration for all fourteen games. Marriage finishes the declaring discard before the celebration. Showdowns and winning ledgers stay over the existing table or board, and players can dismiss and reopen the results.
- Verified strict TypeScript, 287 tests, and Expo exports for web, iOS, and Android. Browser play checked Marriage declaration, Flash fold and paid showdown, Kitti round and final ledger, In Between early settlement, and Chess checkmate with and without Reduce Motion. Next, check overlay scrolling and animation timing on a physical phone.

### 2026-12-05T22:21:19-05:00 — Codex

- Made the existing five-point-per-opponent Dubli bonus visible in the winner summary and exposed signed settlement components on each ledger row. The reported four-seat payout stays +54 points, including 15 Dubli points.
- Verified 287 tests and TypeScript. Browser play at 568×320 completed a Dubli round and checked the bonus and both players' ledger entries. Physical-phone checks remain open.

### 2026-12-05T22:16:42-05:00 — Codex

- Added Opening Marriage scoring for the natural same-suit trio centered on Tiplu in one pure sequence shown before the player sees maal. A single opening Marriage scores 15 and a regular Marriage scores 10. Live scoring and settlement use the same breakdown, including the documented double and mixed values.
- Verified 286 tests and TypeScript. A deterministic browser hand showed 15 maal for an opening 7♣–8♣–9♣ with 8♣ as Tiplu. Physical-phone checks remain open.

### 2026-12-05T22:10:44-05:00 — Codex

- Marriage accepts all seven selected Dubli pairs in one felt drop or through Show pairs. The whole selection validates before any card moves. An incomplete selection stays in the hand. Seven exact pairs remain face-up on the table and enable the existing first-turn or post-discard maal reveal.
- Verified 282 tests and TypeScript. Browser play checked the seven-pair drop after drawing, the Show pairs button at 568×320, rejection without discarding, and the Tiplu reveal. Physical-phone gesture testing remains open.

### 2026-12-05T21:29:54-05:00 — Codex

- Marriage now reveals maal before discarding on a player's first turn, or after the qualifying discard on later turns. Local mode privately shows the Tiplu before passing the phone. Shown opening groups stay face-up by their seats. The first recipient and starter rotate left after each round.
- Centered the stock and deal animation. The full felt accepts a throw. Double taps and computer discards use varied landings near the next player.
- Added editable Dubli with seven exact pairs to qualify and eight to declare, returned cards when switching routes, and applied Pagat's five-point Dubli bonus. Verified 281 tests, TypeScript, and Expo exports for web, iOS, and Android. Browser play checked full-felt mouse and touch throws, including 568×320, early maal, late private maal and public groups, an eight-pair win, and both local and solo starter rotation. Physical-phone checks remain open.

### 2026-12-01T22:41:41-05:00 — Codex

- Marriage now allows four-card same-rank final groups with distinct suits, including the owner's three sevens plus a maal joker example. The four-card trial is a house rule. Tested declaration from both 4+4+3 and 4+3+3 openings.
- Solo players can reorder their hand and edit, undo, or redo private final groups while computers play. Pending bot moves preserve those edits and the open tray. Verified 276 tests, TypeScript, and Expo exports for web, iOS, and Android. Browser play checked a drag reorder, an edit during a bot draw animation, undo and redo, the subsequent declaration, and the local handoff at 568×320. Physical-phone checks remain open.

### 2026-12-01T19:10:02-05:00 — Codex

- Marriage can use a card from either draw pile in an opening group and reveal maal before ending the same turn. Both the Group button and the felt drop accept the draw. Computers follow the same timing.
- Marriage shuffles the older discards back into stock once it runs out. The newest discard stays face-up, and the Tiplu stays reserved at the bottom of stock.
- Verified 272 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser play covered grouping after a draw from either pile, revealing maal on the same turn, and drawing from the refilled stock after a five-player table used all 50 stock cards. Physical-phone checks remain open.

### 2026-11-30T23:12:24-05:00 — Codex

- Added 29 with local four-seat partnerships and solo Easy, Medium, or Hard opponents. The Nepali Games preset has two-stage dealing, a private trump, an optional reveal, the king-and-queen adjustment, and team scoring to ±6. The new table shares Call Break’s tap, drag, and trick collection UI.
- Verified 265 tests, strict TypeScript, and Expo exports for web, iOS, and Android. At 568×320, browser play covered a full local deal, private handoffs, trump visibility, touch drag, settlement, the following deal, and a solo Hard auction. Next, verify the controls and privacy on physical phones.

### 2026-11-30T22:46:40-05:00 — Codex

- Added Chess with two local players, White or Black against three offline computer levels, tap and drag, legal move highlights, a move list, and promotion choices. The chess.js validator and Gamepal search share the untimed preset in `docs/CHESS_RULESET.md`. Added the catalog tile and license notice.
- Verified 258 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser play covered phone-sized mouse and touch drags, invalid drops, board flipping, checkmate, rematch, all levels, and underpromotion. Next, try dragging and Hard opponent response time on a physical phone.

### 2026-11-30T20:57:52-05:00 — Codex

- Made the revealed Tiplu visible beside the private Marriage hand and its maal total in landscape, Spread, and portrait. The badge follows the viewer's reveal state through pass-and-play handoffs.
- Verified 245 tests, TypeScript, and Expo exports for web, iOS, and Android. Browser play checked the badge with Groups open and closed, after a draw, and through a private handoff to a player who has yet to qualify. Physical-phone testing remains open.

### 2026-11-30T14:02:29-05:00 — Codex

- Made Call Break's 13-card hand fit one or two rows in landscape with separate 44-by-48-point touch targets. Tap, drag-to-play, and drag-to-reorder still work across rows. Added Marriage's private Spread and Fold controls, visible rank and suit marks in the folded hand, and a compact dock with Groups and Declare on the right.
- Verified 245 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser play covered all 13 Call Break targets at 568×320 and 780×390, touch reordering and edge taps, and all 21 Marriage cards at 568×320 through reordering, grouping, and declaration. Also verified Marriage and Kitti undo and redo. Next, check both hands on physical phones with landscape safe-area insets.

### 2026-11-30T12:47:44-05:00 — Codex

- Added one-step Redo beside Undo in Marriage and Kitti. Marriage restores final-group edits while preserving draws and private hand order. Kitti tracks staged additions, returns, and slot swaps. New edits replace redo. History ends at discard, declaration, commit, pack, or a fresh deal as applicable.
- Verified 241 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser play covered mouse and touch swaps, exact hand order, a Marriage draw between Undo and Redo, declaration, Kitti group returns, and private handoff after commit. Physical-phone testing remains open.

### 2026-11-30T11:15:50-05:00 — Codex

- Added one-step Marriage Undo for the latest successful final-group addition, move, swap, or return. It restores the old groups and loose hand order while preserving a draw made during the same turn. Undo clears after use, discard, declaration, and a new deal.
- Verified 239 tests, TypeScript, and Expo exports for web, iOS, and Android. Browser play checked swaps in both directions, a move between groups, whole-group return, rejected edits, Undo after a draw, and declaration after undoing a last-card swap. Physical-phone interaction checks remain open.

### 2026-11-30T10:33:04-05:00 — Codex

- Marriage now swaps in both directions. A final-group card dropped on a loose card uses the existing validated `swap-hand-final` action. Compatible loose cards highlight, and a successful swap exchanges slots. Open hand space still returns a card. Whole-group returns remain available.
- Verified 236 tests, TypeScript, and Expo exports for web, iOS, and Android. Browser checks covered mouse and touch reverse swaps, a raised selected card, exact slots, rejected swaps, open-space and whole-group returns, the original swap direction, and declaration after a last-card swap. Physical-phone drag testing remains open.

### 2026-11-30T10:28:03-05:00 — Codex

- Marriage now swaps a loose card with a final-group card when dropped directly on it. Valid targets highlight. The exchange validates the finished group and returns the outgoing card to the incoming card’s hand slot. Open group space still adds a card. The last loose card can swap after a draw and the returned card can declare.
- Verified 236 tests, TypeScript, and Expo exports for web, iOS, and Android. Browser play covered mouse and touch swaps, hand order, rejected swaps, group extension, a last-card swap and declaration, and the existing group-to-group gestures. Physical-phone drag testing remains open.

### 2026-11-30T10:16:18-05:00 — Codex

- Marriage now swaps cards when one is dropped onto another card in a different final group. Both groups validate together, with no state change on a rejected swap. Compatible cards highlight. A drop on open group space still moves one card.
- Verified 234 tests, TypeScript, and Expo exports for web, iOS, and Android. Browser play covered mouse and touch swaps, overlapping destination cards, invalid source and destination groups, same-group cancellation, one-way moves, and declaration. Physical-phone drag checks remain open.

### 2026-11-30T10:10:32-05:00 — Codex

- Marriage now allows a card to drag directly from one final group to another. The engine validates both resulting groups and updates them together. Incompatible drops leave the original groups intact. Compatible targets highlight, and the loose hand and draw state carry through.
- Verified 231 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser play covered a mouse move before drawing, a touch move after drawing, invalid source and destination groups, a same-group drop, and a valid declaration after editing. Physical-phone drag checks remain open.

### 2026-11-30T09:13:01-05:00 — Codex

- Marriage accepts a drag from the Return group control into the highlighted loose hand. The drop removes the final group through the existing action and inserts its cards together at the drop position. Outside drops cancel. Single-card edits and tapping Return group remain available.
- Verified 228 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser checks covered mouse and touch returns before and after a draw, an empty hand, cancellation, ordering, the Return group button, single-card edits, rebuilding, and declaration. Physical-phone gesture testing remains open.

### 2026-11-30T08:43:43-05:00 — Codex

- Marriage now declares from a drag of the last loose card onto the highlighted discard felt. The drop selects the landing spot and uses the same validated win and settlement as double-tap and Declare. An off-felt drop leaves the card in hand.
- Verified 228 tests, TypeScript, and Expo exports for web, iOS, and Android. Four complete browser rounds covered mouse and emulated-touch declarations, off-felt cancellation, the chosen landing position, double-tap, and Declare. Physical-phone testing remains open.

### 2026-11-30T08:38:58-05:00 — Codex

- Marriage now declares on a double-tap or double-click of the last loose card when the hand is ready. The card goes to the center and uses the existing declaration and settlement. The Declare button still works. Drop selected cards on the felt to animate a valid opening or final group into the private Groups pile without opening the tray.
- Verified 228 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Two complete 568×320 browser rounds covered mouse and touch grouping, invalid-group rejection, a completing draw, double-tap declaration, and the Declare button. Physical-phone timing and animation checks remain open.

### 2026-11-29T21:23:22-05:00 — Codex

- Added same-card double-tap and double-click discards after drawing in Marriage, Dhumbal, and Jutpatti. Marriage animates the throw to the center and keeps declaration on its own control. The shared gesture uses `useCardDoubleTap` for turn-scoped tracking. Single taps still select, and drag and button discards remain available.
- Verified 227 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser checks covered mouse and emulated touch in all three games, selection before drawing, alternating taps, the Marriage center landing, keyboard and button discards, and a drag to the discard pile. Physical-phone tap timing remains open.

### 2026-11-29T21:17:04-05:00 — Codex

- Added a Call Break Points by deal table with signed scores for deals 1–5 and each player’s match total. The final screen keeps the calls, tricks, and optional chip calculation above it. Completed deal results supply the running totals and reset when a new match starts.
- Verified 227 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser play matched all 20 scorecard cells against individual deal summaries, checked sums and chip calculations, and verified the 320px layout and a fresh points-only rematch. Physical-phone layout checks remain open.

### 2026-11-29T21:08:34-05:00 — Codex

- Added the Call Break chip calculation to the final score table. The caption shows the table average and rate. Each row shows its signed point difference multiplied by the rate beside the existing net chip result. The engine returns the average and row breakdown from the same settlement calculation.
- Verified 227 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser play checked all four rows of a five-deal match at 0.25 chips per point, table readability at 320px, no early settlement, and a points-only rematch. Physical-phone layout and touch checks remain open.

### 2026-11-29T20:58:17-05:00 — Codex

- Added optional Call Break play chips per point at setup. The match uses its starting rate and settles against the four-player average after deal five. The final score table shows signed net chips. The default 0 rate is points-only. See the source and formula in `docs/CALL_BREAK_RULESET.md`.
- Verified 227 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Complete browser matches covered invalid input, a 10-chip rate, a points-only rematch, and a zero-sum settlement visible at 320px. Next, check setup and final table on physical phones.

### 2026-11-29T20:51:12-05:00 — Codex

- Kitti now sorts submitted groups strongest to weakest with the selected run preset. Players choose the same three groups of three. Drag-to-swap, drag-to-return, and Undo remain available before committing. Tied groups follow draft slot order.
- Verified 225 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser play verified the submitted order in solo and local showdowns with both run presets, and tied groups after a swap, Undo, and restaging. Physical-phone drag testing remains open.

### 2026-11-29T20:47:41-05:00 — Codex

- Fit all three staged Kitti groups in a compact row. Mouse and touch drags swap occupied slots or return a group to the hand. Keyboard and screen-reader actions swap neighboring groups. Undo still follows staging order, and commit validates strongest to weakest.
- Verified all 225 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser checks covered the 568×320 touch and mouse swaps, canceled drops, Undo after a swap, order validation, private handoffs, and drag-to-stage through a five-seat solo showdown. Next, check group drag and readability on physical phones.

### 2026-11-29T20:37:56-05:00 — Codex

- Added Kitti drag-to-return for any staged three-card group, including when the hand is empty. A valid drop frees that group’s original numbered slot and restores all three cards to the hand. Other groups keep their slots. Undo last group follows staging order, and the split still validates strongest to weakest at commit.
- Verified 225 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser checks covered mouse and touch-emulated returns, canceled drops, rebuilding groups 1 and 2, Undo after refilling a slot, and commit with a private handoff. Also verified the original drag-to-stage flow through a five-seat solo showdown. Physical-phone testing remains open.

### 2026-11-29T20:33:51-05:00 — Codex

- Added drag-to-draw from stock or the top discard in Dhumbal and Jutpatti. The private hand highlights during the drag. Stock stays face-down, an off-hand drop cancels, and an accepted draw uses the existing transfer animation. Pile taps and the Draw stock and Take top discard buttons are available.
- Verified 225 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser checks at 568×320 and 390×760 covered both games, face-down stock previews, exact top-discard draws, canceled drops, private handoffs, second-draw blocking, tap controls, hand reordering, and drag-to-discard. Physical-phone testing remains open.

### 2026-11-29T20:01:16-05:00 — Codex

- Added Marriage drag-to-draw from stock or the top discard through the existing draw action. The hand highlights during the drag, a drop outside the visible hand cancels, and a successful drop animates from the release point. Stock stays face-down until the draw reaches the hand. Tap draws and existing hand and group drags remain available.
- Verified 223 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser checks covered mouse stock and touch-emulated discard draws at 568×320, the exact discarded card and New marker, cancellation, pre-reveal and second-draw guards, tap draws, and the opening and final group workflow through declaration. Physical-phone testing remains open.

### 2026-11-29T19:49:15-05:00 — Codex

- Added touch glow and drag-to-move in Snakes & Ladders. A manual roll highlights its landing square. The board pans during a drag when the target is offscreen, and an invalid drop leaves the turn open. Valid drops, token taps, and the Move to square button resume the existing animation. Auto-move is selectable in setup and during a match. Computers move automatically.
- Verified 222 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser checks covered glow, wrong-drop retry, ladder climbs, snake slides, Hard-mode bites, the tap fallback, and switching on Auto-move during a pending roll. Verified touch-emulated panning and drag on a 1,000-square solo board, computer moves, and an exact-roll finish on portrait web. Physical-phone testing remains open.

### 2026-11-29T19:43:50-05:00 — Codex

- Added a glow and hand icon when the Carrom striker is held. Sliding keeps the original grab offset on the active baseline, and aim, pull-to-shoot, and Button controls remain available.
- Replaced the dotted guide with a white aim line and a first-contact ring. The first legal goti has a short initial-direction arrow. Added a pocket counter beside each seat for regular gotis the player sank and that are still pocketed. Team scoring remains by colour.
- Verified 222 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser checks covered bottom-baseline mouse and left-baseline touch-emulated movement, held cues, tap aim, a cushion-only guide, pull release and cancellation, and a real four-player shot updating the shooter’s pocket counter. Physical-phone testing remains open.

### 2026-11-29T19:34:29-05:00 — Codex

- Added Baghchal piece glow on contact. Drag a tiger or a movable goat onto a highlighted intersection, or drag a goat from the reserve while placing. Off-board and illegal drops leave the turn open. Tap placement, tap movement, and capture animation still run through the same validated move.
- Verified 221 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser checks covered reserve drag, illegal drops, tiger glow and jump captures, tap controls, a touch-emulated goat move after the twentieth placement, and a solo computer turn. Physical-phone testing remains open.

### 2026-11-29T19:20:26-05:00 — Codex

- Added press glow to Ludo pieces and drag-to-move after a roll. Touching a movable piece highlights its one legal landing square. A drop elsewhere cancels the drag. Tap-to-move and the numbered picker still work, and accepted drag moves use the engine’s existing step and capture playback.
- Verified 220 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser checks covered the classic and six-arm boards, mouse and touch-emulated drops, press glow, drag preview, neighboring-square and rotated-corner cancellation, tap movement, a drag capture with return to base and bonus roll, and solo computer turns. Physical-phone testing remains open.

### 2026-11-29T19:13:26-05:00 — Codex

- Added an In Between wager chip beside the active posts. Dropping it onto the highlighted pot submits the entered whole-chip amount through the existing wager action and starts the third-card reveal. Off-pot drops cancel. The chip is disabled for invalid amounts and absent on forced passes. Bet & reveal, Bet the pot, Pass, and post reordering remain available.
- Verified 219 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser checks at 568×320 and 390×760 covered mouse and touch-emulated drops, rejected wagers, off-pot cancellation, post reordering, a double-post loss, a full-pot win and refill, the tap controls, forced passes, handoff, and a solo computer payout. Physical-phone testing remains open.

### 2026-11-29T18:52:19-05:00 — Codex

- Added a Flash chip beside the active hand carrying the current bet amount. The pot highlights during a drag. A drop on it uses the existing validated bet action and animates chips from the release point. Off-pot drops cancel, and invalid amounts disable the chip. Put chips in, Min, Max, and the other tap controls remain available. When the minimum falls between whole chips, the default amount and Min select the next whole chip.
- Verified 219 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser checks at 568×320 and 390×760 covered blind and seen wagers, whole-chip minimums, custom and invalid amounts, mouse and touch-emulated drops, off-pot cancellation, tap bets, private handoffs, paid showdown, and a solo computer wager. Reran Joker drag, scroll, tap, and random-draw checks after extracting the shared preview. Physical phones remain to be tested.

### 2026-11-29T18:39:12-05:00 — Codex

- Added Joker drag-to-draw from the next player’s face-down row onto the highlighted private hand. The preview stays face-down, and dropping on the hand selects the exact position and uses the existing draw and pair animation. A canceled drop leaves the turn active. Taps, Random shuffle & draw, and private hand reordering are still available.
- Verified 219 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser checks at 568×320 and 390×760 covered mouse and touch-emulated draws, exact-card selection, face-down preview, canceled drops, horizontal scrolling to the thirteenth card, reordering, tap and random draws, pair discards, private handoffs, and a solo computer turn cycle. Physical phones remain to be tested.

### 2026-11-29T18:34:46-05:00 — Codex

- Added a numbered drop area on the Kitti felt. Select exactly three cards and drag any one of them to lift all three together and stage the next group. In-hand drops rearrange only the grabbed card and preserve the selection. Add as group, Undo, and strongest-first split validation still use the existing flow.
- Verified 219 tests, strict TypeScript, and Expo exports for web, iOS and Android. Browser checks covered the three-card preview, mouse and touch-emulated drops, incomplete and unselected drops, in-hand reordering, tap grouping, and Undo. Also checked 390×760 local handoffs and a five-seat solo deal through showdown at 568×320. Physical-phone testing remains open.

### 2026-11-29T18:30:30-05:00 — Codex

- Added drag-to-discard after drawing in Dhumbal and Jutpatti. The discard pile highlights during the gesture, including when empty, and the card animates from the release point through the existing discard flow. In-hand drops reorder the fan. Tap selection, Dhumbal's same-rank sets, and both declaration controls remain available.
- Verified 219 tests, strict TypeScript, and Expo exports for web, iOS and Android. Browser checks at 568×320 and 390×760 covered mouse and touch-emulated drops, hand reordering, canceled stock and pre-draw drops, an empty discard pile, tap discards, private handoffs, and solo turns in both games. Physical-phone testing remains open.

### 2026-11-29T18:20:54-05:00 — Codex

- Enabled drag-to-play in Call Break. During a legal drag the trick felt highlights, and a successful drop plays through the same validated action as a tap. The card flies from the release point into the next trick slot. Drops inside the hand still rearrange the fan, including cards that cannot be played.
- Verified 217 tests, strict TypeScript, and Expo exports for web, iOS and Android. At 568×320, browser checks covered mouse and touch-emulated drops, tap-to-play, 13 visible cards, hand reordering, illegal and outside drops, and private handoffs. Played a full deal, dragged the last card from each hand, and confirmed the score table. Next, playtest drag and release on physical iOS and Android phones.

### 2026-11-29T18:14:25-05:00 — Codex

- Added direct drag-to-reorder to all seven fanned card tables. The card lifts and follows the pointer within the fan, keeping its original slot until the drop. Dropping outside the hand cancels the move.
- Call Break keeps all 13 cards visible and uses a tap to play a legal card. Unplayable cards can still be moved. Removed the two-tap arrange mode and kept suit sorting, Alt+arrow moves and screen-reader reorder actions. Existing taps still select cards in Kitti, Dhumbal, Jutpatti and Joker.
- Verified 216 tests, TypeScript and Expo exports for web, iOS and Android. Browser play covered drag and normal actions in all seven updated games at 568×320, as well as Call Break touch emulation, keyboard moves, canceled drops, private handoff and the Marriage group workflow. Next: test the gesture on physical phones.

### 2026-11-29T18:06:33-05:00 — Codex

- Replaced the scrolling private hands in the seven other card games with adaptive card fans. In landscape the hand spans both columns, and the rank and suit sit on the exposed left edge. The avatar and Call Break trick pile stay beside the hand.
- Verified all 13 Call Break ranks and suits at 568×320 and 667×375 landscape and 320px and 390px portrait. Browser checks covered touch-emulated swaps, playing a trick, the 12-card hand after play, and private handoff. Checked all seven updated games and verified 214 tests, TypeScript, and Expo exports for web, iOS, and Android. Physical phone touch remains open.

### 2026-11-29T18:00:02-05:00 — Codex

- Extended Marriage's landscape seating to Flash, Call Break, Kitti, Joker, In Between, Dhumbal, and Jutpatti. The viewer's avatar sits beside the scrollable bottom hand. Large tables keep the side seats fixed and scroll the opposite row.
- Kept private handoffs and solo seat orientation. Call Break's captured tricks fly to its player piles, and In Between deals the viewer's two posts beside their avatar while the third card flips on the felt.
- Verified 214 tests, TypeScript, and Expo exports for web, iOS, and Android. Browser play covered all seven updated games, 568×320 and 780×390 landscape, Call Break on portrait web, Kitti solo, both 17-player rails, and the Marriage Groups tray. Next: verify scrolling and spacing on physical phones.

### 2026-11-29T17:50:02-05:00 — Codex

- Seated Marriage opponents on both sides of the landscape felt, with one or two additional opponents across. Two-player matches seat the sole opponent across. The current viewer’s avatar sits beside their cards.
- Measured the bottom card fan after reserving space for the avatar so all cards fit on smaller screens. Local pass-and-play rotates the seats around the next viewer and hides the hand during the pass.
- Verified 214 tests, TypeScript, and Expo exports for web, iOS, and Android. Browser checks covered 2–5 players, 568×320 and 780×390 landscape, draw and throw, the Groups tray, private handoff, a five-player solo turn cycle, and the portrait fallback. Next: verify the layout on physical phones.

### 2026-11-29T17:37:01-05:00 — Codex

- Set native Gamepal to landscape, with full-screen orientation support on iPad and safe-area spacing around the game content. Web retains a portrait layout for narrow viewports.
- Expanded the green tables in all eight card games, using a full-width table and a bottom card fan in Marriage. Ludo, Baghchal, Carrom and Snakes & Ladders place the board beside turn controls.
- Added a collapsible Marriage Groups tray that keeps the hand reachable. It shows the player's Tiplu and opening or final groups. Drag single cards between the tray and hand, or drop a selected stack onto the Groups tab or final tray to group it. The tray closes at private handoff.
- Verified the generated native orientation settings, 214 tests, TypeScript and Expo exports for web, iOS and Android. Landscape browser checks covered all twelve games, the 568×320 Marriage layout, touch-emulated grouping through declaration, five Marriage seats and the 17-seat Flash rail. Next: verify orientation and gesture feel on physical phones.

### 2026-11-29T17:24:11-05:00 — Codex

- Reframed Ludo for portrait play. The classic board pairs each player avatar with its yard. The six-arm layout fits up to six seats in two rows. Seats show home counts and highlight the current turn.
- Moved the tappable animated die and move prompt below the board. Kept direct token taps and put numbered moves and standings in expandable sections. Starting a match resets the setup scroll position.
- Verification covered 214 tests, TypeScript and Expo exports for web, iOS and Android. Portrait browser checks covered every player count, a five-player solo table at 320 pixels, direct and numbered moves, computer rolls, turn updates and exit locks. Native phone layout remains open.

### 2026-11-29T17:18:54-05:00 — Codex

- Updated both Ludo boards with square 2×2 yard grids and centered team-colour pieces with white labels.
- Enabled direct taps for legal pieces after a roll. A movable token appears at the front of a stack. Full-size buttons below the board let players choose any legal token.
- Verification covered 214 tests, TypeScript, and Expo exports for web, iOS, and Android. Phone-width browser checks covered both layouts, a touch-emulated tap on the six-arm board, stacked pieces, and input locking during exit confirmation. Physical-device taps and readability remain open.

### 2026-11-29T15:34:16-05:00 — Codex

- After seeing maal in Marriage, select cards and drag any of them into the final group panel to make a new group. The preview shows a stack and card count, and the panel accepts drops even before its first group. Dropping a stack over an existing group creates a separate group.
- Reused group validation and the final discard requirement. If a drop fails validation, the cards stay selected so the player can adjust them.
- Verified 213 tests, TypeScript, and Expo exports for web, iOS, and Android. Browser checks covered invalid selections, empty and occupied final group panels, same-turn declaration, and bundle edge scrolling with emulated touch at 320px. Next: check drag feel on physical phones.

### 2026-11-29T12:54:01-05:00 — Codex

- Replaced the Marriage arrange toggle and two-card swaps with drag insertion, keyboard nudges, and screen-reader move actions. Dragging near the edge scrolls the hand or the final-group strip.
- A card can drop directly into an existing final group or return to a chosen position in the loose hand. Adding a card revalidates the group and preserves a loose discard after drawing. Dragging to the felt still discards.
- Verified 213 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser play covered drag and keyboard reordering, an invalid drop, extending and editing with the drawn card, same-turn declaration, drag-to-discard, horizontal edge scrolling, and touch-emulated vertical edge scrolling at 320px. Next: check drag feel on physical phones.

### 2026-11-29T12:35:12-05:00 — Codex

- Enabled final grouping after a draw in Marriage. A completing stock or discard draw can enter a valid group and lead to a declaration on that turn. Final group edits remain private.
- Kept opening qualification before the draw and reserved one loose card for the last discard. Computers use the same timing to group a completing draw.
- Verified 209 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser rounds at 390px and 320px covered both draw sources, editing after drawing, reserving one loose card, and declaring on the same turn. Next: check the post-draw grouping controls on physical phones.

### 2026-11-29T12:31:59-05:00 — Codex

- Made Marriage final groups editable after seeing maal. Players can return a single card from a valid group or return the entire group to their hand. Removing a card that breaks the group returns every card in it. The return animates privately, including after a draw.
- Opening groups remain committed. Final groups can be built before drawing, and declaration still requires just one loose card after the draw. Maal and balances use the same settlement.
- Verified 205 tests, strict TypeScript, and Expo exports for web, iOS, and Android. A 390px browser round covered single and full returns, a broken group, edits after drawing, a private handoff, regrouping, and a winning declaration. Next: check the edit controls and return animations on physical phones.

### 2026-11-29T12:19:35-05:00 — Codex

- Polished Carrom’s striker pull and snap release. Live gotis interpolate between fixed Planck positions, with short trails at speed and brief marks at significant piece and cushion contacts.
- Captured gotis and strikers shrink and fade into the pocket. Scoring and turn changes wait for the last drop and use the exact settled physics state. The shot continues while visiting Settings.
- Verified 201 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Mobile-width browser checks covered direct pull, rack and cushion rebounds, two gotis dropping before scoring, a striker foul, and four-seat solo playback through Settings. Next: check touch and animation pacing on physical phones.

### 2026-11-29T12:12:33-05:00 — Codex

- Animated Jutpatti’s five-card deal, stock and public discard draws, and single-card discards in solo and local play. Both draw-and-discard games share the same motion and commit accepted actions once.
- Jut declarations flip only the winning hand in three groups. The engine returns the exact pairs, including same-rank matches and wilds. The reveal identifies the wild rank and the score screen keeps the pairs grouped.
- Verified 197 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Mobile-width browser play covered both draw piles, single-discard validation, a human wild-assisted win, a computer two-wild pair, exactly-once scoring when Settings interrupts a reveal, and Dhumbal’s shared reveal. Next: check animation pacing on physical phones.

### 2026-11-29T11:30:54-05:00 — Codex

- Animated the face-down five-card Dhumbal deal for each seat. Stock draws travel face down, public discard draws show the lifted card, and same-rank groups fly into the pile in engine order.
- A human or computer Dhumbal call flips every hand and shows its points before the score table. The throw-limit settlement uses the same reveal. Accepted moves and score changes commit once after playback or on navigation blur. Jutpatti retains its separate turn and declaration flow.
- Verified 194 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser play covered both draw piles, set discards, a caught caller, a computer declaration, dealer rotation, a six-seat reveal at 320px, exactly-once settlement after visiting Settings, and a Jutpatti declaration. Next: check touch and animation pacing on physical phones.

### 2026-11-29T11:08:58-05:00 — Codex

- Animated both In Between posts in order, followed by the third-card flip after a wager. On a win chips move from the pot to the active seat. On a loss they move into the pot, including double-post penalties. Passes consume no card and move no chips.
- Kept turn controls and the computer scheduler gated through playback. The transfer shows the exact wager change, then the game commits the ledger and any pot refill once. Opening Settings during playback preserves the accepted result.
- Verified 192 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser checks covered solo and local play, pot refill, double-post loss, forced pass, and a 17-seat table at 320px. Next: check animation pacing and touch targets on physical phones.

### 2026-11-29T10:34:12-05:00 — Codex

- Animated Joker’s shuffle and 53-card deal, followed by the face-down opening-pair sweep. The selected card leaves the next player’s hand face down and matched pairs slide into the shared discard pile.
- The active human sees the received card after landing. Computer draws and pairs stay face down. The last Joker flips publicly before the full pair-count table. The existing random draw and private hand controls still work.
- Verified 192 tests, strict TypeScript, and web, iOS, and Android exports. Mobile-width browser checks covered complete local and solo rounds, opening and matched-pair discards, manual and random pulls, computer privacy, final results, and returning from Settings mid-animation. Also checked Kitti’s shared deal. Next: check animation pacing and touch targets on physical phones.

### 2026-11-29T10:24:34-05:00 — Codex

- Animated the shuffle and all nine face-down cards per seat in Kitti. Local and solo play reveal one group at a time after all splits are committed and identify the winner of each comparison.
- Animated the chip stack landing at the winning seat, including pack wins. The carry stack stays centered and remains visible through the next shuffle. The results screen still shows the full deal ledger and optional hand details. Playback uses the existing rules and pot settlement.
- Verified 192 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Mobile-width browser play covered private dealing, sequential reveals, an accumulated-pot payout, five-seat solo Hard, and exactly-once settlement after visiting Settings mid-animation. Next: check animation pacing on physical phones.

### 2026-11-29T09:24:58-05:00 — Codex

- Added always-visible score tables below the result headline in Flash, Kitti, In Between, Call Break, Joker, Dhumbal, and Jutpatti. The table uses each game's chip, point, or round-win totals. Joker lists the safe players and the final Joker holder. Selected games keep full hand details available below the scores.
- Expanded the Call Break tabletop. Each played card flies face up from the hand or computer seat, the four-card trick pauses in view, then collects to the winner's pile. Solo and local play share the animation and preserve private handoffs.
- Verified 192 tests, TypeScript, and exports for web, iOS and Android. Browser checks covered the score tables in all seven games, a full 52-card Call Break deal, computer collection, the 320px results layout, and Marriage's shared draw and discard playback. Physical-phone animation pacing remains open.

### 2026-11-29T09:10:21-05:00 — Codex

- Restored the always-visible Marriage settlement table below the winning hand, with per-seat maal, signed round change, closing balance, and itemized maal. Corrected the solo win heading.
- Verified 191 tests, TypeScript, and the web export. A browser round through declaration showed matching +$20 and −$20 changes and an itemized 10-maal hand. The balance column fit at 320px.

### 2026-11-29T08:41:14-05:00 — Codex

- Applied the scenic tabletop to all eight card games. Added a wood rim, round seat icons and selectable Mountains or Ocean in Settings. Placeholders are ready for a later owner-approved video project.
- Default hands sort hearts, clubs, diamonds and spades. Players can swap cards or reset to suit order. Custom order stays with the seat through the deal, and In Between retains its two table posts.
- Added Marriage's public Seen eye, private live maal counter and right-side action dock. Tap Discard to choose left, center or right, or drag a loose card to the felt after drawing. Throws animate to their stored positions and overlap when they land close together. The newest discard remains the legal draw target.
- Verification covered 191 tests, strict TypeScript, and exports for web, iOS and Android. Phone-width browser checks covered all eight tabletops, saved background, default suit order and manual swaps, tap and drag landings with overlap, opening groups, and the private maal total during handoff. Next, check touch drags and small-screen reach on physical phones.

### 2026-11-28T23:11:35-05:00 — Codex

- Gave Flash and Marriage a shared felt tabletop with opponent seats, visible card backs, a highlighted turn, and the current player's hand below the table. Solo keeps the player's hand visible through computer turns. Local handoffs hide the next player's cards until they opt to reveal.
- Anchored Marriage tosses to the player's card or the computer's seat and ended each throw on the public face-up pile. The most recent card and its discarder stay labeled when the pile is picked up. Stock draws and computer groups preserve their private card faces.
- Kept Flash betting and paid-show playback on the tabletop, with a scrollable opponent row for larger tables.
- Verification covered all 186 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Phone-width browser checks covered human and computer Marriage tosses, local privacy, picking up a discard, Flash hand persistence on a computer turn, paid show, and reaching seat 17 at 320 pixels. Next, check table spacing and toss pacing on physical phones.

### 2026-11-28T22:54:07-05:00 — Codex

- Illustrated the twelve-game bilingual catalog with Card and Board filters, player counts, direct Solo and Local setup links, and the existing rules links.
- Added turn guidance and result summaries across the catalog. Flash puts the pot, stake and bet controls together. Marriage keeps the hand beside its group tray. Result summaries show the deciding hand or move and score where applicable, with expandable ledgers or standings.
- Added painted wood for Baghchal, polished maple for Carrom, printed yard pads and track outlines for both Ludo boards, and separate snake and ladder endpoint markers. Hard snake heads remain visually connected while moving.
- Added optional card, chip, dice and board-piece sounds and haptics. The two settings save independently on the device and start off. Accepted Carrom shots continue to settle if Settings opens during the shot.
- Verification covered 186 engine tests, strict TypeScript, Expo dependency checks, and exports for web, iOS and Android. Phone-width browser checks covered the catalog filters and setup links, independent persisted feedback and cue dispatch, Flash and Kitti results and ledgers, Marriage opening groups, draw and discard, Baghchal placement, Ludo's two boards, Hard Snakes & Ladders, and Carrom shot settlement through Settings. Next, verify sound and vibration on physical iOS and Android devices.

### 2026-11-28T21:43:37-05:00 — Codex

- Animated Flash's shuffle and three-card face-down deal across 2–17 seats. Large tables wrap into rows. Marriage uses the same animation component with its 21-card packets and private handoff.
- Human and computer bets move chips into the pot before the total and turn update. A paid show animates its fee, then flips the six cards in the two live hands before displaying the result. Wagers and settlement come from the existing engine. Leaving an animation stops playback and settles an accepted action if the screen stays mounted.
- Verification: all 186 tests, TypeScript, and Expo web export passed. Browser checks at phone widths covered a blind two-seat deal, a wager and paid show, a packed seat excluded from the reveal, a computer wager and show, 17 filled seats at 320px, dealer rotation, navigation during shuffle, and Marriage's shared deal. Physical phone pacing remains open.

### 2026-11-28T21:30:03-05:00 — Codex

- Animated Marriage's shuffle and deal with face-down packets of three and visible counts up to 21 for each seat. Human draws and discards travel between piles and hand, while opening and final groups fan into their trays. A declared win animates the last discard before scoring.
- Computer stock draws, groups, and outgoing discards travel as backs. The public top discard can travel face up. The engine resolves each action once and turn handoffs wait until playback finishes. Leaving the screen stops playback and settles an accepted action if the route stays mounted.
- Verification: all 186 tests, TypeScript, and Expo web export passed. Phone-width browser checks covered two- and five-seat deals, both draw piles, opening and final groups, private handoff, face-down computer actions, and navigation during a deal or draw. Native device pacing remains open.

### 2026-11-28T17:30:10-05:00 — Codex

- Animated goat placement with a short drop, ordinary tiger and goat steps along their board lines, and tiger captures with a jump arc. The captured goat fades as the tiger passes, and the count updates at settlement.
- Human and computer turns use the same playback. Board actions wait until the motion finishes. Navigation stops playback and computer work. A route kept mounted settles the accepted move once.
- Verification: all 183 tests passed, along with TypeScript and Expo web export. Phone-width browser checks covered placement, tiger steps, the capture arc and fade, goat movement after the twentieth placement, computer handoff, and leaving during a move. Native phone pacing remains open.

### 2026-11-28T15:00:08-05:00 — Codex

- Added tumbling dice, movement through each intermediate square, and capture returns in Ludo. Human and computer actions share playback on classic and six-arm boards. The board measures its rendered width so tokens and track stay aligned across viewport sizes.
- Each action uses the engine’s move trace. Controls wait until the movement and any captured pieces have arrived at base before offering the next roll. Navigating away stops playback, settling the accepted action if the screen is kept mounted.
- Verification included all 183 tests, TypeScript, and the Expo web export. Phone-width browser checks covered the die, intermediate steps, capture returns and bonus rolls on both boards, plus a computer turn, board resizing, navigation during a roll, and the shared die in Snakes & Ladders. Next check is pacing on a physical phone.

### 2026-11-28T13:10:01-05:00 — Codex

- Animated human and computer turns in Snakes & Ladders. The die tumbles to its sampled face, the token moves one square at a time, and it follows the drawn ladder or snake when triggered. The camera follows along both board axes and the tokens start on a visible strip.
- Hard heads and any pre-roll bites animate before the die. While a turn is playing, the screen locks additional rolls and the next computer waits for settlement. Leaving ends playback and settles the accepted result if the screen is kept mounted.
- Verification: 182 tests, TypeScript, and Expo web export passed. Phone-width browser checks covered a die tumbling, intermediate squares, ladder and snake movement, Hard bite order, automatic solo play on a 1,000-square board, and navigation during a turn. Physical-device animation pacing remains open.

### 2026-11-28T13:00:40-05:00 — Codex

- Added random Easy, Medium, and Hard boards for each of 100, 250, 500, and 1,000 squares. Easy favors ladders, Medium has an exact split, and Hard favors snakes. Tapping a level generates its preview, including when the level is already selected.
- Hard patrols step once per roll, alternating from home to the previous square, back to home, to the next square, then home again. Any token on the current or incoming head gets bitten before dice movement. The active player rolls from the tail if bitten. Landing on the relocated head also bites. Patrol spacing leaves safe squares between snakes.
- Verification: 181 tests, TypeScript, and web export passed. Phone-width browser checks covered all 12 board setups, rerolling a level, one-square animation, a computer turn, and a local bite before the active player rolled from the tail. Physical-device animation and game pacing remain open.

### 2026-11-28T12:52:23-05:00 — Codex

- Added Solo as the default setup for Snakes & Ladders. You roll first against one to three computers. Each computer rolls after 650 ms and uses the same die and move rules as the human player. Both modes support all four board sizes and either finish rule.
- Computer turns pause on exit confirmation or when leaving the screen and stop as soon as anyone wins. Local mode uses named seats with manual rolls.
- Verification: TypeScript, all 178 tests and web export passed. At phone width, the browser covered three automatic opponents, manual local turns, exit pause/resume and a full controlled race through computer victory and restart. The remaining check is pacing on a physical phone.

### 2026-11-28T12:42:17-05:00 — Codex

- Fixed Carrom markings and aim graphics that drifted off the playing surface at desktop widths. Markings and the short goti arrow use board percentages, while web gestures read the responder's current rendered width. Native gestures read its layout width.
- Removed both fine aim controls. Tap or drag to aim and pull back to shoot. The optional Button controls panel still offers placement and power. The short direction arrow starts at the struck goti's edge, and protected aims get a red warning.
- Verification: TypeScript, all 178 tests and web export passed. Browser checks confirmed aligned baselines and arrows across a desktop-to-phone resize, target changes on tap, and pull-and-release with mouse and emulated touch. On-device feel still needs a physical phone check.

### 2026-11-28T11:38:32-05:00 — Codex

- Added Carrom solo at Easy/Medium/Hard, choice of White/Black and singles/doubles. Doubles gives the human a computer partner opposite; local play remains. Computers use the same placement/protected-shot validation, Planck simulation and queen/foul/victory settlement as humans.
- Easy adds aim/power error to plausible shots; Medium ranks pocket approaches; Hard evaluates at most twelve shots including alternate power and sampled cushions. It uses public positions only, yields between trials and remains a bounded heuristic requiring phone calibration.
- Added the owner's requested goti direction preview: aim stops at the first contact/cushion, with a ghost striker and small arrow along the contact normal. Glancing hits show their outgoing initial direction. This does not predict low-power reach, subsequent collisions, spin or complete bank paths.
- Added bot aim preview, control locking, retry, rematch/setup and navigation/exit cancellation. Navigating away mid-shot rolls back that uncommitted animation to the last settled board. No rules for blocked-baseline passes were invented; no legal sampled placement reports an error with retry/end controls.
- Verification: 178 tests pass; strict TypeScript and production web export pass. Tests cover all singles/doubles seats, legal shots, nonmutation, repeated physics settlement with 19-piece conservation, cancellation, a physics-resolved win and direct/glancing/occluded aim geometry. Mobile-width browser verified Hard's automatic break, return to the human, a human shot handing back to the computer, and visible direction preview/precision controls.
- Next: owner physical-phone playtest difficulty, doubles pacing, preview readability and CPU cost. No accounts/networking/stakes added. Current rules docs and the file map above support the next Codex account.

### 2026-11-28T11:20:58-05:00 — Codex

- Added Ludo solo against 1–5 computers with Easy/Medium/Hard and preserved local multiplayer. Easy chooses random legal tokens; Medium favors progress/safety; Hard also weighs captures and one-roll threats. Dice are equally random, with no future-roll knowledge. Strategies are heuristics, not exhaustive search.
- Refreshed the classic board toward the owner's reference: green/yellow/red/blue yards, centre triangles, numbered tokens and safe stars. Added a circular six-arm 2–6-player board with Purple/Orange seats, 78 ring cells and 12 safe stars. Both use five private lane cells and exact finish; the longer board is explicitly `gamepal-six-arm-v1`, not an asserted traditional standard.
- Added separate automatic roll/move delays, navigation/exit cleanup, retry, rematch/setup flow and full textual token positions including safe status. Both human and bot moves go through the shared engine.
- Verification: 170 tests pass, TypeScript and production web export pass. Tests cover random choice, finishing/capture/escape tactics, six-arm geometry, all six colours' safe/capture behavior, private lanes, exact finish and full 2–6-seat matches across difficulties/layouts. Mobile-width browser verified six-player solo automatic rolls/moves and classic local layout/setup/exit.
- Next: owner playtest phone readability/pacing and preferred six-player conventions. Strength calibration and physical-device testing remain outstanding. Source/variant distinctions, current catalog and file map are updated for the next Codex account. No backend, accounts or stakes added.

### 2026-11-28T11:10:57-05:00 — Codex

- Added In Between solo against 1–16 computers with Easy/Medium/Hard, timed bet/pass and result advancement, visible posts/results/ledgers, retry and equal pot settlement on exit. Preserved local play, five rounds, boot-only economics and both post penalties.
- Easy bets casually; Medium favors wide gaps; Hard estimates expected value including double-post penalties and passes when nonpositive. The API exposes only current posts and public setup/pot. It does not inspect stock, other posts, or remember prior exposed cards. Tests include the exact zero-edge double-post case to avoid floating-point wagers.
- Simplified Joker to one random opponent mode as requested. Removed difficulty controls/types/branches and updated current docs; retained 60 seeded full-game tests and local shuffle/switch controls.
- Verification: 160 tests pass, TypeScript and web export pass. New tests cover legal wagers, privacy, both penalties, 2/17-seat five-round completion and zero-sum closing. Mobile-width browser checked In Between setup, forced human pass and automatic bot turn. Physical-phone pacing remains outstanding.
- Next: owner playtest odds/pacing and random Joker. More advanced public-card counting is optional future work; no accounts, networking or real money added. See the updated file map for the next Codex account.

### 2026-11-28T11:07:19-05:00 — Codex

- Added Joker solo against three computers, Easy/Medium/Hard style selection, private automatic draws, public counts/pair totals, retry/exit, rematches and return to setup. Safe humans can spectate remaining bots; local four-player shuffle/switch controls remain available.
- Extracted shared pure draw transitions and corrected skipping a starting player already safe after initial pair removal. Computer choices take only target count. Difficulty styles change edge/random selection and shuffling, not mathematical strength: all target hands are shuffled and Joker remains luck-based. This caveat is explicit in setup and rules docs.
- Verification: 152 tests pass, TypeScript and production web export pass. New tests finish 60 seeded games across levels with 53-card accounting, 26 discarded pairs and one final Joker, and cover initial safe seats, invalid draws and human-safe continuation. Mobile-width browser checked Hard setup, private human hand/random draw and automatic hidden bot turns.
- Next: owner test phone pacing and spectating. Keep difficulty claims honest; do not give bots hidden-card knowledge. No new stakes, scoring, online play or account persistence added. File map above supports the next Codex account.

### 2026-11-28T11:03:38-05:00 — Codex

- Added solo Call Break against three Easy/Medium/Hard computers while retaining local four-player mode, calls 1–8, forced legal play, five-deal decimal scoring and dealer rotation.
- Extracted shared pure table transitions and public trick history. Computers see only their own cards and public information. Easy plays random legal cards; Medium values honors/cheap wins; Hard tracks played cards, demonstrated void suits and call progress. Difficulty is heuristic, not perfect search.
- Added private automatic bid/play screens with retry/end controls and navigation cleanup. Current and last completed tricks remain visible for practice; no hidden hands are rendered.
- Verification: 145 tests pass, TypeScript and production web export pass. New tests complete five-deal matches at every level, conserving 52 cards and 13 tricks per deal, and verify scoring, privacy, illegal-action rejection and Hard tactics. Mobile-width browser checked Hard setup, automatic private calls, human call, legal-card restrictions and automatic trick play.
- Next: owner playtest phone pacing and bid accuracy. More advanced search/calibration, online play and alternate rule presets remain outstanding. The file map and rules document support continuation from another Codex account.

### 2026-11-28T11:00:13-05:00 — Codex

- Added Kitti solo for one human and 1–4 computers with Easy/Medium/Hard, automatic private arrangement and retry. Preserved local multiplayer, human packing, both run presets, dealer rotation, carried pots, score tables and equal closing division.
- Easy randomly splits then orders; Medium greedily builds strongest triples; Hard evaluates all 280 unique partitions against 48 simulated opposing deals for consecutive wins. Only own cards and public opponent count enter the API. Bots always arrange rather than pack; Hard uses approximate greedy opponents, not actual hidden hands.
- Verification: 138 tests pass, TypeScript and web export pass. New tests cover partition completeness, unique-card conservation, ordering under both sequence presets, determinism, privacy and repeated five-seat settlements. Mobile-width browser verified Hard setup, human packing, hidden automatic bot arrangements and a completed pot/score result.
- Next: owner playtest solo pacing and Hard strength on a physical phone. Native performance and more sophisticated opponent models remain outstanding. Updated the file map and rules document for the next Codex account.

### 2026-11-28T10:56:28-05:00 — Codex

- Completed Flash solo against 1–16 computers with Easy/Medium/Hard, preserving boot-only setup, local multiplayer, sequence choice, dealer rotation, result cards and carried ledgers. Bots look, bet, pack and request legal shows automatically.
- Extracted shared pure table transitions. Blind observations omit even the acting hand; all observations omit opponent cards. Medium evaluates hand strength; Hard estimates equity over 180 unknown opposing deals. A documented patience strategy eventually shows/packs rather than endlessly raising; it does not impose a human turn/pot cap.
- Verification: 128 tests pass, TypeScript and production web export pass. New tests cover privacy, blind/seen bet validation, prohibited shows, payer-loses ties, carried/zero-sum ledgers and complete 2/5/17-seat deals at every level. Mobile-width browser check verified Hard setup, a human blind bet, hidden automatic computer turns and return to human control.
- Next: owner test phone pacing and difficulty. Hard assumes random opposing hands, not betting ranges; side shows, regional variants, persistence and networking remain out of scope. See the file map above for the next account.

### 2026-11-28T10:52:13-05:00 — Codex

- Completed solo Marriage for one human and 1–4 computers with Easy/Medium/Hard, automatic private turns, retry/end controls and retained local pass-and-play. Mode/difficulty persist across rematches; play-money settlement and balances use the same engine for humans and computers.
- Extracted validated opening/final groups, native-injected maal selection, draw/discard timing, initial tunnella bonuses and winning settlement into a pure engine. Bots cannot see opponent hands, stock identities or maal before qualification. They use three-card groups; Hard searches overlapping alternatives with a 3,000-node cap. See the rules document for exact strengths and limitations.
- Verification: 115 tests pass, TypeScript and production web export pass. Tests cover complete opening-to-settlement bot wins at every level, privacy, legal five-seat turns/card conservation, joker groups, tunnella tracking, discard timing and Hard improving on greedy grouping. Browser at 390×844 verified solo setup/difficulty, human draw/discard, hidden automatic computer turn and return to human control. Physical-phone testing remains outstanding.
- Corrected stale documentation about declaration timing and already-implemented tunnella bonuses. Added explicit account-to-account handoff instructions and archived older log entries.
- Next: owner practice on phone, tune difficulty/turn pacing, and agree an exhausted-stock policy before adding recycling or redeals. No new traditional rules, accounts or networking introduced.

### 2026-11-28T08:51:00-05:00 — Codex

- Added default solo setup to Dhumbal and Jutpatti: one human, 1–5 computers, shared Easy/Medium/Hard difficulty. Retained local named pass-and-play, rotating deals and existing scoring.
- Added pure bot observations excluding opponents’ identities/cards and stock order. Easy uses random choices, Medium optimizes points/pairs, Hard estimates one-turn outcomes over unknown cards and makes more cautious Dhumbal calls. All recognize legal Jut declarations; these are heuristics, not perfect players.
- Computer turns run automatically with hidden hands and a thinking state. Navigation blur and exit confirmation cancel pending turns; errors offer retry. Results reveal hands as before.
- Verification: 104 tests pass, TypeScript and production web export pass. New tests cover legal six-seat turns at all levels, hidden-state independence, wild-pair declarations, group discards, call caution and empty draw sources. Native-device and interactive UI playtesting remain outstanding.
- Next: owner playtest solo difficulty and turn pacing on a phone; no rules changed or online play added.

### 2026-11-28T08:30:00-05:00 — Codex

- Corrected shared-screen copy leaking Dhumbal instructions into Jutpatti. Turn guidance and invalid-discard errors are now game-specific, with a regression test. Jutpatti still declares three pairs rather than using hand-point calls.
- Follow-up 2026-11-28T08:39:00-05:00: owner confirmed one chosen rank is wild, not one printed Joker. Existing pairing/deck logic already matches. Clarified the indicator label: every card of the joker rank pairs with any card. The one-below-indicator convention remains the preset.
- Verification: TypeScript and all 93 tests pass, including the wording regression; TypeScript rechecked after the label clarification. Next: owner playtest Jutpatti pairs and declaration.

### 2026-11-28T08:25:00-05:00 — Codex

- Added playable local Dhumbal/Jhyap and Joot Paati/Jutpatti for 2–6 players, with private handoffs, shared card rendering, stock recycling, declaration checks, results and rotating deals.
- Dhumbal uses five-point calls, same-rank group discards, caught-call penalty and three-round zero-sum scoring. Jutpatti uses three pairs with the rank below an out-of-play indicator wild, and running round wins. See `docs/DRAW_PAIR_RULESETS.md` for sources and explicit preset boundaries.
- TypeScript passes; engine tests cover deck conservation, turn validation, calls, pairs and recycling. Native-device and full browser playtesting remain outstanding. No bots or money added. Next: owner playtest both variants, especially Dhumbal discard ordering and Jutpatti wilds.

### 2026-11-28T08:17:00-05:00 — Codex

- Added Baghchal solo setup with human Tigers/Goats choice and Easy/Medium/Hard; retained named two-player local mode. Both use the existing preset. Added automatic computer turns, visible thinking/board locking, computer-labelled last moves, same-side/swap rematches, and safe exit/retry handling.
- Added pure incremental alpha-beta search: Easy 50% random or one-ply, Medium two-ply/1,600-node cap, Hard up to four-ply/8,000-node cap. Hard retains the last complete depth; it is not a perfect player. Evaluation uses captures, threats, mobility, trapping and central access; terminal results dominate. Injectable randomness supports deterministic verification.
- Search yields every 64 evaluated children. Focus cleanup and abort signals cancel pending/in-progress moves on leave, restart or navigation; snapshot identity prevents stale commits. Fixed board scaling using percentages and scroll-to-top when starting/returning to setup.
- Verification: 87 tests pass, including legal choices for each difficulty/side/phase, deterministic non-mutation, wins for both sides, avoiding an immediate fifth capture, cancellation and a complete solo-style game. TypeScript and production web export pass. At 390×844, browser verified computer goats start for human Tigers, Hard tiger capture/return of control, exit pause, difficulty controls and retained local mode.
- Next: owner learn with Easy then compare Medium/Hard on a physical phone. Tune strength/performance from feedback; native-device profiling and large-font testing remain outstanding. No rules, accounts, networking or stakes changed.

### 2026-11-28T08:11:00-05:00 — Codex

- Added Baghchal as the tenth playable catalog game: local two-player setup, 25-point board with the correct diagonal graph, goat placement/movement phases, tiger steps and single captures, both sides' win conditions, and draws.
- Built a pure deterministic engine with typed preset and shared board geometry. Captured goats do not return to reserve; the twentieth placement passes to tigers. Added legal-action validation, terminal-state locking, repetition reset on capture, and rematches with swapped roles.
- Added beginner instructions, role tips, coordinates, 44-point targets, T/G labels, step/capture highlights, reserve/capture/trap counters, last-action messages and confirmed exit. Updated README and sourced rules inventory; documented source disagreements rather than mixing them.
- Verification: 80 project tests pass (11 new Baghchal tests), including graph/capture legality, phase change, wins, draws, immutability and 30 seeded games through completion. Strict TypeScript and production web export pass. At 390×844, browser verified catalog → rules → setup, placement, capture hints, five-capture win and role-swapping rematch.
- Next: owner learn/play both roles; decide whether to add a solo opponent as a separate milestone. Native-device touch and large-font testing remain outstanding. No bot, accounts, networking or stakes added.

### 2026-11-27T23:51:00-05:00 — Codex

- Added a compact semicircle and accessible 0.25° arrow buttons beside the striker, moving with the active seat/position and hiding during drags/shots. Retained the optional precision panel.
- Replaced placeholder board lines with paired baselines, eight red end circles, four diagonal arrow/curl markings and a central star inspired by the owner's reference.
- Added typed `owner-carrom-v2` protected-baseline/near-arrow rule, corroborated by IPSF event rules. Pieces touching/behind the current player's baseline or either near arrow cannot be the first direct target. The app blocks that aim before firing; cushion/other-piece-first shots remain legal. Drawing and protection share geometry; docs distinguish this house rule from tournament placement/body rules.
- Verification: 69 tests pass, including all seats, line-edge contact, pocketed/occluding pieces and a real far-cushion rebound into a protected piece. TypeScript and web export pass. Browser verified 270° → 270.25°, striker-following controls, pull/release and next-seat settlement.
- Next: owner test phone touch/visibility, especially four-player side seats. Physical-device testing remains outstanding; the protected rule uses the two near arrow shafts, not decorative curls or opposite arrows. Pre-shot rejection rather than a foul payment is an explicit app adaptation.

### 2026-11-27T23:40:00-05:00 — Codex

- Moved primary Carrom controls onto the board: slide the striker along the baseline, tap/drag to aim, then pull backward from the striker and release to shoot. Added nearby power ring/percentage; aim locks during a pull and returning to origin cancels.
- Kept the old power bar, position buttons and fine-aim arc under a collapsed precision/button panel. Baseline-parallel drags place the striker; cross-baseline drags pull, so very shallow-angle pulls may need the fallback controls.
- Verification: 64 tests and strict TypeScript pass. Browser verified placement, diagonal aim, direct pull/release, rack breakup and next-player settlement. Native device touch testing remains outstanding.
- Next: owner playtest direct controls on phone, especially shallow aiming angles and edge-of-board pulls; tune the gesture distinction if needed. Physics/rules unchanged.

### 2026-11-27T23:36:00-05:00 — Codex

- Repaired Carrom power input with a dedicated stable PanResponder using downward pull distance, explicit gesture ownership, web touch-action suppression, and cancellation on termination. Enlarged the drag area; button fallback retained.
- Replaced the custom collision loop with MIT-licensed Planck 1.5.1 / Box2D. Added static cushions, circular weighted bodies, bullet mode, tuned bounce threshold, sliding drag and existing pocket capture integration. Physics is elapsed-time-driven at 1/240 s rather than four steps per display frame; removed forced timeout settlement.
- Corrected aim conversion to exclude the wooden border. Added physics assumptions/calibration notes and third-party notice. Spin remains omitted; physical accuracy is not yet calibrated.
- Verification: 61 tests pass, including head-on/glancing transfer, energy loss, striker follow-through, fast impacts, friction and 30/60/120-Hz equivalence. TypeScript passes. Browser verified 96% drag-release shot, rack breakup, rest and turn transfer. Native phone gesture testing remains outstanding.
- Next: owner retest dragging on the device where it failed; tune slide distance, cushion bounce and pocket capture using repeatable shots.

### 2026-11-27T23:19:00-05:00 — Codex

- Added local single-board Carrom for two singles or four alternating-team players with opposite partners. Includes nine pieces per side, queen eligibility/cover/return, striker fouls and carried dues, turn retention, board wins/losses and points.
- Built pure fixed-step disc physics with cushion rebounds, heavier striker, friction, pockets and free-space respots. Added a basic wooden board inspired by the owner image.
- Added baseline placement, tap/drag aim guide, semicircle fine-aim indicator with 0.25° arrows, and downward pull/release power. Power buttons and Shoot offer an alternative. Gestures cancel safely; moving-piece controls lock.
- Documented `gamepal-carrom-v1`, explicitly single-board and simplified foul/break/rack conventions rather than full tournament laws. No spin, bots or persistence.
- Verification: 56 tests and TypeScript pass. Browser check verified fine aim, button shooting, turn transfer, and a 91% pull/release shot pocketing Black and retaining its turn. Native device performance/touch testing remains outstanding.
- Next: owner playtest aiming/power feel; then tune physics and decide on full match/tournament variants.

### 2026-11-27T23:12:00-05:00 — Codex

- Added local Snakes & Ladders for 2–4 named players with owner-requested 100/250/500/1000 finishes and random boards. Setup previews and randomizes layouts; connections stay fixed during play.
- Added a yellow winding checkerboard inspired by the supplied reference, drawn ladder rails/rungs and snake paths, destination labels, player markers, a connection list, and scrolling/jump navigation for long boards.
- Implemented pure generation and turn settlement: start before 1, one roll per turn, automatic climbs/slides, shared squares, selectable exact or reach/pass finish, winner detection and restart. Documented `gamepal-random-v1` and source/variant decisions.
- Verification: all 48 tests, TypeScript, and Expo web export pass. Tests cover 80 generated boards, endpoint uniqueness, captures-free shared squares, finish modes, invalid rolls, and simulated completion at each board size. Native visual/performance playtesting remains outstanding, particularly the 1,000-square board.
- Next: owner playtest scrolling and board artwork; tune random-connection density and spans from feedback.

### 2026-11-27T23:07:00-05:00 — Codex

- Added playable local Ludo for 2–4 named players, random starting seat, opposite corners for two players, and a basic cross board with labelled tokens and large accessible move buttons.
- Implemented `nepali-ludo-v1`: six to enter, eight safe squares, captures, private home lanes, exact finish, bonus rolls for six/capture/home, and third-six forfeiture without undoing earlier moves. No blockades. First all-four-home player wins.
- Kept deterministic state transitions separate from UI; added source comparisons in `docs/LUDO_RULESET.md` and catalog navigation. In Between and Ludo now join the five earlier playable games; no online play or persistent accounts.
- Verification: 44 tests and TypeScript pass, including full simulated three-player completion, captures/stacks, safety, entry, third six, exact finish, and board geometry. Native-device visual testing remains for owner playtest.
- Next: playtest touch layout and decide whether to expose blockade or alternate-entry presets. Basic visuals remain placeholders.

### 2026-11-27T23:02:00-05:00 — Codex

- Added local In Between with five rounds, rotating first seat, private post reveal, boot/pot wagers, passing, configurable single/double post loss, automatic pot refill, and equal closing settlement.
- Researched Nepali Games and documented `nepali-in-between-v1`. Explicit app adaptations: 2–17 seats (2–6 recommended) and a boot-only play-chip ledger without wallet caps. Aces high; equal/adjacent posts pass.
- Added catalog navigation and rules documentation. Verification: 37 tests and strict TypeScript pass, including 17-seat/five-round completion, pot conservation, post penalties, refill, and wager rejection.
- Next: owner playtest and confirm family preferences for ace-low or paired-post higher/lower variants. No native-device visual test performed this session.

### 2026-11-27 17:05 America/New_York — Codex

- Added Call Break as a playable local four-player game with random dealer/deal, private calls from 1–8, forced follow/beat/trump/overtrump validation, trick resolution, five rotating deals, and cumulative decimal scoring.
- Completed the owner’s four-player Joker preset: 53-card random deal, automatic equal-rank pair removal, private clockwise drawing from the next nonempty hand, chosen or randomized draws, safe-player skipping, and final-joker loser result.
- Added presentation controls to shuffle a hand or switch two card positions without changing ownership. Call Break also supports pre-call sorting and position switching.
- Documented the versioned `nepali-call-break-v1` and `owner-joker-v1` presets, their sources, and the catalog routes.
- Next: owner playtest both pass-and-play flows and confirm whether Call Break needs alternate calls/scoring or Joker needs a dealer-based starting player.
- Verification: 33 automated tests pass across all five playable engines, including Call Break legal-move/scoring cases and Joker deal/pair/turn cases; strict TypeScript, Expo dependency checks, and the production web export pass. Browser playtesting confirmed a 13-card private Call Break bid screen and a four-player Joker deal through a successful random draw and automatic pair discard.

### 2026-11-27 07:46 America/New_York — Codex

- Simplified Flash to a boot-only table with a running zero-sum ledger. Removed the starting-chip setting and insufficient-wallet elimination; the current stake still defines the exact legal bet range.
- Built local pass-and-play Kitti for 2–5 players: nine-card deal, private three-group arrangement, strongest-first validation, packing, and the shared Flash hand evaluator.
- Implemented three table-wide showings. A player wins with rounds 1–2 or 2–3; alternate 1–3 wins do not count. Tied best hands win no showing.
- Added Kitti carry pots: an undecided deal keeps the complete pot, and the next deal adds fresh boots. Quitting between deals divides any carried pot equally and shows the final zero-sum ledger.
- Added configurable A-K-Q versus A-2-3 top run, result screens with every split and showing winner, dealer rotation, and rules documentation.
- Next: owner playtest, then decide whether to add Salami extra payments, automatic four-of-a-kind, four-pair void deals, and special off-suit 2-3-5.
- Verification: 24 tests pass across Marriage, Flash, and Kitti, including five-player dealing, strongest-first validation, consecutive versus alternating wins, ties, carried-pot splitting, hand rankings, and bet ranges; TypeScript and Expo web export pass. The local UI check confirmed private handoff, nine visible cards, and staging a first three-card group.

### 2026-11-26 22:34 America/New_York — Codex

- Built the first local pass-and-play Flash / Teen Patti game for 2–17 seats using one 52-card deck and three cards per active player.
- Added a configurable boot and running zero-sum ledger (no starting-wallet setting), private handoffs, blind/seen state, exact legal wager ranges, custom/min/max betting, packing, pot tracking, and dealer rotation.
- Implemented standard betting economics: blind wagers are 1×–2× the current stake and seen wagers are 2×–4×. A seen player cannot demand a show from a blind final opponent.
- Added Trial, Pure Sequence, Sequence, Colour, Pair, and High Card evaluation with full tie breakers, payer-loses-show-tie behavior, and configurable A-2-3 versus A-K-Q top sequence.
- Added a results table showing every hand, hand type, total wager, deal change, and running ledger. Chips are explicitly play-only.
- Next: owner playtest, then add optional side shows, blind-turn and pot caps, or tune the table flow based on feedback.
- Verification: 18 automated tests pass across Marriage and Flash, including all six hand classes, kickers, exact ties, both sequence presets, 17-player dealing, and blind/seen bet ranges; TypeScript and Expo web export pass.

### 2026-11-26 22:23 America/New_York — Codex

- Corrected turn timing: opening/final groups can only be committed before drawing. After a draw, the player must discard and may discard the exact card taken from either stock or discard.
- Added a post-maal Show/Hide opening groups control so players can review their three committed primary groups.
- Added initial-deal tracking. A tunnella scores its opening bonus only when all three cards came from the deal, it was committed before that player’s first draw, and the player later saw maal.
- Expanded scoring for duplicate Tiplu, Jhiplu, Poplu, Alter, Marriage, and one/two/three opening tunnellas. Default Murder behavior now gives unseen players zero maal.
- Added a human-readable breakdown under every score-table row, such as `Tiplu ×1 = 3 + Poplu ×1 = 2 + Opening tunnella ×1 = 5`.
- Next: implement seven/eight dublees, fouls, printed jokers/Master Card, and selectable Murder/Kidnap presets.
- Verification: 12 tests pass, including Alter triple plus tunnella = 30 and two/three opening-tunnella bonuses = 15/25; TypeScript, Expo dependency checks, and web export pass. Mobile UI verification confirmed the after-draw discard-only banner and successfully discarded the exact newly drawn card.

### 2026-11-26 17:45 America/New_York — Codex

- Added a blue glow and “New” tag to the card most recently drawn from stock or discard; the marker follows that card into a committed group for the rest of the turn.
- Compressed opening and final groups into horizontally scrolling strips instead of full-width stacked rows.
- Added post-maal clean/dirty sequences, trials, tunnellas, joker groups, final legal discard, and a completed-round state. The exact owner-reported 4♦-5♦-6♦ case has an automated regression test.
- Removed Undo from committed opening and final groups at the owner’s direction.
- Replaced JavaScript maal selection with Expo Crypto native secure randomness. Random results may still repeat naturally.
- Added configurable local starting balance and dollars per point. Round settlement counts Pagat maal values and applies the total-maal formula plus 3 seen / 10 unseen winner points; balances carry into the next round. This is hypothetical play money, not a real-money account system.
- Added a round results table showing winner, seen status, maal points, money change, and closing wallet for every player.
- Next: implement the seven/eight-dublee route, initial tunnella bonus exposure, fouls, and optional Murder/Kidnap scoring. Persistent accounts require a backend milestone.
- Verification: 11 tests pass across opening groups, final groups, maal roles, maal scoring, and zero-sum settlement; TypeScript and Expo dependency checks pass. Mobile visual verification covered new-card highlighting and the compact three-group strip.

### 2026-11-26 17:22 America/New_York — Codex

- Promoted Bhoos/Pagat to the named default Marriage preset and documented MaalTrack as a separate future variant. Confirmed with the owner that blind/seen play belongs to Flash, not default Marriage.
- Added multi-card selection and a private opening-group tray. Players can stage/undo three groups before declaring them to see maal.
- Added pure validation for same-suit sequences of three or more (A-2-3 and Q-K-A allowed) and exact three-copy tunnellas. Mixed suits, gaps, repeated sequence ranks, ordinary trials, and short groups are rejected with an explanation.
- Added shared maal selection on the first valid opening. Qualified players see Tiplu, and their Jhiplu, Poplu, Alter, and ordinary-joker cards are labelled in-hand.
- Added Vitest and five rules-engine test groups covering valid/invalid openings and maal classification.
- Next: implement the seven-dublee/eighth-dublee route, then post-maal groups, final declaration, fouls, and settlement for `bhoos-pagat-v1`.
- Verification: `npm test` (5 passed), `npm run typecheck`, and Expo web export passed. At 390×844, visually verified the opening tray, invalid repeated-rank rejection, and a valid 4♥-5♥-6♥ pure sequence moving into the tray.

### 2026-11-26 17:04 America/New_York — Codex

- Identified Joker as an Old Maid / Black Peter variant from the owner’s description and updated its rules and source map. Pair definition and turn direction remain open.
- Built the first Marriage play route for 2–5 local pass-and-play users: player names, a real 156-card/three-deck shuffle, 21-card deal, private handoff, card faces, stock/discard piles, and draw/discard turn rotation.
- Kept the pure deck module separate from UI and made shuffling injectable/deterministic for future automated tests.
- Enforced draw-before-discard and prevented immediately returning a card taken from the discard pile. Melds, maal/tiplu reveal, declarations, end conditions, scoring, and configurable presets are not implemented yet.
- Corrected the catalog navigation so card rows render properly on web as well as native.
- Next: add automated engine tests, pick a named default Marriage rules preset, then implement pure sequence/tunnella detection and the “see maal” flow.
- Verification: `npm run typecheck` and `npx expo export --platform web` passed. Visually tested a 390×844 mobile viewport through five-player setup, shuffle/deal (21 cards each, 50-card stock plus one discard), private reveal, stock draw, discard, and handoff to Player 2.

### 2026-11-26 16:57 America/New_York — Codex

- Created the Expo/React Native TypeScript skeleton with catalog and per-game rule screens.
- Added typed summaries for eight requested games and documented the research source map.
- Interpreted Fanash/Fanas as Flash/Faras (Teen Patti); owner confirmation is still needed.
- Left Joker explicitly unresolved because its name is ambiguous.
- Next: collect the owner’s visuals, confirm the Joker description and default house rules, then choose the first game engine to implement.
- Verification: `npx expo install --check`, `npm run typecheck`, and `npx expo export --platform web` all passed. Production audit reports three moderate issues in Expo’s transitive fingerprint/minimatch dependency; the suggested forced fix incorrectly downgrades Expo to SDK 52, so it was not applied.
