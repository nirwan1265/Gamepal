# Gamepal agent guide

This file is the durable handoff between Codex, Claude, and future contributors. Read it before changing the repository. Keep it concise, factual, and current.

## Product

Gamepal is a cross-platform mobile collection of Nepali games and tabletop classics plus outdoor sports for iOS and Android. The catalog includes Marriage, Flash/Faras, Kitti, Call Break, 29, Joker, In Between, Ludo, Carrom, Snakes & Ladders, Baghchal, Dhumbal/Jhyap, Joot Paati/Jutpatti, Chess, Volleyball, Table Tennis and Football.

Current milestone: all seventeen catalog games have local playable prototypes. Football is a solo 7v7 street match with four formations, automatic saves, manual keeper runs and distribution, shared outdoor stars and independent kit and shot choices. See docs/FOOTBALL_RULESET.md. Volleyball is a landscape 3v3 or 2v2 solo arcade match with computer teammates and the saved studio character. See docs/VOLLEYBALL_RULESET.md. Table Tennis is a solo arcade match. See docs/TABLE_TENNIS_RULESET.md. 29 supports four-player partnerships and Easy/Medium/Hard solo play with a computer partner. Chess supports untimed two-player local play or Easy/Medium/Hard solo play as White or Black, with move highlights, drag gestures, and promotion choices. Ludo supports Easy/Medium/Hard solo opponents and local play on classic 2–4 or six-arm 2–6 boards with animated dice, movement, and captures. In Between supports solo against 1–16 Easy/Medium/Hard computers. Snakes & Ladders has nine fixed Easy, Medium, and Hard boards at three lengths, moving snake heads on Hard, animated dice and token movement, and solo against one to three computers that roll automatically. Human turns default to drag-to-move, with an Auto-move toggle. Joker supports solo against three random computers. Call Break supports solo against three Easy/Medium/Hard computers. Kitti supports solo against 1–4 Easy/Medium/Hard computers. Flash supports solo against 1–16 Easy/Medium/Hard computers and animates the shuffle, deal, wagers, and paid showdown. Marriage supports solo against 1–4 Easy/Medium/Hard computers and animates the shuffle, deal, draws, discards, and groups. Dhumbal and Jutpatti support solo against 1–5 Easy/Medium/Hard computers and local pass-and-play. Baghchal supports solo as Tigers or Goats against Easy/Medium/Hard, plus two-player local play, a beginner guide, legal-move highlights, and animated placements, steps, and captures. Carrom supports Easy/Medium/Hard solo singles/doubles as either colour, a computer partner in doubles and initial goti-direction previews. It uses a single-board preset with simplified foul/break handling; see its rules document. Board-game visuals and touch/physics feel still need owner playtesting. Guest profiles are device-local. The owner approved a loopback-only Firebase account, recovery, friends and Chess pilot. See docs/ACCOUNT_PILOT.md. Public multiplayer and live accounts remain disabled. Do not add networking, deposits, withdrawals, real-money payments, or a final visual system until the owner approves those decisions. Play-money ledgers have no real-world value.

## Stack and commands

- Expo SDK 58, React Native, Expo Router, and strict TypeScript.
- `npm install` installs dependencies.
- `npm start` starts Expo; press `i` for iOS or `a` for Android.
- `npm run typecheck` is the minimum required verification.
- `npm test` runs the game-engine tests with Vitest.
- App routes live in `app/`; domain data belongs in `src/`; research and decisions belong in `docs/`.

## Architecture rules

