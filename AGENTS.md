# Gamepal agent guide

This file is the durable handoff between Codex, Claude, and future contributors. Read it before changing the repository. Keep it concise, factual, and current.

## Product

Gamepal is a cross-platform mobile collection of Nepali games and tabletop classics for iOS and Android. The catalog includes Marriage, Flash/Faras, Kitti, Call Break, 29, Joker, In Between, Ludo, Carrom, Snakes & Ladders, Baghchal, Dhumbal/Jhyap, Joot Paati/Jutpatti, and Chess.

Current milestone: all fourteen catalog games have local playable prototypes. 29 supports four-player partnerships and Easy/Medium/Hard solo play with a computer partner. Chess supports untimed two-player local play or Easy/Medium/Hard solo play as White or Black, with move highlights, drag gestures, and promotion choices. Ludo supports Easy/Medium/Hard solo opponents and local play on classic 2–4 or six-arm 2–6 boards with animated dice, movement, and captures. In Between supports solo against 1–16 Easy/Medium/Hard computers. Snakes & Ladders has random Easy, Medium, and Hard boards at four lengths, moving snake heads on Hard, animated dice and token movement, and solo against one to three computers that roll automatically. Human turns default to drag-to-move, with an Auto-move toggle. Joker supports solo against three random computers. Call Break supports solo against three Easy/Medium/Hard computers. Kitti supports solo against 1–4 Easy/Medium/Hard computers. Flash supports solo against 1–16 Easy/Medium/Hard computers and animates the shuffle, deal, wagers, and paid showdown. Marriage supports solo against 1–4 Easy/Medium/Hard computers and animates the shuffle, deal, draws, discards, and groups. Dhumbal and Jutpatti support solo against 1–5 Easy/Medium/Hard computers and local pass-and-play. Baghchal supports solo as Tigers or Goats against Easy/Medium/Hard, plus two-player local play, a beginner guide, legal-move highlights, and animated placements, steps, and captures. Carrom supports Easy/Medium/Hard solo singles/doubles as either colour, a computer partner in doubles and initial goti-direction previews. It uses a single-board preset with simplified foul/break handling; see its rules document. Board-game visuals and touch/physics feel still need owner playtesting. No game has persistent accounts or online play. Do not add networking, deposits, withdrawals, real-money payments, or a final visual system until the owner approves those decisions. Play-money ledgers have no real-world value.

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
- The current visual direction uses illustrated catalog tiles, board-specific surfaces and shared turn and results panels. Native builds use landscape orientation and full-screen iPad mode. Web layouts adapt to the viewport. The owner can revise the visual direction after phone playtesting.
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

