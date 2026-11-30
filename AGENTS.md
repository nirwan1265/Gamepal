# Gamepal agent guide

This file is the durable handoff between Codex, Claude, and future contributors. Read it before changing the repository. Keep it concise, factual, and current.

## Product

Gamepal is a cross-platform mobile collection of Nepali card and board games for iOS and Android. The catalog includes Marriage, Flash/Faras, Kitti, Call Break, Joker, In Between, Ludo, Carrom, Snakes & Ladders, Baghchal, Dhumbal/Jhyap and Joot Paati/Jutpatti.

Current milestone: all twelve catalog games have local playable prototypes. Ludo supports Easy/Medium/Hard solo opponents and local play on classic 2–4 or six-arm 2–6 boards with animated dice, movement, and captures. In Between supports solo against 1–16 Easy/Medium/Hard computers. Snakes & Ladders has random Easy, Medium, and Hard boards at four lengths, moving snake heads on Hard, animated dice and token movement, and solo against one to three computers that roll automatically. Human turns default to drag-to-move, with an Auto-move toggle. Joker supports solo against three random computers. Call Break supports solo against three Easy/Medium/Hard computers. Kitti supports solo against 1–4 Easy/Medium/Hard computers. Flash supports solo against 1–16 Easy/Medium/Hard computers and animates the shuffle, deal, wagers, and paid showdown. Marriage supports solo against 1–4 Easy/Medium/Hard computers and animates the shuffle, deal, draws, discards, and groups. Dhumbal and Jutpatti support solo against 1–5 Easy/Medium/Hard computers and local pass-and-play. Baghchal supports solo as Tigers or Goats against Easy/Medium/Hard, plus two-player local play, a beginner guide, legal-move highlights, and animated placements, steps, and captures. Carrom supports Easy/Medium/Hard solo singles/doubles as either colour, a computer partner in doubles and initial goti-direction previews. It uses a single-board preset with simplified foul/break handling; see its rules document. Board-game visuals and touch/physics feel still need owner playtesting. No game has persistent accounts or online play. Do not add networking, deposits, withdrawals, real-money payments, or a final visual system until the owner approves those decisions. Play-money ledgers have no real-world value.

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
- Call Break uses the `nepali-call-break-v1` preset: exactly four players, 13 cards each, clockwise play, permanent spade trump, calls from 1–8, and five-deal decimal scoring. Keep alternate Call Bridge rules in separate presets.
- Ludo keeps `nepali-ludo-v1` for the classic board and `gamepal-six-arm-v1` for the explicit 78-square house extension. Both use safe starts/stars, exact finish and no blockades. Do not import Parchis bonuses; read `docs/LUDO_RULESET.md`.
- Baghchal uses `nepali-baghchal-v1`: four tigers, twenty goats, five captures to win, optional single jumps, and goat movement only after twenty placements. Draws use third-position repetition during movement and a 400-turn cap; do not mix in variants that prohibit repetition or use four captures. See `docs/BAGHCHAL_RULESET.md`.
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