- Keep game rules as typed data/configuration, separate from screens and eventual game engines.
- Each engine must be deterministic and testable without React Native UI. Represent house rules with versioned configuration.
- Never invent a traditional rule to unblock code. Add an explicit open question and ask the owner/community.
- Marriage has substantial regional/family variation. Preserve a named default preset and expose meaningful variations.
- The default Marriage preset is `bhoos-pagat-v1`, documented in `docs/MARRIAGE_RULESET.md`. MaalTrack is a separate future preset; do not merge its three-Tiplu or “Unseen” descriptions into the default. In the default, seen/unseen refers to seeing maal; blind/seen play belongs to Flash/Faras.
- “Joker” is the owner’s `owner-joker-v1` Old Maid-style preset: exactly four players, 52 cards plus one joker, equal-rank pairs, clockwise draws from the next nonempty hand, and the final joker holder loses. Shuffle and switch controls alter hand order only.
- 29 uses `nepali-twenty-nine-v1`. Follow the Nepali Games defaults for bids from 16 to 28, optional trump reveal, the trump-pair adjustment, and match scores of ±6. See `docs/TWENTY_NINE_RULESET.md`.
- Call Break uses the `nepali-call-break-v1` preset: exactly four players, 13 cards each, clockwise play, permanent spade trump, calls from 1–8, and five-deal decimal scoring. Keep alternate Call Bridge rules in separate presets.
- Ludo keeps `nepali-ludo-v1` for the classic board and `gamepal-six-arm-v1` for the explicit 78-square house extension. Both use safe starts/stars, exact finish and no blockades. Do not import Parchis bonuses; read `docs/LUDO_RULESET.md`.
- Baghchal uses `nepali-baghchal-v1`: four tigers, twenty goats, five captures to win, optional single jumps, and goat movement only after twenty placements. Draws use third-position repetition during movement and a 400-turn cap; do not mix in variants that prohibit repetition or use four captures. See `docs/BAGHCHAL_RULESET.md`.
- Chess uses `gamepal-chess-v1` with FIDE move legality and an untimed casual draw policy. Threefold repetition and 50 moves per side without a capture or pawn move end the game automatically. See `docs/CHESS_RULESET.md`.
- The current visual direction uses illustrated catalog tiles, board-specific surfaces and shared turn and results panels. Native routes default to landscape in app/_layout.tsx. The five board-game routes use portrait on phones and device orientation on tablets with a short edge of at least 600 points. Keep app.json orientation unrestricted and iPad full screen. Web layouts adapt to the viewport. The owner can revise the visual direction after phone playtesting.
- Design for local pass-and-play first. Online multiplayer requires a separate architecture and product decision.
- Keep screens accessible: scalable text, 44pt minimum targets, sufficient contrast, and no colour-only state.

## Git and authorship

- Repository: `https://github.com/nirwan1265/Gamepal.git`; default branch: `main`.
- Preserve Git author identity `Nirwan Tandukar <tandukar.nirwan@gmail.com>` unless the owner changes it.
- Never add Codex, Claude, or another AI as author/co-author. Commit and push only when authorized.
- Before committing, inspect `git diff`, run relevant checks, and do not overwrite unrelated user changes.

## Documentation protocol

For a substantial work session, add one newest-first entry to the log below using an ISO timestamp with timezone. State what changed, verification performed, unresolved decisions, and the next useful action. Do not log speculative plans as completed work. If the log grows past roughly 20 entries, move older entries to `docs/AGENT_HISTORY.md`.

Game-rule claims need a link in `docs/GAME_RULES.md`. Prefer established rules authorities and Nepali sources. Label house rules and uncertainty rather than blending variants into one “official” version.

## Continuing from another Codex/Claude account