- The home screen groups fourteen games and links straight to setup. The mode parameter initializes Solo or Local through `src/hooks/useInitialSolo.ts`. `src/components/GamePanels.tsx` provides shared turn and results UI. See `docs/VISUAL_ASSETS.md` for asset locations and generation prompts.
- `src/components/TableResult.tsx` overlays results on the live table or board in all fourteen games. It plays a one-time star burst after settlement and honors Reduce Motion. View table or View board dismisses the overlay until Show results. `TableShowdown` keeps card reveals and chip transfers over the same table before settlement. The overlay uses existing seat icons and preserves game-specific scores and replay controls.
- `src/components/AvatarProfile.tsx` loads the four editable portraits from `assets/avatars/` and stores each seat’s selection on the device. Settings equips portraits for card tables, Ludo seats, and other board games’ turn panels.
- `src/components/GameFeedback.tsx` loads local WAV cues, uses Expo Audio and Haptics, and stores two independent device preferences with AsyncStorage. Both default off. Settings is available from the catalog and game headers.
- Open/pull this repository and read this file, then the relevant `docs/*RULESET*.md`. The durable handoff is the Git repository; do not assume access to the previous account’s chat.
- Snakes & Ladders uses `gamepal-random-v2`. `src/games/snakes/engine.ts` owns board generation and resolves each turn into bites, a landing, and an optional jump. `src/games/snakes/paths.ts` shares the board geometry with playback. `src/components/snakes/useTurnPlayback.ts` controls the animation sequence and pauses a manual turn on its rolled landing square before any slide or climb. `app/play/snakes-and-ladders.tsx` validates drops and pans to offscreen targets. The Move to square button and Auto-move toggle use the same playback, and computer turns bypass the pause. See `docs/SNAKES_AND_LADDERS_RULESET.md`.
- Chess uses the chess.js library in `src/games/chess/engine.ts` for validation, position snapshots, and results. `computer.ts` supplies Easy random moves and bounded Medium/Hard searches without a server. `ChessBoard.tsx` renders move highlights and shares drag handling with the other board games. `app/play/chess.tsx` handles setup, board orientation, the large legal move list, promotion, and bot turn cancellation on blur.
- Baghchal uses `src/games/baghchal/engine.ts` for legal moves and outcomes and `computer.ts` for solo choices. `app/play/baghchal.tsx` glows on piece contact and accepts a drag onto a highlighted intersection. Goats can be dragged from the reserve during placement. Tap-to-place and tap-to-move use the same action, which animates captures using `lastMove.capturedAt` before the handoff. See `docs/BAGHCHAL_RULESET.md`.
- Carrom: `src/games/carrom/computer.ts` owns legal shot search and `physics.ts` owns fixed Planck steps and live contact reports. `CarromBoardControls.tsx` preserves the striker grab offset on a baseline drag and tracks the held state. `src/components/CarromAimGuide.tsx` draws the white aim line, contact ring, and short direction guide from the first goti. `src/components/CarromPieces.tsx` shows the held glow and hand icon, runs the release, interpolates motion, and plays pocket drops. `app/play/carrom.tsx` validates shots and settles the exact simulation snapshot after the last drop. The seat counters show regular gotis still pocketed by each shooter. Settlement retains team scoring by colour and clears attribution on respot. Read `docs/CARROM_RULESET.md` and `docs/CARROM_PHYSICS.md`.
- Ludo uses `src/games/ludo/engine.ts` for rules and move traces, `board.ts` for both layouts, and `computer.ts` for solo strategies. `src/components/LudoBoard.tsx` draws the four-slot yards, glows on contact, and lets a legal token move by tap or by dropping it on its highlighted destination. Both gestures use the existing animated move path. `src/components/ludo/LudoArena.tsx` seats players and houses the turn prompt and tappable die beside the landscape board. `src/components/ludo/useLudoPlayback.ts` sequences actions, and `app/play/ludo.tsx` schedules computer turns after settlement. Both Ludo and Snakes & Ladders use `src/components/AnimatedDie.tsx`. Read `docs/LUDO_RULESET.md` for the six-arm house extension and strategy limits.
- In Between solo: `src/games/inbetween/computer.ts` owns restricted observations/odds/wagers; `computer.test.ts` verifies privacy, penalties and full tables. `app/play/in-between.tsx` queues accepted wagers while `src/components/InBetweenFelt.tsx` deals the posts, flips the third card and transfers chips. Drag the wager chip beside the hand onto the highlighted pot, or use Bet & reveal, Bet the pot, or Pass. The chip uses `useTableDrag.ts` and appears when the turn allows a wager. The transfer uses the engine’s signed wager result before any boot refill. Read `docs/IN_BETWEEN_RULESET.md`.
- Joker solo: `src/games/joker/table.ts` owns setup/preparation/draw/pair/loser transitions; `computer.ts` chooses positions using only a card count and executes shuffles; `computer.test.ts` verifies complete games, draw traces, and safe-seat handling; `app/play/joker.tsx` sequences the shared deal and card transfers before committing each turn. Drag a concealed card from the next player’s row onto your hand, tap that card, or use Random shuffle & draw. `CardDragGesture.tsx` allows a vertical lift on touch while the hidden row remains horizontally scrollable. `src/components/JokerMotion.tsx` renders the discard pile and final flip. Read `docs/JOKER_RULESET.md` for random-only behavior.
- 29 uses `src/games/twenty-nine/engine.ts` for two-stage dealing, bidding, hidden trump, trick legality, and team settlement. `computer.ts` projects each bot’s private hand and public history. `app/play/twenty-nine.tsx` reuses the Call Break trick felt, card transfer, and full-size hand targets. Opposite seats partner and local handoffs hide the next hand until reveal.
- Call Break solo: `src/games/callbreak/table.ts` owns bid/play/history/scoring transitions; `computer.ts` owns restricted observations and strategies; `computer.test.ts` verifies full five-deal matches; `app/play/call-break.tsx` owns scheduling and private/public presentation. The private hand shows all 13 cards without scrolling using 44-by-56-point targets and a second row when needed in landscape. Tap a legal card or drag it onto the highlighted trick felt to play. Drops inside either hand row reorder the cards. The shared card transfer animates plays and collection with targets from `src/games/callbreak/presentation.ts`. Setup offers an optional chips-per-point rate, with 0 for points only. `settleCallBreakMatch` in `engine.ts` computes a zero-sum play-chip settlement against the table average. After deal five, the score table shows the average and rate, each player’s signed difference from the average, and their net chips. The chip breakdown appears when the rate is positive. The final Points by deal table shows all five scores and each player’s total in either mode. Prior deal results also supply the next deal’s starting totals and reset on a new match. See `docs/CALL_BREAK_RULESET.md`.
- Kitti solo: `src/games/kitti/computer.ts` owns private-hand split strategies; `computer.test.ts` verifies all difficulties and settlements; `app/play/kitti.tsx` schedules bots and commits accepted deals and settlements once, even if playback is interrupted. `CardDealMotion.tsx` animates the hidden deal, and `src/components/kitti/KittiShowdown.tsx` handles the three flips and chip payout or carry. Select three cards and drag any of them to the numbered felt target to stage them together, or tap Add as group. Drag a staged group onto another to swap slots, or back to the highlighted hand to free its slot. Alt+arrow and screen-reader move actions also swap adjacent groups. Undo and Redo step back and forward through the latest staged addition, return, or swap, including the private hand order. A new edit replaces redo. Committing or packing clears the history. Commit automatically sorts the three groups strongest to weakest using the configured run preset, then validates the split. Tied groups keep their relative draft order. In-hand drops reorder only the grabbed card. See `docs/KITTI_RULESET.md` for the 280-partition Hard search and remaining variants.
- Dhumbal and Jutpatti share `src/components/DrawPairsTable.tsx` for deal, draw, discard, and settlement playback. Tap either pile or drag from stock or the top discard into the highlighted hand. Stock stays face-down until it reaches the hand. After drawing, double-tap or double-click one card to discard it, drag it to the discard pile, or use Discard selected. Dhumbal also accepts same-rank sets through the selection controls. `src/games/drawpairs/presentation.ts` projects private and public card flights. `src/components/DrawPairsReveal.tsx` flips all Dhumbal hands or the three Jutpatti pairs validated by `src/games/drawpairs/engine.ts`. See `docs/DRAW_PAIR_RULESETS.md`.
- `src/components/CardTable.tsx` shares the inset felt, wide maple rail, and dealer recess across all nine landscape card tables. Opponent icons sit along the perimeter. Larger tables scroll the far row and bring the active seat into view. `PlayColumns.tsx` gives the felt the full landscape layout, centers the private `TableHand.tsx` on the lower rail, and puts turn actions on either side of the hand. Detailed choices open from the rail in a scrollable overlay. Navigation icons stay at the top corners. `TableHand.tsx` uses `CardDragGesture.tsx` for direct moves, Alt+arrow keys, and screen-reader reorder actions. `handLayout.ts` shares spacing and insertion logic with Marriage. See `docs/VISUAL_ASSETS.md` for the rail artwork, scenery, and player icons.
- `src/games/cardOrder.ts` and `src/hooks/useHandOrder.ts` provide suit order and private, per-seat hand arrangement. Dragging within Joker’s own hand, Shuffle and Switch update the order other players draw from. In Between lets players rearrange their two posts after dealing and keeps the wager state tied to the original cards.
- The live Marriage screen uses the full safe area for the backdrop, with an inset table and floating icon controls. The 54×72-point landscape cards extend above the bottom rail and four opponents can sit around the outside edge. The stock is centered in the playable felt above the hand and below the recessed dealer seat. Balances, private Tiplu, and maal stay beside their icons, and discards land above the private hand.
- Marriage uses `DiscardFelt.tsx` for the playable felt. Landscape stock draws animate from the center of the felt. Hand drops on open felt throw a card, hand drops on the private row reorder it, while double taps and bot throws scatter near the next player. Only the newest discard can be drawn. Tap either pile or drag a stock card or the top discard into the highlighted hand. A stock drag stays face-down until the card arrives. `CardDragGesture.tsx` handles pointer and touch drags, and `useMarriageDrag.ts` moves the preview and scrolls near edges. A hand drop inserts within the private order. Spread expands the private hand into full card rows in landscape. Fold returns to the table with the same order and selection. Groups and Declare return to the table directly, and their controls stay anchored on the lower-right of the table. The Groups tab opens a private tray above the hand. It holds the Tiplu, opening groups and editable final groups. Drop a selected stack on the felt to add a valid opening or final group and animate it to the Groups tab. The tray stays in its current state. The tab and group tray also accept group drops. Drop a loose card on a final-group card or a final-group card on a loose card to use `swap-hand-final`. The group must remain valid, and its outgoing card takes the incoming card’s hand slot. A loose card dropped on open group space uses `extend-final`. Drag a final-group card onto another card to use `swap-final`, or drop on open group space to use `move-final`. Both actions validate the resulting groups before updating either group. Compatible cards and groups highlight. Undo and Redo restore the arrangements and loose hand orders on either side of the latest accepted final-group edit. `restoreFinalGroupEdit` preserves a later draw. A fresh edit replaces redo. Discard, declaration, and a fresh deal clear the one-step history. After drawing, double-tap or double-click the same loose card to toss it toward the next seat. Single taps select cards. When the drawn hand is complete and only one loose card remains, drop it on the felt to declare from the drop position. The same double-tap declares with a toss toward the next seat. The Declare button still allows a chosen landing spot. After seeing maal, final groups can be created or edited before or after drawing. Keep at least one loose card after the draw so the last card can be discarded to declare. Drag the Return group control to the highlighted hand to insert the whole final group together. A tap on the control also returns the group. An individual card dropped on open hand space uses `return-final`. It returns the chosen card if the remaining group is valid or returns the whole group. Public Seen badges carry no score information. The private hand shows the revealed Tiplu rank and suit beside the viewer's live maal total, which uses the same calculation as settlement.
- Flash uses `src/games/flash/table.ts` for rules and settlement and `computer.ts` for privacy-filtered strategy. `app/play/flash.tsx` waits for wager and reveal playback before settling accepted actions. Drag the chip beside your hand to the pot to wager the entered amount, or tap Put chips in. Flash, In Between, and Joker share `useTableDrag.ts` for the floating preview and drop hit test. `src/components/flash/FlashMotion.tsx` renders chips and card flips. Flash and Marriage share `src/components/CardDealMotion.tsx`. See `docs/FLASH_RULESET.md`.
- Marriage uses `src/games/marriage/engine.ts` for validated actions and settlement and `computer.ts` for restricted bot observations and strategy. `presentation.ts` projects private or public card flights. `src/components/CardDealMotion.tsx` renders the shared deal and `src/components/CardTransfer.tsx` renders transfers. `app/play/marriage.tsx` coordinates playback, private hands, bot turns, and settlement. A draw from either pile can complete opening groups. Reveal maal before discarding on the player's first turn, or reveal automatically after the qualifying discard on later turns. Local play shows a private peek before the handoff. The first recipient and starting player rotate left each round. Once the drawable stock is exhausted, the engine shuffles older discards back into stock above the reserved Tiplu and leaves the latest discard face-up.
- Marriage accepts four-card same-rank final groups as an owner-approved house rule, with distinct suit slots and maal jokers to fill missing slots. In solo play the private hand and final groups remain editable during bot turns. The screen carries private edits and undo history through pending computer animations, with separate anchors for bot cards. Drawing, opening groups, maal reveal, discarding, and declaring still require your turn.
- Dubli on the left rail in landscape returns grouped cards to the hand when switching routes. Select and drag multiple exact pairs together or tap Show pairs. Seven pairs appear on the felt and qualify for maal. The eighth exact pair wins immediately when laid down on your turn, including before drawing. All loose cards stay in the hand and count toward maal. The M button reveals maal, and the Dubli toggle uses a diamond. Pairs are editable and a Dubli win adds five points per opponent. `ShownGroups.tsx` keeps qualified opening cards beside their seat.
- Marriage scores a natural Jhiplu–Tiplu–Poplu trio at 15 when it was part of one pure opening sequence before seeing maal. Regular Marriages score 10. The scorer labels the opening bonus in settlement and keeps the two tiers separate for mixed hands. See `docs/MARRIAGE_RULESET.md`.
- The Marriage result shows the signed maal exchange, ordinary win payment, and Dubli bonus from `settleRound`. The winner summary converts the Dubli bonus to play money at the table rate.
- Marriage practice is complete for the current prototype, not a full tournament rules implementation. Remaining: foul rules, selectable regional variants, stronger bot search and physical-phone playtesting. Never silently invent these rules; see `docs/MARRIAGE_RULESET.md`.
- Verify with `npm run typecheck`, `npm test`, and `npx expo export --platform web`. Start locally with `npm start` (web: `npm run web`). No environment secrets or backend are required.
- Preserve pre-existing local changes: deleted `expo-env.d.ts` and modified `tsconfig.json` were present before the computer-opponent sessions and were intentionally excluded from commits. Inspect status before editing; these local changes do not transfer through Git.
- Older handoff entries are in `docs/AGENT_HISTORY.md`. Preserve the owner’s Git identity above and inspect diffs before committing.

## Handoff log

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