- The home screen groups twelve games and links straight to setup. The mode parameter initializes Solo or Local through `src/hooks/useInitialSolo.ts`. `src/components/GamePanels.tsx` provides shared turn and results UI. See `docs/VISUAL_ASSETS.md` for asset locations and generation prompts.
- `src/components/GameFeedback.tsx` loads local WAV cues, uses Expo Audio and Haptics, and stores two independent device preferences with AsyncStorage. Both default off. Settings is available from the catalog and game headers.
- Open/pull this repository and read this file, then the relevant `docs/*RULESET*.md`. The durable handoff is the Git repository; do not assume access to the previous account’s chat.
- Snakes & Ladders uses `gamepal-random-v2`. `src/games/snakes/engine.ts` owns board generation and resolves each turn into bites, a landing, and an optional jump. `src/games/snakes/paths.ts` shares the board geometry with playback. `src/components/snakes/useTurnPlayback.ts` controls the animation sequence and pauses a manual turn on its rolled landing square before any slide or climb. `app/play/snakes-and-ladders.tsx` validates drops and pans to offscreen targets. The Move to square button and Auto-move toggle use the same playback, and computer turns bypass the pause. See `docs/SNAKES_AND_LADDERS_RULESET.md`.
- Baghchal uses `src/games/baghchal/engine.ts` for legal moves and outcomes and `computer.ts` for solo choices. `app/play/baghchal.tsx` glows on piece contact and accepts a drag onto a highlighted intersection. Goats can be dragged from the reserve during placement. Tap-to-place and tap-to-move use the same action, which animates captures using `lastMove.capturedAt` before the handoff. See `docs/BAGHCHAL_RULESET.md`.
- Carrom: `src/games/carrom/computer.ts` owns legal shot search and `physics.ts` owns fixed Planck steps and live contact reports. `CarromBoardControls.tsx` preserves the striker grab offset on a baseline drag and tracks the held state. `src/components/CarromAimGuide.tsx` draws the white aim line, contact ring, and short direction guide from the first goti. `src/components/CarromPieces.tsx` shows the held glow and hand icon, runs the release, interpolates motion, and plays pocket drops. `app/play/carrom.tsx` validates shots and settles the exact simulation snapshot after the last drop. The seat counters show regular gotis still pocketed by each shooter. Settlement retains team scoring by colour and clears attribution on respot. Read `docs/CARROM_RULESET.md` and `docs/CARROM_PHYSICS.md`.
- Ludo uses `src/games/ludo/engine.ts` for rules and move traces, `board.ts` for both layouts, and `computer.ts` for solo strategies. `src/components/LudoBoard.tsx` draws the four-slot yards, glows on contact, and lets a legal token move by tap or by dropping it on its highlighted destination. Both gestures use the existing animated move path. `src/components/ludo/LudoArena.tsx` seats players and houses the turn prompt and tappable die beside the landscape board. `src/components/ludo/useLudoPlayback.ts` sequences actions, and `app/play/ludo.tsx` schedules computer turns after settlement. Both Ludo and Snakes & Ladders use `src/components/AnimatedDie.tsx`. Read `docs/LUDO_RULESET.md` for the six-arm house extension and strategy limits.
- In Between solo: `src/games/inbetween/computer.ts` owns restricted observations/odds/wagers; `computer.test.ts` verifies privacy, penalties and full tables. `app/play/in-between.tsx` queues accepted wagers while `src/components/InBetweenFelt.tsx` deals the posts, flips the third card and transfers chips. Drag the wager chip beside the hand onto the highlighted pot, or use Bet & reveal, Bet the pot, or Pass. The chip uses `useTableDrag.ts` and appears when the turn allows a wager. The transfer uses the engine’s signed wager result before any boot refill. Read `docs/IN_BETWEEN_RULESET.md`.
- Joker solo: `src/games/joker/table.ts` owns setup/preparation/draw/pair/loser transitions; `computer.ts` chooses positions using only a card count and executes shuffles; `computer.test.ts` verifies complete games, draw traces, and safe-seat handling; `app/play/joker.tsx` sequences the shared deal and card transfers before committing each turn. Drag a concealed card from the next player’s row onto your hand, tap that card, or use Random shuffle & draw. `CardDragGesture.tsx` allows a vertical lift on touch while the hidden row remains horizontally scrollable. `src/components/JokerMotion.tsx` renders the discard pile and final flip. Read `docs/JOKER_RULESET.md` for random-only behavior.
- Call Break solo: `src/games/callbreak/table.ts` owns bid/play/history/scoring transitions; `computer.ts` owns restricted observations and strategies; `computer.test.ts` verifies full five-deal matches; `app/play/call-break.tsx` owns scheduling and private/public presentation. Tap a legal card or drag it onto the highlighted trick felt to play. Drops within the hand reorder the local fan. The shared card transfer animates plays and collection with targets from `src/games/callbreak/presentation.ts`. Setup offers an optional chips-per-point rate, with 0 for points only. `settleCallBreakMatch` in `engine.ts` computes a zero-sum play-chip settlement against the table average. After deal five, the score table shows the average and rate, each player’s signed difference from the average, and their net chips. The chip breakdown appears when the rate is positive. The final Points by deal table shows all five scores and each player’s total in either mode. Prior deal results also supply the next deal’s starting totals and reset on a new match. See `docs/CALL_BREAK_RULESET.md`.
- Kitti solo: `src/games/kitti/computer.ts` owns private-hand split strategies; `computer.test.ts` verifies all difficulties and settlements; `app/play/kitti.tsx` schedules bots and commits accepted deals and settlements once, even if playback is interrupted. `CardDealMotion.tsx` animates the hidden deal, and `src/components/kitti/KittiShowdown.tsx` handles the three flips and chip payout or carry. Select three cards and drag any of them to the numbered felt target to stage them together, or tap Add as group. Drag a staged group onto another to swap slots, or back to the highlighted hand to free its slot. Alt+arrow and screen-reader move actions also swap adjacent groups. Undo last group removes the most recently staged group even after a swap. Commit automatically sorts the three groups strongest to weakest using the configured run preset, then validates the split. Tied groups keep their relative draft order. In-hand drops reorder only the grabbed card. See `docs/KITTI_RULESET.md` for the 280-partition Hard search and remaining variants.
- Dhumbal and Jutpatti share `src/components/DrawPairsTable.tsx` for deal, draw, discard, and settlement playback. Tap either pile or drag from stock or the top discard into the highlighted hand. Stock stays face-down until it reaches the hand. After drawing, double-tap or double-click one card to discard it, drag it to the discard pile, or use Discard selected. Dhumbal also accepts same-rank sets through the selection controls. `src/games/drawpairs/presentation.ts` projects private and public card flights. `src/components/DrawPairsReveal.tsx` flips all Dhumbal hands or the three Jutpatti pairs validated by `src/games/drawpairs/engine.ts`. See `docs/DRAW_PAIR_RULESETS.md`.
- `src/components/CardTable.tsx` seats opponents on the left, right, and across the felt in landscape. Large tables can scroll the far row while the side seats stay visible. `PlayColumns.tsx` places the table beside turn controls and pins `TableHand.tsx` across the bottom in landscape. The hand fans to fit beside the viewer’s avatar. `TableHand.tsx` uses the shared `CardDragGesture.tsx` for direct moves, Alt+arrow keys, and screen-reader reorder actions. `handLayout.ts` shares spacing and insertion logic with Marriage. `TableScenery.tsx` loads the device's background preference. Add artwork in `assets/backgrounds/` and icons in `assets/icons/`. The seat avatar is the future opt-in video display slot. Current play is local.
- `src/games/cardOrder.ts` and `src/hooks/useHandOrder.ts` provide suit order and private, per-seat hand arrangement. Dragging within Joker’s own hand, Shuffle and Switch update the order other players draw from. In Between lets players rearrange their two posts after dealing and keeps the wager state tied to the original cards.
- Marriage stores the latest throw and normalized landing spots in the screen. `DiscardFelt.tsx` stacks nearby cards and only offers the current top card for drawing. Tap either pile or drag a stock card or the top discard into the highlighted hand. A stock drag stays face-down until the card arrives. `CardDragGesture.tsx` handles pointer and touch drags, and `useMarriageDrag.ts` moves the preview and scrolls near edges. A hand drop inserts within the private order. The Groups tab opens a private tray above the hand. It holds the Tiplu, opening groups and editable final groups. Drop a selected stack on the felt to add a valid opening or final group and animate it to the Groups tab. The tray stays in its current state. The tab and group tray also accept group drops. The `extend-final` action validates adding a loose card to a final group. Drag an individual card between final groups to use `move-final`. It validates both groups after the move before updating either group. Only compatible destinations highlight. After drawing, double-tap or double-click the same loose card to throw it to the center of the felt. Single taps select cards. When the drawn hand is complete and only one loose card remains, drop it on the highlighted discard felt to declare from the drop position. The same double-tap declares with a center throw. The Declare button still allows a chosen landing spot. After seeing maal, final groups can be created or edited before or after drawing. Keep at least one loose card after the draw so the last card can be discarded to declare. Drag the Return group control to the highlighted hand to insert the whole final group together. A tap on the control also returns the group. Individual card drags still use `return-final`, which returns the chosen card if the remaining group is valid or returns the whole group. Public Seen badges carry no score information. The viewer's private live maal total uses the same calculation as settlement.
- Flash uses `src/games/flash/table.ts` for rules and settlement and `computer.ts` for privacy-filtered strategy. `app/play/flash.tsx` waits for wager and reveal playback before settling accepted actions. Drag the chip beside your hand to the pot to wager the entered amount, or tap Put chips in. Flash, In Between, and Joker share `useTableDrag.ts` for the floating preview and drop hit test. `src/components/flash/FlashMotion.tsx` renders chips and card flips. Flash and Marriage share `src/components/CardDealMotion.tsx`. See `docs/FLASH_RULESET.md`.
- Marriage uses `src/games/marriage/engine.ts` for validated actions and settlement and `computer.ts` for restricted bot observations and strategy. `presentation.ts` projects private or public card flights. `src/components/CardDealMotion.tsx` renders the shared deal and `src/components/CardTransfer.tsx` renders transfers. `app/play/marriage.tsx` coordinates playback, private hands, bot turns, and settlement.
- Marriage practice is complete for the current prototype, not a full tournament rules implementation. Remaining: dublees, foul rules, selectable regional variants, stock-exhaustion policy, stronger bot search and physical-phone playtesting. Never silently invent these rules; see `docs/MARRIAGE_RULESET.md`.
- Verify with `npm run typecheck`, `npm test`, and `npx expo export --platform web`. Start locally with `npm start` (web: `npm run web`). No environment secrets or backend are required.
- Preserve pre-existing local changes: deleted `expo-env.d.ts` and modified `tsconfig.json` were present before the computer-opponent sessions and were intentionally excluded from commits. Inspect status before editing; these local changes do not transfer through Git.
- Older handoff entries are in `docs/AGENT_HISTORY.md`. Preserve the owner’s Git identity above and inspect diffs before committing.

## Handoff log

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