- Chautari is the opening screen. Game list opens the stadium catalog at /catalog with a menu for each of the seventeen games with Play, Shop, Stats and How to play. Home and game menus share `src/arcade/ShopModal.tsx`. The Games tab and each game menu open `GameShop.tsx`. Volleyball powers in `src/games/volleyball/spikes.ts` are all unlocked. Card game settings also offer the free table picker. `WalletProvider.tsx` saves play balances, inventory and active skins together under `gamepal.wallet.v1`. Prices are in `src/arcade/shop.ts`. Keep this wallet independent of match ledgers and real money. The device stores completed results through `src/arcade/ProgressProvider.tsx`. Local games count as plays. Wins and play-money totals are solo only. Daily quests reset at local midnight and weekly quests on Mondays. Progress stores cumulative quest cash. The wallet applies new earnings since the last purchase via withRewards. The mode parameter initializes Solo or Local through `src/hooks/useInitialSolo.ts`. `src/components/GamePanels.tsx` provides shared turn and results UI. See `docs/VISUAL_ASSETS.md` for asset locations and generation prompts.
- `src/components/TableResult.tsx` overlays results on the live table or board in all fourteen games. It plays a one-time star burst after settlement and honors Reduce Motion. View table or View board dismisses the overlay until Show results. `TableShowdown` keeps card reveals and chip transfers over the same table before settlement. The overlay uses existing seat icons and preserves game-specific scores and replay controls.
- `TableSeatAvatar.tsx` uses the saved studio character for the profile seat (0). `AvatarProfile.tsx` supplies studio presets for other players. Map selectable sides to the profile seat in turn and result panels.
- `src/components/GameFeedback.tsx` loads local WAV cues, uses Expo Audio and Haptics, and stores two independent device preferences with AsyncStorage. Both default off. Settings is available from the catalog and game headers. Only main Settings offers joystick placement. All three sports read the same device preference through `useJoystick.ts`.
- Open/pull this repository and read this file, then the relevant `docs/*RULESET*.md`. The durable handoff is the Git repository; do not assume access to the previous account’s chat.
- Snakes & Ladders uses `gamepal-nine-boards-v3`. `src/games/snakes/engine.ts` loads fixed routes from `layouts.ts` and resolves each turn into bites, a landing, and an optional jump. `src/games/snakes/paths.ts` shares the board geometry with playback. `src/components/snakes/useTurnPlayback.ts` controls the animation sequence and pauses a manual turn on its rolled landing square before any slide or climb. `app/play/snakes-and-ladders.tsx` validates drops and pans to offscreen targets. Token taps, valid drops and Auto-move use the same playback, and computer turns bypass the pause. See `docs/SNAKES_AND_LADDERS_RULESET.md`.
- Chess uses the chess.js library in `src/games/chess/engine.ts` for validation, position snapshots, and results. `computer.ts` supplies Easy random moves and bounded Medium/Hard searches without a server. `ChessBoard.tsx` renders move highlights and shares drag handling with the other board games. `app/play/chess.tsx` handles setup, board orientation, the large legal move list, promotion, and bot turn cancellation on blur.
- Baghchal uses `src/games/baghchal/engine.ts` for legal moves and outcomes and `computer.ts` for solo choices. `app/play/baghchal.tsx` glows on piece contact and accepts a drag onto a highlighted intersection. Goats can be dragged from the reserve during placement. Tap-to-place and tap-to-move use the same action, which animates captures using `lastMove.capturedAt` before the handoff. See `docs/BAGHCHAL_RULESET.md`.
- Carrom: `src/games/carrom/computer.ts` owns legal shot search and `physics.ts` owns fixed Planck steps and live contact reports. `CarromBoardControls.tsx` preserves the striker grab offset on a baseline drag and tracks the held state. `src/components/CarromAimGuide.tsx` draws the white aim line, contact ring, and short direction guide from the first goti. `src/components/CarromPieces.tsx` shows the held glow and hand icon, runs the release, interpolates motion, and plays pocket drops. `app/play/carrom.tsx` validates shots and settles the exact simulation snapshot after the last drop. The seat counters show regular gotis still pocketed by each shooter. Settlement retains team scoring by colour and clears attribution on respot. Read `docs/CARROM_RULESET.md` and `docs/CARROM_PHYSICS.md`.
- Ludo uses `src/games/ludo/engine.ts` for rules and move traces, `board.ts` for both layouts, and `computer.ts` for solo strategies. `src/components/LudoBoard.tsx` draws the four-slot yards, glows on contact, and lets a legal token move by tap or by dropping it on its highlighted destination. Both gestures use the existing animated move path. `src/components/ludo/LudoArena.tsx` seats players and keeps a highlighted active seat and the shared dice controls beside the landscape board. `src/components/ludo/useLudoPlayback.ts` sequences actions, and `app/play/ludo.tsx` schedules computer turns after settlement. Both games use `src/components/dice/DiceTray.tsx` for human throws and `AnimatedDie.tsx` for quick computer rolls. Read `docs/LUDO_RULESET.md` for the six-arm house extension and strategy limits.
- In Between solo: `src/games/inbetween/computer.ts` owns restricted observations/odds/wagers; `computer.test.ts` verifies privacy, penalties and full tables. `app/play/in-between.tsx` queues accepted wagers while `src/components/InBetweenFelt.tsx` deals the posts, flips the third card and transfers chips. Drag the chip onto the highlighted pot, or use Bet, Bet pot, or Pass beside the hand. The chip uses `useTableDrag.ts` and appears when the turn allows a wager. The transfer uses the engine’s signed wager result before any boot refill. Read `docs/IN_BETWEEN_RULESET.md`.
- Joker solo: `src/games/joker/table.ts` owns setup/preparation/draw/pair/loser transitions; `computer.ts` chooses positions using only a card count and executes shuffles; `computer.test.ts` verifies complete games, draw traces, and safe-seat handling; `app/play/joker.tsx` sequences the shared deal and card transfers before committing each turn. Solo turns prepare automatically. The next active player to the left appears on the felt with their face-down cards. Tap a card or drag it into your hand, or use Random shuffle & draw. Human players select both cards of each opening or drawn pair and drag them to the felt or tap Discard. Bots discard automatically. Face-up pairs scatter across the center. `CardDragGesture.tsx` allows a vertical lift on touch while the hidden row remains horizontally scrollable. `src/components/JokerMotion.tsx` renders the scattered pairs and final flip. Read `docs/JOKER_RULESET.md` for random-only behavior.
- 29 uses `src/games/twenty-nine/engine.ts` for two-stage dealing, bidding, hidden trump, trick legality, and team settlement. `computer.ts` projects each bot’s private hand and public history. `app/play/twenty-nine.tsx` reuses the Call Break trick felt, card transfer, and full-size hand targets. The auction and hidden trump choices appear on the felt. Opposite seats partner and the active hand appears automatically.
- Call Break solo: `src/games/callbreak/table.ts` owns bid/play/history/scoring transitions; `computer.ts` owns restricted observations and strategies; `computer.test.ts` verifies full five-deal matches; `app/play/call-break.tsx` owns scheduling and private/public presentation. The private hand shows all 13 cards without scrolling using 44-point-wide targets and a second row when needed in landscape. The call buttons appear on the felt at each bidding turn. The Calls button reviews all seats’ calls and tricks. Tap a legal card or drag it onto the highlighted trick felt to play. Drops inside either hand row reorder the cards. The shared card transfer animates plays and collection with targets from `src/games/callbreak/presentation.ts`. Setup offers an optional chips-per-point rate, with 0 for points only. `settleCallBreakMatch` in `engine.ts` computes a zero-sum play-chip settlement against the table average. After deal five, the score table shows the average and rate, each player’s signed difference from the average, and their net chips. The chip breakdown appears when the rate is positive. The final Points by deal table shows all five scores and each player’s total in either mode. Prior deal results also supply the next deal’s starting totals and reset on a new match. See `docs/CALL_BREAK_RULESET.md`.
- Kitti keeps grouped cards beside the loose cards in `TableHand.tsx`. Select three cards and tap Group. The private split re-ranks A through C after each edit using the configured run preset. Tap a group or drag it back into the loose hand to ungroup. Undo and Redo restore the latest addition or return and the hand order. After committing, drag the highlighted group onto the felt or tap it to play. `app/play/kitti.tsx` walks the active seats in order for each showing and uses `CardTransfer.tsx` for the three-card flight. The first recipient and arranging seat rotate left each deal. `src/games/kitti/computer.ts` owns private-hand split strategies. `CardDealMotion.tsx` animates the deal and `KittiShowdown.tsx` handles chip payout or carry after the showings. See `docs/KITTI_RULESET.md` for the bot search and remaining variants.
- Dhumbal and Jutpatti share `src/components/DrawPairsTable.tsx` for deal, draw, discard, and settlement playback. Tap either pile or drag from stock or the top discard into the highlighted hand. Stock stays face-down until it reaches the hand. After drawing, double-tap or double-click one card to discard it, drag it to the discard pile, or use Discard selected. Dhumbal also accepts same-rank sets through the selection controls. `src/games/drawpairs/presentation.ts` projects private and public card flights. `src/components/DrawPairsReveal.tsx` flips all Dhumbal hands or the three Jutpatti pairs validated by `src/games/drawpairs/engine.ts`. See `docs/DRAW_PAIR_RULESETS.md`.
- Settings saves Small, Medium (default), or Large with `TableScenery.tsx`. Use `useCardSizes()` for card geometry, slots and drag offsets. `cardSizes.ts` defines all variants. Large retains the original dimensions. `PlayingCard.tsx` repeats the rank in opposite corners and keeps deck IDs internal.
- `src/components/CardTable.tsx` uses one saved surface across all nine card games. The nine designs share a centered dealer recess and default to Classic Maple. Opponent positions adapt to the rail shape and the space above the hand. `TableAction.tsx` sizes rail controls for the viewport. Violet is the default dealer. Settings saves the selected dealer through `TableScenery.tsx`. DealerCharacter animates the three signature hosts as `CardDealMotion.tsx` deals from the hand to measured seat positions. In Between uses the same hand for its post transfers. Larger tables scroll the far row and bring the active seat into view. `PlayColumns.tsx` gives the felt the full landscape layout, centers the private `TableHand.tsx` on the lower rail, and puts turn actions on either side of the hand. Turn choices can appear directly on the felt in a responsive horizontal layout using `FeltChoices.tsx`. The rail opens optional details in a centered, scrollable overlay. Local turns start immediately and may expose the next hand during handoff. Flash keeps its blind peeks. Navigation icons stay at the top corners. `TableHand.tsx` uses `CardDragGesture.tsx` for direct moves, Alt+arrow keys, and screen-reader reorder actions. `handLayout.ts` shares spacing and insertion logic with Marriage. See `docs/VISUAL_ASSETS.md` for the rail artwork, scenery, and player icons.
- `src/games/cardOrder.ts` and `src/hooks/useHandOrder.ts` provide suit order and private, per-seat hand arrangement. Dragging within Joker’s own hand, Shuffle and Switch update the order other players draw from. In Between lets players rearrange their two posts after dealing and keeps the wager state tied to the original cards.
- The live Marriage screen uses the full safe area for the backdrop, with an inset table and floating icon controls. The adjustable landscape cards extend above the bottom rail and four opponents can sit around the outside edge. The stock is centered in the playable felt above the hand and below the recessed dealer seat. Balances, private Tiplu, and maal stay beside their icons, and discards land above the private hand.
- Marriage uses `DiscardFelt.tsx` for the playable felt. Landscape stock draws animate from the center of the felt. Hand drops on open felt throw a card, hand drops on the private row reorder it, while double taps and bot throws scatter near the next player. Only the newest discard can be drawn. Tap either pile or drag a stock card or the top discard into the highlighted hand. A stock drag stays face-down until the card arrives. `CardDragGesture.tsx` handles pointer and touch drags, and `useMarriageDrag.ts` moves the preview and scrolls near edges. A hand drop inserts within the private order. Spread expands the private hand into full card rows in landscape. Fold returns to the table with the same order and selection. Groups and Declare return to the table directly, and their controls stay anchored on the lower-right of the table. The Groups tab opens a private tray above the hand. It holds the Tiplu, opening groups and editable final groups. Drop a selected stack on the felt to add a valid opening or final group. Cards land beside the owner’s hand or seat. `ShownGroups.tsx` reserves each landing slot and shows only public cards. The tab and group tray also accept group drops. Drop a loose card on a final-group card or a final-group card on a loose card to use `swap-hand-final`. The group must remain valid, and its outgoing card takes the incoming card’s hand slot. A loose card dropped on open group space uses `extend-final`. Drag a final-group card onto another card to use `swap-final`, or drop on open group space to use `move-final`. Both actions validate the resulting groups before updating either group. Compatible cards and groups highlight. After drawing, double-tap or double-click the same loose card to toss it toward the next seat. Single taps select cards. When the drawn hand is complete and only one loose card remains, drop it on the felt to declare from the drop position. The same double-tap declares with a toss toward the next seat. The Declare button still allows a chosen landing spot. After seeing maal, final groups can be created or edited before or after drawing. Keep at least one loose card after the draw so the last card can be discarded to declare. Drag the Return group control to the highlighted hand to insert the whole final group together. A tap on the control also returns the group. An individual card dropped on open hand space uses `return-final`. It returns the chosen card if the remaining group is valid or returns the whole group. Public Seen badges carry no score information. The private hand shows the revealed Tiplu rank and suit beside the viewer's live maal total, which uses the same calculation as settlement.
- Flash uses `src/games/flash/table.ts` for peeks, wagers, private side shows, and settlement. `FlashPeekCard.tsx` flips only the tapped card. The first peek sets seen stakes, and unrevealed cards retain their dealt order unless the player reorders them. With at least three active players, a seen player can request a side show from the previous seen bettor for the minimum seen wager. The opponent can decline, and an accepted comparison packs the weaker hand or the requester on ties. `computer.ts` makes side-show decisions without opponent cards. `app/play/flash.tsx` handles private pass-and-play comparisons and waits for wager and reveal playback. Flash and In Between share `WagerDock.tsx` on the lower right in landscape. In Flash, Call wagers the legal minimum and Raise wagers the higher selected amount. The chip also drags to the pot. `FlashMotion.tsx` renders the chip motion and final two-player show. See `docs/FLASH_RULESET.md`.
- Marriage uses `src/games/marriage/engine.ts` for validated actions and settlement and `computer.ts` for restricted bot observations and strategy. `presentation.ts` projects private or public card flights. `src/components/CardDealMotion.tsx` renders the shared deal and `src/components/CardTransfer.tsx` renders transfers. `app/play/marriage.tsx` coordinates playback, private hands, bot turns, and settlement. A draw from either pile can complete opening groups. prepareMarriagePlay pauses the first reveal for MaalCutDialog.tsx to collect a stock position. Later reveals share the reserved Tiplu. Reveal maal before discarding on the player's first turn, or reveal automatically after the qualifying discard on later turns. Local play shows a private peek before the handoff. The first recipient and starting player rotate left each round. Once the drawable stock is exhausted, the engine shuffles older discards back into stock above the reserved Tiplu and leaves the latest discard face-up.
- Marriage accepts four-card same-rank final groups as an owner-approved house rule, with distinct suit slots and maal jokers to fill missing slots. In solo play the private hand, unshown opening groups, Dubli pairs and final groups remain editable during bot turns. The screen carries private edits through pending computer animations, with separate anchors for bot cards. Drawing, maal reveal, discarding, and declaring still require your turn.
- Dubli on the left rail in landscape returns grouped cards to the hand when switching routes. Select and drag multiple exact pairs together or tap Show pairs. Seven pairs appear on the felt and qualify for maal. The eighth exact pair wins immediately when laid down on your turn, including before drawing. All loose cards stay in the hand and count toward maal. The M button reveals maal, and the Dubli toggle uses a diamond. Pairs are editable and a Dubli win adds five points per opponent. `ShownGroups.tsx` keeps qualified opening cards beside their seat.
- Marriage scores a natural Jhiplu–Tiplu–Poplu trio at 15 when it was part of one pure opening sequence before seeing maal. Regular Marriages score 10. The scorer labels the opening bonus in settlement and keeps the two tiers separate for mixed hands. See `docs/MARRIAGE_RULESET.md`.
- The Marriage result shows the signed maal exchange, ordinary win payment, and Dubli bonus from `settleRound`. The winner summary converts the Dubli bonus to play money at the table rate.
- Marriage practice is complete for the current prototype, not a full tournament rules implementation. Remaining: foul rules, selectable regional variants, stronger bot search and physical-phone playtesting. Never silently invent these rules; see `docs/MARRIAGE_RULESET.md`.
- Verify with `npm run typecheck`, `npm test`, and `npx expo export --platform web`. Start locally with `npm start` (web: `npm run web`). No environment secrets or backend are required.
- Preserve pre-existing local changes: deleted `expo-env.d.ts` and modified `tsconfig.json` were present before the computer-opponent sessions and were intentionally excluded from commits. Inspect status before editing; these local changes do not transfer through Git.
- Older handoff entries are in `docs/AGENT_HISTORY.md`. Preserve the owner’s Git identity above and inspect diffs before committing.

## Handoff log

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
